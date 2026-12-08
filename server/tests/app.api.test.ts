import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

const mockProductService = vi.hoisted(() => ({
  getProducts: vi.fn(),
  addProduct: vi.fn(),
  getProductById: vi.fn(),
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
  getCategories: vi.fn(),
  getStats: vi.fn(),
  getHealthMetrics: vi.fn(),
}));

vi.mock('../src/services/product.service.js', () => ({
  productService: mockProductService,
}));

import app, { isOriginAllowed } from '../src/app.js';
import { AppError } from '../src/middlewares/error.middleware.js';
import { calculateBackoffDelay } from '../src/config/database.js';

describe('CatalogHub Express API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET / returns service status metadata', async () => {
    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      service: 'CatalogHub API Service',
      version: '1.1.0',
      status: 'ONLINE',
    });
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: 'Resource not found: GET /api/does-not-exist',
    });
  });

  it('GET /api/products returns paginated products for valid query', async () => {
    mockProductService.getProducts.mockResolvedValue({
      items: [{ id: 1, sku: 'LAP-001', name: 'MacBook Pro', price: 1999, stock: 5 }],
      pagination: { total: 1, page: 1, limit: 12, totalPages: 1 },
    });

    const res = await request(app).get('/api/products?page=1&limit=12&order=asc');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.pagination.total).toBe(1);
  });

  it('GET /api/products returns 400 when query validation fails', async () => {
    const res = await request(app).get('/api/products?limit=999&stockStatus=invalid');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Validation failed');
    expect(mockProductService.getProducts).not.toHaveBeenCalled();
  });

  it('POST /api/products validates body and returns 400 on invalid input', async () => {
    const res = await request(app)
      .post('/api/products')
      .send({ sku: 'A', name: '', price: -5 });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.length).toBeGreaterThan(0);
    expect(mockProductService.addProduct).not.toHaveBeenCalled();
  });

  it('POST /api/products returns 201 when payload is valid', async () => {
    const created = {
      id: 10,
      sku: 'KEY-001',
      name: 'Mechanical Keyboard',
      description: '',
      category: 'Accessories',
      price: 120,
      stock: 15,
    };
    mockProductService.addProduct.mockResolvedValue(created);

    const res = await request(app)
      .post('/api/products')
      .send({
        sku: 'key-001',
        name: 'Mechanical Keyboard',
        category: 'Accessories',
        price: 120,
        stock: 15,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual(created);
    expect(mockProductService.addProduct).toHaveBeenCalledWith(
      expect.objectContaining({ sku: 'KEY-001' })
    );
  });

  it('POST /api/products forwards AppError 409 from service to errorHandler', async () => {
    mockProductService.addProduct.mockRejectedValue(
      new AppError("A product with SKU 'KEY-001' already exists.", 409)
    );

    const res = await request(app)
      .post('/api/products')
      .send({
        sku: 'key-001',
        name: 'Mechanical Keyboard',
        price: 120,
      });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      success: false,
      message: "A product with SKU 'KEY-001' already exists.",
    });
  });

  it('GET /api/products/:id returns 400 for non-positive ID and 404 when not found', async () => {
    const invalidRes = await request(app).get('/api/products/abc');
    expect(invalidRes.status).toBe(400);

    mockProductService.getProductById.mockRejectedValue(new AppError('Product with ID 99 not found', 404));
    const notFoundRes = await request(app).get('/api/products/99');
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body.message).toBe('Product with ID 99 not found');
  });

  it('GET /api/health returns 503 DEGRADED when database check fails', async () => {
    mockProductService.getHealthMetrics.mockRejectedValue(new Error('DB connection refused'));

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      status: 'DEGRADED',
      error: 'DB connection refused',
    });
  });

  it('enforces CORS origin allowlist and blocks unauthorized origins in production', () => {
    const allowed = 'https://catalog.nhuhuy.id.vn, https://admin.nhuhuy.id.vn';

    expect(isOriginAllowed(undefined, allowed, 'production')).toBe(true);
    expect(isOriginAllowed('https://catalog.nhuhuy.id.vn', allowed, 'production')).toBe(true);
    expect(isOriginAllowed('https://admin.nhuhuy.id.vn', allowed, 'production')).toBe(true);
    expect(isOriginAllowed('https://preview-123.pages.dev', allowed, 'production')).toBe(true);

    // Block untrusted domains and spoofed *.pages.dev URLs
    expect(isOriginAllowed('https://evil.example.com', allowed, 'production')).toBe(false);
    expect(isOriginAllowed('https://evil.com/.pages.dev', allowed, 'production')).toBe(false);
    expect(isOriginAllowed('http://localhost:5173', allowed, 'production')).toBe(false);

    // Allow localhost outside production and wildcard when explicitly configured
    expect(isOriginAllowed('http://localhost:5173', allowed, 'development')).toBe(true);
    expect(isOriginAllowed('https://anything.example.com', '*', 'production')).toBe(true);
  });

  it('computes capped exponential backoff delays for database retries', () => {
    expect(calculateBackoffDelay(1, 1000, 16000)).toBe(1000);
    expect(calculateBackoffDelay(2, 1000, 16000)).toBe(2000);
    expect(calculateBackoffDelay(3, 1000, 16000)).toBe(4000);
    expect(calculateBackoffDelay(4, 1000, 16000)).toBe(8000);
    expect(calculateBackoffDelay(5, 1000, 16000)).toBe(16000);
    expect(calculateBackoffDelay(6, 1000, 16000)).toBe(16000);
  });
});
