import { NextRequest, NextResponse } from 'next/server';
import { getStore, nextId } from '@/lib/serverless-sandbox';

const VALID_PRODUCT_FIELDS = new Set(['id', 'name', 'category', 'price', 'stock', 'version', 'created_at']);
const VALID_BOOK_FIELDS = new Set(['id', 'title', 'author', 'isbn', 'available']);
const VALID_ORDER_FIELDS = new Set(['id', 'product_id', 'productId', 'quantity', 'total', 'status', 'product']);

interface SelectedField {
  alias: string;
  field: string;
}

function parseAliasedFields(selectionBody: string): SelectedField[] {
  const tokens: SelectedField[] = [];
  // Match optional `alias: field` or plain `field`
  const re = /(?:([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*)?([a-zA-Z_][a-zA-Z0-9_]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(selectionBody)) !== null) {
    const alias = m[1] ?? m[2];
    const field = m[2];
    tokens.push({ alias, field });
  }
  return tokens;
}

function pickAliasedFields(
  obj: Record<string, unknown>,
  fields: SelectedField[],
  validSet: Set<string>,
  typeName: string
): { picked?: Record<string, unknown>; error?: string } {
  const out: Record<string, unknown> = {};
  for (const { alias, field } of fields) {
    if (!validSet.has(field)) {
      return { error: `Cannot query field "${field}" on type "${typeName}".` };
    }
    if (field === 'productId' && !('productId' in obj) && 'product_id' in obj) {
      out[alias] = obj.product_id;
    } else if (field in obj) {
      out[alias] = obj[field];
    }
  }
  return { picked: out };
}

export async function POST(req: NextRequest) {
  const store = getStore();
  let body: { query?: string; variables?: Record<string, unknown> } = {};
  try {
    body = (await req.json()) as { query?: string; variables?: Record<string, unknown> };
  } catch {
    return NextResponse.json({ errors: [{ message: 'Invalid JSON body.' }] }, { status: 400 });
  }

  const rawQuery = (body.query ?? '').trim();
  const vars = body.variables ?? {};
  if (!rawQuery) return NextResponse.json({ errors: [{ message: 'GraphQL query is required.' }] });

  if (rawQuery.startsWith('mutation')) {
    const m = rawQuery.match(/(?:([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*)?createProduct\s*\(([^)]+)\)\s*\{([^}]*)\}/);
    if (!m) return NextResponse.json({ errors: [{ message: 'Unsupported mutation.' }] });
    const rootKey = m[1] ?? 'createProduct';
    const selFields = parseAliasedFields(m[3]);
    const name = m[2].match(/name\s*:\s*"([^"]+)"/)?.[1] ?? (typeof vars.name === 'string' ? vars.name : 'GraphQL Product');
    const category = m[2].match(/category\s*:\s*"([^"]+)"/)?.[1] ?? (typeof vars.category === 'string' ? vars.category : 'books');
    const price = Number(m[2].match(/price\s*:\s*([0-9.]+)/)?.[1] ?? vars.price ?? 25);
    const stock = Number(m[2].match(/stock\s*:\s*([0-9]+)/)?.[1] ?? vars.stock ?? 10);
    const created = {
      id: nextId('products'),
      name,
      category,
      price,
      stock,
      version: 1,
      created_at: new Date().toISOString(),
    };
    const fieldsToUse = selFields.length ? selFields : [{ alias: 'id', field: 'id' }, { alias: 'name', field: 'name' }];
    const res = pickAliasedFields(created as unknown as Record<string, unknown>, fieldsToUse, VALID_PRODUCT_FIELDS, 'Product');
    if (res.error) return NextResponse.json({ errors: [{ message: res.error }] });
    store.products.push(created);
    return NextResponse.json({ data: { [rootKey]: res.picked } });
  }

  // Single product(id: ...) with optional root alias & field aliases
  const single = rawQuery.match(/(?:([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*)?product\s*\(([^)]+)\)\s*\{([^}]*)\}/);
  if (single) {
    const rootKey = single[1] ?? 'product';
    const selFields = parseAliasedFields(single[3]);
    const idLit = single[2].match(/id\s*:\s*([0-9]+)/)?.[1];
    const idVar = single[2].match(/id\s*:\s*\$([a-zA-Z0-9_]+)/)?.[1];
    const id = Number(idLit ?? (idVar ? vars[idVar] : 1));
    const found = store.products.find((p) => p.id === id) as Record<string, unknown> | undefined;
    if (!found) {
      return NextResponse.json({ data: { [rootKey]: null } });
    }
    const res = pickAliasedFields(
      found,
      selFields.length ? selFields : [{ alias: 'id', field: 'id' }, { alias: 'name', field: 'name' }],
      VALID_PRODUCT_FIELDS,
      'Product'
    );
    if (res.error) return NextResponse.json({ errors: [{ message: res.error }] });
    return NextResponse.json({ data: { [rootKey]: res.picked } });
  }

  // Books query
  const booksMatch = rawQuery.match(/(?:([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*)?books(?:\s*\([^)]*\))?\s*\{([^}]*)\}/);
  if (booksMatch) {
    const rootKey = booksMatch[1] ?? 'books';
    const selFields = parseAliasedFields(booksMatch[2]);
    const pickedList: Array<Record<string, unknown>> = [];
    for (const b of store.books) {
      const res = pickAliasedFields(
        b as unknown as Record<string, unknown>,
        selFields.length ? selFields : [{ alias: 'id', field: 'id' }, { alias: 'title', field: 'title' }],
        VALID_BOOK_FIELDS,
        'Book'
      );
      if (res.error) return NextResponse.json({ errors: [{ message: res.error }] });
      pickedList.push(res.picked!);
    }
    return NextResponse.json({ data: { [rootKey]: pickedList } });
  }

  // Orders query
  const ordersMatch = rawQuery.match(/(?:([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*)?orders(?:\s*\([^)]*\))?\s*\{([\s\S]*)\}\s*\}?$/);
  if (ordersMatch) {
    const rootKey = ordersMatch[1] ?? 'orders';
    const bodyStr = ordersMatch[2];
    const nestedMatch = bodyStr.match(/product\s*\{([^}]*)\}/);
    const cleaned = nestedMatch ? bodyStr.replace(nestedMatch[0], ' product ') : bodyStr;
    const selFields = parseAliasedFields(cleaned);
    const nestedFields = nestedMatch ? parseAliasedFields(nestedMatch[1]) : [];
    const outOrders: Array<Record<string, unknown>> = [];
    for (const o of store.orders) {
      const orderObj: Record<string, unknown> = {
        ...o,
        product: store.products.find((p) => p.id === o.product_id) ?? null,
      };
      const res = pickAliasedFields(orderObj, selFields, VALID_ORDER_FIELDS, 'Order');
      if (res.error) return NextResponse.json({ errors: [{ message: res.error }] });
      if (nestedMatch && orderObj.product) {
        const prodRes = pickAliasedFields(
          orderObj.product as Record<string, unknown>,
          nestedFields,
          VALID_PRODUCT_FIELDS,
          'Product'
        );
        if (prodRes.error) return NextResponse.json({ errors: [{ message: prodRes.error }] });
        const productAlias = selFields.find((f) => f.field === 'product')?.alias ?? 'product';
        res.picked![productAlias] = prodRes.picked;
      }
      outOrders.push(res.picked!);
    }
    return NextResponse.json({ data: { [rootKey]: outOrders } });
  }

  // Products list query
  const prodsMatch = rawQuery.match(/(?:([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*)?products(?:\s*\(([^)]*)\))?\s*\{([^}]*)\}/);
  if (prodsMatch) {
    const rootKey = prodsMatch[1] ?? 'products';
    const argStr = prodsMatch[2] ?? '';
    const selFields = parseAliasedFields(prodsMatch[3]);
    const limit = Math.min(50, Math.max(1, Number(argStr.match(/limit\s*:\s*([0-9]+)/)?.[1] ?? vars.limit ?? 20)));
    const pickedList: Array<Record<string, unknown>> = [];
    for (const p of store.products.slice(0, limit)) {
      const res = pickAliasedFields(
        p as unknown as Record<string, unknown>,
        selFields.length ? selFields : [{ alias: 'id', field: 'id' }, { alias: 'name', field: 'name' }],
        VALID_PRODUCT_FIELDS,
        'Product'
      );
      if (res.error) return NextResponse.json({ errors: [{ message: res.error }] });
      pickedList.push(res.picked!);
    }
    return NextResponse.json({ data: { [rootKey]: pickedList } });
  }

  return NextResponse.json({ errors: [{ message: 'Query syntax not recognized. Try query { product(id: 1) { id name } }.' }] });
}
