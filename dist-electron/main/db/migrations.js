"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runMigrations = runMigrations;
function runMigrations(db) {
    // --- PRE-CREATION SCHEMA CHECKS ---
    // Ensure restaurant_settings schema is up-to-date BEFORE any INSERTs
    db.exec(`
    CREATE TABLE IF NOT EXISTS restaurant_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      restaurant_name TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      contact_phone TEXT NOT NULL DEFAULT '',
      contact_mobile TEXT NOT NULL DEFAULT '',
      contact_email TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
    const settingCols = db.prepare(`PRAGMA table_info(restaurant_settings)`).all();
    const hasBg = settingCols.some((c) => c.name === 'login_bg_data');
    if (!hasBg) {
        db.exec(`
      ALTER TABLE restaurant_settings ADD COLUMN login_bg_data TEXT NULL;
      ALTER TABLE restaurant_settings ADD COLUMN login_logo_data TEXT NULL;
    `);
    }
    // Core tables & Data Seeding
    db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role TEXT NOT NULL CHECK (role IN ('admin', 'cashier')),
      display_name TEXT NOT NULL DEFAULT '',
      username TEXT UNIQUE,
      password_hash TEXT NOT NULL DEFAULT '',
      pin_hash TEXT NOT NULL DEFAULT '',
      pin_salt TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0,
      modifiers_allowed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      contact_name TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier_id INTEGER NOT NULL,
      invoice_number TEXT NOT NULL DEFAULT '',
      total_amount REAL NOT NULL DEFAULT 0,
      purchase_date TEXT NOT NULL DEFAULT (date('now')),
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL CHECK (category IN ('purchase', 'utilities', 'salaries', 'petty_cash', 'rent', 'marketing', 'maintenance', 'misc')),
      amount REAL NOT NULL DEFAULT 0,
      description TEXT NOT NULL DEFAULT '',
      expense_date TEXT NOT NULL DEFAULT (date('now')),
      shift_id INTEGER,
      reference_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (shift_id) REFERENCES shifts(id)
    );

    CREATE TABLE IF NOT EXISTS held_bills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_name TEXT NOT NULL,
      cart_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    INSERT OR IGNORE INTO restaurant_settings (
      id, restaurant_name, address, contact_phone, contact_mobile, contact_email, login_bg_data, login_logo_data, updated_at
    ) VALUES (
      1, '', '', '', '', '', '', '', datetime('now')
    );

    CREATE TABLE IF NOT EXISTS shifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      opened_at TEXT NOT NULL DEFAULT (datetime('now')),
      opened_cash_amount REAL NOT NULL DEFAULT 0,
      closed_at TEXT NULL,
      closed_cash_amount REAL NULL,
      notes TEXT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shift_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      dining_option TEXT NOT NULL CHECK (dining_option IN ('dine-in', 'takeaway', 'delivery')),
      payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'card', 'online_transfer')),
      customer_name TEXT NULL,
      customer_phone TEXT NULL,
      subtotal_total REAL NOT NULL DEFAULT 0,
      discount_amount REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (shift_id) REFERENCES shifts(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_code TEXT NOT NULL,
      product_name TEXT NOT NULL,
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      modifiers_text TEXT NULL,
      line_total REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
    CREATE INDEX IF NOT EXISTS idx_orders_payment_method ON orders(payment_method);
    CREATE INDEX IF NOT EXISTS idx_orders_dining_option ON orders(dining_option);
    CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
    CREATE INDEX IF NOT EXISTS idx_purchases_date ON purchases(purchase_date);
    CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
  `);
    // --- Migration: Portion-based pricing ---
    const cols = db.prepare(`PRAGMA table_info(products)`).all();
    const hasFullPrice = cols.some((c) => c.name === 'price_full');
    if (!hasFullPrice) {
        db.exec(`ALTER TABLE products ADD COLUMN price_full REAL NOT NULL DEFAULT 0`);
        db.exec(`UPDATE products SET price_full = price WHERE price_full = 0`);
    }
    // --- Migration: Users Password Auth ---
    const userCols = db.prepare(`PRAGMA table_info(users)`).all();
    const hasUsername = userCols.some((c) => c.name === 'username');
    if (!hasUsername) {
        const migrateUsers = db.transaction(() => {
            db.exec(`
        ALTER TABLE users ADD COLUMN username TEXT UNIQUE;
        ALTER TABLE users ADD COLUMN password_hash TEXT NOT NULL DEFAULT '';
      `);
            const users = db.prepare(`SELECT id, role FROM users`).all();
            const crypto = require('crypto');
            for (const u of users) {
                const username = `${u.role}_${u.id}`;
                const defaultPass = u.role === 'admin' ? 'admin' : 'cashier';
                const hash = crypto.createHash('sha256').update(defaultPass).digest('hex');
                db.prepare(`UPDATE users SET username = ?, password_hash = ? WHERE id = ?`).run(username, hash, u.id);
            }
        });
        migrateUsers();
    }
    // --- Migration: Expand Expense Categories ---
    const expInfo = db.prepare(`PRAGMA table_info(expenses)`).all();
    if (expInfo.length > 0) {
        db.transaction(() => {
            db.exec(`
        CREATE TABLE expenses_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          category TEXT NOT NULL CHECK (category IN ('purchase', 'utilities', 'salaries', 'petty_cash', 'rent', 'marketing', 'maintenance', 'misc')),
          amount REAL NOT NULL DEFAULT 0,
          description TEXT NOT NULL DEFAULT '',
          expense_date TEXT NOT NULL DEFAULT (date('now')),
          shift_id INTEGER,
          reference_id INTEGER,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (shift_id) REFERENCES shifts(id)
        );
        INSERT INTO expenses_new SELECT * FROM expenses;
        DROP TABLE expenses;
        ALTER TABLE expenses_new RENAME TO expenses;
        CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
      `);
        })();
    }
}
