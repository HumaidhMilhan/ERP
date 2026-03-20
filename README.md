# NEXA POS (Point of Sale System)

A premium, high-efficiency Point of Sale application built with modern web technologies and wrapped in Electron for native desktop capabilities (like direct-to-printer thermal printing and local SQLite databases).

## Tech Stack
* **Frontend:** React 19, TypeScript, Vite, Vanilla CSS 
* **Backend:** Electron, Node.js, `better-sqlite3`
* **Printing:** `node-thermal-printer`, `electron-printer`

## Prerequisites
* **Node.js** (v18.0.0 or higher recommended)
* **npm** (comes with Node.js)

## Installation & Setup

1. **Open your terminal** (e.g., PowerShell) and navigate to the project directory:
   ```bash
   cd c:\projects
   ```

2. **Install all dependencies:**
   Wait for npm to download and install all required packages.
   ```bash
   npm install
   ```

3. **Rebuild Native Modules (Crucial Step):**
   Because this project uses `better-sqlite3` and `electron-printer` which compile native C++ bindings specifically for Electron's Node version, you **must** rebuild them after `npm install`. Do this by running:
   ```bash
   npx electron-rebuild -f -w better-sqlite3
   npx electron-rebuild -f -w electron-printer
   ```

---

## Running the Application (Development Mode)

Running the app in development mode requires two separate terminal windows. This enables Vite's Hot Module Replacement (HMR) for instant UI updates while you are editing code.

**Terminal 1: Start the Frontend React Server**
```bash
cd c:\projects
npm run dev:renderer
```
*(Wait a few seconds for this command to show that Vite is running on `http://localhost:5173` before moving to Terminal 2)*

**Terminal 2: Start the Backend Electron App**
Open a new terminal window / tab:
```bash
cd c:\projects
npm run dev:electron
```
The POS application window will now open.

---

## Running the Application (Production Build)

If you want to test the compiled, standalone version of the app without the dev server:

1. **Build both the renderer and main processes:**
   ```bash
   cd c:\projects
   npm run build
   ```
   *This complies the TypeScript files and bundles the React frontend into static assets.*

2. **Start the compiled app:**
   ```bash
   npm start
   ```

*(Note: To package the app into a standalone `.exe` installer for your client, you would typically add `electron-builder` to your project.)*

---

## Hardware Integration (Thermal Printing)

The system is configured to automatically print to a thermal receipt printer connected via USB the moment a cashier clicks checkout. 

**Configuration:**
Ensure your thermal printer drivers are installed and that it is set as the **default printer** in your Windows "Printers & scanners" settings. The application's automated background queue will locate and use the default printer interface automatically.
