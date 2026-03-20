"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listUsers = listUsers;
exports.createUser = createUser;
exports.updateUser = updateUser;
exports.setActive = setActive;
const database_1 = require("../db/database");
const pin_1 = require("../auth/pin");
function mapUserRow(row) {
    return {
        id: row.id,
        role: row.role,
        username: row.username,
        display_name: row.display_name,
        is_active: Boolean(row.is_active),
        created_at: row.created_at
    };
}
function listUsers() {
    try {
        const db = (0, database_1.getDatabase)();
        const rows = db
            .prepare(`SELECT id, role, username, display_name, is_active, created_at
         FROM users
         ORDER BY role ASC, display_name ASC`)
            .all();
        return { ok: true, users: rows.map(mapUserRow) };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to list users' };
    }
}
function createUser(req) {
    try {
        if (!/^\d{4}$/.test(req.pin))
            return { ok: false, error: 'PIN must be 4 digits' };
        if (!req.username || !req.password_string)
            return { ok: false, error: 'Username and password required' };
        const db = (0, database_1.getDatabase)();
        const salt = (0, pin_1.generatePinSalt)();
        const pinHash = (0, pin_1.hashPin)(req.pin, salt);
        const crypto = require('crypto');
        const pwHash = crypto.createHash('sha256').update(req.password_string).digest('hex');
        const insert = db.prepare(`INSERT INTO users (role, display_name, username, password_hash, pin_hash, pin_salt, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, datetime('now'), datetime('now'))`);
        insert.run(req.role, req.display_name, req.username, pwHash, pinHash, salt);
        return { ok: true };
    }
    catch (e) {
        if (e.message && e.message.includes('UNIQUE constraint failed')) {
            return { ok: false, error: 'Username already exists' };
        }
        return { ok: false, error: e?.message ?? 'Failed to create user' };
    }
}
function updateUser(req) {
    try {
        const db = (0, database_1.getDatabase)();
        // Update role/name/username always
        const updateBase = db.prepare(`UPDATE users
       SET role = ?, display_name = ?, username = ?, is_active = COALESCE(?, is_active), updated_at = datetime('now')
       WHERE id = ?`);
        const activeVal = req.is_active === undefined ? null : (req.is_active ? 1 : 0);
        updateBase.run(req.role, req.display_name, req.username, activeVal, req.id);
        // Optional pin reset
        if (req.pin !== undefined && req.pin.trim() !== '') {
            if (!/^\d{4}$/.test(req.pin))
                return { ok: false, error: 'PIN must be 4 digits' };
            const salt = (0, pin_1.generatePinSalt)();
            const pinHash = (0, pin_1.hashPin)(req.pin, salt);
            const updatePin = db.prepare(`UPDATE users
         SET pin_hash = ?, pin_salt = ?, updated_at = datetime('now')
         WHERE id = ?`);
            updatePin.run(pinHash, salt, req.id);
        }
        // Optional password reset
        if (req.password_string !== undefined && req.password_string.trim() !== '') {
            const crypto = require('crypto');
            const pwHash = crypto.createHash('sha256').update(req.password_string).digest('hex');
            const updatePw = db.prepare(`UPDATE users
         SET password_hash = ?, updated_at = datetime('now')
         WHERE id = ?`);
            updatePw.run(pwHash, req.id);
        }
        return { ok: true };
    }
    catch (e) {
        if (e.message && e.message.includes('UNIQUE constraint failed')) {
            return { ok: false, error: 'Username already exists' };
        }
        return { ok: false, error: e?.message ?? 'Failed to update user' };
    }
}
function setActive(req) {
    try {
        const db = (0, database_1.getDatabase)();
        const update = db.prepare(`UPDATE users SET is_active = ?, updated_at = datetime('now') WHERE id = ?`);
        const info = update.run(req.is_active ? 1 : 0, req.id);
        if (info.changes === 0)
            return { ok: false, error: 'User not found' };
        return { ok: true };
    }
    catch (e) {
        return { ok: false, error: e?.message ?? 'Failed to set user active state' };
    }
}
