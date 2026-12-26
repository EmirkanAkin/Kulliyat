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
  overlayIdle: () => ipcRenderer.send('overlay-idle'),
  getState: () => ipcRenderer.invoke('get-state'),
  setOverlay: (enabled) => ipcRenderer.invoke('set-overlay', enabled === true),
  setShortcut: (name, value) => ipcRenderer.invoke('set-shortcut', { name, value }),
  installUpdate: () => ipcRenderer.send('update-install'),
  onUpdateState: listen('update-state'),
  onOverlayState: listen('overlay-state'),
  onOverlayAction: listen('overlay-action'),
  onOverlayFlush: listen('overlay-flush'),
});
