const { app, BrowserWindow, globalShortcut, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let overlayWindow;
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

  mainWindow.loadURL('http://localhost:3000');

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
  
  overlayWindow.loadURL('http://localhost:3000/overlay');
  
  overlayWindow.on('closed', () => {
    overlayWindow = null;
  });
}

app.whenReady().then(async () => {
  createWindow();
  
  // Need a small timeout to ensure React starts routing before loading overlay sometimes,
  // but next.js dev server usually handles concurrent requests fine.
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
