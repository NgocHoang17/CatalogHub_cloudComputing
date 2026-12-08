import rateLimit from 'express-rate-limit';

const isTestEnv = () => process.env.NODE_ENV === 'test';

/**
 * General API rate limiter (excludes /api/health so Railway healthchecks never fail)
 */
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => isTestEnv() || req.path === '/health',
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again later.',
  },
});

/**
 * Stricter limiter for mutating product endpoints (POST, PUT, DELETE)
 */
export const writeRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => isTestEnv(),
  message: {
    success: false,
    message: 'Too many write requests from this IP. Please try again later.',
  },
});

/**
 * Strict limiter for Cloudinary image uploads to protect media quota
 */
export const uploadRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => isTestEnv(),
  message: {
    success: false,
    message: 'Too many image upload requests. Please try again later.',
  },
});
