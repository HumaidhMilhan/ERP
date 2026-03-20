import type { AuthLoginResponse, Role } from '../../shared/ipc';
import type { AuthLoginRequest } from '../../shared/ipc';
import { getDatabase } from '../db/database';
import { generatePinSalt, hashPin, timingSafeEqual } from './pin';
import * as crypto from 'crypto';

function seedInitialAdminIfEmpty() {
  const db = getDatabase();
  const row = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (row.cnt > 0) return;

  // Dev/first-run bootstrap.
  const pin = '0000';
  const role: Role = 'admin';
  const pinSalt = generatePinSalt();
  const pinHash = hashPin(pin, pinSalt);
  
  const username = 'admin';
  const defaultPass = 'admin';
  const pwHash = crypto.createHash('sha256').update(defaultPass).digest('hex');

  const insert = db.prepare(
    `INSERT INTO users (role, display_name, username, password_hash, pin_hash, pin_salt, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, datetime('now'), datetime('now'))`
  );
  insert.run(role, 'Admin', username, pwHash, pinHash, pinSalt);
}

export function processLogin(req: AuthLoginRequest): AuthLoginResponse {
  const db = getDatabase();

  if (req.type === 'pin') {
    if (!/^\d{4}$/.test(req.pin)) {
      return { ok: false, error: 'Invalid PIN format' };
    }
    
    // Check all active users for a pin match
    const users = db
      .prepare('SELECT id, role, pin_hash, pin_salt FROM users WHERE is_active = 1')
      .all() as Array<{ id: number; role: Role; pin_hash: string; pin_salt: string }>;

    for (const u of users) {
      const computed = hashPin(req.pin, u.pin_salt);
      if (timingSafeEqual(computed, u.pin_hash)) {
        return { ok: true, role: u.role, userId: String(u.id) };
      }
    }
    return { ok: false, error: 'Invalid PIN' };
  }

  // Password-based authentication
  if (req.type === 'password') {
    const user = db
      .prepare('SELECT id, role, password_hash FROM users WHERE username = ? AND is_active = 1')
      .get(req.username) as { id: number; role: Role; password_hash: string } | undefined;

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

export function ensureAuthSeeded() {
  seedInitialAdminIfEmpty();
}

