"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.printReceiptAndKitchen = printReceiptAndKitchen;
const electron_1 = require("electron");
const database_1 = require("../db/database");
function rs(n) {
    return Number.isFinite(n) ? n.toFixed(2) : '0.00';
}
function printHtmlSilently(htmlContent) {
    return new Promise((resolve) => {
        console.log('[printer] Opening hidden window for silent print...');
        let win = new electron_1.BrowserWindow({
            show: false,
            webPreferences: { nodeIntegration: false, contextIsolation: true }
        });
        win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`);
        win.webContents.on('did-finish-load', () => {
            setTimeout(() => {
                if (!win)
                    return resolve();
                win.webContents.print({
                    silent: true,
                    printBackground: false,
                    margins: { marginType: 'none' },
                    pageSize: { width: 72000, height: 300000 } // Force 72mm max printable width to prevent wrap-around bleeding
                }, (success, failReason) => {
                    if (!success)
                        console.error('[printer] Silent print failed:', failReason);
                    else
                        console.log('[printer] Silent print successful.');
                    win?.destroy();
                    win = null;
                    resolve();
                });
            }, 500); // Small delay to ensure render
        });
    });
}
async function printReceiptAndKitchen(orderId) {
    const db = (0, database_1.getDatabase)();
    const order = db.prepare(`SELECT o.*, s.user_id FROM orders o JOIN shifts s ON s.id = o.shift_id WHERE o.id = ?`).get(orderId);
    if (!order)
        return;
    const items = db.prepare(`SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC`).all(orderId);
    const settings = db.prepare(`SELECT * FROM restaurant_settings WHERE id = 1`).get();
    // --- HTML Styles for 260px Thermal Paper (Max Compressed) ---
    const sharedStyles = `
    <style>
      @page { margin: 0; }
      body {
        font-family: 'Courier New', monospace;
        font-size: 11px;
        width: 260px; /* Reduced width to completely prevent right edge bleed */
        margin: 0;
        padding: 0 4px; /* Minimal padding */
        box-sizing: border-box;
        letter-spacing: -0.2px; /* Minimizing spacing between characters */
        line-height: 1.1;
      }
      .center { text-align: center; }
      .bold { font-weight: bold; }
      .line { border-top: 1px dashed #000; margin: 4px 0; }
      table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      th.col-item, td.col-item { width: 55%; text-align: left; }
      th.col-qty, td.col-qty { width: 15%; text-align: center; }
      th.col-amt, td.col-amt { width: 30%; text-align: right; }
      td { padding: 1px 0; font-size: 11px; word-wrap: break-word; }
      .right { text-align: right; }
      h1 { font-size: 14px; margin: 0; }
      h2 { font-size: 11px; margin: 2px 0; font-weight: normal; }
      .mod { padding-left: 6px; font-size: 10px; font-style: italic; }
    </style>
  `;
    // === 1. Receipt HTML ===
    const receiptHtml = `
    <!DOCTYPE html><html><head>${sharedStyles}</head><body>
      <div class="center bold">
        <h1>${settings?.restaurant_name || 'RESTAURANT'}</h1>
      </div>
      
      <div class="center">
        ${settings?.address ? `<h2>${settings.address}</h2>` : ''}
        ${settings?.contact_phone ? `<h2>Tel: ${settings.contact_phone} ${settings?.contact_mobile ? '| Mob: ' + settings.contact_mobile : ''}</h2>` : ''}
      </div>

      <div class="line"></div>

      <div>Order #${order.id} | ${order.dining_option.toUpperCase()}</div>
      <div>${new Date(order.created_at).toLocaleDateString()} ${new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
      <div>Pay: ${order.payment_method.replace('_', ' ').toUpperCase()}</div>
      ${order.dining_option === 'delivery' ? `<div>Customer: ${order.customer_name}</div><div>Phone: ${order.customer_phone}</div>` : ''}

      <div class="line"></div>

      <table>
        <tr class="bold">
          <td class="col-item">Item</td>
          <td class="col-qty">Qty</td>
          <td class="col-amt">Amt</td>
        </tr>
        ${items.map((it) => `
          <tr>
            <td class="col-item">
              ${it.product_name}
              ${it.modifiers_text ? `<br><span class="mod">+ ${it.modifiers_text}</span>` : ''}
            </td>
            <td class="col-qty" style="vertical-align: top;">${it.quantity}</td>
            <td class="col-amt" style="vertical-align: top;">${rs(it.line_total)}</td>
          </tr>
        `).join('')}
      </table>

      <div class="line"></div>

      <table>
        <tr>
          <td>Subtotal</td>
          <td class="right">Rs. ${rs(order.subtotal_total)}</td>
        </tr>
        ${order.discount_amount > 0 ? `
        <tr>
          <td>Discount</td>
          <td class="right">Rs. ${rs(order.discount_amount)}</td>
        </tr>
        ` : ''}
        <tr class="bold" style="font-size:14px">
          <td>TOTAL</td>
          <td class="right">Rs. ${rs(order.total_amount)}</td>
        </tr>
      </table>

      <div class="line"></div>
      <div class="center">Thank you, come again!</div>
    </body></html>
  `;
    // === 2. Kitchen Order Ticket (KOT) HTML ===
    const kotHtml = `
    <!DOCTYPE html><html><head>${sharedStyles}</head><body>
      <div class="center bold" style="border: 1px solid #000; padding: 4px; margin-bottom: 8px;">
        <h1 style="font-size: 18px;">KITCHEN TICKET</h1>
      </div>

      <div class="bold" style="font-size: 14px;">Order #${order.id} | ${order.dining_option.toUpperCase()}</div>
      <div style="margin-bottom: 8px;">${new Date(order.created_at).toLocaleDateString()} ${new Date(order.created_at).toLocaleTimeString()}</div>
      
      <div class="line"></div>

      <table>
        <tr class="bold">
          <td style="width: 80%; text-align: left;">Item</td>
          <td style="width: 20%; text-align: right;">Qty</td>
        </tr>
        ${items.map((it) => `
          <tr>
            <td style="font-size: 12px; font-weight: bold; text-align: left;">
              ${it.product_name}
              ${it.modifiers_text ? `<br><span class="mod" style="font-size:10px">[!] ${it.modifiers_text}</span>` : ''}
            </td>
            <td style="font-size: 13px; font-weight: bold; vertical-align: top; text-align: right;">${it.quantity}</td>
          </tr>
        `).join('')}
      </table>
      
      <div class="line" style="margin-top: 12px;"></div>
      <div class="center">End of Ticket</div>
    </body></html>
  `;
    // Print Receipt First, then KOT sequentially to ensure paper cuts in between.
    await printHtmlSilently(receiptHtml);
    await printHtmlSilently(kotHtml);
}
