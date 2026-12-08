import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import apiRouter from './routes/index.js';
import { env } from './config/env.js';
import { AppError, notFoundHandler, errorHandler } from './middlewares/error.middleware.js';
import { apiRateLimiter } from './middlewares/rateLimit.middleware.js';

const app = express();

// Trust first proxy (Railway / Cloudflare) so rate limiting uses the real client IP
app.set('trust proxy', 1);

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

/**
 * Evaluate whether an incoming Origin header is permitted by CORS policy.
 * Supports comma-separated CLIENT_ORIGIN values, Cloudflare Pages previews,
 * and localhost in non-production environments.
 */
export function isOriginAllowed(
  origin: string | undefined,
  allowedOriginsConfig: string = env.CLIENT_ORIGIN,
  nodeEnv: string = env.NODE_ENV
): boolean {
  // Allow non-browser requests (cURL, healthchecks, server-to-server)
  if (!origin) {
    return true;
  }

  const allowedOrigins = allowedOriginsConfig
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
    return true;
  }

  // Allow Cloudflare Pages preview/production subdomains (*.pages.dev)
  if (/^https:\/\/[a-zA-Z0-9-]+\.pages\.dev$/.test(origin)) {
    return true;
  }

  // Allow local development origins outside production
  if (nodeEnv !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return true;
  }

  return false;
}

// CORS
app.use(cors({
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    return callback(new AppError('Blocked by CORS policy', 403));
  },
  credentials: true,
}));

// Request Logger
if (env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
}

// Request Parsers with payload size limits
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Root welcome / status endpoint
app.get('/', (req: Request, res: Response) => {
  res.json({
    service: 'CatalogHub API Service',
    version: '1.1.0',
    status: 'ONLINE',
    environment: env.NODE_ENV,
    endpoints: {
      health: '/api/health',
      products: '/api/products',
      categories: '/api/products/categories',
      stats: '/api/products/stats',
      upload: '/api/upload (POST multipart/form-data)',
    },
  });
});

// Main API Router (protected by rate limiting; /api/health is exempt)
app.use('/api', apiRateLimiter, apiRouter);

// 404 & Central Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;

