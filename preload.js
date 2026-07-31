const { contextBridge, ipcRenderer } = require('electron');

const _listeners = new WeakMap();

contextBridge.exposeInMainWorld('electron', {
  send: (channel, data) => {
    // Valid channels for sending data
    const validChannels = [
      'window-minimize', 
      'window-close', 
      'window-toggle-overlay',
      'enable-overlay',
      'disable-overlay',
      'set-shortcut',
      'set-death-shortcut',
      'set-defeat-shortcut'
    ];
    if (validChannels.includes(channel)) {
      ipcRenderer.send(channel, data);
    }
  },
  on: (channel, func) => {
    // Valid channels for receiving data
    const validChannels = [
      'overlay-toggled',
      'overlay-action'
    ];
    if (validChannels.includes(channel)) {
        const wrapper = (event, ...args) => func({}, ...args);
        _listeners.set(func, wrapper);
        ipcRenderer.on(channel, wrapper);
      }
    },
    off: (channel, func) => {
      const wrapper = _listeners.get(func);
      if (wrapper) {
        ipcRenderer.removeListener(channel, wrapper);
        _listeners.delete(func);
      }
    },
    removeListener: (channel, func) => {
      const wrapper = _listeners.get(func);
      if (wrapper) {
        ipcRenderer.removeListener(channel, wrapper);
        _listeners.delete(func);
      }
    },
  invoke: async (channel, data) => {
    const validChannels = ['get-shortcut', 'get-death-shortcut', 'get-defeat-shortcut'];
    if (validChannels.includes(channel)) {
      return await ipcRenderer.invoke(channel, data);
    }
    return null;
  }
});
