import { DatabaseSync } from 'node:sqlite';
import { createHash, scryptSync, randomBytes } from 'node:crypto';

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const derived = scryptSync(password, salt, 64).toString('hex');
  return key === derived;
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function createDatabase(dbPath: string = ':memory:'): DatabaseSync {
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  initializeSchema(db);
  seedDatabase(db);
  return db;
}

export function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      family_id TEXT NOT NULL,
      revoked INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price REAL NOT NULL CHECK (price > 0),
      stock INTEGER NOT NULL CHECK (stock >= 0),
      version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      total REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed',
      idempotency_key TEXT UNIQUE,
      created_at TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      major TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      capacity INTEGER NOT NULL,
      enrolled INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      isbn TEXT NOT NULL UNIQUE,
      available INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room TEXT NOT NULL,
      sender TEXT NOT NULL,
      text TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic TEXT NOT NULL,
      partition_key TEXT NOT NULL,
      event_type TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      status TEXT NOT NULL,
      result TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
      currency TEXT NOT NULL,
      status TEXT NOT NULL,
      idempotency_key TEXT UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS webhook_deliveries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event TEXT NOT NULL,
      target TEXT NOT NULL,
      payload TEXT NOT NULL,
      signature TEXT NOT NULL,
      status_code INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS idempotency_records (
      key TEXT PRIMARY KEY,
      request_hash TEXT NOT NULL,
      status_code INTEGER NOT NULL,
      response_body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

export function seedDatabase(db: DatabaseSync): void {
  const userCount = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  if (userCount > 0) return;

  const now = new Date().toISOString();

  const insertUser = db.prepare('INSERT INTO users (email, name, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)');
  insertUser.run('student@apiuniverse.dev', 'Demo Student', hashPassword('Password123!'), 'student', now);
  insertUser.run('instructor@apiuniverse.dev', 'Prof. Elena Vance', hashPassword('Password123!'), 'instructor', now);
  insertUser.run('admin@apiuniverse.dev', 'Platform Admin', hashPassword('AdminPass123!'), 'admin', now);

  const insertProduct = db.prepare('INSERT INTO products (name, category, price, stock, version, created_at) VALUES (?, ?, ?, ?, 1, ?)');
  insertProduct.run('API Engineering Handbook', 'books', 34.99, 25, now);
  insertProduct.run('HTTP Semantics Field Guide', 'books', 24.5, 40, now);
  insertProduct.run('Distributed Systems Poster', 'posters', 18.0, 15, now);
  insertProduct.run('Protocol Buffers Reference Deck', 'cards', 14.99, 60, now);
  insertProduct.run('Mechanical Switch Tester', 'hardware', 29.0, 12, now);
  insertProduct.run('Zero-Trust Security Workbook', 'books', 39.99, 18, now);

  const insertOrder = db.prepare('INSERT INTO orders (user_id, product_id, quantity, total, status, idempotency_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
  insertOrder.run(1, 1, 1, 34.99, 'confirmed', 'seed-order-1', now);
  insertOrder.run(1, 2, 2, 49.0, 'shipped', 'seed-order-2', now);

  const insertStudent = db.prepare('INSERT INTO students (name, email, major, created_at) VALUES (?, ?, ?, ?)');
  insertStudent.run('Grace Hopper', 'grace@apiuniverse.dev', 'Systems Engineering', now);
  insertStudent.run('Alan Turing', 'alan@apiuniverse.dev', 'Computer Science', now);
  insertStudent.run('Barbara Liskov', 'barbara@apiuniverse.dev', 'Distributed Systems', now);

  const insertCourse = db.prepare('INSERT INTO courses (code, title, capacity, enrolled) VALUES (?, ?, ?, ?)');
  insertCourse.run('CS101', 'Internet & HTTP Foundations', 40, 28);
  insertCourse.run('CS204', 'RESTful API Architecture', 35, 31);
  insertCourse.run('CS350', 'Distributed Microservices & Sagas', 25, 19);

  const insertBook = db.prepare('INSERT INTO books (title, author, isbn, available) VALUES (?, ?, ?, ?)');
  insertBook.run('Designing Data-Intensive Applications', 'Martin Kleppmann', '978-1449373320', 1);
  insertBook.run('RESTful Web APIs', 'Leonard Richardson', '978-1449358068', 1);
  insertBook.run('Building Microservices', 'Sam Newman', '978-1492034025', 0);

  const insertMessage = db.prepare('INSERT INTO messages (room, sender, text, created_at) VALUES (?, ?, ?, ?)');
  insertMessage.run('general', 'Prof. Vance', 'Welcome to the API Universe WebSocket Laboratory!', now);
  insertMessage.run('general', 'Demo Student', 'Testing live full-duplex frames.', now);

  const insertNotification = db.prepare('INSERT INTO notifications (channel, title, body, read, created_at) VALUES (?, ?, ?, 0, ?)');
  insertNotification.run('system', 'Sandbox Ready', 'Your isolated SQLite educational database is seeded and online.', now);
  insertNotification.run('orders', 'Order #1 Confirmed', 'API Engineering Handbook order confirmed.', now);

  const insertEvent = db.prepare('INSERT INTO events (topic, partition_key, event_type, payload, created_at) VALUES (?, ?, ?, ?, ?)');
  insertEvent.run('orders', 'order-1', 'OrderCreated', JSON.stringify({ orderId: 1, productId: 1, quantity: 1 }), now);
  insertEvent.run('delivery', 'order-2', 'OrderShipped', JSON.stringify({ orderId: 2, carrier: 'Express' }), now);

  const insertJob = db.prepare('INSERT INTO jobs (type, status, result, created_at, updated_at) VALUES (?, ?, ?, ?, ?)');
  insertJob.run('export-catalog', 'completed', JSON.stringify({ exportedRows: 6, format: 'csv' }), now, now);
}

export function resetDatabase(db: DatabaseSync): void {
  db.exec(`
    DELETE FROM idempotency_records;
    DELETE FROM webhook_deliveries;
    DELETE FROM transactions;
    DELETE FROM jobs;
    DELETE FROM events;
    DELETE FROM notifications;
    DELETE FROM messages;
    DELETE FROM books;
    DELETE FROM courses;
    DELETE FROM students;
    DELETE FROM orders;
    DELETE FROM products;
    DELETE FROM refresh_tokens;
    DELETE FROM users;
    DELETE FROM sqlite_sequence;
  `);
  seedDatabase(db);
}
