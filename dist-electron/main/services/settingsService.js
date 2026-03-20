"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSettings = getSettings;
exports.updateSettings = updateSettings;
const database_1 = require("../db/database");
function mapSettingsRow(row) {
    return {
        restaurant_name: row.restaurant_name,
        address: row.address,
        contact_phone: row.contact_phone,
        contact_mobile: row.contact_mobile,
        contact_email: row.contact_email
    };
}
function getSettings() {
    try {
        const db = (0, database_1.getDatabase)();
        const row = db
            .prepare(`SELECT restaurant_name, address, contact_phone, contact_mobile, contact_email
         FROM restaurant_settings
         WHERE id = 1`)
            .get();
        return { ok: true, settings: mapSettingsRow(row) };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to load settings' };
    }
}
function updateSettings(req) {
    try {
        const db = (0, database_1.getDatabase)();
        const update = db.prepare(`UPDATE restaurant_settings
       SET restaurant_name = ?, address = ?, contact_phone = ?, contact_mobile = ?, contact_email = ?, updated_at = datetime('now')
       WHERE id = 1`);
        update.run(req.restaurant_name, req.address, req.contact_phone, req.contact_mobile, req.contact_email);
        return { ok: true };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to update settings' };
    }
}
