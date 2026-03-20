import type { HeldBillRecord, HeldBillSaveRequest, SimpleOkResponse } from '../../shared/ipc';
import { getDatabase } from '../db/database';

export function listHeldBills(): { ok: true; bills: HeldBillRecord[] } | { ok: false; error: string } {
  try {
    const db = getDatabase();
    const rows = db
      .prepare(`SELECT * FROM held_bills ORDER BY created_at ASC`)
      .all() as HeldBillRecord[];
    return { ok: true, bills: rows };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to list held bills' };
  }
}

export function saveHeldBill(req: HeldBillSaveRequest): SimpleOkResponse {
  try {
    const db = getDatabase();
    const insert = db.prepare(
      `INSERT INTO held_bills (reference_name, cart_json) VALUES (?, ?)`
    );
    insert.run(req.reference_name, req.cart_json);
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to save held bill' };
  }
}

export function deleteHeldBill(id: number): SimpleOkResponse {
  try {
    const db = getDatabase();
    const del = db.prepare(`DELETE FROM held_bills WHERE id = ?`);
    const info = del.run(id);
    if (info.changes === 0) return { ok: false, error: 'Held bill not found' };
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to delete held bill' };
  }
}
