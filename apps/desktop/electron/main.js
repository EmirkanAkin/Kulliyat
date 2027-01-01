const { app, BrowserWindow, desktopCapturer, globalShortcut, ipcMain, net, powerMonitor, protocol, screen, session, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { clash, createPads, openReader, readCombos } = require('./pads');
const { DEFAULTS, parseShortcut, readShortcuts } = require('./shortcuts');
const updater = require('./updater');

const DEV = !app.isPackaged && process.argv.includes('--dev');
// Testlerde pencereler ekranın dışında, odağı almadan açılır.
const HIDDEN = process.env.KULLIYAT_HIDDEN === '1';
const ORIGIN = DEV ? 'http://localhost:3000' : 'app://.';
const OUT = path.join(__dirname, '..', 'out');
const FADE_MS = 300;
const FLUSH_MS = 400;
const UPDATE_EVERY = 6 * 60 * 60 * 1000;
// Taşınabilir exe'nin gerçek yeri; geliştirirken ve paketlenmemiş hâlde boştur, güncelleme kapalı kalır.
const EXE = process.env.PORTABLE_EXECUTABLE_FILE ?? '';
// Güncelleme denemesi yalnız bu bilgisayardaki bir sunucuya yönlendirilebilir.
const UPDATE_TEST = /^http:\/\/127\.0\.0\.1:\d+$/.exec(process.env.KULLIYAT_UPDATE_SERVER ?? '')?.[0];

// 1.x sürümleri verisini "my-project" klasöründe tutuyordu. Kimlik orada olduğu için o klasör kullanılmaya devam eder.
const OLD_DATA = path.join(app.getPath('appData'), 'my-project');
if (!app.commandLine.hasSwitch('user-data-dir') && fs.existsSync(path.join(OLD_DATA, 'Local Storage'))) app.setPath('userData', OLD_DATA);

// `app://` standart ve güvenli kaynak sayılır; localStorage ve IndexedDB bu sayede çalışır.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

const LOCAL = app.isPackaged ? '' : ' http://127.0.0.1:* ws://127.0.0.1:*';
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  // Kapaklar Steam'den gelir; kullanıcı kendi oyununa başka bir adresten görsel de verebilir.
  "img-src 'self' data: https:",
  "font-src 'self'",
  `connect-src 'self' https://*.googleapis.com${LOCAL}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

const OFFSCREEN = HIDDEN ? { x: -6000, y: 0, skipTaskbar: true } : {};

let mainWindow = null;
let overlayWindow = null;
let quitting = false;
let hideTimer = null;
const overlay = { enabled: false, visible: false };
let shortcuts = { ...DEFAULTS };
// Her işlem için koldan seçilen tuşlar; seçilmediyse `null`.
let combos = readCombos(null, Object.keys(DEFAULTS));
// Ölümü ekrandan sayma; yalnız ayarlardan açılır.
let autoDeath = false;
// status: none | available | downloading | restarting | failed
let update = { status: 'none' };
let updated = null;

// — Ayarlar —

const configPath = () => path.join(app.getPath('userData'), 'config.json');

function loadConfig() {
  try {
    const saved = JSON.parse(fs.readFileSync(configPath(), 'utf8'));
    shortcuts = readShortcuts(saved);
    combos = readCombos(saved.pad, Object.keys(DEFAULTS));
    autoDeath = saved.autoDeath === true;
  } catch (error) {
    if (error.code !== 'ENOENT') console.error('Ayarlar okunamadı:', error);
  }
}

function saveConfig() {
  const data = { version: 2, shortcut: shortcuts.overlay, deathShortcut: shortcuts.death, defeatShortcut: shortcuts.slay, undoShortcut: shortcuts.undo, pauseShortcut: shortcuts.pause, pad: combos, autoDeath };
  fs.writeFileSync(configPath(), JSON.stringify(data, null, 2));
}

// — Pencereler —

const send = (channel, data) => {
  for (const window of [mainWindow, overlayWindow]) window?.webContents.send(channel, data);
};

function createBrowserWindow({ webPreferences, ...options }, page) {
  const window = new BrowserWindow({
    show: false,
    frame: false,
    ...options,
    ...OFFSCREEN,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true, nodeIntegration: false, ...webPreferences },
  });
  const { webContents } = window;
  webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://github.com/')) shell.openExternal(url);
    return { action: 'deny' };
  });
  webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(`${ORIGIN}/`)) event.preventDefault();
  });
  window.loadURL(`${ORIGIN}/${DEV ? page : `${page || 'index'}.html`}`);
  return window;
}

function createMainWindow() {
  mainWindow = createBrowserWindow({
    width: 1280,
    height: 768,
    minWidth: 1080,
    minHeight: 640,
    backgroundColor: '#081619',
    icon: path.join(OUT, 'icon.ico'),
  }, '');
  mainWindow.once('ready-to-show', () => (HIDDEN ? mainWindow.showInactive() : mainWindow.show()));
  mainWindow.on('close', (event) => {
    if (quitting) return;
    event.preventDefault();
    leave();
  });
  mainWindow.on('closed', () => {
    mainWindow = null;
    app.quit();
  });
}

/** Pencere hemen kaybolur, program biraz sonra kapanır: oyun üstündeki süre yazılsın, ekrandaki davet kodu silinsin. */
async function leave() {
  quitting = true;
  mainWindow?.hide();
  mainWindow?.loadURL('about:blank').catch(() => {}); // sayfa kapanınca kodu kendisi siler
  await Promise.all([closeOverlay(), new Promise((resolve) => setTimeout(resolve, FLUSH_MS))]);
  app.quit();
}

/** Oyun üstü pencere yalnız takip açıkken vardır; kapalıyken ne bellek ne de ekran kartı harcar. */
function openOverlay() {
  if (overlayWindow) return;
  if (autoDeath) findScreens().catch(console.error);
  const { bounds } = screen.getDisplayMatching(mainWindow?.getBounds() ?? screen.getPrimaryDisplay().bounds);
  overlayWindow = createBrowserWindow({
    ...bounds, transparent: true, hasShadow: false, resizable: false, skipTaskbar: true, alwaysOnTop: true,
    webPreferences: { backgroundThrottling: false }, // panel gizliyken de ölüm sayılır
  }, 'overlay');
  overlayWindow.setAlwaysOnTop(true, 'screen-saver');
  overlayWindow.on('closed', () => { overlayWindow = null; });
  overlay.enabled = true;
  const failed = registerShortcuts();
  pads.listen(true);
  overlayWindow.once('ready-to-show', () => setOverlayVisible(true));
  sendOverlay();
  return failed;
}

async function closeOverlay() {
  overlay.enabled = false;
  overlay.visible = false;
  globalShortcut.unregisterAll();
  pads.listen(false);
  clearTimeout(hideTimer);
  sendOverlay();
  const closing = overlayWindow;
  if (!closing) return;
  closing.hide();
  closing.webContents.send('overlay-flush');
  await new Promise((resolve) => setTimeout(resolve, FLUSH_MS));
  if (!closing.isDestroyed()) closing.destroy();
}

function setOverlayVisible(visible) {
  if (!overlayWindow || !overlay.enabled) return;
  overlay.visible = visible;
  clearTimeout(hideTimer);
  // Fare yalnız panelin üstündeyken yakalanır (`overlay-hover`); kalan her yerde oyuna gider.
  overlayWindow.setIgnoreMouseEvents(true, { forward: visible });
  if (visible) overlayWindow.showInactive();
  // Gizliyken pencere tamamen kapanır; oyunun üstünde boş bir katman çizilmez.
  if (!visible) hideTimer = setTimeout(() => overlayWindow?.hide(), FADE_MS);
  sendOverlay();
}

const sendOverlay = () => send('overlay-state', { ...overlay });

// — Kısayollar —

const ACTIONS = {
  overlay: () => setOverlayVisible(!overlay.visible),
  death: () => runAction('death'),
  slay: () => runAction('slay'),
  undo: () => runAction('undo'),
  pause: () => runAction('pause'),
};

/** Arayüz gizliyse bildirim görünsün diye pencere kısa süreliğine açılır; bildirim bitince `overlay-idle` gelir. */
function peekOverlay() {
  if (!overlayWindow || overlay.visible) return;
  clearTimeout(hideTimer);
  overlayWindow.setIgnoreMouseEvents(true);
  overlayWindow.showInactive();
}

function runAction(action) {
  peekOverlay();
  overlayWindow?.webContents.send('overlay-action', action);
}

function register(accelerator, action) {
  try {
    return globalShortcut.register(accelerator, action);
  } catch {
    return false;
  }
}

/** Kısayollar yalnız oyun üstü arayüz açıkken alınır. Alınamayanların adını döndürür. */
function registerShortcuts() {
  globalShortcut.unregisterAll();
  if (!overlay.enabled) return [];
  return Object.keys(ACTIONS).filter((name) => !register(shortcuts[name], ACTIONS[name])).map((name) => shortcuts[name]);
}

// Mesajlar arayüzdeki sözlüğün anahtarıdır; pencere onları seçili dilde yazar.
function setShortcut(name, value) {
  if (!(name in DEFAULTS)) return { ok: false, message: 'Bilinmeyen kısayol.' };
  const accelerator = parseShortcut(value);
  if (!accelerator) return { ok: false, message: 'Geçersiz kısayol. F1–F24 ya da Ctrl/Alt/Shift ile bir tuş kullan (örn. Alt+A).' };
  if (Object.entries(shortcuts).some(([other, used]) => other !== name && used === accelerator)) {
    return { ok: false, message: '{key} başka bir işlemde kullanılıyor.', values: { key: accelerator } };
  }
  globalShortcut.unregisterAll();
  const free = register(accelerator, () => {});
  if (free) {
    shortcuts = { ...shortcuts, [name]: accelerator };
    saveConfig();
  }
  registerShortcuts();
  return free ? { ok: true, value: accelerator } : { ok: false, message: '{key} başka bir program tarafından kullanılıyor.', values: { key: accelerator } };
}

// — Oyun kolu —

// Kolsuz bilgisayarda denemek için paketlenmemiş hâlde sahte bir okuyucu verilebilir.
const FAKE_PAD = !app.isPackaged && process.env.KULLIYAT_FAKE_PAD;
const pads = createPads({ combos: () => combos, onAction: (name) => ACTIONS[name](), open: FAKE_PAD ? require(FAKE_PAD) : openReader });

function setCombo(name, combo) {
  combos = { ...combos, [name]: combo };
  saveConfig();
  return { ok: true, combos };
}

async function recordCombo(name) {
  if (!(name in DEFAULTS)) return { ok: false, message: 'Bilinmeyen işlem.' };
  const result = await pads.record();
  if (!result.ok) return result;
  const other = clash(result.combo, combos, name);
  return other ? { ok: false, message: 'Bu tuşlar başka bir işlemin tuşlarıyla karışır.' } : setCombo(name, result.combo);
}

// — Ölümü ekrandan sayma —

function setAutoDeath(enabled) {
  autoDeath = enabled === true;
  saveConfig();
  send('auto-death', autoDeath);
  return autoDeath;
}

/**
 * Ekranların listesi. Aramak ana süreci çeyrek saniye durdurur ve panel açıkken fare de takılır; bu yüzden panel
 * açılmadan bir kez aranır, ekranlar değişene kadar saklanır.
 */
let screens = null;
function findScreens() {
  screens ??= desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } }).catch((error) => {
    screens = null;
    throw error;
  });
  return screens;
}

/** Panelin bulunduğu ekran. Görüntüyü yalnız panel penceresi, yalnız ayar açıkken alabilir. */
async function screenSource() {
  if (!autoDeath || !overlayWindow) return null;
  const { id } = screen.getDisplayMatching(HIDDEN ? screen.getPrimaryDisplay().bounds : overlayWindow.getBounds());
  const sources = await findScreens();
  return (sources.find((source) => source.display_id === String(id)) ?? sources[0])?.id ?? null;
}

const allowed = (contents, permission) =>
  permission === 'clipboard-sanitized-write' || (permission === 'media' && autoDeath && contents !== null && contents === overlayWindow?.webContents);

// — Oyun arama —

const STEAM = /^https:\/\/(?:store\.steampowered\.com\/api\/storesearch\/|api\.steampowered\.com\/IStoreBrowseService\/GetItems\/v1)\?/;

/** Yalnız mağazadaki iki arama adresine sorulur. */
async function askSteam(url) {
  if (typeof url !== 'string' || !STEAM.test(url)) return null;
  try {
    const response = await net.fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(8000) });
    return response.ok ? await response.json() : null;
  } catch (error) {
    console.error('Steam araması yapılamadı:', error.message);
    return null;
  }
}

// — Güncelleme —

const updateView = ({ status, version, notes, percent, message }) => ({ status, version, notes, percent, message });

function setUpdate(next) {
  update = next;
  mainWindow?.webContents.send('update-state', updateView(update));
}

/** Açılışta, altı saatte bir ve Ayarlar'dan istenince çalışır; sonucu Ayarlar gösterir. */
async function checkUpdate() {
  if (!EXE) return 'unsupported';
  if (!['none', 'failed'].includes(update.status)) return 'available';
  try {
    const found = await updater.findUpdate(app.getVersion(), { fetch: net.fetch, testServer: UPDATE_TEST });
    if (found) setUpdate({ status: 'available', ...found });
    return found ? 'available' : 'current';
  } catch (error) {
    console.error('Güncelleme denetlenemedi:', error.message); // Bağlantı yoktur; sonra yeniden bakılır.
    return 'failed';
  }
}

async function installUpdate() {
  if (!['available', 'failed'].includes(update.status) || !update.url) return;
  const found = { ...update, message: undefined };
  const newFile = `${EXE}.yeni`;
  let shown = 0;
  setUpdate({ ...found, status: 'downloading', percent: 0 });
  try {
    await updater.download(found, newFile, {
      fetch: net.fetch,
      onProgress: (percent) => {
        if (percent > shown) setUpdate({ ...found, status: 'downloading', percent: shown = percent });
      },
    });
  } catch (error) {
    console.error('Güncelleme indirilemedi:', error);
    const blocked = ['EACCES', 'EPERM', 'EROFS'].includes(error.code);
    const message = blocked ? 'Bu klasöre yazılamıyor. Exe dosyasını başka bir klasöre taşıyıp yeniden dene.' : 'İndirilemedi. Bağlantını denetleyip yeniden dene.';
    return setUpdate({ ...found, status: 'failed', message });
  }
  setUpdate({ ...found, status: 'restarting' });
  try {
    await closeOverlay();
    await updater.scheduleSwap({ exe: EXE, newFile, dataDir: app.getPath('userData'), version: found.version, waitFor: process.ppid,
      keepDataDir: app.commandLine.hasSwitch('user-data-dir') });
    await leave();
  } catch (error) {
    console.error('Güncelleme kurulamadı:', error);
    setUpdate({ ...found, status: 'failed', message: 'Kurulamadı. Yeniden dene.' });
  }
}

// — Pencerelerden gelen istekler —

const trusted = (event) => event.senderFrame?.url.startsWith(`${ORIGIN}/`);
const on = (channel, handler) => ipcMain.on(channel, (event, data) => { if (trusted(event)) handler(data, event); });
const handle = (channel, handler) => ipcMain.handle(channel, (event, data) => (trusted(event) ? handler(data) : null));

on('window-minimize', () => mainWindow?.minimize());
on('window-close', () => mainWindow?.close());
on('overlay-toggle', () => setOverlayVisible(!overlay.visible));
on('overlay-hover', (inside) => { if (overlay.visible) overlayWindow?.setIgnoreMouseEvents(inside !== true, { forward: true }); });
on('overlay-peek', peekOverlay);
on('update-install', installUpdate);
on('overlay-idle', () => { if (!overlay.visible) overlayWindow?.hide(); });
handle('get-state', () => ({ overlay: { ...overlay }, shortcuts: { ...shortcuts }, combos, autoDeath, version: app.getVersion(), update: updateView(update), updated }));
handle('set-overlay', async (enabled) => {
  if (!enabled) await closeOverlay();
  return { failed: enabled ? openOverlay() ?? [] : [] };
});
handle('set-auto-death', setAutoDeath);
handle('screen-source', screenSource);
handle('check-update', checkUpdate);
handle('steam', askSteam);
handle('idle-seconds', () => Math.min(powerMonitor.getSystemIdleTime(), pads.idleSeconds()));
handle('record-combo', recordCombo);
handle('clear-combo', (name) => (name in DEFAULTS ? setCombo(name, null) : null));
on('cancel-combo', () => pads.cancel());
handle('set-shortcut', (data) => setShortcut(data?.name, data?.value));

// — Başlangıç —

/** Paketteki sayfaları sunar; `out` klasörünün dışına çıkan istekleri reddeder. */
async function serveFile(request) {
  const wanted = path.normalize(decodeURIComponent(new URL(request.url).pathname)).replace(/^[\\/]+/, '') || 'index.html';
  const file = path.join(OUT, wanted);
  if (!file.startsWith(OUT + path.sep) || !fs.existsSync(file)) return new Response('Bulunamadı', { status: 404 });
  const response = await net.fetch(pathToFileURL(file).toString());
  const headers = new Headers(response.headers);
  headers.set('Content-Security-Policy', CSP);
  headers.set('X-Content-Type-Options', 'nosniff');
  return new Response(response.body, { status: response.status, headers });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });
  app.whenReady().then(() => {
    if (!DEV) protocol.handle('app', serveFile);
    session.defaultSession.setPermissionRequestHandler((contents, permission, done) => done(allowed(contents, permission)));
    session.defaultSession.setPermissionCheckHandler(allowed);
    if (HIDDEN) session.defaultSession.on('will-download', (_event, item) => item.setSavePath(path.join(app.getPath('userData'), item.getFilename())));
    for (const change of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(change, () => { screens = null; });
    loadConfig();
    if (EXE) updated = updater.takeResult({ exe: EXE, dataDir: app.getPath('userData') });
    createMainWindow();
    checkUpdate();
    setInterval(checkUpdate, UPDATE_EVERY);
  });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', () => globalShortcut.unregisterAll());
}
