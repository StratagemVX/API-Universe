import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import {
  generateUuid,
  getStore,
  nextId,
  recordMetric,
  resetStore,
  signDemoJwt,
  signWebhook,
  verifyDemoJwt,
  verifyWebhook,
  type SandboxOrder,
} from '@/lib/serverless-sandbox';

function problem(status: number, title: string, detail: string, instance: string, extra?: Record<string, unknown>) {
  return NextResponse.json(
    { type: `https://apiuniverse.dev/errors/${status}`, title, status, detail, instance, ...extra },
    { status, headers: { 'Content-Type': 'application/problem+json', 'X-Request-Id': generateUuid() } }
  );
}

function jsonOk(data: unknown, status = 200, extraHeaders?: Record<string, string>) {
  return NextResponse.json(data, {
    status,
    headers: {
      'X-Request-Id': generateUuid(),
      'X-Content-Type-Options': 'nosniff',
      'X-RateLimit-Limit': '120',
      'X-RateLimit-Remaining': '118',
      ...(extraHeaders ?? {}),
    },
  });
}

async function handleApi(req: NextRequest, context: { params: Promise<{ slug: string[] }> }) {
  const start = performance.now();
  const { slug } = await context.params;
  const path = '/' + slug.join('/');
  const method = req.method.toUpperCase();
  const store = getStore();
  const url = req.nextUrl;

  const finalize = (res: NextResponse) => {
    recordMetric(performance.now() - start, res.status);
    return res;
  };

  if (method === 'OPTIONS') {
    return finalize(
      new NextResponse(null, {
        status: 204,
        headers: {
          Allow: 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS',
          'Access-Control-Allow-Methods': 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS',
          'X-Request-Id': generateUuid(),
        },
      })
    );
  }

  let bodyObj: Record<string, unknown> | null = null;
  let rawText = '';
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    rawText = await req.text();
    const ct = (req.headers.get('content-type') ?? '').toLowerCase();
    if (ct && !ct.includes('json') && !ct.includes('xml') && !ct.includes('text/plain')) {
      return finalize(problem(415, 'Unsupported Media Type', 'Content-Type must be application/json.', `/api${path}`));
    }
    if (ct.includes('text/plain') && path === '/v1/products') {
      return finalize(problem(415, 'Unsupported Media Type', 'Content-Type must be application/json.', `/api${path}`));
    }
    if (rawText && !ct.includes('xml')) {
      try {
        bodyObj = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        return finalize(problem(400, 'Malformed JSON', 'Request body is not valid JSON.', `/api${path}`));
      }
    }
  }

  // Health & Readiness
  if (path === '/health') {
    return finalize(
      jsonOk({
        status: 'healthy',
        service: 'api-universe-backend',
        version: '1.0.0',
        environment: process.env.NODE_ENV ?? 'production',
        uptimeSeconds: Math.floor((Date.now() - store.startedAt) / 1000),
      })
    );
  }
  if (path === '/ready') {
    return finalize(jsonOk({ status: 'ready', database: 'connected' }));
  }

  if (path === '/openapi.json') {
    const origin = url.origin;
    return finalize(
      jsonOk({
        openapi: '3.1.0',
        info: { title: 'API Universe Educational Backend', version: '1.0.0' },
        servers: [{ url: origin, description: 'Same-Origin Production Sandbox' }],
        components: {
          securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
          schemas: {
            Product: {
              type: 'object',
              required: ['id', 'name', 'category', 'price', 'stock'],
              properties: { id: { type: 'integer' }, name: { type: 'string' }, category: { type: 'string' }, price: { type: 'number' }, stock: { type: 'integer' } },
            },
          },
        },
        paths: {
          '/api/health': { get: { summary: 'Liveness check' } },
          '/api/ready': { get: { summary: 'Readiness check' } },
          '/api/v1/products': { get: { summary: 'List products' }, post: { summary: 'Create product' } },
          '/api/v1/orders': { get: { summary: 'List orders' }, post: { summary: 'Create transactional order' } },
          '/api/v1/auth/login': { post: { summary: 'Login & obtain JWT' } },
          '/graphql': { post: { summary: 'GraphQL endpoint' } },
        },
      })
    );
  }

  if (path === '/asyncapi.json') {
    return finalize(
      jsonOk({
        asyncapi: '3.0.0',
        info: { title: 'API Universe Event Channels', version: '1.0.0' },
        channels: {
          'orders.events': { address: 'orders' },
          'chat.messages': { address: '/ws' },
        },
      })
    );
  }

  // Sandbox State & Reset
  if (path === '/v1/sandbox/state' && method === 'GET') {
    return finalize(
      jsonOk({
        database: 'Educational Sandbox Store',
        tables: {
          products: { count: store.products.length, rows: store.products.slice(0, 20) },
          orders: { count: store.orders.length, rows: store.orders.slice(0, 20) },
          students: { count: store.students.length, rows: store.students.slice(0, 20) },
          courses: { count: store.courses.length, rows: store.courses.slice(0, 20) },
          books: { count: store.books.length, rows: store.books.slice(0, 20) },
          messages: { count: store.messages.length, rows: store.messages.slice(0, 20) },
          notifications: { count: store.notifications.length, rows: store.notifications.slice(0, 20) },
          events: { count: store.events.length, rows: store.events.slice(0, 20) },
          jobs: { count: store.jobs.length, rows: store.jobs.slice(0, 20) },
          transactions: { count: store.transactions.length, rows: store.transactions.slice(0, 20) },
          webhook_deliveries: { count: store.webhook_deliveries.length, rows: store.webhook_deliveries.slice(0, 20) },
        },
      })
    );
  }
  if (path === '/v1/sandbox/reset' && method === 'POST') {
    resetStore();
    return finalize(jsonOk({ status: 'reset', message: 'Educational sandbox restored to initial seed state.' }));
  }

  // Deprecated v0
  if (path === '/v0/products-legacy' && method === 'GET') {
    return finalize(
      jsonOk(
        { data: store.products.map(({ id, name, price }) => ({ id, name, price })), warning: 'Deprecated v0 endpoint. Migrate to /api/v1/products.' },
        200,
        { Deprecation: 'true', Sunset: 'Wed, 31 Dec 2027 23:59:59 GMT' }
      )
    );
  }

  // Products
  if (path === '/v1/products/export/ndjson' && method === 'GET') {
    const lines = store.products.map((p) => JSON.stringify(p)).join('\n') + '\n';
    return finalize(new NextResponse(lines, { status: 200, headers: { 'Content-Type': 'application/x-ndjson' } }));
  }

  if (path === '/v1/products/bulk' && method === 'POST') {
    const items = bodyObj?.items;
    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return finalize(problem(400, 'Invalid Bulk Payload', 'items must be a non-empty array of at most 50 items.', `/api${path}`));
    }
    const results = items.map((item: Record<string, unknown>, index: number) => {
      if (!item || typeof item.name !== 'string' || !item.name.trim() || typeof item.price !== 'number' || item.price <= 0) {
        return { index, status: 400, error: 'Invalid product fields' };
      }
      const created = {
        id: nextId('products'),
        name: item.name.trim(),
        category: typeof item.category === 'string' ? item.category : 'general',
        price: item.price,
        stock: typeof item.stock === 'number' ? item.stock : 0,
        version: 1,
        created_at: new Date().toISOString(),
      };
      store.products.push(created);
      return { index, status: 201, id: created.id };
    });
    return finalize(jsonOk({ results }, 207));
  }

  if (path === '/v1/products' && (method === 'GET' || method === 'HEAD')) {
    const category = url.searchParams.get('category')?.trim() ?? '';
    const q = url.searchParams.get('q')?.trim().toLowerCase() ?? '';
    const sort = url.searchParams.get('sort') ?? 'id_asc';
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') ?? 20) || 20));
    const offset = Math.max(0, Number(url.searchParams.get('offset') ?? 0) || 0);
    const cursor = Number(url.searchParams.get('cursor') ?? 0) || 0;
    const fields = url.searchParams.get('fields')?.split(',').map((s) => s.trim()).filter(Boolean) ?? null;

    let list = [...store.products];
    if (category) list = list.filter((p) => p.category === category);
    if (q) list = list.filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
    if (cursor > 0) list = list.filter((p) => p.id > cursor);
    if (sort === 'price_asc') list.sort((a, b) => a.price - b.price);
    else if (sort === 'price_desc') list.sort((a, b) => b.price - a.price);
    else if (sort === 'name_asc') list.sort((a, b) => a.name.localeCompare(b.name));
    else list.sort((a, b) => a.id - b.id);

    const total = list.length;
    const sliced = list.slice(cursor > 0 ? 0 : offset, (cursor > 0 ? 0 : offset) + limit);
    const data = fields
      ? sliced.map((row) => {
          const obj: Record<string, unknown> = {};
          for (const f of fields) if (f in row) obj[f] = (row as unknown as Record<string, unknown>)[f];
          return obj;
        })
      : sliced;

    const payload = {
      data,
      meta: { total, limit, offset, nextCursor: sliced.length ? sliced[sliced.length - 1].id : null },
      _links: { self: { href: url.pathname + url.search }, create: { href: '/api/v1/products', method: 'POST' } },
    };

    const extra: Record<string, string> = {};
    if (url.searchParams.get('cached') === 'true') {
      const key = url.pathname + url.search;
      const hit = store.cache[key];
      if (hit && hit.expiresAt > Date.now()) {
        extra['X-Cache'] = 'HIT';
        extra['ETag'] = hit.etag;
        extra['Cache-Control'] = 'public, max-age=30';
      } else {
        const etag = `"${createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 12)}"`;
        store.cache[key] = { body: payload, etag, expiresAt: Date.now() + 30000 };
        extra['X-Cache'] = 'MISS';
        extra['ETag'] = etag;
        extra['Cache-Control'] = 'public, max-age=30';
      }
    }

    if (method === 'HEAD') return finalize(new NextResponse(null, { status: 200, headers: extra }));
    return finalize(jsonOk(payload, 200, extra));
  }

  if (path === '/v1/products' && method === 'POST') {
    const name = typeof bodyObj?.name === 'string' ? bodyObj.name.trim() : '';
    const category = typeof bodyObj?.category === 'string' ? bodyObj.category.trim() : '';
    const price = bodyObj?.price;
    const stock = bodyObj?.stock;
    if (!name || !category || typeof price !== 'number' || price <= 0 || typeof stock !== 'number' || !Number.isInteger(stock) || stock < 0) {
      return finalize(problem(400, 'Validation Failed', 'name, category, positive price, and non-negative integer stock are required.', `/api${path}`));
    }
    const created = { id: nextId('products'), name, category, price, stock, version: 1, created_at: new Date().toISOString() };
    store.products.push(created);
    store.cache = {};
    return finalize(jsonOk(created, 201, { Location: `/api/v1/products/${created.id}` }));
  }

  const prodIdMatch = path.match(/^\/v1\/products\/(\d+)$/);
  if (prodIdMatch) {
    const id = Number(prodIdMatch[1]);
    const idx = store.products.findIndex((p) => p.id === id);
    if (idx === -1) return finalize(problem(404, 'Product Not Found', `No product exists with id ${id}.`, `/api${path}`));
    const prod = store.products[idx];
    const etag = `"v${prod.version}-${prod.id}"`;

    if (method === 'GET' || method === 'HEAD') {
      if (req.headers.get('if-none-match') === etag) {
        return finalize(new NextResponse(null, { status: 304, headers: { ETag: etag } }));
      }
      const accept = (req.headers.get('accept') ?? '').toLowerCase();
      if (accept.includes('xml')) {
        return finalize(
          new NextResponse(`<product><id>${prod.id}</id><name>${prod.name}</name><price>${prod.price}</price><stock>${prod.stock}</stock></product>`, {
            status: 200,
            headers: { 'Content-Type': 'application/xml', ETag: etag },
          })
        );
      }
      return finalize(
        jsonOk(
          { ...prod, _links: { self: { href: `/api/v1/products/${id}` }, collection: { href: '/api/v1/products' } } },
          200,
          { ETag: etag, 'Cache-Control': 'public, max-age=60', Vary: 'Accept' }
        )
      );
    }

    if (method === 'PUT') {
      const name = typeof bodyObj?.name === 'string' ? bodyObj.name.trim() : '';
      const category = typeof bodyObj?.category === 'string' ? bodyObj.category.trim() : '';
      const price = bodyObj?.price;
      const stock = bodyObj?.stock;
      if (!name || !category || typeof price !== 'number' || price <= 0 || typeof stock !== 'number' || stock < 0) {
        return finalize(problem(400, 'Validation Failed', 'PUT requires complete product fields.', `/api${path}`));
      }
      const updated = { ...prod, name, category, price, stock, version: prod.version + 1 };
      store.products[idx] = updated;
      store.cache = {};
      return finalize(jsonOk(updated));
    }

    if (method === 'PATCH') {
      const ifMatch = req.headers.get('if-match');
      if (ifMatch && ifMatch !== etag) {
        return finalize(problem(412, 'Precondition Failed', `Resource ETag ${etag} does not match If-Match ${ifMatch}.`, `/api${path}`));
      }
      let updates: Record<string, unknown> = bodyObj ?? {};
      if (Array.isArray(bodyObj)) {
        updates = {};
        for (const op of bodyObj as Array<{ op?: string; path?: string; value?: unknown }>) {
          if (op.op === 'replace' && typeof op.path === 'string') updates[op.path.replace(/^\//, '')] = op.value;
        }
      }
      const updated = {
        ...prod,
        name: typeof updates.name === 'string' && updates.name.trim() ? updates.name.trim() : prod.name,
        category: typeof updates.category === 'string' && updates.category.trim() ? updates.category.trim() : prod.category,
        price: typeof updates.price === 'number' && updates.price > 0 ? updates.price : prod.price,
        stock: typeof updates.stock === 'number' && updates.stock >= 0 ? updates.stock : prod.stock,
        version: prod.version + 1,
      };
      store.products[idx] = updated;
      store.cache = {};
      return finalize(jsonOk(updated));
    }

    if (method === 'DELETE') {
      store.products.splice(idx, 1);
      store.cache = {};
      return finalize(new NextResponse(null, { status: 204 }));
    }
  }

  // Orders
  if (path === '/v1/orders' && method === 'GET') {
    return finalize(jsonOk({ data: store.orders }));
  }
  if (path === '/v1/orders' && method === 'POST') {
    const productId = Number(bodyObj?.productId);
    const quantity = Number(bodyObj?.quantity);
    if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity <= 0) {
      return finalize(problem(400, 'Validation Failed', 'productId and positive quantity are required.', `/api${path}`));
    }
    const idemKey = req.headers.get('idempotency-key')?.trim() ?? '';
    const reqHash = createHash('sha256').update(JSON.stringify({ productId, quantity })).digest('hex');
    if (idemKey && store.idempotency[idemKey]) {
      if (store.idempotency[idemKey].requestHash !== reqHash) {
        return finalize(problem(409, 'Idempotency Key Conflict', 'Idempotency-Key reused with a different payload.', `/api${path}`));
      }
      return finalize(jsonOk(store.idempotency[idemKey].body, store.idempotency[idemKey].status, { 'X-Idempotent-Replayed': 'true' }));
    }
    const prod = store.products.find((p) => p.id === productId);
    if (!prod) return finalize(problem(404, 'Product Not Found', `Product ${productId} does not exist.`, `/api${path}`));
    if (prod.stock < quantity) {
      return finalize(problem(409, 'Insufficient Stock', `Requested ${quantity}, only ${prod.stock} in stock.`, `/api${path}`));
    }
    prod.stock -= quantity;
    prod.version += 1;
    const created: SandboxOrder = {
      id: nextId('orders'),
      user_id: 1,
      product_id: productId,
      quantity,
      total: Number((prod.price * quantity).toFixed(2)),
      status: 'confirmed',
      idempotency_key: idemKey || null,
      created_at: new Date().toISOString(),
    };
    store.orders.unshift(created);
    store.events.push({
      id: nextId('events'),
      topic: 'orders',
      partition_key: `order-${created.id}`,
      event_type: 'OrderCreated',
      payload: JSON.stringify({ orderId: created.id, productId, quantity, total: created.total }),
      created_at: new Date().toISOString(),
    });
    if (idemKey) store.idempotency[idemKey] = { requestHash: reqHash, status: 201, body: created };
    return finalize(jsonOk(created, 201));
  }

  const orderIdMatch = path.match(/^\/v1\/orders\/(\d+)$/);
  if (orderIdMatch && method === 'GET') {
    const id = Number(orderIdMatch[1]);
    const order = store.orders.find((o) => o.id === id);
    if (!order) return finalize(problem(404, 'Order Not Found', `No order exists with id ${id}.`, `/api${path}`));
    return finalize(jsonOk({ ...order, _links: { self: { href: `/api/v1/orders/${id}` }, collection: { href: '/api/v1/orders' } } }));
  }

  // Students, Courses, Books
  if (path === '/v1/students' && method === 'GET') {
    const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit') ?? 20) || 20));
    return finalize(jsonOk({ data: store.students.slice(0, limit) }));
  }
  if (path === '/v1/students' && method === 'POST') {
    const name = typeof bodyObj?.name === 'string' ? bodyObj.name.trim() : '';
    const email = typeof bodyObj?.email === 'string' ? bodyObj.email.trim() : '';
    const major = typeof bodyObj?.major === 'string' ? bodyObj.major.trim() : '';
    if (!name || !email || !major) return finalize(problem(400, 'Validation Failed', 'name, email, major required.', `/api${path}`));
    const created = { id: nextId('students'), name, email, major, created_at: new Date().toISOString() };
    store.students.push(created);
    return finalize(jsonOk(created, 201));
  }
  if (path === '/v1/courses' && method === 'GET') return finalize(jsonOk({ data: store.courses }));
  if (path === '/v1/books' && method === 'GET') return finalize(jsonOk({ data: store.books }));

  // Auth
  if (path === '/v1/auth/login' && method === 'POST') {
    const email = typeof bodyObj?.email === 'string' ? bodyObj.email : '';
    const password = typeof bodyObj?.password === 'string' ? bodyObj.password : '';
    const demoUsers = [
      { id: 1, email: 'student@apiuniverse.dev', name: 'Demo Student', role: 'student', pass: 'Password123!' },
      { id: 2, email: 'instructor@apiuniverse.dev', name: 'Prof. Elena Vance', role: 'instructor', pass: 'Password123!' },
      { id: 3, email: 'admin@apiuniverse.dev', name: 'Platform Admin', role: 'admin', pass: 'AdminPass123!' },
    ];
    const user = demoUsers.find((u) => u.email === email && u.pass === password);
    if (!user) return finalize(problem(401, 'Unauthorized', 'Invalid email or password.', `/api${path}`));
    const accessToken = signDemoJwt(user);
    const refreshToken = generateUuid().replace(/-/g, '');
    store.refreshTokens[refreshToken] = { userId: user.id, familyId: generateUuid(), revoked: false };
    return finalize(jsonOk({ tokenType: 'Bearer', expiresIn: 900, accessToken, refreshToken, user: { id: user.id, email: user.email, name: user.name, role: user.role } }));
  }

  if (path === '/v1/auth/refresh' && method === 'POST') {
    const rt = typeof bodyObj?.refreshToken === 'string' ? bodyObj.refreshToken : '';
    const rec = store.refreshTokens[rt];
    if (!rec) return finalize(problem(401, 'Unauthorized', 'Invalid refresh token.', `/api${path}`));
    if (rec.revoked) {
      for (const k of Object.keys(store.refreshTokens)) {
        if (store.refreshTokens[k].familyId === rec.familyId) store.refreshTokens[k].revoked = true;
      }
      return finalize(problem(401, 'Token Reuse Detected', 'Rotated refresh token was reused; session family revoked.', `/api${path}`));
    }
    rec.revoked = true;
    const newRt = generateUuid().replace(/-/g, '');
    store.refreshTokens[newRt] = { userId: rec.userId, familyId: rec.familyId, revoked: false };
    const role = rec.userId === 3 ? 'admin' : rec.userId === 2 ? 'instructor' : 'student';
    const accessToken = signDemoJwt({ id: rec.userId, email: `${role}@apiuniverse.dev`, name: role, role });
    return finalize(jsonOk({ tokenType: 'Bearer', expiresIn: 900, accessToken, refreshToken: newRt }));
  }

  if (path === '/v1/auth/logout' && method === 'POST') {
    const rt = typeof bodyObj?.refreshToken === 'string' ? bodyObj.refreshToken : '';
    if (rt && store.refreshTokens[rt]) store.refreshTokens[rt].revoked = true;
    return finalize(jsonOk({ status: 'logged_out' }));
  }

  if (path === '/v1/auth/oauth/demo' && method === 'GET') {
    return finalize(jsonOk({ flow: 'Authorization Code + PKCE (RFC 7636)', code_challenge_method: 'S256', state: 'demo-csrf-state-xyz', scope: 'openid profile email' }));
  }

  if (path === '/v1/users/me' && method === 'GET') {
    const claims = verifyDemoJwt(req.headers.get('authorization'));
    if (!claims) return finalize(problem(401, 'Unauthorized', 'Valid Bearer JWT required in Authorization header.', `/api${path}`));
    return finalize(jsonOk({ id: claims.sub, email: claims.email, name: claims.name, role: claims.role }));
  }

  if (path === '/v1/admin/audit' && method === 'GET') {
    const claims = verifyDemoJwt(req.headers.get('authorization'));
    if (!claims) return finalize(problem(401, 'Unauthorized', 'Authentication required.', `/api${path}`));
    if (claims.role !== 'admin') return finalize(problem(403, 'Forbidden', 'Admin role required for audit access.', `/api${path}`));
    return finalize(jsonOk({ status: 'ok', totalEvents: store.events.length }));
  }

  // Notifications, Messages, Jobs, Files, Payments, Webhooks, Events
  if (path === '/v1/notifications') return finalize(jsonOk({ data: store.notifications }));
  if (path === '/v1/notifications/long-poll') return finalize(jsonOk({ data: store.notifications, polledAt: new Date().toISOString() }));
  if (path === '/v1/messages' && method === 'GET') return finalize(jsonOk({ data: store.messages }));
  if (path === '/v1/messages' && method === 'POST') {
    const sender = typeof bodyObj?.sender === 'string' ? bodyObj.sender : '';
    const text = typeof bodyObj?.text === 'string' ? bodyObj.text : '';
    if (!sender || !text) return finalize(problem(400, 'Validation Failed', 'sender and text required.', `/api${path}`));
    const msg = { id: nextId('messages'), room: typeof bodyObj?.room === 'string' ? bodyObj.room : 'general', sender, text, created_at: new Date().toISOString() };
    store.messages.push(msg);
    return finalize(jsonOk(msg, 201));
  }

  if (path === '/v1/jobs' && method === 'POST') {
    const id = nextId('jobs');
    const now = new Date().toISOString();
    const job = { id, type: typeof bodyObj?.type === 'string' ? bodyObj.type : 'export-catalog', status: 'completed', result: JSON.stringify({ processedAt: now, jobId: id }), created_at: now, updated_at: now };
    store.jobs.push(job);
    return finalize(jsonOk({ id, type: job.type, status: 'queued', statusUrl: `/api/v1/jobs/${id}` }, 202, { Location: `/api/v1/jobs/${id}`, 'Retry-After': '1' }));
  }
  const jobMatch = path.match(/^\/v1\/jobs\/(\d+)$/);
  if (jobMatch && method === 'GET') {
    const job = store.jobs.find((j) => j.id === Number(jobMatch[1]));
    if (!job) return finalize(problem(404, 'Job Not Found', 'Job does not exist.', `/api${path}`));
    return finalize(jsonOk(job));
  }

  if (path === '/v1/files/presign' && method === 'POST') {
    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'text/plain', 'application/json'];
    const ct = typeof bodyObj?.contentType === 'string' ? bodyObj.contentType : '';
    const size = Number(bodyObj?.sizeBytes ?? 0);
    if (!allowed.includes(ct) || size <= 0 || size > 10 * 1024 * 1024) {
      return finalize(problem(400, 'File Validation Failed', 'Only safe MIME types (PDF, PNG, JPEG, TXT, JSON) <= 10MB allowed.', `/api${path}`));
    }
    const key = `sandbox/${generateUuid()}-${String(bodyObj?.filename ?? 'file').replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    return finalize(jsonOk({ fileKey: key, uploadUrl: `https://object-storage.sandbox.local/${key}?signature=demo`, expiresInSeconds: 300 }));
  }

  if (path === '/v1/payments/simulate' && method === 'POST') {
    const amountCents = bodyObj?.amountCents;
    const orderId = Number(bodyObj?.orderId ?? 1);
    if (typeof amountCents !== 'number' || !Number.isInteger(amountCents) || amountCents <= 0) {
      return finalize(problem(400, 'Invalid Payment Payload', 'amountCents must be a positive integer.', `/api${path}`));
    }
    const tx = { id: nextId('transactions'), order_id: orderId, amount_cents: amountCents, currency: 'USD', status: 'succeeded', idempotency_key: req.headers.get('idempotency-key'), created_at: new Date().toISOString() };
    store.transactions.push(tx);
    return finalize(jsonOk(tx, 201));
  }

  if (path === '/v1/webhooks/dispatch' && method === 'POST') {
    const raw = JSON.stringify(bodyObj?.payload ?? {});
    const d = { id: nextId('webhook_deliveries'), event: String(bodyObj?.event ?? 'order.paid'), target: String(bodyObj?.target ?? 'sandbox'), payload: raw, signature: signWebhook(raw), status_code: 200, attempts: 1, created_at: new Date().toISOString() };
    store.webhook_deliveries.unshift(d);
    return finalize(jsonOk(d, 201));
  }
  if (path === '/v1/webhooks/deliveries') return finalize(jsonOk({ data: store.webhook_deliveries }));
  if (path === '/v1/webhooks/verify' && method === 'POST') {
    const ok = typeof bodyObj?.payload === 'string' && typeof bodyObj?.signature === 'string' && verifyWebhook(bodyObj.payload, bodyObj.signature);
    if (!ok) return finalize(problem(401, 'Invalid Signature', 'HMAC-SHA256 webhook signature mismatch.', `/api${path}`));
    return finalize(jsonOk({ verified: true }));
  }

  if (path === '/v1/events' && method === 'GET') {
    const fromOffset = Number(url.searchParams.get('fromOffset') ?? 0) || 0;
    return finalize(jsonOk({ data: store.events.filter((e) => e.id >= fromOffset) }));
  }
  if (path === '/v1/events/publish' && method === 'POST') {
    const ev = { id: nextId('events'), topic: String(bodyObj?.topic ?? 'orders'), partition_key: String(bodyObj?.key ?? 'default'), event_type: String(bodyObj?.eventType ?? 'Event'), payload: JSON.stringify(bodyObj?.payload ?? {}), created_at: new Date().toISOString() };
    store.events.push(ev);
    return finalize(jsonOk(ev, 201));
  }

  // SOAP, JSON-RPC, gRPC
  if (path === '/v1/soap' && method === 'GET') {
    return finalize(new NextResponse('<definitions name="ProductService" xmlns="http://schemas.xmlsoap.org/wsdl/"><portType name="ProductPort"><operation name="GetProduct"/></portType></definitions>', { status: 200, headers: { 'Content-Type': 'application/xml' } }));
  }
  if (path === '/v1/soap' && method === 'POST') {
    const id = Number(rawText.match(/<id>(\d+)<\/id>/)?.[1] ?? 1);
    const p = store.products.find((x) => x.id === id);
    if (!p) return finalize(new NextResponse('<soap:Fault><faultstring>Not found</faultstring></soap:Fault>', { status: 404, headers: { 'Content-Type': 'text/xml' } }));
    return finalize(new NextResponse(`<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><GetProductResponse><id>${p.id}</id><name>${p.name}</name><price>${p.price}</price></GetProductResponse></soap:Body></soap:Envelope>`, { status: 200, headers: { 'Content-Type': 'text/xml' } }));
  }
  if (path === '/v1/rpc' && method === 'POST') {
    const m = bodyObj?.method;
    const id = bodyObj?.id ?? null;
    if (m === 'products.get') {
      const pid = Number((bodyObj?.params as Record<string, unknown>)?.id ?? 1);
      return finalize(jsonOk({ jsonrpc: '2.0', result: store.products.find((p) => p.id === pid) ?? null, id }));
    }
    if (m === 'tools/list') {
      return finalize(jsonOk({ jsonrpc: '2.0', result: { tools: [{ name: 'products.get', description: 'Read product by ID' }] }, id }));
    }
    return finalize(jsonOk({ jsonrpc: '2.0', error: { code: -32601, message: `Method not found: ${String(m)}` }, id }));
  }

  if (path === '/grpc/proto') {
    return finalize(new NextResponse(`syntax = "proto3";\npackage inventory;\nservice InventoryService {\n  rpc GetStock (StockRequest) returns (StockResponse);\n  rpc WatchStock (StockRequest) returns (stream StockUpdate);\n}`, { status: 200, headers: { 'Content-Type': 'text/plain' } }));
  }
  if (path === '/grpc/inventory.InventoryService/GetStock' && method === 'POST') {
    const pid = Number(bodyObj?.productId ?? 1);
    const p = store.products.find((x) => x.id === pid);
    if (!p) return finalize(problem(404, 'NotFound (gRPC 5)', `Product ${pid} not found.`, `/api${path}`));
    const jsonBytes = Buffer.byteLength(JSON.stringify({ productId: p.id, name: p.name, stock: p.stock }));
    const protobufBytes = 4 + Buffer.byteLength(p.name) + 2;
    return finalize(jsonOk({ productId: p.id, name: p.name, stock: p.stock, transportNote: 'Connect-JSON browser-compatible RPC over HTTP', wireComparison: { jsonBytes, protobufBytes, savingsPercent: Math.round((1 - protobufBytes / jsonBytes) * 100) } }));
  }
  if (path === '/grpc/inventory.InventoryService/WatchStock') {
    return finalize(jsonOk({ streamType: 'SERVER_STREAMING', transportNote: 'Connect-JSON simulated stream frames', frames: store.products.slice(0, 4).map((p, idx) => ({ frameIndex: idx + 1, productId: p.id, stock: p.stock, timestamp: new Date().toISOString() })) }));
  }

  // Architecture Compare, Topology, BFF, Telemetry, Integrations, AI Search, Monitoring, Debug, SSE, Realtime
  if (path === '/v1/architecture/compare') {
    const p = store.products[0];
    return finalize(jsonOk({
      operation: 'GetProduct(1)',
      styles: [
        { style: 'REST (HTTP+JSON)', responseBytes: Buffer.byteLength(JSON.stringify(p)), caching: 'Native HTTP Cache-Control/ETag', browserSupport: 'Native' },
        { style: 'GraphQL', responseBytes: Buffer.byteLength(JSON.stringify({ data: { product: p } })), caching: 'Client-normalized (POST)', browserSupport: 'Native' },
        { style: 'gRPC (Protobuf)', responseBytes: 18, caching: 'Application-level', browserSupport: 'Via Connect / gRPC-Web' },
        { style: 'SOAP (XML)', responseBytes: Buffer.byteLength(`<soap:Envelope><soap:Body>${JSON.stringify(p)}</soap:Body></soap:Envelope>`), caching: 'None', browserSupport: 'Legacy' },
      ],
    }));
  }
  if (path === '/v1/architecture/topology') {
    return finalize(jsonOk({ nodes: [{ id: 'client', label: 'Client' }, { id: 'gateway', label: 'API Gateway' }, { id: 'service', label: 'Backend Service' }, { id: 'db', label: 'Database' }], edges: [] }));
  }
  if (path === '/v1/bff/dashboard') {
    return finalize(jsonOk({ summary: { productsCount: store.products.length, ordersCount: store.orders.length, unreadNotifications: store.notifications.length }, recentOrders: store.orders.slice(0, 3) }));
  }
  if (path === '/v1/telemetry/sensors') {
    return finalize(jsonOk({ sensors: [{ topic: 'sensors/rack-a/temp', valueCelsius: 23.4, qos: 1, timestamp: new Date().toISOString() }] }));
  }
  if (path === '/v1/integrations/catalog') {
    return finalize(jsonOk({ data: [{ domain: 'geospatial', standard: 'GeoJSON (RFC 7946)', sample: { type: 'Point', coordinates: [-122.4194, 37.7749] } }, { domain: 'healthcare', standard: 'HL7 FHIR R4 (Synthetic)', sample: { resourceType: 'Patient', id: 'synthetic-101' } }] }));
  }
  if (path === '/v1/ai/search-demo' && method === 'POST') {
    const query = typeof bodyObj?.query === 'string' ? bodyObj.query.trim() : '';
    if (!query) return finalize(problem(400, 'Validation Failed', 'query must be non-empty.', `/api${path}`));
    return finalize(jsonOk({ query, mode: 'offline-deterministic-synthetic', results: [{ moduleId: 44, title: 'Idempotency Keys', snippet: 'Use Idempotency-Key on POST requests.' }] }));
  }
  if (path === '/v1/monitoring/metrics') {
    const sorted = [...store.latencies].sort((a, b) => a - b);
    const pct = (p: number) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : 0);
    const avail = store.totalRequests > 0 ? Number((((store.totalRequests - store.serverErrorCount) / store.totalRequests) * 100).toFixed(2)) : 100;
    return finalize(jsonOk({ source: 'measured-runtime', totalRequests: store.totalRequests, serverErrorCount: store.serverErrorCount, availabilityPercent: avail, latencyMs: { p50: pct(0.5), p95: pct(0.95), p99: pct(0.99) }, uptimeSeconds: Math.floor((Date.now() - store.startedAt) / 1000) }));
  }
  if (path.startsWith('/v1/debug/scenarios/')) {
    const id = path.replace('/v1/debug/scenarios/', '');
    if (id === 'rate-limit') return finalize(problem(429, 'Too Many Requests', 'Controlled rate-limit scenario triggered.', `/api${path}`));
    if (id === 'service-unavailable') return finalize(problem(503, 'Service Unavailable', 'Simulated upstream dependency outage.', `/api${path}`));
    if (id === 'circuit-breaker') return finalize(problem(503, 'Circuit Breaker OPEN', 'Circuit breaker failing fast.', `/api${path}`, { circuitState: 'OPEN' }));
    if (id === 'cache-fallback') return finalize(jsonOk({ status: 'degraded-ok', source: 'primary-db-fallback', data: store.products.slice(0, 3) }, 200, { 'X-Cache': 'BYPASS-FALLBACK' }));
    if (id === 'timeout') return finalize(problem(504, 'Gateway Timeout', 'Simulated upstream timeout.', `/api${path}`));
  }
  if (path === '/v1/sse/stream') {
    const body = `id: 1\nevent: order.status\ndata: ${JSON.stringify({ orderId: 1, status: 'confirmed' })}\n\nid: 2\nevent: order.status\ndata: ${JSON.stringify({ orderId: 1, status: 'shipped' })}\n\n`;
    return finalize(new NextResponse(body, { status: 200, headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } }));
  }
  if (path === '/v1/realtime/info') {
    return finalize(jsonOk({ sseUrl: `${url.origin}/api/v1/sse/stream`, channels: ['general', 'orders', 'telemetry'], closeCodes: { 1000: 'Normal Closure', 1006: 'Abnormal Drop', 1008: 'Policy Violation' } }));
  }

  // SSRF-hardened playground proxy
  if (path === '/v1/playground/execute' && method === 'POST') {
    const targetUrl = typeof bodyObj?.url === 'string' ? bodyObj.url : '';
    try {
      const parsed = new URL(targetUrl);
      if (parsed.origin !== url.origin) {
        return finalize(problem(403, 'SSRF Protection Blocked Destination', `Destination host "${parsed.hostname}" is blocked by SSRF policy.`, `/api${path}`));
      }
    } catch {
      return finalize(problem(403, 'SSRF Protection Blocked Destination', 'Invalid or blocked destination URL.', `/api${path}`));
    }
    return finalize(jsonOk({ status: 200, message: 'Same-origin request permitted.' }));
  }

  // Server-side node:vm disabled
  if (path === '/v1/lab/execute') {
    return finalize(problem(403, 'Server-Side Arbitrary Code Execution Disabled', 'Use the browser-isolated Web Worker Coding Lab.', `/api${path}`));
  }

  return finalize(problem(404, 'Endpoint Not Found', `No route matches ${method} /api${path}`, `/api${path}`));
}

export const GET = handleApi;
export const POST = handleApi;
export const PUT = handleApi;
export const PATCH = handleApi;
export const DELETE = handleApi;
export const HEAD = handleApi;
export const OPTIONS = handleApi;
