"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listHeldBills = listHeldBills;
exports.saveHeldBill = saveHeldBill;
exports.deleteHeldBill = deleteHeldBill;
const database_1 = require("../db/database");
function listHeldBills() {
    try {
        const db = (0, database_1.getDatabase)();
        const rows = db
            .prepare(`SELECT * FROM held_bills ORDER BY created_at ASC`)
            .all();
        return { ok: true, bills: rows };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to list held bills' };
    }
}
function saveHeldBill(req) {
    try {
        const db = (0, database_1.getDatabase)();
        const insert = db.prepare(`INSERT INTO held_bills (reference_name, cart_json) VALUES (?, ?)`);
        insert.run(req.reference_name, req.cart_json);
        return { ok: true };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to save held bill' };
    }
}
function deleteHeldBill(id) {
    try {
        const db = (0, database_1.getDatabase)();
        const del = db.prepare(`DELETE FROM held_bills WHERE id = ?`);
        const info = del.run(id);
        if (info.changes === 0)
            return { ok: false, error: 'Held bill not found' };
        return { ok: true };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to delete held bill' };
    }
}
