# 📦 CatalogHub: Cloud Computing Course Project

[![CI Pipeline](https://github.com/NgocHoang17/CatalogHub_cloudComputing/actions/workflows/ci.yml/badge.svg)](https://github.com/NgocHoang17/CatalogHub_cloudComputing/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-v20-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)
![Knex.js](https://img.shields.io/badge/Knex.js-Migrations-E15433?logo=knex&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.x-38B2AC?logo=tailwind-css&logoColor=white)
![Cloudflare Pages](https://img.shields.io/badge/Cloudflare_Pages-Edge_CDN-F38020?logo=cloudflare&logoColor=white)
![Railway](https://img.shields.io/badge/Railway.app-PaaS-0B0D0E?logo=railway&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white)

> **Course Topic:** Building and deploying a NodeJS + MySQL application on Railway.app featuring product addition and search capabilities. Include detailed documentation on the deployment process and MySQL connection setup.

### 🌐 Live Production Deployments
* **Production Frontend:** [https://catalog.nhuhuy.id.vn](https://catalog.nhuhuy.id.vn) *(Cloudflare Pages + Custom Domain + Edge CDN)*
* **Production API:** [https://catalog-cloud-computing-production.up.railway.app](https://catalog-cloud-computing-production.up.railway.app) *(Railway.app Container)*
* **Health Check Endpoint:** [https://catalog-cloud-computing-production.up.railway.app/api/health](https://catalog-cloud-computing-production.up.railway.app/api/health) *(Real-time MySQL connection & status)*

---

## 🏛️ System & Cloud Architecture

```mermaid
flowchart TD
    User["🌐 End User (Browser)"]

    subgraph Cloudflare["☁️ Cloudflare Global Edge Network"]
        CF_CDN["⚡ Cloudflare Pages (Global CDN)<br/>catalog.nhuhuy.id.vn"]
        StaticAssets["React 18 SPA (Vite + Tailwind CSS)<br/>Multi-region Edge Distribution"]
    end

    subgraph Railway["🚂 Railway.app Cloud Platform"]
        NodeBE["🚀 NodeJS Express Service<br/>Layered Architecture<br/>Port: 5000"]
        MySQLDB[("🗄️ MySQL 8.0 Database<br/>mysql.railway.internal:3306<br/>Managed by Knex Migrations")]
    end

    User -->|"HTTPS: 443"| CF_CDN
    CF_CDN --> StaticAssets
    User -->|"REST API: 443"| NodeBE
    NodeBE -->|"Private Network WireGuard Mesh"| MySQLDB
```

---

## 📚 Official Project Deliverables
1. **[System Architecture & Security Model (ARCHITECTURE.md)](./docs/ARCHITECTURE.md)**: Layered architecture, Cloud service models (NIST), cost optimization ($0 breakdown), Knex vs Flyway migration analysis, network isolation, and CI/CD pipelines.
2. **[Railway & MySQL Private Network Setup (RAILWAY_MYSQL_SETUP.md)](./docs/RAILWAY_MYSQL_SETUP.md)**: Step-by-step guide to provisioning managed MySQL, private DNS (`railway.internal`), environment variable references, automated Knex migration lifecycle, and troubleshooting common cloud errors.
3. **[Cloudflare Pages Deployment Guide (CLOUDFLARE_PAGES_DEPLOY.md)](./docs/CLOUDFLARE_PAGES_DEPLOY.md)**: Edge CDN deployment, Vite build settings, SPA routing redirects, and backend endpoint mapping.
4. **[Test & API Verification Guide (TEST_AND_API_GUIDE.md)](./docs/TEST_AND_API_GUIDE.md)**: Ready-to-run `cURL` test cases covering product creation, duplicate SKU rejection (409), Zod validation (400), keyword search, filtering, and database latency telemetry.

---

## 🏗️ Production Tech Stack

| Component | Technology | Rationale & Enterprise Standard |
| :--- | :--- | :--- |
| **Backend Runtime** | **Node.js 20 LTS** | Modern asynchronous runtime with ES Modules support |
| **Web Framework** | **Express 4.x** | Industry standard microservice framework |
| **Database Migrations** | **Knex.js** | **The Flyway equivalent in Node.js**: tracks schema versions in `knex_migrations`, supports bidirectional migrations (`up`/`down`), rollbacks, and seeds |
| **Schema Validation** | **Zod** | Type-safe, strict runtime input validation for bodies and queries |
| **Database Client** | **mysql2** | High-performance MySQL driver with connection pooling |
| **Frontend Framework** | **React 18 + Vite** | Component-based modern UI, lightning fast HMR and bundle compilation |
| **Styling** | **Tailwind CSS** | Utility-first, responsive, zero-runtime CSS overhead |
| **Image Storage** | **Cloudinary + Multer** | Secure multipart image uploads (max 5MB) with CDN delivery |
| **Automated Testing** | **Vitest + Supertest** | Fast in-memory unit & API integration tests (zero live DB dependency) |
| **Containerization** | **Docker & Docker Compose** | Multi-stage unprivileged builds for both Backend and Frontend |
| **CI/CD** | **GitHub Actions** | Automated backend tests, TypeScript builds, and Docker packaging |

---

## 📂 Project Directory Structure

```text
CatalogHub_cloudComputing/
├── .github/
│   └── workflows/
│       └── ci.yml               # Automated CI (Vitest tests, TS/Vite builds, Docker test)
├── client/                      # Frontend Application (Deploy to Cloudflare Pages)
│   ├── public/
│   │   ├── _redirects           # Cloudflare Pages SPA rewrite rules
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/          # Modular React TypeScript components
│   │   │   ├── Navbar.tsx       # Header with live Cloud & DB status indicator
│   │   │   ├── StatsCards.tsx   # Inventory KPI summary cards
│   │   │   ├── SearchBar.tsx    # Real-time search with debounce & sorting
│   │   │   ├── CategoryFilter.tsx # Category pill selector
│   │   │   ├── StockFilter.tsx  # Stock status filter pills
│   │   │   ├── ProductTable.tsx # Table view with edit/delete actions
│   │   │   ├── ProductCard.tsx  # Grid card view with fallback images
│   │   │   ├── StockBadge.tsx   # Shared stock status badge component
│   │   │   ├── Pagination.tsx   # Page & limit controls
│   │   │   ├── ImageUpload.tsx  # Cloudinary upload & URL preview control
│   │   │   ├── AddProductModal.tsx    # Validated modal for product creation
│   │   │   ├── EditProductModal.tsx   # Validated modal for product updates
│   │   │   ├── DeleteConfirmModal.tsx # Confirmation dialog for deletion
│   │   │   └── Toast.tsx        # Notification alert system
│   │   ├── services/
│   │   │   └── api.ts           # Typed API client (local dev & production URL resolution)
│   │   ├── types/
│   │   │   └── product.ts       # Shared frontend TypeScript interfaces
│   │   ├── utils/
│   │   │   └── format.ts        # Shared currency formatting helper
│   │   ├── App.tsx              # Main React Application
│   │   ├── main.tsx             # React DOM root entry
│   │   └── index.css            # Tailwind CSS directives
│   ├── package.json             # React 18, TypeScript, Vite 5, Tailwind CSS, Lucide
│   ├── vite.config.ts           # Vite build & local proxy config
│   ├── tailwind.config.js       # Tailwind configuration
│   ├── Dockerfile               # Multi-stage Nginx Alpine container
│   ├── nginx.conf               # Nginx SPA & caching configuration
│   └── .dockerignore
├── server/                      # Backend API (Deploy to Railway.app)
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.ts           # Zod-validated environment configuration
│   │   │   ├── database.ts      # Knex database connection with auto-retry
│   │   │   └── cloudinary.ts    # Cloudinary SDK configuration
│   │   ├── database/
│   │   │   ├── migrations/      # Knex schema migrations (Flyway equivalent)
│   │   │   │   └── 20240101000000_create_products_table.js
│   │   │   └── seeds/           # Initial sample data seeds (27 products)
│   │   │       └── 01_seed_products.js
│   │   ├── controllers/         # HTTP request/response handlers
│   │   │   └── product.controller.ts
│   │   ├── services/            # Pure business logic (SKU uniqueness, metrics)
│   │   │   └── product.service.ts
│   │   ├── repositories/        # Knex database queries / Data Access Objects
│   │   │   └── product.repository.ts
│   │   ├── schemas/             # Zod validation schemas
│   │   │   └── product.schema.ts
│   │   ├── middlewares/         # Validation, Upload, Error, and Not Found middlewares
│   │   │   ├── validate.middleware.ts
│   │   │   ├── upload.middleware.ts
│   │   │   └── error.middleware.ts
│   │   ├── routes/              # Express API routers
│   │   │   ├── product.routes.ts
│   │   │   ├── upload.routes.ts
│   │   │   └── index.ts
│   │   ├── types/
│   │   │   └── index.ts         # Backend TypeScript domain interfaces
│   │   ├── app.ts               # Express application configuration
│   │   └── server.ts            # Bootstrap entrypoint (runs Knex migrations & seeds on boot)
│   ├── tests/                   # Vitest + Supertest automated test suite
│   │   ├── product.schema.test.ts
│   │   ├── product.service.test.ts
│   │   ├── error.middleware.test.ts
│   │   └── app.api.test.ts
│   ├── vitest.config.ts         # Vitest test runner configuration
│   ├── knexfile.js              # Knex migration and environment settings
│   ├── package.json             # Express, TypeScript, Knex, mysql2, Zod, Helmet, Vitest
│   ├── Dockerfile               # Multi-stage unprivileged Node.js Alpine container
│   ├── railway.json             # Railway deployment configuration
│   └── .dockerignore
├── docs/                        # Complete course deliverables
│   ├── ARCHITECTURE.md          # Cloud architecture, design patterns, security, cost analysis
│   ├── RAILWAY_MYSQL_SETUP.md   # Step-by-step Railway + MySQL private network guide & troubleshooting
│   ├── CLOUDFLARE_PAGES_DEPLOY.md # Step-by-step Cloudflare Pages guide
│   └── TEST_AND_API_GUIDE.md    # Automated tests, cURL scenarios & API verification
├── docker-compose.yml           # Complete local fullstack orchestration
├── .gitignore                   # Monorepo gitignore
└── README.md                    # Project documentation
```

---

## 💻 Local Development Quickstart

### Option 1: Docker Compose (1 Command Fullstack)
```bash
docker compose up --build
```
* **Frontend:** [http://localhost:8080](http://localhost:8080)
* **Backend API:** [http://localhost:5000](http://localhost:5000)
* **MySQL:** `localhost:3306`

---

### Option 2: Running via Local Node.js

1. **Start Backend (Auto-runs Knex migrations on boot):**
   ```bash
   cd server
   npm install
   npm run dev
   ```

2. **Start Frontend (Vite React HMR):**
   ```bash
   cd client
   npm install
   npm run dev
   ```

3. **Manual Database Migration Commands (Knex):**
   ```bash
   cd server
   npm run migrate      # Run pending migrations (knex migrate:latest)
   npm run seed         # Populate seed data (knex seed:run)
   ```

4. **Run Automated Backend Tests (No live MySQL required):**
   ```bash
   cd server
   npm test             # Run Vitest + Supertest suite (32 tests)
   ```

---

## 📡 REST API Reference

| Method | Endpoint | Description | Validation |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | System health, DB latency, and cloud provider telemetry | None |
| `GET` | `/api/products` | Search products with `?search=...&category=...&stockStatus=...&sortBy=...&order=...&page=...&limit=...` | Zod Query Schema |
| `POST` | `/api/products` | Add a new product (checks SKU uniqueness) | Zod Body Schema |
| `GET` | `/api/products/:id` | Retrieve a single product by numeric ID | Zod Param Schema |
| `PUT` | `/api/products/:id` | Update an existing product (rejects empty `{}` body) | Zod Param + Body Schema |
| `DELETE` | `/api/products/:id` | Permanently delete a product by numeric ID | Zod Param Schema |
| `GET` | `/api/products/categories` | Retrieve unique list of categories | None |
| `GET` | `/api/products/stats` | Retrieve inventory KPI statistics (total products, value, low/out of stock) | None |
| `POST` | `/api/upload` | Upload a product image (`multipart/form-data`, field `image`, max 5MB) to Cloudinary | Multer File Filter & Limit |

