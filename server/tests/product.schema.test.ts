import { describe, it, expect } from 'vitest';
import {
  createProductSchema,
  getProductsQuerySchema,
  productIdParamSchema,
  updateProductSchema,
} from '../src/schemas/product.schema.js';

describe('Product Zod Schemas', () => {
  describe('createProductSchema', () => {
    it('parses a valid payload, uppercases SKU, and applies defaults', () => {
      const result = createProductSchema.safeParse({
        body: {
          sku: '  lap-001  ',
          name: '  MacBook Pro 14  ',
          price: '1999.99',
        },
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.body).toEqual({
          sku: 'LAP-001',
          name: 'MacBook Pro 14',
          description: '',
          category: 'General',
          price: 1999.99,
          stock: 0,
        });
      }
    });

    it('accepts an empty string for image_url', () => {
      const result = createProductSchema.safeParse({
        body: {
          sku: 'SKU-10',
          name: 'Wireless Mouse',
          price: 49.5,
          stock: 10,
          image_url: '',
        },
      });

      expect(result.success).toBe(true);
    });

    it('rejects missing required fields, negative price/stock, and invalid image_url', () => {
      const result = createProductSchema.safeParse({
        body: {
          sku: 'A',
          name: 'X',
          price: -10,
          stock: -1,
          image_url: 'not-a-url',
        },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const fields = result.error.issues.map((issue) => issue.path.join('.'));
        expect(fields).toContain('body.sku');
        expect(fields).toContain('body.name');
        expect(fields).toContain('body.price');
        expect(fields).toContain('body.stock');
        expect(fields).toContain('body.image_url');
      }
    });
  });

  describe('getProductsQuerySchema', () => {
    it('applies default pagination and sorting when query is empty', () => {
      const result = getProductsQuerySchema.safeParse({ query: {} });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.query).toEqual({
          search: '',
          category: '',
          stockStatus: 'all',
          sortBy: 'created_at',
          order: 'DESC',
          page: 1,
          limit: 12,
        });
      }
    });

    it('coerces numeric query params and uppercases order', () => {
      const result = getProductsQuerySchema.safeParse({
        query: {
          search: 'laptop',
          stockStatus: 'low_stock',
          sortBy: 'price',
          order: 'asc',
          page: '2',
          limit: '24',
        },
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.query.order).toBe('ASC');
        expect(result.data.query.page).toBe(2);
        expect(result.data.query.limit).toBe(24);
      }
    });

    it('rejects invalid stockStatus and out-of-range limit', () => {
      const result = getProductsQuerySchema.safeParse({
        query: {
          stockStatus: 'invalid_status',
          limit: '500',
        },
      });

      expect(result.success).toBe(false);
    });
  });

  describe('productIdParamSchema', () => {
    it('accepts a positive integer ID string', () => {
      const result = productIdParamSchema.safeParse({ params: { id: '42' } });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(42);
      }
    });

    it('rejects zero, negative, and non-numeric IDs', () => {
      expect(productIdParamSchema.safeParse({ params: { id: '0' } }).success).toBe(false);
      expect(productIdParamSchema.safeParse({ params: { id: '-5' } }).success).toBe(false);
      expect(productIdParamSchema.safeParse({ params: { id: 'abc' } }).success).toBe(false);
    });
  });

  describe('updateProductSchema', () => {
    it('parses partial update fields with valid ID', () => {
      const result = updateProductSchema.safeParse({
        params: { id: '7' },
        body: {
          price: '299.5',
          stock: 15,
          image_url: 'https://example.com/product.png',
        },
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(7);
        expect(result.data.body.price).toBe(299.5);
        expect(result.data.body.stock).toBe(15);
      }
    });

    it('rejects empty update body', () => {
      const result = updateProductSchema.safeParse({
        params: { id: '7' },
        body: {},
      });

      expect(result.success).toBe(false);
    });

    it('rejects non-http(s) image_url protocols and overflowing price/stock', () => {
      expect(
        createProductSchema.safeParse({
          body: {
            sku: 'XSS-01',
            name: 'Unsafe Image',
            price: 10,
            image_url: 'javascript:alert(1)',
          },
        }).success
      ).toBe(false);

      expect(
        createProductSchema.safeParse({
          body: {
            sku: 'BIG-01',
            name: 'Overflow Product',
            price: 999999999999,
            stock: 3000000000,
          },
        }).success
      ).toBe(false);
    });
  });
});
