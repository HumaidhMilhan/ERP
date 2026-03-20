export type Role = 'admin' | 'cashier';

export const IPC_CHANNELS = {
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
} as const;

export type AuthLoginRequest = 
  | { type: 'password'; username: string; password_string: string; expected_role?: Role }
  | { type: 'pin'; pin: string };

export type AuthLoginResponse =
  | {
      ok: true;
      role: Role;
      userId: string;
    }
  | {
      ok: false;
      error: string;
    };

export type DiningOption = 'dine-in' | 'takeaway' | 'delivery';
export type PaymentMethod = 'cash' | 'card' | 'online_transfer';
export type PortionSize = 'normal' | 'full';

export type Product = {
  id: number;
  product_code: string;
  name: string;
  price: number;
  price_full: number;
  modifiers_allowed: boolean;
};

export type Supplier = {
  id: number;
  name: string;
  contact_name: string;
  phone: string;
  email: string;
  address: string;
};

export type RestaurantSettings = {
  restaurant_name: string;
  address: string;
  contact_phone: string;
  contact_mobile: string;
  contact_email: string;
  login_bg_data?: string;
  login_logo_data?: string;
};

export type UserAccount = {
  id: number;
  role: Role;
  username: string;
  display_name: string;
  is_active: boolean;
  created_at: string;
};

export type Shift = {
  id: number;
  user_id: number;
  opened_at: string;
  opened_cash_amount: number;
  closed_at: string | null;
  closed_cash_amount: number | null;
  notes: string | null;
};

export type BillItemInput = {
  product_code: string;
  quantity: number;
  portion: PortionSize;
  modifiers_text?: string;
};

export type OrderCreateRequest = {
  shift_id: number;
  dining_option: DiningOption;
  payment_method: PaymentMethod;
  customer_name?: string;
  customer_phone?: string;
  discount_amount: number; // flat manual discount
  items: BillItemInput[];
};

export type OrderCreateResponse =
  | { ok: true; order_id: number; total_amount: number; subtotal_total: number; discount_amount: number }
  | { ok: false; error: string };

export type OrderListRow = {
  id: number;
  shift_id: number;
  dining_option: DiningOption;
  payment_method: PaymentMethod;
  customer_name: string | null;
  total_amount: number;
  created_at: string;
};

export type OrdersListResponse =
  | { ok: true; orders: OrderListRow[] }
  | { ok: false; error: string };

export type ProductsListResponse =
  | { ok: true; products: Product[] }
  | { ok: false; error: string };

export type ProductsLookupByCodeResponse =
  | { ok: true; product: Product }
  | { ok: false; error: string };

export type ProductUpsertRequest = {
  product_code: string;
  name: string;
  price: number;
  price_full: number;
  modifiers_allowed: boolean;
};

export type ProductCreateRequest = ProductUpsertRequest;
export type ProductUpdateRequest = ProductUpsertRequest & { id: number };

export type SimpleOkResponse = { ok: true } | { ok: false; error: string };

export type SuppliersListResponse =
  | { ok: true; suppliers: Supplier[] }
  | { ok: false; error: string };

export type SupplierUpsertRequest = {
  name: string;
  contact_name: string;
  phone: string;
  email: string;
  address: string;
};

export type SupplierCreateRequest = SupplierUpsertRequest;
export type SupplierUpdateRequest = SupplierUpsertRequest & { id: number };

export type SettingsGetResponse =
  | { ok: true; settings: RestaurantSettings }
  | { ok: false; error: string };

export type SettingsUpdateRequest = RestaurantSettings;

export type UsersListResponse =
  | { ok: true; users: UserAccount[] }
  | { ok: false; error: string };

export type UserCreateRequest = {
  role: Role;
  username: string;
  password_string: string;
  display_name: string;
  pin: string; // 4 digits
};

export type UserUpdateRequest = {
  id: number;
  role: Role;
  username: string;
  display_name: string;
  pin?: string;
  password_string?: string;
  is_active?: boolean;
};

export type UsersSetActiveRequest = { id: number; is_active: boolean };

export type ShiftsOpenRequest = {
  user_id: number;
  opened_cash_amount: number;
};

export type ShiftsOpenResponse =
  | { ok: true; shift: Shift }
  | { ok: false; error: string };

export type ShiftsCloseRequest = {
  shift_id: number;
  closed_cash_amount: number;
  notes?: string;
};

export type ShiftsCloseResponse =
  | { ok: true; shift: Shift }
  | { ok: false; error: string };

export type ShiftsGetOpenByUserResponse =
  | { ok: true; shift: Shift | null }
  | { ok: false; error: string };

export type TodaySummaryResponse =
  | { ok: true; total_sales: number; orders_count: number }
  | { ok: false; error: string };

export type DateRangeRequest = {
  start_date?: string; // yyyy-mm-dd
  end_date?: string;   // yyyy-mm-dd
};

export type SalesByDayRow = {
  day: string; // yyyy-mm-dd
  total_sales: number;
  orders_count: number;
};

export type SalesByDayResponse =
  | { ok: true; rows: SalesByDayRow[] }
  | { ok: false; error: string };

export type SalesByPaymentMethodRow = {
  payment_method: PaymentMethod;
  total_sales: number;
  orders_count: number;
};

export type SalesByPaymentMethodResponse =
  | { ok: true; rows: SalesByPaymentMethodRow[] }
  | { ok: false; error: string };

export type SalesByDiningOptionRow = {
  dining_option: DiningOption;
  total_sales: number;
  orders_count: number;
};

export type SalesByDiningOptionResponse =
  | { ok: true; rows: SalesByDiningOptionRow[] }
  | { ok: false; error: string };

// ==========================================
// PHASE 6: FINANCES, PURCHASES, HELD BILLS
// ==========================================

export const FINANCE_IPC_CHANNELS = {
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
} as const;

export type PurchaseRecord = {
  id: number;
  supplier_id: number;
  invoice_number: string;
  total_amount: number;
  purchase_date: string;
  notes: string;
  created_at: string;
  supplier_name?: string; // joined
};

export type PurchaseCreateRequest = {
  supplier_id: number;
  invoice_number: string;
  total_amount: number;
  purchase_date: string;
  notes: string;
};

export type ExpenseCategory = 'purchase' | 'utilities' | 'salaries' | 'petty_cash' | 'rent' | 'marketing' | 'maintenance' | 'misc';

export type ExpenseRecord = {
  id: number;
  category: ExpenseCategory;
  amount: number;
  description: string;
  expense_date: string;
  shift_id: number | null;
  reference_id: number | null;
  created_at: string;
};

export type ExpenseCreateRequest = {
  category: ExpenseCategory;
  amount: number;
  description: string;
  expense_date: string;
  shift_id?: number;
  reference_id?: number;
};

export type FinanceSummaryResponse = 
  | { ok: true; total_income: number; total_cogs: number; total_expenses: number; net_profit: number }
  | { ok: false; error: string };

export type HeldBillRecord = {
  id: number;
  reference_name: string;
  cart_json: string;
  created_at: string;
};

export type HeldBillSaveRequest = {
  reference_name: string;
  cart_json: string; // The cashier's current shopping cart state
};



