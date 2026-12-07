import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

export interface SandboxProduct {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  version: number;
  created_at: string;
}

export interface SandboxOrder {
  id: number;
  user_id: number;
  product_id: number;
  quantity: number;
  total: number;
  status: string;
  idempotency_key: string | null;
  created_at: string;
}

interface SandboxStore {
  startedAt: number;
  totalRequests: number;
  serverErrorCount: number;
  latencies: number[];
  products: SandboxProduct[];
  orders: SandboxOrder[];
  students: Array<{ id: number; name: string; email: string; major: string; created_at: string }>;
  courses: Array<{ id: number; code: string; title: string; capacity: number; enrolled: number }>;
  books: Array<{ id: number; title: string; author: string; isbn: string; available: boolean }>;
  messages: Array<{ id: number; room: string; sender: string; text: string; created_at: string }>;
  notifications: Array<{ id: number; channel: string; title: string; body: string; read: number; created_at: string }>;
  events: Array<{ id: number; topic: string; partition_key: string; event_type: string; payload: string; created_at: string }>;
  jobs: Array<{ id: number; type: string; status: string; result: string | null; created_at: string; updated_at: string }>;
  transactions: Array<{ id: number; order_id: number; amount_cents: number; currency: string; status: string; idempotency_key: string | null; created_at: string }>;
  webhook_deliveries: Array<{ id: number; event: string; target: string; payload: string; signature: string; status_code: number; attempts: number; created_at: string }>;
  idempotency: Record<string, { requestHash: string; status: number; body: unknown }>;
  refreshTokens: Record<string, { userId: number; familyId: string; revoked: boolean }>;
  cache: Record<string, { body: unknown; etag: string; expiresAt: number }>;
  nextIds: Record<string, number>;
}

const g = globalThis as unknown as { __apiUniverseStore?: SandboxStore };

function createInitialStore(): SandboxStore {
  const now = new Date().toISOString();
  return {
    startedAt: Date.now(),
    totalRequests: 0,
    serverErrorCount: 0,
    latencies: [],
    products: [
      { id: 1, name: 'API Engineering Handbook', category: 'books', price: 34.99, stock: 25, version: 1, created_at: now },
      { id: 2, name: 'HTTP Semantics Field Guide', category: 'books', price: 24.5, stock: 40, version: 1, created_at: now },
      { id: 3, name: 'Distributed Systems Poster', category: 'posters', price: 18.0, stock: 15, version: 1, created_at: now },
      { id: 4, name: 'Protocol Buffers Reference Deck', category: 'cards', price: 14.99, stock: 60, version: 1, created_at: now },
      { id: 5, name: 'Mechanical Switch Tester', category: 'hardware', price: 29.0, stock: 12, version: 1, created_at: now },
      { id: 6, name: 'Zero-Trust Security Workbook', category: 'books', price: 39.99, stock: 18, version: 1, created_at: now },
    ],
    orders: [
      { id: 1, user_id: 1, product_id: 1, quantity: 1, total: 34.99, status: 'confirmed', idempotency_key: 'seed-order-1', created_at: now },
      { id: 2, user_id: 1, product_id: 2, quantity: 2, total: 49.0, status: 'shipped', idempotency_key: 'seed-order-2', created_at: now },
    ],
    students: [
      { id: 1, name: 'Grace Hopper', email: 'grace@apiuniverse.dev', major: 'Systems Engineering', created_at: now },
      { id: 2, name: 'Alan Turing', email: 'alan@apiuniverse.dev', major: 'Computer Science', created_at: now },
      { id: 3, name: 'Barbara Liskov', email: 'barbara@apiuniverse.dev', major: 'Distributed Systems', created_at: now },
    ],
    courses: [
      { id: 1, code: 'CS101', title: 'Internet & HTTP Foundations', capacity: 40, enrolled: 28 },
      { id: 2, code: 'CS204', title: 'RESTful API Architecture', capacity: 35, enrolled: 31 },
      { id: 3, code: 'CS350', title: 'Distributed Microservices & Sagas', capacity: 25, enrolled: 19 },
    ],
    books: [
      { id: 1, title: 'Designing Data-Intensive Applications', author: 'Martin Kleppmann', isbn: '978-1449373320', available: true },
      { id: 2, title: 'RESTful Web APIs', author: 'Leonard Richardson', isbn: '978-1449358068', available: true },
      { id: 3, title: 'Building Microservices', author: 'Sam Newman', isbn: '978-1492034025', available: false },
    ],
    messages: [
      { id: 1, room: 'general', sender: 'Prof. Vance', text: 'Welcome to the API Universe Real-Time Laboratory!', created_at: now },
      { id: 2, room: 'general', sender: 'Demo Student', text: 'Testing live message delivery.', created_at: now },
    ],
    notifications: [
      { id: 1, channel: 'system', title: 'Sandbox Ready', body: 'Your educational API sandbox is online.', read: 0, created_at: now },
      { id: 2, channel: 'orders', title: 'Order #1 Confirmed', body: 'API Engineering Handbook order confirmed.', read: 0, created_at: now },
    ],
    events: [
      { id: 1, topic: 'orders', partition_key: 'order-1', event_type: 'OrderCreated', payload: JSON.stringify({ orderId: 1, productId: 1, quantity: 1 }), created_at: now },
      { id: 2, topic: 'delivery', partition_key: 'order-2', event_type: 'OrderShipped', payload: JSON.stringify({ orderId: 2, carrier: 'Express' }), created_at: now },
    ],
    jobs: [
      { id: 1, type: 'export-catalog', status: 'completed', result: JSON.stringify({ exportedRows: 6, format: 'csv' }), created_at: now, updated_at: now },
    ],
    transactions: [],
    webhook_deliveries: [],
    idempotency: {},
    refreshTokens: {},
    cache: {},
    nextIds: { products: 7, orders: 3, students: 4, messages: 3, events: 3, jobs: 2, transactions: 1, webhook_deliveries: 1 },
  };
}

export function getStore(): SandboxStore {
  if (!g.__apiUniverseStore) {
    g.__apiUniverseStore = createInitialStore();
  }
  return g.__apiUniverseStore;
}

export function resetStore(): SandboxStore {
  g.__apiUniverseStore = createInitialStore();
  return g.__apiUniverseStore;
}

const JWT_SECRET = process.env.JWT_SECRET ?? 'api-universe-edu-sandbox-secret';
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET ?? 'whsec_api_universe_sandbox_key';

function b64u(input: string | Buffer): string {
  return Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

export function signDemoJwt(user: { id: number; email: string; name: string; role: string }): string {
  const now = Math.floor(Date.now() / 1000);
  const header = b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64u(JSON.stringify({ sub: user.id, email: user.email, name: user.name, role: user.role, iss: 'api-universe', iat: now, exp: now + 900 }));
  const sig = b64u(createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest());
  return `${header}.${body}.${sig}`;
}

export function verifyDemoJwt(authHeader: string | null): { sub: number; email: string; name: string; role: string } | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const parts = authHeader.slice(7).trim().split('.');
  if (parts.length !== 3) return null;
  const [h, b, s] = parts;
  const expected = b64u(createHmac('sha256', JWT_SECRET).update(`${h}.${b}`).digest());
  const ab = Buffer.from(s);
  const bb = Buffer.from(expected);
  if (ab.length !== bb.length || !timingSafeEqual(ab, bb)) return null;
  try {
    const claims = JSON.parse(Buffer.from(b.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    if (claims.exp < Math.floor(Date.now() / 1000)) return null;
    return claims;
  } catch {
    return null;
  }
}

export function signWebhook(payload: string): string {
  return createHmac('sha256', WEBHOOK_SECRET).update(payload).digest('hex');
}

export function verifyWebhook(payload: string, sig: string): boolean {
  const expected = signWebhook(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function recordMetric(durationMs: number, status: number): void {
  const store = getStore();
  store.totalRequests += 1;
  if (status >= 500) store.serverErrorCount += 1;
  store.latencies.push(Number(durationMs.toFixed(2)));
  if (store.latencies.length > 300) store.latencies.shift();
}

export function nextId(table: string): number {
  const store = getStore();
  const id = store.nextIds[table] ?? 1;
  store.nextIds[table] = id + 1;
  return id;
}

export function generateUuid(): string {
  return randomUUID();
}
