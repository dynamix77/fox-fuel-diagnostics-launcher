// Simple Electron test
try {
  const { app, BrowserWindow } = require('electron');
  console.log('app:', typeof app);
  console.log('BrowserWindow:', typeof BrowserWindow);
  
  if (app) {
    app.whenReady().then(() => {
      console.log('App is ready!');
      const win = new BrowserWindow({ width: 800, height: 600 });
      win.loadURL('data:text/html,<h1>Hello World</h1>');
    });
  } else {
    console.log('app is undefined');
    process.exit(1);
  }
} catch (e) {
  console.error('Error:', e.message);
  process.exit(1);
}
