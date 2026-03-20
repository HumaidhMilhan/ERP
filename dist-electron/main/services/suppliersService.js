"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listSuppliers = listSuppliers;
exports.createSupplier = createSupplier;
exports.updateSupplier = updateSupplier;
exports.deleteSupplier = deleteSupplier;
const database_1 = require("../db/database");
function mapSupplierRow(row) {
    return {
        id: row.id,
        name: row.name,
        contact_name: row.contact_name,
        phone: row.phone,
        email: row.email,
        address: row.address
    };
}
function listSuppliers() {
    try {
        const db = (0, database_1.getDatabase)();
        const rows = db
            .prepare(`SELECT id, name, contact_name, phone, email, address
         FROM suppliers
         ORDER BY name ASC`)
            .all();
        return { ok: true, suppliers: rows.map(mapSupplierRow) };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to list suppliers' };
    }
}
function createSupplier(req) {
    try {
        const db = (0, database_1.getDatabase)();
        const insert = db.prepare(`INSERT INTO suppliers
       (name, contact_name, phone, email, address, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))`);
        insert.run(req.name, req.contact_name, req.phone, req.email, req.address);
        return { ok: true };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to create supplier' };
    }
}
function updateSupplier(req) {
    try {
        const db = (0, database_1.getDatabase)();
        const update = db.prepare(`UPDATE suppliers
       SET name = ?, contact_name = ?, phone = ?, email = ?, address = ?, updated_at = datetime('now')
       WHERE id = ?`);
        const info = update.run(req.name, req.contact_name, req.phone, req.email, req.address, req.id);
        if (info.changes === 0)
            return { ok: false, error: 'Supplier not found' };
        return { ok: true };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to update supplier' };
    }
}
function deleteSupplier(id) {
    try {
        const db = (0, database_1.getDatabase)();
        const del = db.prepare(`DELETE FROM suppliers WHERE id = ?`);
        const info = del.run(id);
        if (info.changes === 0)
            return { ok: false, error: 'Supplier not found' };
        return { ok: true };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to delete supplier' };
    }
}
