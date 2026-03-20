import path from 'path';
import { app, BrowserWindow, ipcMain, powerMonitor } from 'electron';
import { IPC_CHANNELS, AuthLoginRequest, AuthLoginResponse, FINANCE_IPC_CHANNELS } from '../shared/ipc';
import { initDatabase } from './db/database';
import { ensureAuthSeeded, processLogin } from './auth/authService';
import { listProducts, lookupProductByCode, createProduct, updateProduct, deleteProduct } from './services/productsService';
import { listSuppliers, createSupplier, updateSupplier, deleteSupplier } from './services/suppliersService';
import { getSettings, updateSettings } from './services/settingsService';
import { listUsers, createUser, updateUser, setActive } from './services/usersService';
import { getOpenShiftByUser, openShift, closeShift } from './services/shiftsService';
import { createOrder, listOrders } from './services/ordersService';
import { getTodaySummary, salesByDay, salesByPaymentMethod, salesByDiningOption } from './services/reportsService';
import { listPurchases, createPurchase, deletePurchase, listExpenses, createExpense, deleteExpense, getFinanceSummary } from './services/financesService';
import { listHeldBills, saveHeldBill, deleteHeldBill } from './services/cashierService';
import { enqueueReceiptAndKitchen } from './printing/printerQueue';
import { startBackupScheduler } from './backup/backupJob';

let mainWindow: BrowserWindow | null = null;
let appLockArmed = false;

function requestInAppLock() {
  if (!mainWindow || mainWindow.webContents.isDestroyed()) return;
  mainWindow.webContents.send(IPC_CHANNELS.SYSTEM_LOCK_REQUESTED);
}

function createMainWindow() {
  // `main.ts` compiles to `dist-electron/main/main.js`, so we go one level up
  // to reach `dist-electron/preload/preload.js`.
  const preloadPath = path.join(__dirname, '..', 'preload', 'preload.js');

  mainWindow = new BrowserWindow({
    width: 1100,
    height: 760,
    show: false,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // Forward preload/renderer console messages to the main process log.
  // This is critical for debugging IPC/preload issues that otherwise show up as blank pages.
  mainWindow.webContents.on('console-message', (_event, level, message) => {
    console.log(`[renderer console][${level}] ${message}`);
  });

  mainWindow.webContents.on('preload-error', (_event, error) => {
    console.error('[preload-error]', error);
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    console.error('[webcontents did-fail-load]', errorCode, errorDescription);
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  // `__dirname` is `dist-electron/main`, so `../../renderer/dist/index.html`
  // resolves back to the workspace `renderer/` folder.
  const indexHtmlPath = path.join(
    __dirname,
    '..',
    '..',
    'renderer',
    'dist',
    'index.html'
  );

  if (devServerUrl) {
    mainWindow.loadURL(devServerUrl.trim());
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(indexHtmlPath);
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Best-effort auto-lock for Windows sleep/lock-screen scenarios.
  powerMonitor.on('suspend', () => {
    appLockArmed = true;
  });

  powerMonitor.on('resume', () => {
    if (appLockArmed) requestInAppLock();
    appLockArmed = false;
  });

  powerMonitor.on('lock-screen', () => {
    requestInAppLock();
  });
}

function registerIpcHandlers() {
  ipcMain.handle(
    IPC_CHANNELS.AUTH_LOGIN,
    async (_event, req: AuthLoginRequest): Promise<AuthLoginResponse> => {
      ensureAuthSeeded();
      return processLogin(req);
    }
  );

  ipcMain.handle(IPC_CHANNELS.AUTH_LOGOUT, async () => {
    return { ok: true } as const;
  });

  ipcMain.handle(IPC_CHANNELS.PRODUCTS_LIST, async () => {
    return listProducts();
  });

  ipcMain.handle(IPC_CHANNELS.PRODUCTS_LOOKUP_BY_CODE, async (_event, req: { product_code: string }) => {
    return lookupProductByCode(req.product_code);
  });

  ipcMain.handle(IPC_CHANNELS.PRODUCTS_CREATE, async (_event, req) => {
    return createProduct(req);
  });

  ipcMain.handle(IPC_CHANNELS.PRODUCTS_UPDATE, async (_event, req) => {
    return updateProduct(req);
  });

  ipcMain.handle(IPC_CHANNELS.PRODUCTS_DELETE, async (_event, id: number) => {
    return deleteProduct(id);
  });

  ipcMain.handle(IPC_CHANNELS.SUPPLIERS_LIST, async () => {
    return listSuppliers();
  });

  ipcMain.handle(IPC_CHANNELS.SUPPLIERS_CREATE, async (_event, req) => {
    return createSupplier(req);
  });

  ipcMain.handle(IPC_CHANNELS.SUPPLIERS_UPDATE, async (_event, req) => {
    return updateSupplier(req);
  });

  ipcMain.handle(IPC_CHANNELS.SUPPLIERS_DELETE, async (_event, id: number) => {
    return deleteSupplier(id);
  });

  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET, async () => {
    return getSettings();
  });

  ipcMain.handle(IPC_CHANNELS.SETTINGS_UPDATE, async (_event, req) => {
    return updateSettings(req);
  });

  ipcMain.handle(IPC_CHANNELS.USERS_LIST, async () => {
    return listUsers();
  });

  ipcMain.handle(IPC_CHANNELS.USERS_CREATE, async (_event, req) => {
    return createUser(req);
  });

  ipcMain.handle(IPC_CHANNELS.USERS_UPDATE, async (_event, req) => {
    return updateUser(req);
  });

  ipcMain.handle(IPC_CHANNELS.USERS_SET_ACTIVE, async (_event, req) => {
    return setActive(req);
  });

  ipcMain.handle(IPC_CHANNELS.SHIFTS_OPEN, async (_event, req) => {
    return openShift(req);
  });

  ipcMain.handle(IPC_CHANNELS.SHIFTS_CLOSE, async (_event, req) => {
    return closeShift(req);
  });

  ipcMain.handle(IPC_CHANNELS.SHIFTS_GET_OPEN_BY_USER, async (_event, req: { user_id: number }) => {
    return getOpenShiftByUser(req.user_id);
  });

  ipcMain.handle(IPC_CHANNELS.ORDERS_CREATE, async (_event, req) => {
    const res = createOrder(req);
    if (res.ok) {
      // Queue printing after the order is persisted.
      enqueueReceiptAndKitchen(res.order_id);
    }
    return res;
  });

  ipcMain.handle(IPC_CHANNELS.ORDERS_LIST, async () => {
    return listOrders();
  });

  ipcMain.handle(IPC_CHANNELS.REPORTS_TODAY_SUMMARY, async () => {
    return getTodaySummary();
  });

  ipcMain.handle(IPC_CHANNELS.REPORTS_SALES_BY_DAY, (_, req) => salesByDay(req || {}));
  ipcMain.handle(IPC_CHANNELS.REPORTS_SALES_BY_PAYMENT_METHOD, (_, req) => salesByPaymentMethod(req || {}));
  ipcMain.handle(IPC_CHANNELS.REPORTS_SALES_BY_DINING_OPTION, (_, req) => salesByDiningOption(req || {}));

  // --- Phase 6: Finance & ERP Endpoints ---
  ipcMain.handle(FINANCE_IPC_CHANNELS.PURCHASES_LIST, async () => listPurchases());
  ipcMain.handle(FINANCE_IPC_CHANNELS.PURCHASES_CREATE, async (_event, req) => createPurchase(req));
  ipcMain.handle(FINANCE_IPC_CHANNELS.PURCHASES_DELETE, async (_event, id: number) => deletePurchase(id));

  ipcMain.handle(FINANCE_IPC_CHANNELS.EXPENSES_LIST, async () => listExpenses());
  ipcMain.handle(FINANCE_IPC_CHANNELS.EXPENSES_CREATE, async (_event, req) => createExpense(req));
  ipcMain.handle(FINANCE_IPC_CHANNELS.EXPENSES_DELETE, async (_event, id: number) => deleteExpense(id));

  ipcMain.handle(FINANCE_IPC_CHANNELS.FINANCES_SUMMARY, async () => getFinanceSummary());

  ipcMain.handle(FINANCE_IPC_CHANNELS.HELD_BILLS_LIST, async () => listHeldBills());
  ipcMain.handle(FINANCE_IPC_CHANNELS.HELD_BILLS_SAVE, async (_event, req) => saveHeldBill(req));
  ipcMain.handle(FINANCE_IPC_CHANNELS.HELD_BILLS_DELETE, async (_event, id: number) => deleteHeldBill(id));
}

app.whenReady().then(() => {
  registerIpcHandlers();
  const dbPath = path.join(app.getPath('userData'), 'pos.sqlite');
  initDatabase(dbPath);
  startBackupScheduler(dbPath);
  createMainWindow();
});

app.on('window-all-closed', () => {
  // Keep the app running on Windows POS terminals.
  if (process.platform !== 'darwin') app.quit();
});

