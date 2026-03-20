# POS Application Developer Guide

## System Architecture
This Point-Of-Sale (POS) application is built using a modern Electron desktop application stack designed for speed, security, and offline reliability.

### Core Stack
- **Electron (v33+)**: Provides the application shell and access to native OS features (e.g., thermal printing, file system bounds).
- **React 18 + Vite**: Powers the frontend renderer. Vite ensures lightning-fast HMR during development and optimized builds for production.
- **TypeScript**: Enforces strict typing globally—sharing models directly between the Node.js backend and the React frontend.
- **Better-SQLite3**: An extremely fast, synchronous SQLite3 driver. The database acts as the single source of truth and operates entirely offline.

---

## Directory Structure
The repository is split into three main domains to clearly separate privileges and concerns:

```text
src/
├── main/            # Node.js Environment (Privileged)
│   ├── main.ts      # Application entrypoint & IPC Event Bus
│   ├── db/          # SQLite connection and migration scripts
│   ├── services/    # Business logic (Auth, Products, Reporting, ERP)
│   └── printing/    # Native OS connection to POS Thermal Printers
│
├── preload/         # Security Bridge (Semi-Privileged)
│   └── preload.ts   # Context Bridge exposing `window.posApi` to React
│
├── renderer/        # React Frontend (Unprivileged)
│   ├── index.html   # Main HTML template
│   ├── src/         # React Application code
│   │   ├── admin/   # Admin Control Panel, ERP Tabs, Settings
│   │   ├── cashier/ # Checkout workflow, Suspended Bills, Till Payouts
│   │   └── types/   # Type declaration merging (e.g., global.d.ts)
│   └── ...
│
└── shared/          # Universal Typing
    └── ipc.ts       # Strict Typescript contracts for API payloads
```

---

## The IPC Bridge Pattern
Unlike traditional web architectures that communicate over REST/HTTP, this app communicates heavily over **Inter-Process Communication (IPC)**.

1. **Frontend Request**: The React application calls a bound method on the context bridge (e.g., `window.posApi.products.list()`).
2. **Preload Middleware**: The `preload.ts` file acts as a firewall. It catches the function call and invokes an explicit IPC channel matching the action: `ipcRenderer.invoke('products:list')`.
3. **Backend Execution**: In `main.ts`, an `ipcMain.handle` listener catches the signal, triggers the appropriate SQLite database function in `services/`, and returns the serializable JSON result.

---

## Database Schema & Migrations
The database boots automatically out of the user data directory: `app.getPath('userData') / pos_database.sqlite`.

**Core Tables:**
- `users`: Stores login identities, PIN hashes, and Roles (Admin vs Cashier).
- `products`: Houses raw items, modifiers (allowed/denied), standard pricing, and full-portion pricing.
- `orders` & `order_items`: Records point-of-sale transactions and relational items.
- `shifts`: Ties transactions to time periods to calculate drawer/till variances.
- `purchases` & `expenses`: ERP module tables to build the P&L reports.
- `held_bills`: Stores serialized suspended shopping carts to allow cashiers to pause operations.

**Migrations**: Modifying schema requires appending raw SQL to the `migrations.ts` array. Do **not** modify past migrations; only append upgrades.

---

## Development & Build Instructions

### Running Locally
To launch the compiler and the hot-reloading shell concurrently:
```bash
npm install
npm run dev:electron
```

### Packaging for Production
To bundle a production-ready `.exe`, build the stack and pass the distributable to Electron Builder:
```bash
npm run build:main
npm run build:renderer
npx electron-builder
```
*Note: Make sure your target deployment uses Windows (NSIS or Portable) as the thermal printing module is currently optimized for Windows Print Spooler bounds.*
