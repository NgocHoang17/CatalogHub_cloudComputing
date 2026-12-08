import { describe, it, expect, vi, afterEach } from 'vitest';
import { MulterError } from 'multer';
import type { Request, Response, NextFunction } from 'express';
import { errorHandler, AppError } from '../src/middlewares/error.middleware.js';
import { escapeLikePattern } from '../src/repositories/product.repository.js';

function createMockRes() {
  const res: Partial<Response> = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res as Response;
}

describe('errorHandler middleware & repository helpers', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const req = {} as Request;
  const next = vi.fn() as NextFunction;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  it('returns 413 for Multer LIMIT_FILE_SIZE error', () => {
    const res = createMockRes();
    const err = new MulterError('LIMIT_FILE_SIZE');

    errorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(413);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'File size exceeds the maximum allowed limit (5MB).',
    });
  });

  it('returns 400 for other Multer errors', () => {
    const res = createMockRes();
    const err = new MulterError('LIMIT_UNEXPECTED_FILE');

    errorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });

  it('returns 409 for MySQL ER_DUP_ENTRY errors', () => {
    const res = createMockRes();
    const err = { code: 'ER_DUP_ENTRY', message: 'Duplicate entry for key sku' };

    errorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'A record with this unique value already exists.',
    });
  });

  it('hides raw 500 error messages in production while preserving AppError messages', () => {
    process.env.NODE_ENV = 'production';

    const resInternal = createMockRes();
    errorHandler(new Error('SQL syntax near secret_table'), req, resInternal, next);
    expect(resInternal.status).toHaveBeenCalledWith(500);
    expect(resInternal.json).toHaveBeenCalledWith({
      success: false,
      message: 'Internal Server Error',
    });

    const resOperational = createMockRes();
    errorHandler(new AppError('Custom operational error', 400), req, resOperational, next);
    expect(resOperational.status).toHaveBeenCalledWith(400);
    expect(resOperational.json).toHaveBeenCalledWith({
      success: false,
      message: 'Custom operational error',
    });
  });

  it('escapes SQL LIKE wildcards (%, _, \\) in escapeLikePattern()', () => {
    expect(escapeLikePattern('50%_off\\deal')).toBe('50\\%\\_off\\\\deal');
    expect(escapeLikePattern('MacBook Pro')).toBe('MacBook Pro');
  });
});
