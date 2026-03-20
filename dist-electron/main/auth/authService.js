"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.processLogin = processLogin;
exports.ensureAuthSeeded = ensureAuthSeeded;
const database_1 = require("../db/database");
const pin_1 = require("./pin");
const crypto = __importStar(require("crypto"));
function seedInitialAdminIfEmpty() {
    const db = (0, database_1.getDatabase)();
    const row = db.prepare('SELECT COUNT(*) as cnt FROM users').get();
    if (row.cnt > 0)
        return;
    // Dev/first-run bootstrap.
    const pin = '0000';
    const role = 'admin';
    const pinSalt = (0, pin_1.generatePinSalt)();
    const pinHash = (0, pin_1.hashPin)(pin, pinSalt);
    const username = 'admin';
    const defaultPass = 'admin';
    const pwHash = crypto.createHash('sha256').update(defaultPass).digest('hex');
    const insert = db.prepare(`INSERT INTO users (role, display_name, username, password_hash, pin_hash, pin_salt, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, datetime('now'), datetime('now'))`);
    insert.run(role, 'Admin', username, pwHash, pinHash, pinSalt);
}
function processLogin(req) {
    const db = (0, database_1.getDatabase)();
    if (req.type === 'pin') {
        if (!/^\d{4}$/.test(req.pin)) {
            return { ok: false, error: 'Invalid PIN format' };
        }
        // Check all active users for a pin match
        const users = db
            .prepare('SELECT id, role, pin_hash, pin_salt FROM users WHERE is_active = 1')
            .all();
        for (const u of users) {
            const computed = (0, pin_1.hashPin)(req.pin, u.pin_salt);
            if ((0, pin_1.timingSafeEqual)(computed, u.pin_hash)) {
                return { ok: true, role: u.role, userId: String(u.id) };
            }
        }
        return { ok: false, error: 'Invalid PIN' };
    }
    // Password-based authentication
    if (req.type === 'password') {
        const user = db
            .prepare('SELECT id, role, password_hash FROM users WHERE username = ? AND is_active = 1')
            .get(req.username);
        if (!user) {
            return { ok: false, error: 'Invalid username or password' };
        }
        const computedHash = crypto.createHash('sha256').update(req.password_string).digest('hex');
        // In a real app we'd use bcrypt/argon2, but for local POS this prevents casual DB peeking
        if (computedHash === user.password_hash) {
            if (req.expected_role && req.expected_role !== user.role) {
                return { ok: false, error: `This account belongs to ${user.role}. Please use the correct login tab.` };
            }
            return { ok: true, role: user.role, userId: String(user.id) };
        }
        return { ok: false, error: 'Invalid username or password' };
    }
    return { ok: false, error: 'Unknown authentication request type' };
}
function ensureAuthSeeded() {
    seedInitialAdminIfEmpty();
}
