"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listProducts = listProducts;
exports.lookupProductByCode = lookupProductByCode;
exports.createProduct = createProduct;
exports.updateProduct = updateProduct;
exports.deleteProduct = deleteProduct;
const database_1 = require("../db/database");
function mapProductRow(row) {
    return {
        id: row.id,
        product_code: row.product_code,
        name: row.name,
        price: Number(row.price),
        price_full: Number(row.price_full ?? row.price),
        modifiers_allowed: Boolean(row.modifiers_allowed)
    };
}
function listProducts() {
    try {
        const db = (0, database_1.getDatabase)();
        const rows = db
            .prepare(`SELECT id, product_code, name, price, price_full, modifiers_allowed
         FROM products
         ORDER BY name ASC`)
            .all();
        return { ok: true, products: rows.map(mapProductRow) };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to list products' };
    }
}
function lookupProductByCode(product_code) {
    try {
        if (!product_code)
            return { ok: false, error: 'Product code required' };
        const db = (0, database_1.getDatabase)();
        const row = db
            .prepare(`SELECT id, product_code, name, price, price_full, modifiers_allowed
         FROM products
         WHERE product_code = ?`)
            .get(product_code);
        if (!row)
            return { ok: false, error: 'Product not found' };
        return { ok: true, product: mapProductRow(row) };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to lookup product' };
    }
}
function createProduct(req) {
    try {
        const db = (0, database_1.getDatabase)();
        const insert = db.prepare(`INSERT INTO products (product_code, name, price, price_full, modifiers_allowed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))`);
        insert.run(req.product_code, req.name, req.price, req.price_full, req.modifiers_allowed ? 1 : 0);
        return { ok: true };
    }
    catch (e) {
        const msg = e?.message ?? 'Failed to create product';
        return { ok: false, error: msg };
    }
}
function updateProduct(req) {
    try {
        const db = (0, database_1.getDatabase)();
        const update = db.prepare(`UPDATE products
       SET product_code = ?, name = ?, price = ?, price_full = ?, modifiers_allowed = ?, updated_at = datetime('now')
       WHERE id = ?`);
        const info = update.run(req.product_code, req.name, req.price, req.price_full, req.modifiers_allowed ? 1 : 0, req.id);
        if (info.changes === 0)
            return { ok: false, error: 'Product not found' };
        return { ok: true };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to update product' };
    }
}
function deleteProduct(id) {
    try {
        const db = (0, database_1.getDatabase)();
        const del = db.prepare(`DELETE FROM products WHERE id = ?`);
        const info = del.run(id);
        if (info.changes === 0)
            return { ok: false, error: 'Product not found' };
        return { ok: true };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to delete product' };
    }
}
