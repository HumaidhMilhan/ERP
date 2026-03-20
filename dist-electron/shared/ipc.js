"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FINANCE_IPC_CHANNELS = exports.IPC_CHANNELS = void 0;
exports.IPC_CHANNELS = {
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
// ==========================================
// PHASE 6: FINANCES, PURCHASES, HELD BILLS
// ==========================================
exports.FINANCE_IPC_CHANNELS = {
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
