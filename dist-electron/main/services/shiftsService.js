"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOpenShiftByUser = getOpenShiftByUser;
exports.openShift = openShift;
exports.closeShift = closeShift;
const database_1 = require("../db/database");
function mapShiftRow(row) {
    return {
        id: row.id,
        user_id: row.user_id,
        opened_at: row.opened_at,
        opened_cash_amount: Number(row.opened_cash_amount),
        closed_at: row.closed_at,
        closed_cash_amount: row.closed_cash_amount === null ? null : Number(row.closed_cash_amount),
        notes: row.notes
    };
}
function getOpenShiftByUser(user_id) {
    try {
        const db = (0, database_1.getDatabase)();
        const row = db
            .prepare(`SELECT * FROM shifts
         WHERE user_id = ? AND closed_at IS NULL
         ORDER BY opened_at DESC
         LIMIT 1`)
            .get(user_id);
        return { ok: true, shift: row ? mapShiftRow(row) : null };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to get open shift' };
    }
}
function openShift(req) {
    try {
        const db = (0, database_1.getDatabase)();
        const existing = db
            .prepare(`SELECT id FROM shifts WHERE user_id = ? AND closed_at IS NULL LIMIT 1`)
            .get(req.user_id);
        if (existing)
            return { ok: false, error: 'Shift already opened' };
        const insert = db.prepare(`INSERT INTO shifts (user_id, opened_cash_amount, opened_at, notes)
       VALUES (?, ?, datetime('now'), NULL)`);
        insert.run(req.user_id, req.opened_cash_amount);
        const shift = db
            .prepare(`SELECT * FROM shifts WHERE user_id = ? AND closed_at IS NULL ORDER BY opened_at DESC LIMIT 1`)
            .get(req.user_id);
        return { ok: true, shift: mapShiftRow(shift) };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to open shift' };
    }
}
function closeShift(req) {
    try {
        const db = (0, database_1.getDatabase)();
        const update = db.prepare(`UPDATE shifts
       SET closed_cash_amount = ?, closed_at = datetime('now'), notes = COALESCE(?, notes)
       WHERE id = ? AND closed_at IS NULL`);
        const info = update.run(req.closed_cash_amount, req.notes ?? null, req.shift_id);
        if (info.changes === 0)
            return { ok: false, error: 'Shift not found or already closed' };
        const shift = db.prepare(`SELECT * FROM shifts WHERE id = ?`).get(req.shift_id);
        return { ok: true, shift: mapShiftRow(shift) };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to close shift' };
    }
}
