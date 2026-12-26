const { app, BrowserWindow, globalShortcut, ipcMain, protocol, net } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let overlayWindow;

// Paketlenmiş modda local dosya erişimi, localStorage ve fontlar için `app://` protokolünü standart yapıyoruz.
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      bypassCSP: true
    }
  }
]);

let isOverlayVisible = false;
let isOverlayEnabled = false;

// Kısayol Ayarları
let currentShortcut = 'Shift+Tab';
let deathShortcut = 'F7';
let defeatShortcut = 'F8';

function loadConfig() {
  try {
    const configPath = path.join(app.getPath('userData'), 'config.json');
    if (fs.existsSync(configPath)) {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      if (config.shortcut) currentShortcut = config.shortcut;
      if (config.deathShortcut) deathShortcut = config.deathShortcut;
      if (config.defeatShortcut) defeatShortcut = config.defeatShortcut;
    }
  } catch (e) {
    console.error("Config yüklenemedi", e);
  }
}

function saveConfig() {
  try {
    const configPath = path.join(app.getPath('userData'), 'config.json');
    fs.writeFileSync(configPath, JSON.stringify({ 
      shortcut: currentShortcut,
      deathShortcut,
      defeatShortcut
    }));
  } catch (e) {
    console.error("Config kaydedilemedi", e);
  }
}

function registerOverlayShortcut() {
  globalShortcut.unregisterAll();

  // Kısayolu formatla (Boşlukları at, hepsi büyük, tireleri + yap)
  let accel = currentShortcut.trim().toUpperCase().replace(/[\s-]+/g, '+').replace(/\++/g, '+');
  if (!accel) accel = 'SHIFT+TAB';

  try {
    const success = globalShortcut.register(accel, () => {
      if (!isOverlayEnabled) return;
      if (overlayWindow) {
        if (isOverlayVisible) {
          isOverlayVisible = false;
          overlayWindow.setIgnoreMouseEvents(true, { forward: true });
          if (mainWindow) mainWindow.webContents.send('overlay-toggled', false);
          overlayWindow.webContents.send('overlay-toggled', false);
        } else {
          isOverlayVisible = true;
          overlayWindow.setIgnoreMouseEvents(false);
          if (mainWindow) mainWindow.webContents.send('overlay-toggled', true);
          overlayWindow.webContents.send('overlay-toggled', true);
        }
      }
    });

    if (!success) {
      console.error("Arayüz kısayolu kaydedilemedi:", accel);
      globalShortcut.register('SHIFT+TAB', fallbackToggle);
    }
  } catch (err) {
    console.error("Arayüz kısayolu kaydedilirken hata oluştu:", err);
    globalShortcut.register('SHIFT+TAB', fallbackToggle);
  }

  // --- Ölüm Ekleme Kısayolu ---
  let deathAccel = deathShortcut.trim().toUpperCase().replace(/[\s-]+/g, '+').replace(/\++/g, '+');
  if (!deathAccel) deathAccel = 'F7';
  
  try {
    globalShortcut.register(deathAccel, () => {
      if (!isOverlayEnabled) return;
      if (overlayWindow) overlayWindow.webContents.send('overlay-action', { action: 'add-death' });
      if (mainWindow) mainWindow.webContents.send('overlay-action', { action: 'add-death' });
    });
  } catch (err) {
    console.error("Ölüm kısayolu kaydedilirken hata:", err);
  }

  // --- Boss Kesildi Kısayolu ---
  let defeatAccel = defeatShortcut.trim().toUpperCase().replace(/[\s-]+/g, '+').replace(/\++/g, '+');
  if (!defeatAccel) defeatAccel = 'F8';

  try {
    globalShortcut.register(defeatAccel, () => {
      if (!isOverlayEnabled) return;
      if (overlayWindow) overlayWindow.webContents.send('overlay-action', { action: 'defeat-boss' });
      if (mainWindow) mainWindow.webContents.send('overlay-action', { action: 'defeat-boss' });
    });
  } catch (err) {
    console.error("Kesildi kısayolu kaydedilirken hata:", err);
  }
}

function fallbackToggle() {
  if (!isOverlayEnabled) return;
  if (overlayWindow) {
    if (isOverlayVisible) {
      isOverlayVisible = false;
      overlayWindow.setIgnoreMouseEvents(true, { forward: true });
      if (mainWindow) mainWindow.webContents.send('overlay-toggled', false);
      overlayWindow.webContents.send('overlay-toggled', false);
    } else {
      isOverlayVisible = true;
      overlayWindow.setIgnoreMouseEvents(false);
      if (mainWindow) mainWindow.webContents.send('overlay-toggled', true);
      overlayWindow.webContents.send('overlay-toggled', true);
    }
  }
}

ipcMain.handle('get-shortcut', () => {
  return currentShortcut;
});

ipcMain.on('set-shortcut', (event, newShortcut) => {
  currentShortcut = newShortcut;
  saveConfig();
  registerOverlayShortcut();
});

ipcMain.handle('get-death-shortcut', () => {
  return deathShortcut;
});

ipcMain.on('set-death-shortcut', (event, newShortcut) => {
  deathShortcut = newShortcut;
  saveConfig();
  registerOverlayShortcut();
});

ipcMain.handle('get-defeat-shortcut', () => {
  return defeatShortcut;
});

ipcMain.on('set-defeat-shortcut', (event, newShortcut) => {
  defeatShortcut = newShortcut;
  saveConfig();
  registerOverlayShortcut();
});
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 768,
    backgroundColor: '#0a0a0a',
    frame: false,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    icon: path.join(__dirname, 'public', 'icon.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
  });

  if (app.isPackaged) {
    mainWindow.loadURL('app://./index.html');
  } else {
    mainWindow.loadURL('http://localhost:3000');
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
    app.quit();
  });
}

ipcMain.on('window-minimize', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (win) win.minimize();
});

ipcMain.on('enable-overlay', () => {
  isOverlayEnabled = true;
  if (overlayWindow) {
    overlayWindow.show();
    overlayWindow.setIgnoreMouseEvents(false);
    isOverlayVisible = true;
    if (mainWindow) mainWindow.webContents.send('overlay-toggled', true);
    overlayWindow.webContents.send('overlay-toggled', true);
  }
});

ipcMain.on('disable-overlay', () => {
  isOverlayEnabled = false;
  if (overlayWindow) {
    overlayWindow.hide();
    isOverlayVisible = false;
    if (mainWindow) mainWindow.webContents.send('overlay-toggled', false);
    overlayWindow.webContents.send('overlay-toggled', false);
  }
});

ipcMain.on('window-toggle-overlay', () => {
  if (!isOverlayEnabled) return; // Butona basılmadıysa hiçbir şey yapma
  if (overlayWindow) {
    if (isOverlayVisible) {
      isOverlayVisible = false;
      overlayWindow.setIgnoreMouseEvents(true, { forward: true });
      if (mainWindow) mainWindow.webContents.send('overlay-toggled', false);
      overlayWindow.webContents.send('overlay-toggled', false);
    } else {
      isOverlayVisible = true;
      overlayWindow.setIgnoreMouseEvents(false);
      if (mainWindow) mainWindow.webContents.send('overlay-toggled', true);
      overlayWindow.webContents.send('overlay-toggled', true);
    }
  }
});

ipcMain.on('window-close', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (win) win.close();
});


function createOverlayWindow() {
  overlayWindow = new BrowserWindow({
    width: 1920,
    height: 1080,
    transparent: true,
    frame: false,
    show: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
  });

  // By default we can leave it visible or hidden.
  // For overlay we usually want it full screen or positioned properly.
  overlayWindow.maximize();
  
  if (app.isPackaged) {
    overlayWindow.loadURL('app://./overlay.html');
  } else {
    overlayWindow.loadURL('http://localhost:3000/overlay');
  }
  
  overlayWindow.on('closed', () => {
    overlayWindow = null;
  });
}

app.whenReady().then(async () => {
  // Paketlenmiş modda özel protokol tanımla
  // file:// protokolü Next.js'in /_next/static/ yollarını bulamıyor
  // app:// protokolü tüm istekleri out/ klasörüne yönlendirir
  if (app.isPackaged) {
    protocol.handle('app', (request) => {
      const url = new URL(request.url);
      // Pathname'i decode et ve başındaki / karakterini kaldır
      let filePath = decodeURIComponent(url.pathname);
      if (filePath.startsWith('/')) filePath = filePath.substring(1);
      // Boş path = index.html
      if (!filePath || filePath === '.' || filePath === './') filePath = 'index.html';
      
      const fullPath = path.join(__dirname, 'out', filePath);
      
      // Dosya var mı kontrol et, yoksa .html ekle
      if (!fs.existsSync(fullPath) && !path.extname(filePath)) {
        const htmlPath = fullPath + '.html';
        if (fs.existsSync(htmlPath)) {
          return net.fetch('file:///' + htmlPath.replace(/\\/g, '/'));
        }
      }
      
      return net.fetch('file:///' + fullPath.replace(/\\/g, '/'));
    });
  }

  createWindow();
  
  setTimeout(() => {
    createOverlayWindow();
  }, 1000);

  loadConfig();
  
  // Register Global Shortcut
  registerOverlayShortcut();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
      createOverlayWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
