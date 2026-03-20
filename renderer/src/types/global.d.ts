import type {
  AuthLoginRequest,
  AuthLoginResponse,
  OrderCreateRequest,
  OrderCreateResponse,
  ProductsListResponse,
  ProductsLookupByCodeResponse,
  OrdersListResponse,
  ProductCreateRequest,
  ProductUpdateRequest,
  SimpleOkResponse,
  SuppliersListResponse,
  SupplierCreateRequest,
  SupplierUpdateRequest,
  SettingsGetResponse,
  SettingsUpdateRequest,
  UsersListResponse,
  UserCreateRequest,
  UserUpdateRequest,
  UsersSetActiveRequest,
  ShiftsOpenRequest,
  ShiftsOpenResponse,
  ShiftsCloseRequest,
  ShiftsCloseResponse,
  ShiftsGetOpenByUserResponse,
  TodaySummaryResponse,
  SalesByDayResponse,
  SalesByPaymentMethodResponse,
  SalesByDiningOptionResponse,
  PurchaseRecord,
  PurchaseCreateRequest,
  ExpenseRecord,
  ExpenseCreateRequest,
  FinanceSummaryResponse,
  HeldBillRecord,
  HeldBillSaveRequest
} from '../../../src/shared/ipc';

declare global {
  interface Window {
    posApi: {
      login: (req: AuthLoginRequest) => Promise<AuthLoginResponse>;
      onSystemLockRequested: (cb: () => void) => void;
      products: {
        list: () => Promise<ProductsListResponse>;
        lookupByCode: (product_code: string) => Promise<ProductsLookupByCodeResponse>;
        create: (req: ProductCreateRequest) => Promise<SimpleOkResponse>;
        update: (req: ProductUpdateRequest) => Promise<SimpleOkResponse>;
        delete: (id: number) => Promise<SimpleOkResponse>;
      };
      suppliers: {
        list: () => Promise<SuppliersListResponse>;
        create: (req: SupplierCreateRequest) => Promise<SimpleOkResponse>;
        update: (req: SupplierUpdateRequest) => Promise<SimpleOkResponse>;
        delete: (id: number) => Promise<SimpleOkResponse>;
      };
      settings: {
        get: () => Promise<SettingsGetResponse>;
        update: (req: SettingsUpdateRequest) => Promise<SimpleOkResponse>;
      };
      users: {
        list: () => Promise<UsersListResponse>;
        create: (req: UserCreateRequest) => Promise<SimpleOkResponse>;
        update: (req: UserUpdateRequest) => Promise<SimpleOkResponse>;
        setActive: (req: UsersSetActiveRequest) => Promise<SimpleOkResponse>;
      };
      shifts: {
        open: (req: ShiftsOpenRequest) => Promise<ShiftsOpenResponse>;
        close: (req: ShiftsCloseRequest) => Promise<ShiftsCloseResponse>;
        getOpenByUser: (req: { user_id: number }) => Promise<ShiftsGetOpenByUserResponse>;
      };
      orders: {
        list: () => Promise<OrdersListResponse>;
        create: (req: OrderCreateRequest) => Promise<OrderCreateResponse>;
      };
      reports: {
        todaySummary: () => Promise<import('../../../src/shared/ipc').TodaySummaryResponse>;
        salesByDay: (req?: import('../../../src/shared/ipc').DateRangeRequest) => Promise<import('../../../src/shared/ipc').SalesByDayResponse>;
        salesByPaymentMethod: (req?: import('../../../src/shared/ipc').DateRangeRequest) => Promise<import('../../../src/shared/ipc').SalesByPaymentMethodResponse>;
        salesByDiningOption: (req?: import('../../../src/shared/ipc').DateRangeRequest) => Promise<import('../../../src/shared/ipc').SalesByDiningOptionResponse>;
      };
      finances: {
        summary: () => Promise<FinanceSummaryResponse>;
      };
      purchases: {
        list: () => Promise<{ ok: true; purchases: PurchaseRecord[] } | { ok: false; error: string }>;
        create: (req: PurchaseCreateRequest) => Promise<SimpleOkResponse>;
        delete: (id: number) => Promise<SimpleOkResponse>;
      };
      expenses: {
        list: () => Promise<{ ok: true; expenses: ExpenseRecord[] } | { ok: false; error: string }>;
        create: (req: ExpenseCreateRequest) => Promise<SimpleOkResponse>;
        delete: (id: number) => Promise<SimpleOkResponse>;
      };
      heldBills: {
        list: () => Promise<{ ok: true; bills: HeldBillRecord[] } | { ok: false; error: string }>;
        save: (req: HeldBillSaveRequest) => Promise<SimpleOkResponse>;
        delete: (id: number) => Promise<SimpleOkResponse>;
      };
    };
  }
}

export {};

