const { app, BrowserWindow } = require('electron');

app.whenReady().then(async () => {
  try {
    const win = new BrowserWindow({ show: false });
    const printers = await win.webContents.getPrintersAsync();
    console.log('--- AVAILABLE PRINTERS ---');
    printers.forEach(p => console.log(`- Name: ${p.name}, isDefault: ${p.isDefault}`));
    
    console.log('\n--- TESTING ELECTRON-PRINTER ---');
    const ep = require('electron-printer');
    console.log('Loaded electron-printer successfully.');
    console.log('Default printer from electron-printer:', ep.getDefaultPrinterName());
    
  } catch (err) {
    console.error('ERROR:', err);
  } finally {
    app.quit();
  }
});
