import type {
  Product,
  ProductsListResponse,
  ProductsLookupByCodeResponse,
  ProductCreateRequest,
  ProductUpdateRequest,
  SimpleOkResponse
} from '../../shared/ipc';
import { getDatabase } from '../db/database';

function mapProductRow(row: any): Product {
  return {
    id: row.id,
    product_code: row.product_code,
    name: row.name,
    price: Number(row.price),
    price_full: Number(row.price_full ?? row.price),
    modifiers_allowed: Boolean(row.modifiers_allowed)
  };
}

export function listProducts(): ProductsListResponse {
  try {
    const db = getDatabase();
    const rows = db
      .prepare(
        `SELECT id, product_code, name, price, price_full, modifiers_allowed
         FROM products
         ORDER BY name ASC`
      )
      .all();
    return { ok: true, products: rows.map(mapProductRow) };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to list products' };
  }
}

export function lookupProductByCode(
  product_code: string
): ProductsLookupByCodeResponse {
  try {
    if (!product_code) return { ok: false, error: 'Product code required' };
    const db = getDatabase();
    const row = db
      .prepare(
        `SELECT id, product_code, name, price, price_full, modifiers_allowed
         FROM products
         WHERE product_code = ?`
      )
      .get(product_code);

    if (!row) return { ok: false, error: 'Product not found' };
    return { ok: true, product: mapProductRow(row) };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to lookup product' };
  }
}

export function createProduct(req: ProductCreateRequest): SimpleOkResponse {
  try {
    const db = getDatabase();
    const insert = db.prepare(
      `INSERT INTO products (product_code, name, price, price_full, modifiers_allowed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    );
    insert.run(req.product_code, req.name, req.price, req.price_full, req.modifiers_allowed ? 1 : 0);
    return { ok: true };
  } catch (e: any) {
    const msg = e?.message ?? 'Failed to create product';
    return { ok: false, error: msg };
  }
}

export function updateProduct(req: ProductUpdateRequest): SimpleOkResponse {
  try {
    const db = getDatabase();
    const update = db.prepare(
      `UPDATE products
       SET product_code = ?, name = ?, price = ?, price_full = ?, modifiers_allowed = ?, updated_at = datetime('now')
       WHERE id = ?`
    );
    const info = update.run(
      req.product_code,
      req.name,
      req.price,
      req.price_full,
      req.modifiers_allowed ? 1 : 0,
      req.id
    );
    if (info.changes === 0) return { ok: false, error: 'Product not found' };
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to update product' };
  }
}

export function deleteProduct(id: number): SimpleOkResponse {
  try {
    const db = getDatabase();
    const del = db.prepare(`DELETE FROM products WHERE id = ?`);
    const info = del.run(id);
    if (info.changes === 0) return { ok: false, error: 'Product not found' };
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to delete product' };
  }
}
