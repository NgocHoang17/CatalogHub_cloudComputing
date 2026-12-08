import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockProductRepository = vi.hoisted(() => ({
  findProducts: vi.fn(),
  countProducts: vi.fn(),
  findBySku: vi.fn(),
  findById: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
  findDistinctCategories: vi.fn(),
  getInventoryStats: vi.fn(),
}));

const mockDb = vi.hoisted(() => ({
  raw: vi.fn(),
}));

vi.mock('../src/repositories/product.repository.js', () => ({
  productRepository: mockProductRepository,
}));

vi.mock('../src/config/database.js', () => ({
  db: mockDb,
}));

import { ProductService } from '../src/services/product.service.js';
import { AppError } from '../src/middlewares/error.middleware.js';
import type { Product } from '../src/types/index.js';

const sampleProduct: Product = {
  id: 1,
  sku: 'LAP-001',
  name: 'MacBook Pro 14',
  description: 'Apple M3 Pro',
  category: 'Laptops',
  price: 1999,
  stock: 8,
  image_url: 'https://example.com/mbp.png',
  created_at: new Date('2026-01-01T00:00:00Z'),
  updated_at: new Date('2026-01-01T00:00:00Z'),
};

describe('ProductService', () => {
  const service = new ProductService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calculates pagination metadata and offset in getProducts()', async () => {
    mockProductRepository.findProducts.mockResolvedValue([sampleProduct]);
    mockProductRepository.countProducts.mockResolvedValue(25);

    const result = await service.getProducts({
      search: 'mac',
      category: 'Laptops',
      stockStatus: 'in_stock',
      sortBy: 'price',
      order: 'ASC',
      page: 2,
      limit: 10,
    });

    expect(mockProductRepository.findProducts).toHaveBeenCalledWith({
      search: 'mac',
      category: 'Laptops',
      stockStatus: 'in_stock',
      sortBy: 'price',
      order: 'ASC',
      offset: 10,
      limit: 10,
    });
    expect(result.items).toEqual([sampleProduct]);
    expect(result.pagination).toEqual({
      total: 25,
      page: 2,
      limit: 10,
      totalPages: 3,
    });
  });

  it('returns totalPages = 1 when total products is 0', async () => {
    mockProductRepository.findProducts.mockResolvedValue([]);
    mockProductRepository.countProducts.mockResolvedValue(0);

    const result = await service.getProducts({
      search: '',
      category: '',
      stockStatus: 'all',
      sortBy: 'created_at',
      order: 'DESC',
      page: 1,
      limit: 12,
    });

    expect(result.pagination.totalPages).toBe(1);
  });

  it('throws 409 AppError when adding a product with a duplicate SKU', async () => {
    mockProductRepository.findBySku.mockResolvedValue(sampleProduct);

    await expect(
      service.addProduct({
        sku: 'LAP-001',
        name: 'Duplicate Laptop',
        price: 1500,
      })
    ).rejects.toMatchObject({
      statusCode: 409,
    });

    expect(mockProductRepository.createProduct).not.toHaveBeenCalled();
  });

  it('creates a new product when SKU is unique', async () => {
    mockProductRepository.findBySku.mockResolvedValue(undefined);
    mockProductRepository.createProduct.mockResolvedValue(sampleProduct);

    const created = await service.addProduct({
      sku: 'LAP-001',
      name: 'MacBook Pro 14',
      price: 1999,
    });

    expect(created).toEqual(sampleProduct);
    expect(mockProductRepository.createProduct).toHaveBeenCalledTimes(1);
  });

  it('throws 404 AppError when product ID is not found in get/update/delete', async () => {
    mockProductRepository.findById.mockResolvedValue(undefined);

    await expect(service.getProductById(999)).rejects.toBeInstanceOf(AppError);
    await expect(service.getProductById(999)).rejects.toMatchObject({ statusCode: 404 });

    await expect(service.updateProduct(999, { price: 100 })).rejects.toMatchObject({ statusCode: 404 });
    await expect(service.deleteProduct(999)).rejects.toMatchObject({ statusCode: 404 });
  });

  it('updates and deletes an existing product', async () => {
    const updatedProduct = { ...sampleProduct, price: 1799 };
    mockProductRepository.findById.mockResolvedValue(sampleProduct);
    mockProductRepository.updateProduct.mockResolvedValue(updatedProduct);
    mockProductRepository.deleteProduct.mockResolvedValue(true);

    const updated = await service.updateProduct(1, { price: 1799 });
    expect(updated.price).toBe(1799);

    await service.deleteProduct(1);
    expect(mockProductRepository.deleteProduct).toHaveBeenCalledWith(1);
  });

  it('returns categories, stats, and health metrics', async () => {
    mockProductRepository.findDistinctCategories.mockResolvedValue(['Laptops', 'Audio']);
    mockProductRepository.getInventoryStats.mockResolvedValue({
      totalProducts: 27,
      totalStockValue: 50000,
      inStockCount: 20,
      lowStockCount: 5,
      outOfStockCount: 2,
      categoryCount: 4,
    });
    mockDb.raw.mockResolvedValue([[{ ping: 2, total: 27 }]]);

    expect(await service.getCategories()).toEqual(['Laptops', 'Audio']);
    expect((await service.getStats()).totalProducts).toBe(27);

    const health = await service.getHealthMetrics();
    expect(health.status).toBe('UP');
    expect(health.database.status).toBe('CONNECTED');
    expect(health.database.totalProducts).toBe(27);
  });
});
