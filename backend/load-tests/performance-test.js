import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const errorRate = new Rate('errors');

export const options = {
  stages: [
    { duration: '30s', target: 20 },
    { duration: '1m', target: 50 },
    { duration: '30s', target: 100 },
    { duration: '1m', target: 50 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    errors: ['rate<0.1'],
  },
};

const BASE_URL = 'http://localhost:3000';
const PRODUCT_IDS = [1, 2, 3, 4, 5, 6];

export default function () {
  let res = http.get(`${BASE_URL}/api/products?limit=10`);
  check(res, {
    'products status 200': (r) => r.status === 200,
  }) || errorRate.add(1);
  sleep(1);

  res = http.get(`${BASE_URL}/api/products/search?category=1&limit=5`);
  check(res, { 'search status 200': (r) => r.status === 200 }) || errorRate.add(1);
  sleep(1);

  const productId = PRODUCT_IDS[Math.floor(Math.random() * PRODUCT_IDS.length)];
  res = http.get(`${BASE_URL}/api/products/${productId}`);
  check(res, { 'product detail 200': (r) => r.status === 200 }) || errorRate.add(1);
  sleep(1);
}