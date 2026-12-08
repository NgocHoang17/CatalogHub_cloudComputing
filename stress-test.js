import http from 'k6/http';
import { check, group, sleep } from 'k6';

const BASE_URL =
  __ENV.BASE_URL || 'https://catalog-cloud-computing-production.up.railway.app';

const SEARCH_KEYWORDS = ['Cloud', 'Laptop', 'Gateway', 'Storage', 'Switch'];

export const options = {
  stages: [
    { duration: '30s', target: 20 }, // Ramp-up to 20 concurrent users
    { duration: '1m', target: 50 },  // Hold 50 concurrent users
    { duration: '30s', target: 0 },  // Ramp-down to 0
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests under 500ms
    http_req_failed: ['rate<0.01'],   // Less than 1% failure rate
  },
};

export default function () {
  group('Healthcheck', () => {
    const res = http.get(`${BASE_URL}/api/health`);
    check(res, {
      'health status is 200': (r) => r.status === 200,
      'db is CONNECTED': (r) => r.json('database.status') === 'CONNECTED',
    });
  });

  group('List Products (Paginated)', () => {
    const res = http.get(`${BASE_URL}/api/products?page=1&limit=12`);
    check(res, {
      'list status is 200': (r) => r.status === 200,
      'list returns success true': (r) => r.json('success') === true,
    });
  });

  group('Search Products', () => {
    const keyword =
      SEARCH_KEYWORDS[Math.floor(Math.random() * SEARCH_KEYWORDS.length)];
    const res = http.get(
      `${BASE_URL}/api/products?search=${encodeURIComponent(keyword)}&sortBy=price&order=ASC`
    );
    check(res, {
      'search status is 200': (r) => r.status === 200,
      'search returns success true': (r) => r.json('success') === true,
    });
  });

  group('Categories & Inventory Stats', () => {
    const responses = http.batch([
      ['GET', `${BASE_URL}/api/products/categories`],
      ['GET', `${BASE_URL}/api/products/stats`],
    ]);
    check(responses[0], {
      'categories status is 200': (r) => r.status === 200,
    });
    check(responses[1], {
      'stats status is 200': (r) => r.status === 200,
    });
  });

  sleep(0.5);
}
