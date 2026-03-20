"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listPurchases = listPurchases;
exports.createPurchase = createPurchase;
exports.deletePurchase = deletePurchase;
exports.listExpenses = listExpenses;
exports.createExpense = createExpense;
exports.deleteExpense = deleteExpense;
exports.getFinanceSummary = getFinanceSummary;
const database_1 = require("../db/database");
function listPurchases() {
    try {
        const db = (0, database_1.getDatabase)();
        const rows = db
            .prepare(`SELECT p.*, s.name as supplier_name 
         FROM purchases p
         LEFT JOIN suppliers s ON s.id = p.supplier_id
         ORDER BY p.purchase_date DESC, p.created_at DESC`)
            .all();
        return { ok: true, purchases: rows };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to list purchases' };
    }
}
function createPurchase(req) {
    try {
        const db = (0, database_1.getDatabase)();
        const insert = db.prepare(`INSERT INTO purchases (supplier_id, invoice_number, total_amount, purchase_date, notes)
       VALUES (?, ?, ?, ?, ?)`);
        insert.run(req.supplier_id, req.invoice_number, req.total_amount, req.purchase_date, req.notes);
        return { ok: true };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to create purchase' };
    }
}
function deletePurchase(id) {
    try {
        const db = (0, database_1.getDatabase)();
        const del = db.prepare(`DELETE FROM purchases WHERE id = ?`);
        const info = del.run(id);
        if (info.changes === 0)
            return { ok: false, error: 'Purchase not found' };
        return { ok: true };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to delete purchase' };
    }
}
function listExpenses() {
    try {
        const db = (0, database_1.getDatabase)();
        const rows = db
            .prepare(`SELECT * FROM expenses ORDER BY expense_date DESC, created_at DESC`)
            .all();
        return { ok: true, expenses: rows };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to list expenses' };
    }
}
function createExpense(req) {
    try {
        const db = (0, database_1.getDatabase)();
        const insert = db.prepare(`INSERT INTO expenses (category, amount, description, expense_date, shift_id, reference_id)
       VALUES (?, ?, ?, ?, ?, ?)`);
        insert.run(req.category, req.amount, req.description, req.expense_date, req.shift_id ?? null, req.reference_id ?? null);
        return { ok: true };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to create expense' };
    }
}
function deleteExpense(id) {
    try {
        const db = (0, database_1.getDatabase)();
        const del = db.prepare(`DELETE FROM expenses WHERE id = ?`);
        const info = del.run(id);
        if (info.changes === 0)
            return { ok: false, error: 'Expense not found' };
        return { ok: true };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to delete expense' };
    }
}
function getFinanceSummary() {
    try {
        const db = (0, database_1.getDatabase)();
        // Total income from orders
        const incomeRow = db.prepare(`SELECT SUM(total_amount) as total FROM orders`).get();
        const total_income = incomeRow.total || 0;
        // Total cost of goods sold (purchases)
        const cogsRow = db.prepare(`SELECT SUM(total_amount) as total FROM purchases`).get();
        const total_cogs = cogsRow.total || 0;
        // Total operating expenses
        const expRow = db.prepare(`SELECT SUM(amount) as total FROM expenses`).get();
        const total_expenses = expRow.total || 0;
        const net_profit = total_income - total_cogs - total_expenses;
        return {
            ok: true,
            total_income,
            total_cogs,
            total_expenses,
            net_profit
        };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to generate finance summary' };
    }
}
