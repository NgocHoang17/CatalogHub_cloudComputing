# 🧪 CatalogHub - Test & API Verification Guide

This guide provides exhaustive test scenarios, API specifications, and ready-to-run `cURL` commands for evaluating the two core features required by the project: **Product Addition** and **Product Search**.

---

## 📑 Core Capabilities Matrix

| Requirement | Endpoint | Method | Key Test Criteria |
| :--- | :--- | :--- | :--- |
| **Search Products** | `/api/products` | `GET` | Keyword search across SKU/name/description (wildcard-safe), category/stock filtering, sorting, pagination |
| **Add Product** | `/api/products` | `POST` | Zod schema validation, duplicate SKU prevention (`409 Conflict`), database persistence |
| **Get / Update / Delete Product** | `/api/products/:id` | `GET`, `PUT`, `DELETE` | Positive integer ID validation, non-empty update body check, `404 Not Found` handling |
| **Inventory Stats** | `/api/products/stats` | `GET` | Real-time aggregate counts (total products, stock value, low stock, out of stock) |
| **Image Upload** | `/api/upload` | `POST` | Multipart upload (`image`), 5MB limit (`413 Payload Too Large`), Cloudinary URL response |
| **Health & Latency** | `/api/health` | `GET` | Live MySQL connection check, query latency measurement (ms), uptime, platform identification |

---

## 🤖 Automated Backend Test Suite (Vitest + Supertest)

CatalogHub includes a fast, self-contained automated test suite in `server/tests/` that runs in ~1–2 seconds with mocked repository/database layers (no live MySQL or Railway instance required) and executes automatically in GitHub Actions CI on every push/PR to `develop`.

```bash
cd server
npm test
```

**Test coverage includes:**
- `tests/product.schema.test.ts` — Zod validation, SKU normalization, `http(s)` image URL enforcement, MySQL `DECIMAL(12,2)` / `INT` bounds, and empty `PUT` rejection.
- `tests/product.service.test.ts` — Pagination calculation, duplicate SKU `409` conflict, `404` checks, categories, stats, and health metrics.
- `tests/error.middleware.test.ts` — `MulterError` (`413`/`400`), MySQL `ER_DUP_ENTRY` (`409`), production `500` error masking, and SQL `LIKE` wildcard escaping.
- `tests/app.api.test.ts` — Express HTTP routing, `404` handler, validation `400`, creation `201`, `503 DEGRADED` health response, CORS allowlist enforcement, and exponential backoff calculation (34 tests total).

---

## 🚀 Ready-to-Run Test Scenarios (cURL)

> 💡 **Note:** Replace `https://your-backend.up.railway.app` with your actual Railway public domain, or use `http://localhost:5000` when testing locally.

### Scenario 1: Healthcheck & Database Telemetry
Verifies that the backend can communicate with MySQL over Railway's private network mesh (`railway.internal`).

```bash
curl -X GET "https://your-backend.up.railway.app/api/health" \
  -H "Accept: application/json"
```

**Expected Response (HTTP 200 OK):**
```json
{
  "status": "UP",
  "uptimeSeconds": 142,
  "database": {
    "status": "CONNECTED",
    "latencyMs": 2,
    "totalProducts": 27
  },
  "cloudPlatform": "Railway.app"
}
```

---

### Scenario 2: Search Products by Keyword (Core Feature)
Searches across product `name`, `sku`, and `description`.

```bash
curl -X GET "https://your-backend.up.railway.app/api/products?search=MacBook" \
  -H "Accept: application/json"
```

**Expected Response (HTTP 200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "sku": "LAP-MBP-16",
      "name": "MacBook Pro 16\" M3 Max",
      "description": "Apple M3 Max chip with 14-core CPU, 30-core GPU, 36GB Unified Memory, and 1TB ultra-fast SSD storage.",
      "category": "Computers",
      "price": "3499.00",
      "stock": 12,
      "image_url": "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop&q=60",
      "created_at": "2026-11-07T13:00:00.000Z",
      "updated_at": "2026-11-07T13:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 12,
    "totalPages": 1
  }
}
```

---

### Scenario 3: Filter by Category & Sort by Price Ascending
Tests multi-parameter filtering and SQL ordering.

```bash
curl -X GET "https://your-backend.up.railway.app/api/products?category=Hardware&sortBy=price&order=ASC" \
  -H "Accept: application/json"
```

---

### Scenario 4: Add a New Product (Core Feature - Success Case)
Creates a new record in MySQL and immediately returns the created entity with database ID.

```bash
curl -X POST "https://your-backend.up.railway.app/api/products" \
  -H "Content-Type: application/json" \
  -d '{
    "sku": "EDGE-PRO-900",
    "name": "Cloud Edge Cluster Accelerator",
    "category": "Hardware",
    "price": 899.00,
    "stock": 25,
    "description": "Hardware evaluation node deployed during final project review."
  }'
```

**Expected Response (HTTP 201 Created):**
```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {
    "id": 7,
    "sku": "EDGE-PRO-900",
    "name": "Cloud Edge Cluster Accelerator",
    "category": "Hardware",
    "price": "899.00",
    "stock": 25,
    "description": "Hardware evaluation node deployed during final project review.",
    "created_at": "2026-11-07T13:10:00.000Z"
  }
}
```

---

### Scenario 5: Duplicate SKU Conflict (Negative Test Case)
Attempts to add a product with an SKU that already exists in the database.

```bash
curl -X POST "https://your-backend.up.railway.app/api/products" \
  -H "Content-Type: application/json" \
  -d '{
    "sku": "EDGE-PRO-900",
    "name": "Duplicate Item",
    "price": 100.00
  }'
```

**Expected Response (HTTP 409 Conflict):**
```json
{
  "success": false,
  "message": "A product with SKU 'EDGE-PRO-900' already exists."
}
```

---

### Scenario 6: Input Validation Failure (Negative Test Case)
Tests Zod schema validation against negative pricing.

```bash
curl -X POST "https://your-backend.up.railway.app/api/products" \
  -H "Content-Type: application/json" \
  -d '{
    "sku": "INVALID-PRICE",
    "name": "Invalid Product",
    "price": -50.00
  }'
```

**Expected Response (HTTP 400 Bad Request):**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "price",
      "message": "Price must be a positive number"
    }
  ]
}
```

---

### Scenario 7: Get Single Product by ID
```bash
curl -X GET "https://your-backend.up.railway.app/api/products/1" \
  -H "Accept: application/json"
```

---

### Scenario 8: Update an Existing Product
Updates selected fields (empty `{}` body is rejected with `400 Bad Request`; sending `"image_url": ""` clears the image).

```bash
curl -X PUT "https://your-backend.up.railway.app/api/products/1" \
  -H "Content-Type: application/json" \
  -d '{
    "price": 799.00,
    "stock": 18
  }'
```

---

### Scenario 9: Delete a Product by ID
```bash
curl -X DELETE "https://your-backend.up.railway.app/api/products/1" \
  -H "Accept: application/json"
```

---

### Scenario 10: Retrieve Inventory Statistics
```bash
curl -X GET "https://your-backend.up.railway.app/api/products/stats" \
  -H "Accept: application/json"
```

---

### Scenario 11: Upload Product Image (Cloudinary)
Uploads an image file (`<= 5MB`). Files exceeding 5MB return `413 Payload Too Large`.

```bash
curl -X POST "https://your-backend.up.railway.app/api/upload" \
  -F "image=@/path/to/product.jpg"
```

