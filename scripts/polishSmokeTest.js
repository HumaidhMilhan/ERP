/* eslint-disable no-console */
const path = require('path');
const os = require('os');
const fs = require('fs');

const { initDatabase, getDatabase } = require('../dist-electron/main/db/database');
const authService = require('../dist-electron/main/auth/authService');
const productsService = require('../dist-electron/main/services/productsService');
const usersService = require('../dist-electron/main/services/usersService');
const shiftsService = require('../dist-electron/main/services/shiftsService');
const ordersService = require('../dist-electron/main/services/ordersService');
const printerQueue = require('../dist-electron/main/printing/printerQueue');

async function run() {
  // Use a temp DB so the script is safe to run repeatedly.
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pos-smoke-'));
  const dbPath = path.join(tmpDir, 'pos.sqlite');

  process.env.THERMAL_PRINTER_INTERFACE = process.env.THERMAL_PRINTER_INTERFACE ?? 'printer:auto';

  initDatabase(dbPath);

  // Auth: bootstrap initial admin
  authService.ensureAuthSeeded();
  const loginRes = authService.loginWithPin({ pin: '0000' });
  if (!loginRes.ok) throw new Error('Default admin PIN failed login');

  // Create a cashier user
  const cashUserPin = '1234';
  const u1 = usersService.createUser({ role: 'cashier', display_name: 'Cashier1', pin: cashUserPin });
  if (!u1.ok) throw new Error('createUser failed: ' + u1.error);

  const cashierList = usersService.listUsers();
  const cashier = cashierList.ok
    ? cashierList.users.find((u) => u.display_name === 'Cashier1')
    : null;
  if (!cashier) throw new Error('Could not locate created cashier in users list');

  // Create a couple of products
  const p1 = productsService.createProduct({ product_code: 'P001', name: 'Rice Bowl', price: 1200, modifiers_allowed: true });
  if (!p1.ok) throw new Error('createProduct(P001) failed: ' + p1.error);

  const p2 = productsService.createProduct({ product_code: 'P002', name: 'Kothu Roti', price: 1500, modifiers_allowed: false });
  if (!p2.ok) throw new Error('createProduct(P002) failed: ' + p2.error);

  // Open shift
  const openRes = shiftsService.openShift({ user_id: cashier.id, opened_cash_amount: 10000 });
  if (!openRes.ok) throw new Error('openShift failed: ' + openRes.error);
  const shift = openRes.shift;

  // Checkout: create order + enqueue printing
  const orderRes = ordersService.createOrder({
    shift_id: shift.id,
    dining_option: 'delivery',
    payment_method: 'cash',
    customer_name: 'Test Customer',
    customer_phone: '0770000000',
    discount_amount: 100,
    items: [
      { product_code: 'P001', quantity: 2, modifiers_text: 'No onions' },
      { product_code: 'P002', quantity: 1 }
    ]
  });
  if (!orderRes.ok) throw new Error('createOrder failed: ' + orderRes.error);

  // Printing: should not crash the app even if printer is not available.
  await printerQueue.enqueueReceiptAndKitchen(orderRes.order_id);

  // Close shift
  const closeRes = shiftsService.closeShift({ shift_id: shift.id, closed_cash_amount: 15000, notes: 'Smoke test close' });
  if (!closeRes.ok) throw new Error('closeShift failed: ' + closeRes.error);

  // Backup validation: checkpoint + copy DB file.
  const db = getDatabase();
  db.pragma('wal_checkpoint(FULL)');

  const backupFile = path.join(tmpDir, 'backup.sqlite');
  fs.copyFileSync(dbPath, backupFile);
  if (!fs.existsSync(backupFile) || fs.statSync(backupFile).size === 0) {
    throw new Error('Backup copy validation failed');
  }

  console.log('[smoke-test] Passed. DB located at:', dbPath);
}

run()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error('[smoke-test] Failed:', e);
    process.exit(1);
  });

