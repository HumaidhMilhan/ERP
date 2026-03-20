"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const path_1 = __importDefault(require("path"));
const electron_1 = require("electron");
const ipc_1 = require("../shared/ipc");
const database_1 = require("./db/database");
const authService_1 = require("./auth/authService");
const productsService_1 = require("./services/productsService");
const suppliersService_1 = require("./services/suppliersService");
const settingsService_1 = require("./services/settingsService");
const usersService_1 = require("./services/usersService");
const shiftsService_1 = require("./services/shiftsService");
const ordersService_1 = require("./services/ordersService");
const reportsService_1 = require("./services/reportsService");
const financesService_1 = require("./services/financesService");
const cashierService_1 = require("./services/cashierService");
const printerQueue_1 = require("./printing/printerQueue");
const backupJob_1 = require("./backup/backupJob");
let mainWindow = null;
let appLockArmed = false;
function requestInAppLock() {
    if (!mainWindow || mainWindow.webContents.isDestroyed())
        return;
    mainWindow.webContents.send(ipc_1.IPC_CHANNELS.SYSTEM_LOCK_REQUESTED);
}
function createMainWindow() {
    // `main.ts` compiles to `dist-electron/main/main.js`, so we go one level up
    // to reach `dist-electron/preload/preload.js`.
    const preloadPath = path_1.default.join(__dirname, '..', 'preload', 'preload.js');
    mainWindow = new electron_1.BrowserWindow({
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
    const indexHtmlPath = path_1.default.join(__dirname, '..', '..', 'renderer', 'dist', 'index.html');
    if (devServerUrl) {
        mainWindow.loadURL(devServerUrl.trim());
        mainWindow.webContents.openDevTools({ mode: 'detach' });
    }
    else {
        mainWindow.loadFile(indexHtmlPath);
    }
    mainWindow.once('ready-to-show', () => {
        mainWindow?.show();
    });
    // Best-effort auto-lock for Windows sleep/lock-screen scenarios.
    electron_1.powerMonitor.on('suspend', () => {
        appLockArmed = true;
    });
    electron_1.powerMonitor.on('resume', () => {
        if (appLockArmed)
            requestInAppLock();
        appLockArmed = false;
    });
    electron_1.powerMonitor.on('lock-screen', () => {
        requestInAppLock();
    });
}
function registerIpcHandlers() {
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.AUTH_LOGIN, async (_event, req) => {
        (0, authService_1.ensureAuthSeeded)();
        return (0, authService_1.processLogin)(req);
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.AUTH_LOGOUT, async () => {
        return { ok: true };
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.PRODUCTS_LIST, async () => {
        return (0, productsService_1.listProducts)();
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.PRODUCTS_LOOKUP_BY_CODE, async (_event, req) => {
        return (0, productsService_1.lookupProductByCode)(req.product_code);
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.PRODUCTS_CREATE, async (_event, req) => {
        return (0, productsService_1.createProduct)(req);
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.PRODUCTS_UPDATE, async (_event, req) => {
        return (0, productsService_1.updateProduct)(req);
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.PRODUCTS_DELETE, async (_event, id) => {
        return (0, productsService_1.deleteProduct)(id);
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.SUPPLIERS_LIST, async () => {
        return (0, suppliersService_1.listSuppliers)();
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.SUPPLIERS_CREATE, async (_event, req) => {
        return (0, suppliersService_1.createSupplier)(req);
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.SUPPLIERS_UPDATE, async (_event, req) => {
        return (0, suppliersService_1.updateSupplier)(req);
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.SUPPLIERS_DELETE, async (_event, id) => {
        return (0, suppliersService_1.deleteSupplier)(id);
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.SETTINGS_GET, async () => {
        return (0, settingsService_1.getSettings)();
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.SETTINGS_UPDATE, async (_event, req) => {
        return (0, settingsService_1.updateSettings)(req);
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.USERS_LIST, async () => {
        return (0, usersService_1.listUsers)();
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.USERS_CREATE, async (_event, req) => {
        return (0, usersService_1.createUser)(req);
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.USERS_UPDATE, async (_event, req) => {
        return (0, usersService_1.updateUser)(req);
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.USERS_SET_ACTIVE, async (_event, req) => {
        return (0, usersService_1.setActive)(req);
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.SHIFTS_OPEN, async (_event, req) => {
        return (0, shiftsService_1.openShift)(req);
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.SHIFTS_CLOSE, async (_event, req) => {
        return (0, shiftsService_1.closeShift)(req);
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.SHIFTS_GET_OPEN_BY_USER, async (_event, req) => {
        return (0, shiftsService_1.getOpenShiftByUser)(req.user_id);
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.ORDERS_CREATE, async (_event, req) => {
        const res = (0, ordersService_1.createOrder)(req);
        if (res.ok) {
            // Queue printing after the order is persisted.
            (0, printerQueue_1.enqueueReceiptAndKitchen)(res.order_id);
        }
        return res;
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.ORDERS_LIST, async () => {
        return (0, ordersService_1.listOrders)();
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.REPORTS_TODAY_SUMMARY, async () => {
        return (0, reportsService_1.getTodaySummary)();
    });
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.REPORTS_SALES_BY_DAY, (_, req) => (0, reportsService_1.salesByDay)(req || {}));
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.REPORTS_SALES_BY_PAYMENT_METHOD, (_, req) => (0, reportsService_1.salesByPaymentMethod)(req || {}));
    electron_1.ipcMain.handle(ipc_1.IPC_CHANNELS.REPORTS_SALES_BY_DINING_OPTION, (_, req) => (0, reportsService_1.salesByDiningOption)(req || {}));
    // --- Phase 6: Finance & ERP Endpoints ---
    electron_1.ipcMain.handle(ipc_1.FINANCE_IPC_CHANNELS.PURCHASES_LIST, async () => (0, financesService_1.listPurchases)());
    electron_1.ipcMain.handle(ipc_1.FINANCE_IPC_CHANNELS.PURCHASES_CREATE, async (_event, req) => (0, financesService_1.createPurchase)(req));
    electron_1.ipcMain.handle(ipc_1.FINANCE_IPC_CHANNELS.PURCHASES_DELETE, async (_event, id) => (0, financesService_1.deletePurchase)(id));
    electron_1.ipcMain.handle(ipc_1.FINANCE_IPC_CHANNELS.EXPENSES_LIST, async () => (0, financesService_1.listExpenses)());
    electron_1.ipcMain.handle(ipc_1.FINANCE_IPC_CHANNELS.EXPENSES_CREATE, async (_event, req) => (0, financesService_1.createExpense)(req));
    electron_1.ipcMain.handle(ipc_1.FINANCE_IPC_CHANNELS.EXPENSES_DELETE, async (_event, id) => (0, financesService_1.deleteExpense)(id));
    electron_1.ipcMain.handle(ipc_1.FINANCE_IPC_CHANNELS.FINANCES_SUMMARY, async () => (0, financesService_1.getFinanceSummary)());
    electron_1.ipcMain.handle(ipc_1.FINANCE_IPC_CHANNELS.HELD_BILLS_LIST, async () => (0, cashierService_1.listHeldBills)());
    electron_1.ipcMain.handle(ipc_1.FINANCE_IPC_CHANNELS.HELD_BILLS_SAVE, async (_event, req) => (0, cashierService_1.saveHeldBill)(req));
    electron_1.ipcMain.handle(ipc_1.FINANCE_IPC_CHANNELS.HELD_BILLS_DELETE, async (_event, id) => (0, cashierService_1.deleteHeldBill)(id));
}
electron_1.app.whenReady().then(() => {
    registerIpcHandlers();
    const dbPath = path_1.default.join(electron_1.app.getPath('userData'), 'pos.sqlite');
    (0, database_1.initDatabase)(dbPath);
    (0, backupJob_1.startBackupScheduler)(dbPath);
    createMainWindow();
});
electron_1.app.on('window-all-closed', () => {
    // Keep the app running on Windows POS terminals.
    if (process.platform !== 'darwin')
        electron_1.app.quit();
});
