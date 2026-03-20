"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTodaySummary = getTodaySummary;
exports.salesByDay = salesByDay;
exports.salesByPaymentMethod = salesByPaymentMethod;
exports.salesByDiningOption = salesByDiningOption;
const database_1 = require("../db/database");
function getTodaySummary() {
    try {
        const db = (0, database_1.getDatabase)();
        const row = db
            .prepare(`SELECT
           COALESCE(SUM(total_amount), 0) as total_sales,
           COUNT(*) as orders_count
         FROM orders
         WHERE date(created_at) = date('now')`)
            .get();
        return { ok: true, total_sales: Number(row.total_sales), orders_count: Number(row.orders_count) };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to compute today summary' };
    }
}
function salesByDay(req) {
    try {
        const db = (0, database_1.getDatabase)();
        let query = `
         SELECT
           date(created_at) as day,
           COALESCE(SUM(total_amount), 0) as total_sales,
           COUNT(*) as orders_count
         FROM orders
         WHERE 1=1 `;
        const params = [];
        if (req.start_date) {
            query += ` AND date(created_at) >= ? `;
            params.push(req.start_date);
        }
        if (req.end_date) {
            query += ` AND date(created_at) <= ? `;
            params.push(req.end_date);
        }
        query += ` GROUP BY date(created_at) ORDER BY day DESC `;
        const rows = db.prepare(query).all(...params);
        return {
            ok: true,
            rows: rows.map((r) => ({
                day: String(r.day),
                total_sales: Number(r.total_sales),
                orders_count: Number(r.orders_count)
            }))
        };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to compute sales by day' };
    }
}
function salesByPaymentMethod(req) {
    try {
        const db = (0, database_1.getDatabase)();
        let query = `
         SELECT
           payment_method,
           COALESCE(SUM(total_amount), 0) as total_sales,
           COUNT(*) as orders_count
         FROM orders
         WHERE 1=1 `;
        const params = [];
        if (req.start_date) {
            query += ` AND date(created_at) >= ? `;
            params.push(req.start_date);
        }
        if (req.end_date) {
            query += ` AND date(created_at) <= ? `;
            params.push(req.end_date);
        }
        query += ` GROUP BY payment_method ORDER BY total_sales DESC `;
        const rows = db.prepare(query).all(...params);
        return {
            ok: true,
            rows: rows.map((r) => ({
                payment_method: r.payment_method,
                total_sales: Number(r.total_sales),
                orders_count: Number(r.orders_count)
            }))
        };
    }
    catch (e) {
        return {
            ok: false,
            error: e?.message ?? 'Failed to compute sales by payment method'
        };
    }
}
function salesByDiningOption(req) {
    try {
        const db = (0, database_1.getDatabase)();
        let query = `
         SELECT
           dining_option,
           COALESCE(SUM(total_amount), 0) as total_sales,
           COUNT(*) as orders_count
         FROM orders
         WHERE 1=1 `;
        const params = [];
        if (req.start_date) {
            query += ` AND date(created_at) >= ? `;
            params.push(req.start_date);
        }
        if (req.end_date) {
            query += ` AND date(created_at) <= ? `;
            params.push(req.end_date);
        }
        query += ` GROUP BY dining_option ORDER BY total_sales DESC `;
        const rows = db.prepare(query).all(...params);
        return {
            ok: true,
            rows: rows.map((r) => ({
                dining_option: r.dining_option,
                total_sales: Number(r.total_sales),
                orders_count: Number(r.orders_count)
            }))
        };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to compute sales by dining option' };
    }
}
