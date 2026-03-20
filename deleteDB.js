const fs = require('fs');
const path = require('path');
const p1 = path.join(process.env.APPDATA, 'pos-electron', 'pos.sqlite');
const p2 = path.join(process.env.APPDATA, 'Electron', 'pos.sqlite');

[p1, p2].forEach(p => {
  console.log('Checking:', p);
  if (fs.existsSync(p)) {
    fs.unlinkSync(p);
    console.log('deleted', p);
  } else {
    console.log('not found:', p);
  }
});
