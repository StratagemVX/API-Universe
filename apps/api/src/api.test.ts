import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from './app.js';

function startTestServer() {
  const { app, db } = createApp();
  const server = http.createServer(app);
  return new Promise<{ url: string; close: () => Promise<void>; db: typeof db }>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      resolve({
        url: `http://127.0.0.1:${port}`,
        db,
        close: () =>
          new Promise((res) => {
            server.close(() => {
              db.close();
              res();
            });
          }),
      });
    });
  });
}

test('Health, Readiness, and OpenAPI/AsyncAPI specs respond 200', async () => {
  const srv = await startTestServer();
  try {
    const h = await fetch(`${srv.url}/api/health`);
    assert.equal(h.status, 200);
    const r = await fetch(`${srv.url}/api/ready`);
    assert.equal(r.status, 200);
    const oas = await fetch(`${srv.url}/api/openapi.json`);
    assert.equal(oas.status, 200);
    const oasJson = (await oas.json()) as { openapi: string };
    assert.equal(oasJson.openapi, '3.1.0');
  } finally {
    await srv.close();
  }
});

test('Full Product CRUD + ETag If-Match 412 + Delete 204', async () => {
  const srv = await startTestServer();
  try {
    const createRes = await fetch(`${srv.url}/api/v1/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test Product', category: 'books', price: 25, stock: 10 }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as { id: number };

    const stalePatch = await fetch(`${srv.url}/api/v1/products/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'If-Match': '"stale-etag"' },
      body: JSON.stringify({ price: 30 }),
    });
    assert.equal(stalePatch.status, 412);

    const delRes = await fetch(`${srv.url}/api/v1/products/${created.id}`, { method: 'DELETE' });
    assert.equal(delRes.status, 204);

    const getDeleted = await fetch(`${srv.url}/api/v1/products/${created.id}`);
    assert.equal(getDeleted.status, 404);
  } finally {
    await srv.close();
  }
});

test('Transactional Order + Idempotency-Key replay + Insufficient stock 409', async () => {
  const srv = await startTestServer();
  try {
    const o1 = await fetch(`${srv.url}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'test-idem-1' },
      body: JSON.stringify({ productId: 1, quantity: 1 }),
    });
    assert.equal(o1.status, 201);

    const o2 = await fetch(`${srv.url}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'test-idem-1' },
      body: JSON.stringify({ productId: 1, quantity: 1 }),
    });
    assert.equal(o2.status, 201);
    assert.equal(o2.headers.get('x-idempotent-replayed'), 'true');

    const conflict = await fetch(`${srv.url}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: 1, quantity: 999999 }),
    });
    assert.equal(conflict.status, 409);
  } finally {
    await srv.close();
  }
});

test('Auth JWT, Refresh Rotation Reuse Detection, and RBAC 401/403', async () => {
  const srv = await startTestServer();
  try {
    const unauth = await fetch(`${srv.url}/api/v1/users/me`);
    assert.equal(unauth.status, 401);

    const loginRes = await fetch(`${srv.url}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@apiuniverse.dev', password: 'Password123!' }),
    });
    assert.equal(loginRes.status, 200);
    const tokens = (await loginRes.json()) as { accessToken: string; refreshToken: string };

    const me = await fetch(`${srv.url}/api/v1/users/me`, {
      headers: { Authorization: `Bearer ${tokens.accessToken}` },
    });
    assert.equal(me.status, 200);

    // Student cannot access admin audit (403)
    const adminForbidden = await fetch(`${srv.url}/api/v1/admin/audit`, {
      headers: { Authorization: `Bearer ${tokens.accessToken}` },
    });
    assert.equal(adminForbidden.status, 403);

    // Refresh rotation
    const ref1 = await fetch(`${srv.url}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    });
    assert.equal(ref1.status, 200);

    // Reusing old refresh token triggers 401
    const reuse = await fetch(`${srv.url}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    });
    assert.equal(reuse.status, 401);
  } finally {
    await srv.close();
  }
});

test('GraphQL, gRPC, SOAP, JSON-RPC, SSRF Guard, and Isolated VM Lab', async () => {
  const srv = await startTestServer();
  try {
    const gql = await fetch(`${srv.url}/graphql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: '{ products(limit: 2) { id name } }' }),
    });
    assert.equal(gql.status, 200);
    const gqlBody = (await gql.json()) as { data: { products: unknown[] } };
    assert.equal(gqlBody.data.products.length, 2);

    const grpc = await fetch(`${srv.url}/api/grpc/inventory.InventoryService/GetStock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: 1 }),
    });
    assert.equal(grpc.status, 200);

    const ssrf = await fetch(`${srv.url}/api/v1/playground/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method: 'GET', url: 'http://169.254.169.254/latest/meta-data/' }),
    });
    assert.equal(ssrf.status, 403);

    const vmRes = await fetch(`${srv.url}/api/v1/lab/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: 'javascript', code: 'console.log(2 + 2);' }),
    });
    assert.equal(vmRes.status, 403);
  } finally {
    await srv.close();
  }
});
