import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { createDatabase, resetDatabase, sha256, verifyPassword } from './db.js';
import { signJwt, verifyJwt, type JwtClaims } from './jwt.js';
import { executeGraphQL } from './graphql.js';
import { getAsyncApiSpec, getOpenApiSpec, INVENTORY_PROTO } from './specs.js';

export interface AppContext {
  app: express.Express;
  db: DatabaseSync;
  broadcastWs?: (payload: unknown) => void;
}

const JWT_SECRET = process.env.JWT_SECRET ?? 'api-universe-local-dev-secret-change-in-prod';
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET ?? 'whsec_api_universe_sandbox_key';

function sendProblem(
  res: Response,
  status: number,
  title: string,
  detail: string,
  instance?: string,
  extra?: Record<string, unknown>
) {
  res
    .status(status)
    .type('application/problem+json')
    .json({
      type: `https://apiuniverse.dev/errors/${status}`,
      title,
      status,
      detail,
      instance: instance ?? res.req?.originalUrl ?? '/',
      ...extra,
    });
}

function getBearerUser(req: Request): JwtClaims | null {
  const auth = req.headers.authorization ?? '';
  if (!auth.startsWith('Bearer ')) return null;
  return verifyJwt(auth.slice(7).trim(), JWT_SECRET);
}

function isBlockedSsrfHost(urlStr: string): string | null {
  try {
    const parsed = new URL(urlStr);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return 'Only http and https protocols are permitted.';
    }
    const host = parsed.hostname.toLowerCase();
    // Strictly allow only our own educational sandbox localhost/127.0.0.1 on configured port
    const allowedPort = String(process.env.PORT ?? 4000);
    const isLocalEdu =
      (host === 'localhost' || host === '127.0.0.1') &&
      (parsed.port === allowedPort || parsed.port === '4000');
    if (isLocalEdu) return null;

    return `Destination host "${host}" is blocked by SSRF policy. Playground proxy only permits local educational backend routes.`;
  } catch {
    return 'Invalid URL syntax.';
  }
}

export function createApp(options?: { db?: DatabaseSync; broadcastWs?: (payload: unknown) => void }): AppContext {
  const db = options?.db ?? createDatabase(':memory:');
  const app = express();
  const startedAt = Date.now();
  let broadcastFn = options?.broadcastWs;

  // Real measured request metrics
  const latencies: number[] = [];
  let totalRequests = 0;
  let serverErrorCount = 0;

  // In-memory cache & rate-limit bucket for educational demos
  const productListCache = new Map<string, { body: unknown; etag: string; expiresAt: number }>();
  const rateBuckets = new Map<string, { tokens: number; lastRefill: number }>();

  app.use(cors({ origin: true, credentials: true }));

  // Raw body support for SOAP XML + JSON parsing with malformed JSON handler
  app.use((req, res, next) => {
    const ct = (req.headers['content-type'] ?? '').toLowerCase();
    if (ct.includes('text/xml') || ct.includes('application/soap+xml') || ct.includes('text/plain')) {
      express.text({ type: ['text/xml', 'application/soap+xml', 'text/plain'], limit: '1mb' })(req, res, next);
    } else {
      express.json({ type: ['application/json', 'application/merge-patch+json', 'application/json-patch+json'], limit: '1mb' })(
        req,
        res,
        (err) => {
          if (err) {
            return sendProblem(res, 400, 'Malformed JSON', 'Request body is not valid JSON.');
          }
          next();
        }
      );
    }
  });

  // Security headers, Request ID, Rate Limit headers & Metrics middleware
  app.use((req: Request, res: Response, next: NextFunction) => {
    const reqId = (req.headers['x-request-id'] as string) || randomUUID();
    res.setHeader('X-Request-Id', reqId);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'no-referrer');

    // Token bucket (120 req/min per IP)
    const ip = req.ip || 'local';
    const now = Date.now();
    const bucket = rateBuckets.get(ip) ?? { tokens: 120, lastRefill: now };
    const elapsedSec = (now - bucket.lastRefill) / 1000;
    bucket.tokens = Math.min(120, bucket.tokens + elapsedSec * 2);
    bucket.lastRefill = now;
    if (bucket.tokens < 1) {
      rateBuckets.set(ip, bucket);
      res.setHeader('Retry-After', '5');
      return sendProblem(res, 429, 'Too Many Requests', 'Rate limit exceeded. Retry after 5 seconds.');
    }
    bucket.tokens -= 1;
    rateBuckets.set(ip, bucket);
    res.setHeader('X-RateLimit-Limit', '120');
    res.setHeader('X-RateLimit-Remaining', String(Math.floor(bucket.tokens)));

    const start = performance.now();
    res.on('finish', () => {
      const ms = Number((performance.now() - start).toFixed(2));
      totalRequests += 1;
      if (res.statusCode >= 500) serverErrorCount += 1;
      latencies.push(ms);
      if (latencies.length > 500) latencies.shift();
    });
    next();
  });

  // ── Health, Readiness & Specs ───────────────────────────────────────────
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'healthy',
      service: 'api-universe-backend',
      version: '1.0.0',
      environment: process.env.NODE_ENV ?? 'development',
      uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    });
  });

  app.get('/api/ready', (_req, res) => {
    try {
      const row = db.prepare('SELECT 1 as ok').get() as { ok: number };
      res.json({ status: 'ready', database: row.ok === 1 ? 'connected' : 'error' });
    } catch {
      sendProblem(res, 503, 'Service Unavailable', 'Database readiness check failed.');
    }
  });

  app.get('/api/openapi.json', (req, res) => {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    res.json(getOpenApiSpec(baseUrl));
  });

  app.get('/api/asyncapi.json', (_req, res) => {
    res.json(getAsyncApiSpec());
  });

  app.get('/.well-known/openid-configuration', (req, res) => {
    const base = `${req.protocol}://${req.get('host')}`;
    res.json({
      issuer: 'https://api-universe.local',
      authorization_endpoint: `${base}/api/v1/auth/oauth/demo`,
      token_endpoint: `${base}/api/v1/auth/login`,
      userinfo_endpoint: `${base}/api/v1/users/me`,
      jwks_uri: `${base}/api/v1/auth/jwks.json`,
      response_types_supported: ['code'],
      subject_types_supported: ['public'],
      id_token_signing_alg_values_supported: ['HS256'],
      code_challenge_methods_supported: ['S256'],
    });
  });

  // ── Sandbox State & Reset (Database Explorer) ──────────────────────────
  app.get('/api/v1/sandbox/state', (_req, res) => {
    const tables = ['users', 'products', 'orders', 'students', 'courses', 'books', 'messages', 'notifications', 'events', 'jobs', 'transactions', 'webhook_deliveries'];
    const summary: Record<string, { count: number; rows: unknown[] }> = {};
    for (const t of tables) {
      const count = (db.prepare(`SELECT COUNT(*) as c FROM ${t}`).get() as { c: number }).c;
      const safeSelect =
        t === 'users'
          ? 'SELECT id, email, name, role, created_at FROM users LIMIT 20'
          : `SELECT * FROM ${t} ORDER BY id DESC LIMIT 20`;
      const rows = db.prepare(safeSelect).all();
      summary[t] = { count, rows };
    }
    res.json({ database: 'SQLite (node:sqlite)', tables: summary });
  });

  app.post('/api/v1/sandbox/reset', (_req, res) => {
    resetDatabase(db);
    productListCache.clear();
    res.json({ status: 'reset', message: 'Educational sandbox database restored to initial seed state.' });
  });

  // ── Products CRUD + Pagination, Filtering, Sorting, Fields, ETag, Cache ─
  app.options('/api/v1/products', (_req, res) => {
    res.setHeader('Allow', 'GET, HEAD, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS');
    res.status(204).end();
  });

  app.get('/api/v0/products-legacy', (_req, res) => {
    res.setHeader('Deprecation', 'true');
    res.setHeader('Sunset', 'Wed, 31 Dec 2027 23:59:59 GMT');
    res.setHeader('Link', '</api/v1/products>; rel="successor-version"');
    const rows = db.prepare('SELECT id, name, price FROM products LIMIT 10').all();
    res.json({ data: rows, warning: 'Deprecated v0 endpoint. Migrate to /api/v1/products.' });
  });

  app.get('/api/v1/products/export/ndjson', (_req, res) => {
    res.setHeader('Content-Type', 'application/x-ndjson');
    const rows = db.prepare('SELECT * FROM products ORDER BY id ASC').all();
    for (const row of rows) {
      res.write(JSON.stringify(row) + '\n');
    }
    res.end();
  });

  app.get('/api/v1/products', (req, res) => {
    const cacheKey = req.originalUrl;
    if (req.query.cached === 'true') {
      const hit = productListCache.get(cacheKey);
      if (hit && hit.expiresAt > Date.now()) {
        res.setHeader('X-Cache', 'HIT');
        res.setHeader('Cache-Control', 'public, max-age=30');
        res.setHeader('ETag', hit.etag);
        return res.json(hit.body);
      }
      res.setHeader('X-Cache', 'MISS');
    }

    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const sortMap: Record<string, string> = {
      id_asc: 'id ASC',
      id_desc: 'id DESC',
      price_asc: 'price ASC',
      price_desc: 'price DESC',
      name_asc: 'name ASC',
    };
    const orderBy = sortMap[String(req.query.sort ?? 'id_asc')] ?? 'id ASC';
    const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 20) || 20));
    const offset = Math.max(0, Number(req.query.offset ?? 0) || 0);
    const cursor = Number(req.query.cursor ?? 0) || 0;

    const conditions: string[] = [];
    const params: (string | number)[] = [];
    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }
    if (q) {
      conditions.push('(name LIKE ? OR category LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }
    if (cursor > 0) {
      conditions.push('id > ?');
      params.push(cursor);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const total = (db.prepare(`SELECT COUNT(*) as c FROM products ${where}`).get(...params) as { c: number }).c;
    const rows = db
      .prepare(`SELECT * FROM products ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
      .all(...params, limit, cursor > 0 ? 0 : offset) as Array<Record<string, unknown>>;

    const fieldsParam = typeof req.query.fields === 'string' ? req.query.fields.split(',').map((s) => s.trim()).filter(Boolean) : null;
    const data = fieldsParam
      ? rows.map((r) => {
          const obj: Record<string, unknown> = {};
          for (const f of fieldsParam) {
            if (f in r) obj[f] = r[f];
          }
          return obj;
        })
      : rows;

    const lastRow = rows[rows.length - 1];
    const body = {
      data,
      meta: {
        total,
        limit,
        offset,
        nextCursor: lastRow ? Number(lastRow.id) : null,
      },
      _links: {
        self: { href: req.originalUrl },
        create: { href: '/api/v1/products', method: 'POST' },
      },
    };

    if (req.query.cached === 'true') {
      const etag = `"${sha256(JSON.stringify(body)).slice(0, 12)}"`;
      productListCache.set(cacheKey, { body, etag, expiresAt: Date.now() + 30000 });
      res.setHeader('Cache-Control', 'public, max-age=30');
      res.setHeader('ETag', etag);
    }

    res.json(body);
  });

  app.get('/api/v1/products/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return sendProblem(res, 400, 'Invalid Product ID', 'Product ID must be a positive integer.');
    }
    const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!row) {
      return sendProblem(res, 404, 'Product Not Found', `No product exists with id ${id}.`);
    }

    const etag = `"v${row.version}-${row.id}"`;
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.setHeader('Vary', 'Accept');

    if (req.headers['if-none-match'] === etag) {
      return res.status(304).end();
    }

    const accept = (req.headers.accept ?? '').toLowerCase();
    if (accept.includes('application/xml') || accept.includes('text/xml')) {
      return res
        .type('application/xml')
        .send(`<product><id>${row.id}</id><name>${row.name}</name><category>${row.category}</category><price>${row.price}</price><stock>${row.stock}</stock></product>`);
    }

    res.json({
      ...row,
      _links: {
        self: { href: `/api/v1/products/${id}` },
        collection: { href: '/api/v1/products' },
        order: { href: '/api/v1/orders', method: 'POST' },
      },
    });
  });

  const ProductCreateSchema = z.object({
    name: z.string().trim().min(1).max(120),
    category: z.string().trim().min(1).max(60),
    price: z.number().positive(),
    stock: z.number().int().min(0),
  });

  app.post('/api/v1/products', (req, res) => {
    const ct = (req.headers['content-type'] ?? '').toLowerCase();
    if (ct && !ct.includes('application/json')) {
      return sendProblem(res, 415, 'Unsupported Media Type', 'Content-Type must be application/json.');
    }
    const parsed = ProductCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendProblem(res, 400, 'Validation Failed', 'Product payload failed schema validation.', req.originalUrl, {
        errors: parsed.error.flatten().fieldErrors,
      });
    }
    const now = new Date().toISOString();
    const { name, category, price, stock } = parsed.data;
    const info = db
      .prepare('INSERT INTO products (name, category, price, stock, version, created_at) VALUES (?, ?, ?, ?, 1, ?)')
      .run(name, category, price, stock, now);
    const created = db.prepare('SELECT * FROM products WHERE id = ?').get(info.lastInsertRowid);
    productListCache.clear();
    res.setHeader('Location', `/api/v1/products/${info.lastInsertRowid}`);
    res.status(201).json(created);
  });

  app.put('/api/v1/products/:id', (req, res) => {
    const id = Number(req.params.id);
    const parsed = ProductCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendProblem(res, 400, 'Validation Failed', 'PUT requires a complete valid product representation.', req.originalUrl, {
        errors: parsed.error.flatten().fieldErrors,
      });
    }
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) {
      return sendProblem(res, 404, 'Product Not Found', `No product exists with id ${id}.`);
    }
    const { name, category, price, stock } = parsed.data;
    db.prepare('UPDATE products SET name = ?, category = ?, price = ?, stock = ?, version = version + 1 WHERE id = ?').run(
      name,
      category,
      price,
      stock,
      id
    );
    productListCache.clear();
    res.json(db.prepare('SELECT * FROM products WHERE id = ?').get(id));
  });

  app.patch('/api/v1/products/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      return sendProblem(res, 404, 'Product Not Found', `No product exists with id ${id}.`);
    }

    const currentEtag = `"v${existing.version}-${existing.id}"`;
    const ifMatch = req.headers['if-match'];
    if (ifMatch && ifMatch !== currentEtag) {
      return sendProblem(res, 412, 'Precondition Failed', `Resource ETag ${currentEtag} does not match If-Match ${ifMatch}.`);
    }

    let updates: Record<string, unknown> = {};
    if (Array.isArray(req.body)) {
      // RFC 6902 JSON Patch subset
      for (const op of req.body as Array<{ op?: string; path?: string; value?: unknown }>) {
        if (op.op === 'replace' && typeof op.path === 'string') {
          const field = op.path.replace(/^\//, '');
          updates[field] = op.value;
        }
      }
    } else if (req.body && typeof req.body === 'object') {
      updates = req.body as Record<string, unknown>;
    }

    const nextName = typeof updates.name === 'string' && updates.name.trim() ? updates.name.trim() : String(existing.name);
    const nextCat = typeof updates.category === 'string' && updates.category.trim() ? updates.category.trim() : String(existing.category);
    const nextPrice = typeof updates.price === 'number' ? updates.price : Number(existing.price);
    const nextStock = typeof updates.stock === 'number' ? updates.stock : Number(existing.stock);

    if (!(nextPrice > 0) || nextStock < 0 || !Number.isInteger(nextStock)) {
      return sendProblem(res, 400, 'Validation Failed', 'Updated price must be > 0 and stock must be an integer >= 0.');
    }

    db.prepare('UPDATE products SET name = ?, category = ?, price = ?, stock = ?, version = version + 1 WHERE id = ?').run(
      nextName,
      nextCat,
      nextPrice,
      nextStock,
      id
    );
    productListCache.clear();
    res.json(db.prepare('SELECT * FROM products WHERE id = ?').get(id));
  });

  app.delete('/api/v1/products/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT id FROM products WHERE id = ?').get(id);
    if (!existing) {
      return sendProblem(res, 404, 'Product Not Found', `No product exists with id ${id}.`);
    }
    db.prepare('DELETE FROM orders WHERE product_id = ?').run(id);
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    productListCache.clear();
    res.status(204).end();
  });

  app.post('/api/v1/products/bulk', (req, res) => {
    const items = (req.body as { items?: unknown[] })?.items;
    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return sendProblem(res, 400, 'Invalid Bulk Payload', 'items must be a non-empty array of at most 50 items.');
    }
    const now = new Date().toISOString();
    const results = items.map((item, index) => {
      const parsed = ProductCreateSchema.safeParse(item);
      if (!parsed.success) {
        return { index, status: 400, error: parsed.error.flatten().fieldErrors };
      }
      const { name, category, price, stock } = parsed.data;
      const info = db
        .prepare('INSERT INTO products (name, category, price, stock, version, created_at) VALUES (?, ?, ?, ?, 1, ?)')
        .run(name, category, price, stock, now);
      return { index, status: 201, id: Number(info.lastInsertRowid) };
    });
    productListCache.clear();
    res.status(207).json({ results });
  });

  // ── Orders (ACID Transaction + Idempotency-Key + Outbox Event) ─────────
  app.get('/api/v1/orders', (_req, res) => {
    const rows = db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 50').all();
    res.json({ data: rows });
  });

  app.get('/api/v1/orders/:id', (req, res) => {
    const id = Number(req.params.id);
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!row) {
      return sendProblem(res, 404, 'Order Not Found', `No order exists with id ${id}.`);
    }
    res.json({
      ...row,
      _links: {
        self: { href: `/api/v1/orders/${id}` },
        collection: { href: '/api/v1/orders' },
      },
    });
  });

  const OrderCreateSchema = z.object({
    productId: z.number().int().positive(),
    quantity: z.number().int().positive().max(1000000),
  });

  app.post('/api/v1/orders', (req, res) => {
    const parsed = OrderCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendProblem(res, 400, 'Validation Failed', 'productId and positive quantity are required.');
    }

    const idemKey = typeof req.headers['idempotency-key'] === 'string' ? req.headers['idempotency-key'].trim() : '';
    const reqHash = sha256(JSON.stringify(parsed.data));

    if (idemKey) {
      const existing = db.prepare('SELECT * FROM idempotency_records WHERE key = ?').get(idemKey) as
        | { request_hash: string; status_code: number; response_body: string }
        | undefined;
      if (existing) {
        if (existing.request_hash !== reqHash) {
          return sendProblem(res, 409, 'Idempotency Key Conflict', 'Idempotency-Key was already used with a different request payload.');
        }
        res.setHeader('X-Idempotent-Replayed', 'true');
        return res.status(existing.status_code).json(JSON.parse(existing.response_body));
      }
    }

    const { productId, quantity } = parsed.data;
    const now = new Date().toISOString();

    try {
      db.exec('BEGIN IMMEDIATE');
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId) as
        | { id: number; price: number; stock: number }
        | undefined;
      if (!product) {
        db.exec('ROLLBACK');
        return sendProblem(res, 404, 'Product Not Found', `Product ${productId} does not exist.`);
      }
      const updateInfo = db
        .prepare('UPDATE products SET stock = stock - ?, version = version + 1 WHERE id = ? AND stock >= ?')
        .run(quantity, productId, quantity);
      if (updateInfo.changes === 0) {
        db.exec('ROLLBACK');
        return sendProblem(res, 409, 'Insufficient Stock', `Requested ${quantity}, but only ${product.stock} in stock.`);
      }

      const total = Number((product.price * quantity).toFixed(2));
      const orderInfo = db
        .prepare('INSERT INTO orders (user_id, product_id, quantity, total, status, idempotency_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(1, productId, quantity, total, 'confirmed', idemKey || null, now);
      const orderId = Number(orderInfo.lastInsertRowid);

      // Transactional Outbox Event
      db.prepare('INSERT INTO events (topic, partition_key, event_type, payload, created_at) VALUES (?, ?, ?, ?, ?)').run(
        'orders',
        `order-${orderId}`,
        'OrderCreated',
        JSON.stringify({ orderId, productId, quantity, total }),
        now
      );

      const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      if (idemKey) {
        db.prepare('INSERT INTO idempotency_records (key, request_hash, status_code, response_body, created_at) VALUES (?, ?, ?, ?, ?)').run(
          idemKey,
          reqHash,
          201,
          JSON.stringify(created),
          now
        );
      }
      db.exec('COMMIT');
      productListCache.clear();
      res.status(201).json(created);
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      sendProblem(res, 500, 'Transaction Failed', err instanceof Error ? err.message : 'Unknown DB error');
    }
  });

  // ── Students, Courses, Books ─────────────────────────────────────────────
  app.get('/api/v1/students', (req, res) => {
    const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20) || 20));
    const rows = db.prepare('SELECT * FROM students ORDER BY id ASC LIMIT ?').all(limit);
    res.json({ data: rows });
  });

  app.post('/api/v1/students', (req, res) => {
    const schema = z.object({ name: z.string().min(1), email: z.string().email(), major: z.string().min(1) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return sendProblem(res, 400, 'Validation Failed', 'Valid name, email, and major required.');
    try {
      const info = db
        .prepare('INSERT INTO students (name, email, major, created_at) VALUES (?, ?, ?, ?)')
        .run(parsed.data.name, parsed.data.email, parsed.data.major, new Date().toISOString());
      res.status(201).json(db.prepare('SELECT * FROM students WHERE id = ?').get(info.lastInsertRowid));
    } catch {
      sendProblem(res, 409, 'Duplicate Student', 'A student with that email already exists.');
    }
  });

  app.get('/api/v1/courses', (_req, res) => {
    res.json({ data: db.prepare('SELECT * FROM courses ORDER BY id ASC').all() });
  });

  app.get('/api/v1/books', (_req, res) => {
    res.json({ data: db.prepare('SELECT * FROM books ORDER BY id ASC').all() });
  });

  // ── Authentication & Authorization (JWT, Refresh Rotation, RBAC) ─────────
  app.post('/api/v1/auth/login', (req, res) => {
    const schema = z.object({ email: z.string().email(), password: z.string().min(1) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return sendProblem(res, 400, 'Validation Failed', 'Email and password are required.');
    }
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(parsed.data.email) as
      | { id: number; email: string; name: string; password_hash: string; role: string }
      | undefined;

    if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
      return sendProblem(res, 401, 'Unauthorized', 'Invalid email or password.');
    }

    const accessToken = signJwt({ sub: user.id, email: user.email, name: user.name, role: user.role }, JWT_SECRET, 900);
    const refreshToken = randomBytes(32).toString('hex');
    const familyId = randomUUID();
    const expiresAt = new Date(Date.now() + 7 * 86400 * 1000).toISOString();
    db.prepare('INSERT INTO refresh_tokens (user_id, token_hash, family_id, revoked, expires_at) VALUES (?, ?, ?, 0, ?)').run(
      user.id,
      sha256(refreshToken),
      familyId,
      expiresAt
    );

    res.json({
      tokenType: 'Bearer',
      expiresIn: 900,
      accessToken,
      refreshToken,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
  });

  app.post('/api/v1/auth/refresh', (req, res) => {
    const token = (req.body as { refreshToken?: string })?.refreshToken;
    if (!token || typeof token !== 'string') {
      return sendProblem(res, 401, 'Unauthorized', 'Refresh token is required.');
    }
    const hash = sha256(token);
    const row = db.prepare('SELECT * FROM refresh_tokens WHERE token_hash = ?').get(hash) as
      | { id: number; user_id: number; family_id: string; revoked: number; expires_at: string }
      | undefined;

    if (!row) {
      return sendProblem(res, 401, 'Unauthorized', 'Invalid refresh token.');
    }
    if (row.revoked === 1) {
      // Reuse detection: revoke entire token family
      db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE family_id = ?').run(row.family_id);
      return sendProblem(res, 401, 'Token Reuse Detected', 'Rotated refresh token was reused; entire session family revoked.');
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(row.user_id) as
      | { id: number; email: string; name: string; role: string }
      | undefined;
    if (!user) return sendProblem(res, 401, 'Unauthorized', 'User no longer exists.');

    db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE id = ?').run(row.id);
    const newRefresh = randomBytes(32).toString('hex');
    db.prepare('INSERT INTO refresh_tokens (user_id, token_hash, family_id, revoked, expires_at) VALUES (?, ?, ?, 0, ?)').run(
      user.id,
      sha256(newRefresh),
      row.family_id,
      new Date(Date.now() + 7 * 86400 * 1000).toISOString()
    );
    const accessToken = signJwt({ sub: user.id, email: user.email, name: user.name, role: user.role }, JWT_SECRET, 900);
    res.json({ tokenType: 'Bearer', expiresIn: 900, accessToken, refreshToken: newRefresh });
  });

  app.post('/api/v1/auth/logout', (req, res) => {
    const token = (req.body as { refreshToken?: string })?.refreshToken;
    if (token) {
      db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?').run(sha256(token));
    }
    res.json({ status: 'logged_out' });
  });

  app.get('/api/v1/auth/oauth/demo', (_req, res) => {
    res.json({
      flow: 'Authorization Code + PKCE (RFC 7636)',
      code_challenge_method: 'S256',
      code_challenge: 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
      state: 'demo-csrf-state-xyz',
      scope: 'openid profile email',
    });
  });

  app.get('/api/v1/users/me', (req, res) => {
    const claims = getBearerUser(req);
    if (!claims) {
      return sendProblem(res, 401, 'Unauthorized', 'Valid Bearer JWT required in Authorization header.');
    }
    res.json({ id: claims.sub, email: claims.email, name: claims.name, role: claims.role });
  });

  app.get('/api/v1/admin/audit', (req, res) => {
    const claims = getBearerUser(req);
    if (!claims) return sendProblem(res, 401, 'Unauthorized', 'Authentication required.');
    if (claims.role !== 'admin') {
      return sendProblem(res, 403, 'Forbidden', 'Admin role required for audit access.');
    }
    res.json({ status: 'ok', totalEvents: (db.prepare('SELECT COUNT(*) as c FROM events').get() as { c: number }).c });
  });

  // ── Notifications, Messages, Jobs, Files, Payments, Webhooks, Events ─────
  app.get('/api/v1/notifications', (_req, res) => {
    res.json({ data: db.prepare('SELECT * FROM notifications ORDER BY id DESC').all() });
  });

  app.get('/api/v1/notifications/long-poll', (req, res) => {
    const since = Number(req.query.since ?? 0) || 0;
    const rows = db.prepare('SELECT * FROM notifications WHERE id > ? ORDER BY id ASC').all(since);
    res.json({ data: rows, polledAt: new Date().toISOString() });
  });

  app.get('/api/v1/messages', (_req, res) => {
    res.json({ data: db.prepare('SELECT * FROM messages ORDER BY id ASC LIMIT 50').all() });
  });

  app.post('/api/v1/messages', (req, res) => {
    const schema = z.object({ room: z.string().min(1).default('general'), sender: z.string().min(1), text: z.string().min(1).max(500) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return sendProblem(res, 400, 'Validation Failed', 'sender and text are required.');
    const now = new Date().toISOString();
    const info = db
      .prepare('INSERT INTO messages (room, sender, text, created_at) VALUES (?, ?, ?, ?)')
      .run(parsed.data.room, parsed.data.sender, parsed.data.text, now);
    const msg = db.prepare('SELECT * FROM messages WHERE id = ?').get(info.lastInsertRowid);
    if (broadcastFn) broadcastFn({ type: 'chat.message', payload: msg });
    res.status(201).json(msg);
  });

  app.post('/api/v1/jobs', (req, res) => {
    const type = typeof (req.body as { type?: string })?.type === 'string' ? (req.body as { type: string }).type : 'export-catalog';
    const now = new Date().toISOString();
    const info = db
      .prepare('INSERT INTO jobs (type, status, result, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
      .run(type, 'queued', null, now, now);
    const jobId = Number(info.lastInsertRowid);

    // Async background worker transition
    setTimeout(() => {
      try {
        db.prepare('UPDATE jobs SET status = ?, result = ?, updated_at = ? WHERE id = ?').run(
          'completed',
          JSON.stringify({ processedAt: new Date().toISOString(), jobId, type }),
          new Date().toISOString(),
          jobId
        );
      } catch {
        // ignore if db closed in tests
      }
    }, 150);

    res.setHeader('Location', `/api/v1/jobs/${jobId}`);
    res.setHeader('Retry-After', '1');
    res.status(202).json({ id: jobId, type, status: 'queued', statusUrl: `/api/v1/jobs/${jobId}` });
  });

  app.get('/api/v1/jobs/:id', (req, res) => {
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(Number(req.params.id));
    if (!job) return sendProblem(res, 404, 'Job Not Found', 'Job does not exist.');
    res.json(job);
  });

  app.post('/api/v1/files/presign', (req, res) => {
    const schema = z.object({
      filename: z.string().min(1).max(120),
      contentType: z.enum(['application/pdf', 'image/png', 'image/jpeg', 'text/plain', 'application/json']),
      sizeBytes: z.number().int().positive().max(10 * 1024 * 1024),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return sendProblem(res, 400, 'File Validation Failed', 'Only approved safe MIME types (PDF, PNG, JPEG, TXT, JSON) up to 10MB are allowed.');
    }
    const key = `sandbox/${randomUUID()}-${parsed.data.filename.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    res.json({
      fileKey: key,
      uploadUrl: `https://object-storage.sandbox.local/${key}?signature=demo`,
      expiresInSeconds: 300,
    });
  });

  app.post('/api/v1/payments/simulate', (req, res) => {
    const schema = z.object({
      orderId: z.number().int().positive(),
      amountCents: z.number().int().positive(),
      currency: z.string().length(3).default('USD'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return sendProblem(res, 400, 'Invalid Payment Payload', 'amountCents must be a positive integer.');
    }
    const idemKey = typeof req.headers['idempotency-key'] === 'string' ? req.headers['idempotency-key'] : null;
    if (idemKey) {
      const existing = db.prepare('SELECT * FROM transactions WHERE idempotency_key = ?').get(idemKey);
      if (existing) {
        res.setHeader('X-Idempotent-Replayed', 'true');
        return res.status(201).json(existing);
      }
    }
    const info = db
      .prepare('INSERT INTO transactions (order_id, amount_cents, currency, status, idempotency_key, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(parsed.data.orderId, parsed.data.amountCents, parsed.data.currency, 'succeeded', idemKey, new Date().toISOString());
    res.status(201).json(db.prepare('SELECT * FROM transactions WHERE id = ?').get(info.lastInsertRowid));
  });

  app.post('/api/v1/webhooks/dispatch', (req, res) => {
    const schema = z.object({ event: z.string().min(1), target: z.string().min(1), payload: z.unknown() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return sendProblem(res, 400, 'Validation Failed', 'event, target, and payload are required.');
    const raw = JSON.stringify(parsed.data.payload ?? {});
    const sig = createHmac('sha256', WEBHOOK_SECRET).update(raw).digest('hex');
    const info = db
      .prepare('INSERT INTO webhook_deliveries (event, target, payload, signature, status_code, attempts, created_at) VALUES (?, ?, ?, ?, 200, 1, ?)')
      .run(parsed.data.event, parsed.data.target, raw, sig, new Date().toISOString());
    res.status(201).json(db.prepare('SELECT * FROM webhook_deliveries WHERE id = ?').get(info.lastInsertRowid));
  });

  app.get('/api/v1/webhooks/deliveries', (_req, res) => {
    res.json({ data: db.prepare('SELECT * FROM webhook_deliveries ORDER BY id DESC LIMIT 30').all() });
  });

  app.post('/api/v1/webhooks/verify', (req, res) => {
    const { payload, signature } = (req.body ?? {}) as { payload?: string; signature?: string };
    if (typeof payload !== 'string' || typeof signature !== 'string') {
      return sendProblem(res, 400, 'Validation Failed', 'payload and signature strings required.');
    }
    const expected = createHmac('sha256', WEBHOOK_SECRET).update(payload).digest('hex');
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return sendProblem(res, 401, 'Invalid Signature', 'HMAC-SHA256 webhook signature mismatch.');
    }
    res.json({ verified: true });
  });

  app.get('/api/v1/events', (req, res) => {
    const fromOffset = Math.max(0, Number(req.query.fromOffset ?? 0) || 0);
    const rows = db.prepare('SELECT * FROM events WHERE id >= ? ORDER BY id ASC LIMIT 50').all(fromOffset);
    res.json({ data: rows });
  });

  app.post('/api/v1/events/publish', (req, res) => {
    const schema = z.object({ topic: z.string().min(1), key: z.string().min(1), eventType: z.string().min(1), payload: z.unknown() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return sendProblem(res, 400, 'Validation Failed', 'topic, key, eventType, and payload required.');
    const info = db
      .prepare('INSERT INTO events (topic, partition_key, event_type, payload, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(parsed.data.topic, parsed.data.key, parsed.data.eventType, JSON.stringify(parsed.data.payload), new Date().toISOString());
    res.status(201).json(db.prepare('SELECT * FROM events WHERE id = ?').get(info.lastInsertRowid));
  });

  // ── Multi-Style APIs: GraphQL, SOAP, JSON-RPC / MCP, gRPC / Connect ─────
  app.post('/graphql', (req, res) => {
    const result = executeGraphQL(db, req.body ?? {});
    res.json(result);
  });

  app.get('/api/v1/soap', (req, res) => {
    if ('wsdl' in req.query) {
      return res.type('application/xml').send(`<?xml version="1.0"?>
<definitions name="ProductService" xmlns="http://schemas.xmlsoap.org/wsdl/">
  <message name="GetProductRequest"><part name="id" type="xsd:int"/></message>
  <message name="GetProductResponse"><part name="name" type="xsd:string"/></message>
  <portType name="ProductPort"><operation name="GetProduct"><input message="tns:GetProductRequest"/><output message="tns:GetProductResponse"/></operation></portType>
</definitions>`);
    }
    res.json({ message: 'Add ?wsdl to inspect the WSDL contract or POST XML to /api/v1/soap.' });
  });

  app.post('/api/v1/soap', (req, res) => {
    const xml = typeof req.body === 'string' ? req.body : '';
    const id = Number(xml.match(/<id>(\d+)<\/id>/)?.[1] ?? 1);
    const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as { id: number; name: string; price: number } | undefined;
    if (!prod) {
      return res.status(404).type('text/xml').send('<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><soap:Fault><faultstring>Product not found</faultstring></soap:Fault></soap:Body></soap:Envelope>');
    }
    res.type('text/xml').send(`<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><GetProductResponse><id>${prod.id}</id><name>${prod.name}</name><price>${prod.price}</price></GetProductResponse></soap:Body></soap:Envelope>`);
  });

  app.post('/api/v1/rpc', (req, res) => {
    const { jsonrpc, method, params, id } = (req.body ?? {}) as { jsonrpc?: string; method?: string; params?: Record<string, unknown>; id?: unknown };
    if (jsonrpc !== '2.0' || !method) {
      return res.json({ jsonrpc: '2.0', error: { code: -32600, message: 'Invalid Request' }, id: id ?? null });
    }
    if (method === 'products.get') {
      const pid = Number(params?.id ?? 1);
      const row = db.prepare('SELECT * FROM products WHERE id = ?').get(pid);
      return res.json({ jsonrpc: '2.0', result: row ?? null, id });
    }
    if (method === 'tools/list') {
      return res.json({
        jsonrpc: '2.0',
        result: {
          tools: [
            { name: 'products.get', description: 'Read a product by ID', inputSchema: { type: 'object', properties: { id: { type: 'integer' } }, required: ['id'] } },
          ],
        },
        id,
      });
    }
    res.json({ jsonrpc: '2.0', error: { code: -32601, message: `Method not found: ${method}` }, id });
  });

  app.get('/api/grpc/proto', (_req, res) => {
    res.type('text/plain').send(INVENTORY_PROTO);
  });

  app.post('/api/grpc/inventory.InventoryService/GetStock', (req, res) => {
    const productId = Number((req.body as { productId?: number })?.productId ?? 1);
    const prod = db.prepare('SELECT id, name, stock FROM products WHERE id = ?').get(productId) as
      | { id: number; name: string; stock: number }
      | undefined;
    if (!prod) return sendProblem(res, 404, 'NotFound (gRPC 5)', `Product ${productId} not found.`);
    const jsonPayload = { productId: prod.id, name: prod.name, stock: prod.stock };
    const jsonBytes = Buffer.byteLength(JSON.stringify(jsonPayload));
    const estimatedProtobufBytes = 2 + 2 + Buffer.byteLength(prod.name) + 2;
    res.json({
      ...jsonPayload,
      wireComparison: { jsonBytes, protobufBytes: estimatedProtobufBytes, savingsPercent: Math.round((1 - estimatedProtobufBytes / jsonBytes) * 100) },
    });
  });

  app.get('/api/grpc/inventory.InventoryService/WatchStock', (_req, res) => {
    const rows = db.prepare('SELECT id as productId, stock FROM products LIMIT 4').all();
    res.json({
      streamType: 'SERVER_STREAMING',
      frames: rows.map((r, idx) => ({ frameIndex: idx + 1, ...r, timestamp: new Date().toISOString() })),
    });
  });

  // ── Architecture Comparison, BFF, Monitoring, Debug Scenarios, SSE ───────
  app.get('/api/v1/architecture/compare', (req, res) => {
    const id = Number(req.query.productId ?? 1);
    const prod = db.prepare('SELECT id, name, price, stock FROM products WHERE id = ?').get(id) ?? { id: 1, name: 'Sample', price: 20, stock: 10 };
    const restBytes = Buffer.byteLength(JSON.stringify({ ...prod, _links: { self: `/api/v1/products/${id}` } }));
    const graphqlBytes = Buffer.byteLength(JSON.stringify({ data: { product: prod } }));
    const soapBytes = Buffer.byteLength(`<soap:Envelope><soap:Body><Product>${JSON.stringify(prod)}</Product></soap:Body></soap:Envelope>`);
    const grpcBytes = 18;
    res.json({
      operation: 'GetProduct(1)',
      styles: [
        { style: 'REST (HTTP+JSON)', responseBytes: restBytes, caching: 'Native HTTP Cache-Control/ETag', browserSupport: 'Native' },
        { style: 'GraphQL', responseBytes: graphqlBytes, caching: 'Client-normalized (POST)', browserSupport: 'Native' },
        { style: 'gRPC (Protobuf)', responseBytes: grpcBytes, caching: 'Manual / Application', browserSupport: 'Via Connect/gRPC-Web' },
        { style: 'SOAP (XML)', responseBytes: soapBytes, caching: 'None', browserSupport: 'Legacy' },
      ],
    });
  });

  app.get('/api/v1/architecture/topology', (_req, res) => {
    res.json({
      nodes: [
        { id: 'client', label: 'Web / Mobile Client', type: 'client' },
        { id: 'gateway', label: 'API Gateway', type: 'gateway' },
        { id: 'rest-api', label: 'REST + GraphQL Service', type: 'service' },
        { id: 'grpc-inv', label: 'gRPC Inventory Service', type: 'service' },
        { id: 'sqlite', label: 'Relational Database', type: 'database' },
      ],
      edges: [
        { from: 'client', to: 'gateway', protocol: 'HTTPS' },
        { from: 'gateway', to: 'rest-api', protocol: 'HTTP/1.1' },
        { from: 'rest-api', to: 'grpc-inv', protocol: 'HTTP/2 gRPC' },
        { from: 'rest-api', to: 'sqlite', protocol: 'SQL' },
      ],
    });
  });

  app.get('/api/v1/bff/dashboard', (_req, res) => {
    const productsCount = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
    const ordersCount = (db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number }).c;
    const unreadNotifications = (db.prepare('SELECT COUNT(*) as c FROM notifications WHERE read = 0').get() as { c: number }).c;
    res.json({
      summary: { productsCount, ordersCount, unreadNotifications },
      recentOrders: db.prepare('SELECT id, product_id, quantity, total, status FROM orders ORDER BY id DESC LIMIT 3').all(),
    });
  });

  app.get('/api/v1/telemetry/sensors', (_req, res) => {
    res.json({
      protocol: 'MQTT-equivalent JSON',
      sensors: [
        { topic: 'sensors/rack-a/temp', valueCelsius: 23.4, qos: 1, timestamp: new Date().toISOString() },
        { topic: 'sensors/rack-b/temp', valueCelsius: 24.1, qos: 1, timestamp: new Date().toISOString() },
      ],
    });
  });

  app.get('/api/v1/integrations/catalog', (req, res) => {
    const domain = String(req.query.domain ?? 'all');
    const items = [
      { domain: 'geospatial', standard: 'GeoJSON (RFC 7946)', sample: { type: 'Point', coordinates: [-122.4194, 37.7749] } },
      { domain: 'healthcare', standard: 'HL7 FHIR R4 (Synthetic)', sample: { resourceType: 'Patient', id: 'synthetic-101', active: true } },
      { domain: 'banking', standard: 'Open Banking FAPI (Synthetic)', sample: { accountId: 'syn-acct-1', balanceCents: 125000, currency: 'USD' } },
      { domain: 'developer', standard: 'GitHub REST / GraphQL', sample: { repo: 'api-universe/platform', openPullRequests: 3 } },
      { domain: 'blockchain', standard: 'Ethereum JSON-RPC', sample: { jsonrpc: '2.0', method: 'eth_blockNumber', id: 1 } },
    ];
    res.json({ data: domain === 'all' ? items : items.filter((i) => i.domain === domain) });
  });

  app.post('/api/v1/ai/search-demo', (req, res) => {
    const query = String((req.body as { query?: string })?.query ?? '').trim();
    if (!query) return sendProblem(res, 400, 'Validation Failed', 'query must be a non-empty string.');
    const corpus = [
      { moduleId: 44, title: 'Idempotency Keys & Duplicate Prevention', snippet: 'Use an Idempotency-Key header on POST requests to prevent double charging on retries.' },
      { moduleId: 45, title: 'Rate Limiting & Token Bucket', snippet: 'Return 429 Too Many Requests with Retry-After and X-RateLimit-Remaining headers.' },
      { moduleId: 89, title: 'Circuit Breakers & Timeouts', snippet: 'Wrap downstream dependencies with strict timeouts and Closed/Open/Half-Open circuit breakers.' },
      { moduleId: 34, title: 'JWT Claims & Signatures', snippet: 'JWTs are signed (header.payload.signature), not encrypted by default.' },
    ];
    const words = query.toLowerCase().split(/\s+/);
    const results = corpus
      .map((doc) => {
        const text = `${doc.title} ${doc.snippet}`.toLowerCase();
        const score = words.reduce((acc, w) => acc + (text.includes(w) ? 1 : 0), 0);
        return { ...doc, score };
      })
      .sort((a, b) => b.score - a.score);
    res.json({ query, mode: 'offline-deterministic-synthetic', results });
  });

  app.get('/api/v1/monitoring/metrics', (_req, res) => {
    const sorted = [...latencies].sort((a, b) => a - b);
    const pct = (p: number) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : 0);
    const availabilityPercent = totalRequests > 0 ? Number((((totalRequests - serverErrorCount) / totalRequests) * 100).toFixed(2)) : 100;
    res.json({
      source: 'measured-runtime',
      totalRequests,
      serverErrorCount,
      availabilityPercent,
      latencyMs: { p50: pct(0.5), p95: pct(0.95), p99: pct(0.99) },
      uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    });
  });

  app.get('/api/v1/debug/scenarios/:id', (req, res) => {
    const scenario = req.params.id;
    if (scenario === 'rate-limit') {
      res.setHeader('Retry-After', '5');
      return sendProblem(res, 429, 'Too Many Requests', 'Controlled rate-limit scenario triggered. Wait Retry-After seconds before retrying.');
    }
    if (scenario === 'service-unavailable') {
      res.setHeader('Retry-After', '10');
      return sendProblem(res, 503, 'Service Unavailable', 'Simulated upstream dependency outage.');
    }
    if (scenario === 'circuit-breaker') {
      return sendProblem(res, 503, 'Circuit Breaker OPEN', 'Downstream dependency failed 5 consecutive probes; circuit breaker failing fast.', req.originalUrl, {
        circuitState: 'OPEN',
      });
    }
    if (scenario === 'cache-fallback') {
      res.setHeader('X-Cache', 'BYPASS-FALLBACK');
      return res.json({ status: 'degraded-ok', source: 'primary-db-fallback', data: db.prepare('SELECT id, name, price FROM products LIMIT 3').all() });
    }
    if (scenario === 'timeout') {
      return sendProblem(res, 504, 'Gateway Timeout', 'Simulated upstream dependency exceeded 2000ms deadline.');
    }
    sendProblem(res, 404, 'Scenario Not Found', `Unknown debug scenario: ${scenario}`);
  });

  app.get('/api/v1/realtime/info', (req, res) => {
    const host = req.get('host') ?? 'localhost:4000';
    res.json({
      wsUrl: `ws://${host}/ws`,
      sseUrl: `http://${host}/api/v1/sse/stream`,
      channels: ['general', 'orders', 'telemetry'],
      closeCodes: { 1000: 'Normal Closure', 1006: 'Abnormal Drop', 1008: 'Policy Violation' },
    });
  });

  app.get('/api/v1/sse/stream', (req, res) => {
    if (req.query.demo === '1') {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      const frame1 = `id: 1\nevent: order.status\ndata: ${JSON.stringify({ orderId: 1, status: 'confirmed' })}\n\n`;
      const frame2 = `id: 2\nevent: order.status\ndata: ${JSON.stringify({ orderId: 1, status: 'shipped' })}\n\n`;
      return res.send(frame1 + frame2);
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let count = 1;
    res.write(`id: ${count}\nevent: connected\ndata: ${JSON.stringify({ message: 'SSE stream connected' })}\n\n`);
    const timer = setInterval(() => {
      count += 1;
      res.write(`id: ${count}\nevent: heartbeat\ndata: ${JSON.stringify({ tick: count, ts: new Date().toISOString() })}\n\n`);
      if (count >= 5) {
        clearInterval(timer);
        res.end();
      }
    }, 1000);
    req.on('close', () => clearInterval(timer));
  });

  // ── SSRF-Hardened Playground Proxy ───────────────────────────────────────
  app.post('/api/v1/playground/execute', async (req, res) => {
    const schema = z.object({
      method: z.enum(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']),
      url: z.string().min(1),
      headers: z.record(z.string()).optional(),
      body: z.unknown().optional(),
      timeoutMs: z.number().int().min(100).max(10000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return sendProblem(res, 400, 'Invalid Playground Request', 'Valid method and url required.');

    const blockReason = isBlockedSsrfHost(parsed.data.url);
    if (blockReason) {
      return sendProblem(res, 403, 'SSRF Protection Blocked Destination', blockReason);
    }

    const start = performance.now();
    try {
      const upstream = await fetch(parsed.data.url, {
        method: parsed.data.method,
        headers: parsed.data.headers,
        body: ['GET', 'HEAD', 'OPTIONS'].includes(parsed.data.method) || parsed.data.body === undefined
          ? undefined
          : typeof parsed.data.body === 'string'
            ? parsed.data.body
            : JSON.stringify(parsed.data.body),
        signal: AbortSignal.timeout(parsed.data.timeoutMs ?? 5000),
      });
      const text = await upstream.text();
      const durationMs = Number((performance.now() - start).toFixed(2));
      const respHeaders: Record<string, string> = {};
      upstream.headers.forEach((v, k) => {
        respHeaders[k] = v;
      });
      res.json({
        status: upstream.status,
        statusText: upstream.statusText,
        durationMs,
        sizeBytes: Buffer.byteLength(text),
        headers: respHeaders,
        body: text,
      });
    } catch (err) {
      sendProblem(res, 502, 'Upstream Error', err instanceof Error ? err.message : 'Request failed');
    }
  });

  // ── Isolated Coding Lab Notice (node:vm disabled for server security) ────
  app.post('/api/v1/lab/execute', (_req, res) => {
    return sendProblem(
      res,
      403,
      'Server-Side Arbitrary Code Execution Disabled',
      'Per security policy, node:vm is not treated as an isolation boundary for untrusted code. Use the browser-isolated Web Worker Coding Lab or deterministic curriculum exercises.'
    );
  });

  // 404 fallback
  app.use((req, res) => {
    sendProblem(res, 404, 'Endpoint Not Found', `No route matches ${req.method} ${req.originalUrl}`);
  });

  return {
    app,
    db,
    set broadcastWs(fn: ((payload: unknown) => void) | undefined) {
      broadcastFn = fn;
    },
  };
}
