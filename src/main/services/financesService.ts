import type {
  ExpenseCreateRequest,
  ExpenseRecord,
  FinanceSummaryResponse,
  PurchaseCreateRequest,
  PurchaseRecord,
  SimpleOkResponse
} from '../../shared/ipc';
import { getDatabase } from '../db/database';

export function listPurchases(): { ok: true; purchases: PurchaseRecord[] } | { ok: false; error: string } {
  try {
    const db = getDatabase();
    const rows = db
      .prepare(
        `SELECT p.*, s.name as supplier_name 
         FROM purchases p
         LEFT JOIN suppliers s ON s.id = p.supplier_id
         ORDER BY p.purchase_date DESC, p.created_at DESC`
      )
      .all() as PurchaseRecord[];
    return { ok: true, purchases: rows };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to list purchases' };
  }
}

export function createPurchase(req: PurchaseCreateRequest): SimpleOkResponse {
  try {
    const db = getDatabase();
    const insert = db.prepare(
      `INSERT INTO purchases (supplier_id, invoice_number, total_amount, purchase_date, notes)
       VALUES (?, ?, ?, ?, ?)`
    );
    insert.run(req.supplier_id, req.invoice_number, req.total_amount, req.purchase_date, req.notes);
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to create purchase' };
  }
}

export function deletePurchase(id: number): SimpleOkResponse {
  try {
    const db = getDatabase();
    const del = db.prepare(`DELETE FROM purchases WHERE id = ?`);
    const info = del.run(id);
    if (info.changes === 0) return { ok: false, error: 'Purchase not found' };
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to delete purchase' };
  }
}

export function listExpenses(): { ok: true; expenses: ExpenseRecord[] } | { ok: false; error: string } {
  try {
    const db = getDatabase();
    const rows = db
      .prepare(
        `SELECT * FROM expenses ORDER BY expense_date DESC, created_at DESC`
      )
      .all() as ExpenseRecord[];
    return { ok: true, expenses: rows };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to list expenses' };
  }
}

export function createExpense(req: ExpenseCreateRequest): SimpleOkResponse {
  try {
    const db = getDatabase();
    const insert = db.prepare(
      `INSERT INTO expenses (category, amount, description, expense_date, shift_id, reference_id)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    insert.run(
      req.category,
      req.amount,
      req.description,
      req.expense_date,
      req.shift_id ?? null,
      req.reference_id ?? null
    );
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to create expense' };
  }
}

export function deleteExpense(id: number): SimpleOkResponse {
  try {
    const db = getDatabase();
    const del = db.prepare(`DELETE FROM expenses WHERE id = ?`);
    const info = del.run(id);
    if (info.changes === 0) return { ok: false, error: 'Expense not found' };
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to delete expense' };
  }
}

export function getFinanceSummary(): FinanceSummaryResponse {
  try {
    const db = getDatabase();

    // Total income from orders
    const incomeRow = db.prepare(`SELECT SUM(total_amount) as total FROM orders`).get() as { total: number | null };
    const total_income = incomeRow.total || 0;

    // Total cost of goods sold (purchases)
    const cogsRow = db.prepare(`SELECT SUM(total_amount) as total FROM purchases`).get() as { total: number | null };
    const total_cogs = cogsRow.total || 0;

    // Total operating expenses
    const expRow = db.prepare(`SELECT SUM(amount) as total FROM expenses`).get() as { total: number | null };
    const total_expenses = expRow.total || 0;

    const net_profit = total_income - total_cogs - total_expenses;

    return {
      ok: true,
      total_income,
      total_cogs,
      total_expenses,
      net_profit
    };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to generate finance summary' };
  }
}
