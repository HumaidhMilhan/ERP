# Point-Of-Sale (POS) System — User Manual

Welcome to the Point-Of-Sale operational documentation. This system handles everything from fast checkouts to complex backend analytics like Profit & Loss statements and Vendor invoices.

---

## 1. Access & Security

### Logging In
1. Start the application. You will be greeted by the secure login screen.
2. Enter your **Username** and **Password** (Default Admin: `admin` / `admin`).
3. Click "Login". Depending on your role, you will be routed to either the **Cashier Dashboard** or the **Admin Portal**.

### Session Wakeup & Locking
To prevent unauthorized access without slowing down service:
- You can lock the screen at any time by clicking the Dropdown menu in the top right corner and selecting **Lock Screen**.
- To regain access, simply enter your **4-Digit PIN**. You do *not* need your full password to wake the system up.

---

## 2. Cashier Operations (Checkout)

The Cashier UI is heavily optimized for speed. The left side displays your products, and the right side displays the current cart (bill).

### Adding Items and Modifiers
- **Adding Items:** Tap any item in the grid to add it to the bill.
- **Portion Sizes:** If a product offers two prices (e.g., Half vs Full), tapping it will trigger a popup asking you to select a "Normal" or "Full" portion.
- **Modifiers:** If an item allows modifiers (e.g., "Extra Spicy", "No Onions"), tapping it will spawn a text box to specify the request before being added.

### Hold Bill (Suspended Orders)
If a customer forgets their wallet or has a complex request:
1. Tap **Hold Bill** next to the Checkout button.
2. Enter a reference name (e.g., "Table 5" or "John").
3. The cart will clear out immediately, allowing you to serve the next customer.
4. To restore the cart later, tap **⏸ Held Bills** at the top of the item grid, and click **Restore** on their name.

### Tender and Quick Cash
When the customer is ready to pay:
1. Select the Payment Type (Cash, Card, Online Transfer).
2. If paying by Cash, tap the **Exact** button or macro keys (+100, +500) to instantly calculate the Change Due to the customer.
3. Click **Checkout**. The drawer will log the sale and a thermal receipt will physically print automatically.

### Till Payout (Petty Cash)
If you need to take money out of the register (e.g., paying a vendor, buying ice):
1. Click **💸 Till Payout** above the product grid.
2. Enter the exact Amount taken and the Reason.
3. This guarantees your Cash Drawer totals match accurately when closing your shift.

---

## 3. Admin ERP Modules

The Admin UI gives you total control over the financial health of the restaurant. Navigate between modules using the collapsible sidebar on the left.

### Products & Menu
In the **Products** tab, you can add new items, modify existing ones, or toggle their active status. You can supply an optional "Full Price" here if your kitchen sells items by weight or portion scales.

### Purchases & Vendors
In the **Purchases** tab, you have two views:
- **Purchase History:** A complete log of all invoices/bills from outside vendors. Use "Add Purchase" to register a new invoice when buying stock.
- **Vendors & Suppliers:** A rolodex to keep track of supplier contact information.

### Accounts & Finances
In the **Finances** tab, you can view the live Profit & Loss Statement mathematically calculated by the software:
`Total Income (Sales) - Cost of Goods (Purchases) - Operating Expenses = Net Profit`.
Use this tab to manually record fixed expenses like Rent, Salaries, Marketing, and Maintenance costs.

### Live Reports
Click on **Reports** to drill into data:
1. Select the specific tabs across the top: Daily Revenue, Payment Methods, Dining Options, or complete Order History.
2. In the top right corner, specify a **From Date** and **To Date** to immediately filter the grids down to the hour.
3. Click "Print Report" to export the master grid out to paper for your files.
