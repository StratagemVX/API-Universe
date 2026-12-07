import type { DatabaseSync } from 'node:sqlite';

interface GraphQLRequest {
  query: string;
  variables?: Record<string, unknown>;
}

const VALID_PRODUCT_FIELDS = new Set(['id', 'name', 'category', 'price', 'stock', 'version', 'created_at']);
const VALID_BOOK_FIELDS = new Set(['id', 'title', 'author', 'isbn', 'available']);
const VALID_ORDER_FIELDS = new Set(['id', 'productId', 'quantity', 'total', 'status', 'product']);

interface SelectedField {
  alias: string;
  field: string;
}

function parseAliasedFields(selectionBody: string): SelectedField[] {
  const tokens: SelectedField[] = [];
  const re = /(?:([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*)?([a-zA-Z_][a-zA-Z0-9_]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(selectionBody)) !== null) {
    tokens.push({ alias: m[1] ?? m[2], field: m[2] });
  }
  return tokens;
}

function pickFields(obj: Record<string, unknown>, fields: Array<string | SelectedField>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const item of fields) {
    const alias = typeof item === 'string' ? item : item.alias;
    const field = typeof item === 'string' ? item : item.field;
    if (field in obj) out[alias] = obj[field];
  }
  return out;
}

function parseSelectionSet(body: string): { fields: string[]; nestedProductFields: string[] } {
  const fields: string[] = [];
  let nestedProductFields: string[] = [];

  const nestedMatch = body.match(/product\s*\{([^}]*)\}/);
  let cleaned = body;
  if (nestedMatch) {
    nestedProductFields = nestedMatch[1]
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean);
    cleaned = body.replace(nestedMatch[0], ' product ');
  }

  for (const token of cleaned.trim().split(/[\s,]+/)) {
    if (token) fields.push(token);
  }
  return { fields, nestedProductFields };
}

export function executeGraphQL(db: DatabaseSync, reqBody: GraphQLRequest): {
  data?: Record<string, unknown>;
  errors?: Array<{ message: string }>;
} {
  const rawQuery = (reqBody.query ?? '').trim();
  const vars = reqBody.variables ?? {};

  if (!rawQuery) {
    return { errors: [{ message: 'GraphQL query string is required.' }] };
  }

  // Mutation: createProduct
  if (rawQuery.startsWith('mutation')) {
    const argsMatch = rawQuery.match(/createProduct\s*\(([^)]+)\)\s*\{([^}]*)\}/);
    if (!argsMatch) {
      return { errors: [{ message: 'Unsupported mutation. Try createProduct(name: "...", category: "...", price: 20, stock: 5) { id name }.' }] };
    }
    const argsStr = argsMatch[1];
    const selFields = argsMatch[2].trim().split(/[\s,]+/).filter(Boolean);
    for (const f of selFields) {
      if (!VALID_PRODUCT_FIELDS.has(f)) {
        return { errors: [{ message: `Cannot query field "${f}" on type "Product".` }] };
      }
    }

    const name = argsStr.match(/name\s*:\s*"([^"]+)"/)?.[1] ?? (typeof vars.name === 'string' ? vars.name : '');
    const category = argsStr.match(/category\s*:\s*"([^"]+)"/)?.[1] ?? (typeof vars.category === 'string' ? vars.category : 'general');
    const price = Number(argsStr.match(/price\s*:\s*([0-9.]+)/)?.[1] ?? vars.price ?? 0);
    const stock = Number(argsStr.match(/stock\s*:\s*([0-9]+)/)?.[1] ?? vars.stock ?? 0);

    if (!name || !(price > 0) || stock < 0) {
      return { errors: [{ message: 'Invalid arguments for createProduct: name, positive price, and non-negative stock required.' }] };
    }

    const now = new Date().toISOString();
    const info = db
      .prepare('INSERT INTO products (name, category, price, stock, version, created_at) VALUES (?, ?, ?, ?, 1, ?)')
      .run(name, category, price, stock, now);
    const created = db.prepare('SELECT * FROM products WHERE id = ?').get(info.lastInsertRowid) as Record<string, unknown>;
    return { data: { createProduct: pickFields(created, selFields.length ? selFields : ['id', 'name']) } };
  }

  // Query: product(id: ...) with optional root alias & field aliases
  const singleProdMatch = rawQuery.match(/(?:([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*)?product\s*\(([^)]+)\)\s*\{([^}]*)\}/);
  if (singleProdMatch) {
    const rootKey = singleProdMatch[1] ?? 'product';
    const argStr = singleProdMatch[2];
    const selFields = parseAliasedFields(singleProdMatch[3]);
    for (const f of selFields) {
      if (!VALID_PRODUCT_FIELDS.has(f.field)) {
        return { errors: [{ message: `Cannot query field "${f.field}" on type "Product".` }] };
      }
    }
    const idLit = argStr.match(/id\s*:\s*([0-9]+)/)?.[1];
    const idVar = argStr.match(/id\s*:\s*\$([a-zA-Z0-9_]+)/)?.[1];
    const id = Number(idLit ?? (idVar ? vars[idVar] : 0));
    const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return { data: { [rootKey]: row ? pickFields(row, selFields) : null } };
  }

  // Query: products(limit: ...)
  const prodsMatch = rawQuery.match(/products(?:\s*\(([^)]*)\))?\s*\{([^}]*)\}/);
  if (prodsMatch) {
    const argStr = prodsMatch[1] ?? '';
    const selFields = prodsMatch[2].trim().split(/[\s,]+/).filter(Boolean);
    for (const f of selFields) {
      if (!VALID_PRODUCT_FIELDS.has(f)) {
        return { errors: [{ message: `Cannot query field "${f}" on type "Product".` }] };
      }
    }
    const limit = Math.min(50, Math.max(1, Number(argStr.match(/limit\s*:\s*([0-9]+)/)?.[1] ?? vars.limit ?? 20)));
    const rows = db.prepare('SELECT * FROM products ORDER BY id ASC LIMIT ?').all(limit) as Record<string, unknown>[];
    return { data: { products: rows.map((r) => pickFields(r, selFields)) } };
  }

  // Query: books
  const booksMatch = rawQuery.match(/books(?:\s*\([^)]*\))?\s*\{([^}]*)\}/);
  if (booksMatch) {
    const selFields = booksMatch[1].trim().split(/[\s,]+/).filter(Boolean);
    for (const f of selFields) {
      if (!VALID_BOOK_FIELDS.has(f)) {
        return { errors: [{ message: `Cannot query field "${f}" on type "Book".` }] };
      }
    }
    const rows = db.prepare('SELECT * FROM books ORDER BY id ASC').all() as Record<string, unknown>[];
    return {
      data: {
        books: rows.map((r) =>
          pickFields({ ...r, available: Boolean(r.available) }, selFields)
        ),
      },
    };
  }

  // Query: orders
  const ordersMatch = rawQuery.match(/orders(?:\s*\([^)]*\))?\s*\{([\s\S]*)\}/);
  if (ordersMatch) {
    const { fields, nestedProductFields } = parseSelectionSet(ordersMatch[1]);
    for (const f of fields) {
      if (!VALID_ORDER_FIELDS.has(f)) {
        return { errors: [{ message: `Cannot query field "${f}" on type "Order".` }] };
      }
    }
    for (const pf of nestedProductFields) {
      if (!VALID_PRODUCT_FIELDS.has(pf)) {
        return { errors: [{ message: `Cannot query field "${pf}" on type "Product".` }] };
      }
    }
    const rows = db.prepare('SELECT * FROM orders ORDER BY id ASC LIMIT 25').all() as Array<{
      id: number;
      product_id: number;
      quantity: number;
      total: number;
      status: string;
    }>;
    const products = db.prepare('SELECT * FROM products').all() as Array<Record<string, unknown>>;
    const prodMap = new Map(products.map((p) => [Number(p.id), p]));

    const result = rows.map((o) => {
      const prod = prodMap.get(o.product_id);
      const shaped: Record<string, unknown> = {
        id: o.id,
        productId: o.product_id,
        quantity: o.quantity,
        total: o.total,
        status: o.status,
        product: prod ? pickFields(prod, nestedProductFields.length ? nestedProductFields : ['id', 'name']) : null,
      };
      return pickFields(shaped, fields);
    });
    return { data: { orders: result } };
  }

  return { errors: [{ message: 'Unknown root query field. Available: products, product(id), books, orders, createProduct.' }] };
}
