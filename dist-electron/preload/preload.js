"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const IPC_CHANNELS = {
    AUTH_LOGIN: 'auth:login',
    AUTH_LOGOUT: 'auth:logout',
    SYSTEM_LOCK_REQUESTED: 'system:lock-requested',
    PRODUCTS_LIST: 'products:list',
    PRODUCTS_LOOKUP_BY_CODE: 'products:lookup-by-code',
    PRODUCTS_CREATE: 'products:create',
    PRODUCTS_UPDATE: 'products:update',
    PRODUCTS_DELETE: 'products:delete',
    SUPPLIERS_LIST: 'suppliers:list',
    SUPPLIERS_CREATE: 'suppliers:create',
    SUPPLIERS_UPDATE: 'suppliers:update',
    SUPPLIERS_DELETE: 'suppliers:delete',
    SETTINGS_GET: 'settings:get',
    SETTINGS_UPDATE: 'settings:update',
    USERS_LIST: 'users:list',
    USERS_CREATE: 'users:create',
    USERS_UPDATE: 'users:update',
    USERS_SET_ACTIVE: 'users:set-active',
    SHIFTS_OPEN: 'shifts:open',
    SHIFTS_CLOSE: 'shifts:close',
    SHIFTS_GET_OPEN_BY_USER: 'shifts:get-open-by-user',
    ORDERS_CREATE: 'orders:create',
    ORDERS_LIST: 'orders:list',
    REPORTS_TODAY_SUMMARY: 'reports:today-summary',
    REPORTS_SALES_BY_DAY: 'reports:sales-by-day',
    REPORTS_SALES_BY_PAYMENT_METHOD: 'reports:sales-by-payment-method',
    REPORTS_SALES_BY_DINING_OPTION: 'reports:sales-by-dining-option'
};
const FINANCE_IPC_CHANNELS = {
    PURCHASES_LIST: 'purchases:list',
    PURCHASES_CREATE: 'purchases:create',
    PURCHASES_DELETE: 'purchases:delete',
    EXPENSES_LIST: 'expenses:list',
    EXPENSES_CREATE: 'expenses:create',
    EXPENSES_DELETE: 'expenses:delete',
    FINANCES_SUMMARY: 'finances:summary',
    HELD_BILLS_LIST: 'held-bills:list',
    HELD_BILLS_SAVE: 'held-bills:save',
    HELD_BILLS_DELETE: 'held-bills:delete'
};
// Whitelisted API exposed to the renderer.
const posApi = {
    login: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOGIN, req),
    onSystemLockRequested: (cb) => {
        // Best-effort notification; renderer will re-lock itself.
        electron_1.ipcRenderer.on(IPC_CHANNELS.SYSTEM_LOCK_REQUESTED, () => cb());
    },
    products: {
        list: () => electron_1.ipcRenderer.invoke(IPC_CHANNELS.PRODUCTS_LIST),
        lookupByCode: (product_code) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.PRODUCTS_LOOKUP_BY_CODE, { product_code }),
        create: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.PRODUCTS_CREATE, req),
        update: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.PRODUCTS_UPDATE, req),
        delete: (id) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.PRODUCTS_DELETE, id)
    },
    suppliers: {
        list: () => electron_1.ipcRenderer.invoke(IPC_CHANNELS.SUPPLIERS_LIST),
        create: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.SUPPLIERS_CREATE, req),
        update: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.SUPPLIERS_UPDATE, req),
        delete: (id) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.SUPPLIERS_DELETE, id)
    },
    settings: {
        get: () => electron_1.ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET),
        update: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_UPDATE, req)
    },
    users: {
        list: () => electron_1.ipcRenderer.invoke(IPC_CHANNELS.USERS_LIST),
        create: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.USERS_CREATE, req),
        update: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.USERS_UPDATE, req),
        setActive: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.USERS_SET_ACTIVE, req)
    },
    shifts: {
        open: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.SHIFTS_OPEN, req),
        close: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.SHIFTS_CLOSE, req),
        getOpenByUser: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.SHIFTS_GET_OPEN_BY_USER, req)
    },
    orders: {
        list: () => electron_1.ipcRenderer.invoke(IPC_CHANNELS.ORDERS_LIST),
        create: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.ORDERS_CREATE, req)
    },
    reports: {
        todaySummary: () => electron_1.ipcRenderer.invoke(IPC_CHANNELS.REPORTS_TODAY_SUMMARY),
        salesByDay: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.REPORTS_SALES_BY_DAY, req),
        salesByPaymentMethod: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.REPORTS_SALES_BY_PAYMENT_METHOD, req),
        salesByDiningOption: (req) => electron_1.ipcRenderer.invoke(IPC_CHANNELS.REPORTS_SALES_BY_DINING_OPTION, req),
    },
    finances: {
        summary: () => electron_1.ipcRenderer.invoke(FINANCE_IPC_CHANNELS.FINANCES_SUMMARY)
    },
    purchases: {
        list: () => electron_1.ipcRenderer.invoke(FINANCE_IPC_CHANNELS.PURCHASES_LIST),
        create: (req) => electron_1.ipcRenderer.invoke(FINANCE_IPC_CHANNELS.PURCHASES_CREATE, req),
        delete: (id) => electron_1.ipcRenderer.invoke(FINANCE_IPC_CHANNELS.PURCHASES_DELETE, id)
    },
    expenses: {
        list: () => electron_1.ipcRenderer.invoke(FINANCE_IPC_CHANNELS.EXPENSES_LIST),
        create: (req) => electron_1.ipcRenderer.invoke(FINANCE_IPC_CHANNELS.EXPENSES_CREATE, req),
        delete: (id) => electron_1.ipcRenderer.invoke(FINANCE_IPC_CHANNELS.EXPENSES_DELETE, id)
    },
    heldBills: {
        list: () => electron_1.ipcRenderer.invoke(FINANCE_IPC_CHANNELS.HELD_BILLS_LIST),
        save: (req) => electron_1.ipcRenderer.invoke(FINANCE_IPC_CHANNELS.HELD_BILLS_SAVE, req),
        delete: (id) => electron_1.ipcRenderer.invoke(FINANCE_IPC_CHANNELS.HELD_BILLS_DELETE, id)
    }
};
electron_1.contextBridge.exposeInMainWorld('posApi', posApi);
// Helps diagnose "IPC bridge not available" issues.
console.log('[preload] posApi exposed to renderer');
