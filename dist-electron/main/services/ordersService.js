"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createOrder = createOrder;
exports.listOrders = listOrders;
const database_1 = require("../db/database");
function toNumber(v) {
    return typeof v === 'number' ? v : Number(v);
}
function createOrder(req) {
    const db = (0, database_1.getDatabase)();
    try {
        if (!req.shift_id)
            return { ok: false, error: 'shift_id is required' };
        if (!req.items?.length)
            return { ok: false, error: 'No bill items' };
        if (!['dine-in', 'takeaway', 'delivery'].includes(req.dining_option)) {
            return { ok: false, error: 'Invalid dining option' };
        }
        if (!['cash', 'card', 'online_transfer'].includes(req.payment_method)) {
            return { ok: false, error: 'Invalid payment method' };
        }
        const parsedDiscount = Number(req.discount_amount ?? 0);
        const discount_amount = Number.isFinite(parsedDiscount) ? parsedDiscount : 0;
        if (discount_amount < 0)
            return { ok: false, error: 'Discount must be >= 0' };
        const lookupProduct = db.prepare(`SELECT id, product_code, name, price, price_full, modifiers_allowed
       FROM products WHERE product_code = ?`);
        const tx = db.transaction(() => {
            // Resolve products at checkout-time to keep totals consistent.
            const resolved = req.items.map((it) => {
                if (!it.product_code)
                    throw new Error('product_code is required');
                const productRow = lookupProduct.get(it.product_code);
                if (!productRow)
                    throw new Error(`Product not found: ${it.product_code}`);
                const qty = Number(it.quantity);
                if (!Number.isFinite(qty) || qty <= 0)
                    throw new Error('Quantity must be > 0');
                const product = {
                    id: productRow.id,
                    product_code: productRow.product_code,
                    name: productRow.name,
                    price: toNumber(productRow.price),
                    price_full: toNumber(productRow.price_full ?? productRow.price),
                    modifiers_allowed: Boolean(productRow.modifiers_allowed)
                };
                // Determine effective price based on portion
                const portion = it.portion || 'normal';
                const effectivePrice = portion === 'full' ? product.price_full : product.price;
                return {
                    product,
                    effectivePrice,
                    quantity: qty,
                    modifiers_text: it.modifiers_text ?? null
                };
            });
            const subtotal_total = resolved.reduce((sum, r) => sum + r.effectivePrice * r.quantity, 0);
            if (discount_amount > subtotal_total) {
                throw new Error('Discount cannot exceed subtotal');
            }
            const total_amount = subtotal_total - discount_amount;
            const insertOrder = db.prepare(`INSERT INTO orders
         (shift_id, dining_option, payment_method, customer_name, customer_phone, subtotal_total, discount_amount, total_amount, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`);
            const orderInfo = insertOrder.run(req.shift_id, req.dining_option, req.payment_method, req.customer_name ?? null, req.customer_phone ?? null, subtotal_total, discount_amount, total_amount);
            const order_id = Number(orderInfo.lastInsertRowid);
            const insertItem = db.prepare(`INSERT INTO order_items
         (order_id, product_code, product_name, unit_price, quantity, modifiers_text, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?)`);
            for (const r of resolved) {
                const line_total = r.effectivePrice * r.quantity;
                insertItem.run(order_id, r.product.product_code, r.product.name, r.effectivePrice, r.quantity, r.modifiers_text, line_total);
            }
            return { order_id, subtotal_total, discount_amount, total_amount };
        });
        const result = tx();
        return {
            ok: true,
            order_id: result.order_id,
            total_amount: result.total_amount,
            subtotal_total: result.subtotal_total,
            discount_amount: result.discount_amount
        };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to create order' };
    }
}
function listOrders(limit = 50) {
    const db = (0, database_1.getDatabase)();
    try {
        const orders = db.prepare(`SELECT id, shift_id, dining_option, payment_method, customer_name, total_amount, created_at 
       FROM orders 
       ORDER BY created_at DESC 
       LIMIT ?`).all(limit);
        return { ok: true, orders };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to list orders' };
    }
}
