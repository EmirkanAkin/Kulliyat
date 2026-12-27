const { contextBridge, ipcRenderer } = require('electron');

const listen = (channel) => (listener) => {
  const wrapper = (_event, data) => listener(data);
  ipcRenderer.on(channel, wrapper);
  return () => ipcRenderer.removeListener(channel, wrapper);
};

contextBridge.exposeInMainWorld('kulliyat', {
  minimize: () => ipcRenderer.send('window-minimize'),
  close: () => ipcRenderer.send('window-close'),
  toggleOverlay: () => ipcRenderer.send('overlay-toggle'),
  overlayHover: (inside) => ipcRenderer.send('overlay-hover', inside === true),
  idleSeconds: () => ipcRenderer.invoke('idle-seconds'),
  overlayIdle: () => ipcRenderer.send('overlay-idle'),
  getState: () => ipcRenderer.invoke('get-state'),
  setOverlay: (enabled) => ipcRenderer.invoke('set-overlay', enabled === true),
  setShortcut: (name, value) => ipcRenderer.invoke('set-shortcut', { name, value }),
  recordCombo: (name) => ipcRenderer.invoke('record-combo', String(name)),
  clearCombo: (name) => ipcRenderer.invoke('clear-combo', String(name)),
  cancelCombo: () => ipcRenderer.send('cancel-combo'),
  setAutoDeath: (enabled) => ipcRenderer.invoke('set-auto-death', enabled === true),
  screenSource: () => ipcRenderer.invoke('screen-source'),
  overlayPeek: () => ipcRenderer.send('overlay-peek'),
  steam: (url) => ipcRenderer.invoke('steam', String(url)),
  checkUpdate: () => ipcRenderer.invoke('check-update'),
  installUpdate: () => ipcRenderer.send('update-install'),
  onUpdateState: listen('update-state'),
  onOverlayState: listen('overlay-state'),
  onOverlayAction: listen('overlay-action'),
  onOverlayFlush: listen('overlay-flush'),
  onAutoDeath: listen('auto-death'),
});
