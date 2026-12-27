// Kısayol metinleri: "shift + tab", "Shift-Tab" ve "SHIFT+TAB" aynı kısayoldur.
// Shift+Tab kullanılmaz: Steam kendi panelini onunla açar.
const DEFAULTS = { overlay: 'F9', death: 'F7', slay: 'F8', undo: 'F6', pause: 'F10' };

const MODIFIERS = new Map([
  ['ctrl', 'Ctrl'], ['control', 'Ctrl'], ['alt', 'Alt'], ['shift', 'Shift'], ['win', 'Super'], ['super', 'Super'],
]);
const NAMED = new Map([
  ['tab', 'Tab'], ['space', 'Space'], ['insert', 'Insert'], ['delete', 'Delete'], ['home', 'Home'], ['end', 'End'],
  ['pageup', 'PageUp'], ['pagedown', 'PageDown'], ['up', 'Up'], ['down', 'Down'], ['left', 'Left'], ['right', 'Right'],
]);
// Tek başına kullanıldığında yazı yazmayı ya da oyunu bozmayan tuşlar.
const STANDALONE = /^(F([1-9]|1\d|2[0-4])|Insert|Home|End|PageUp|PageDown)$/;

/** Kısayolu Electron biçimine çevirir; geçersizse `null` döner. */
function parseShortcut(value) {
  const parts = String(value ?? '').toLowerCase().split(/[\s+-]+/).filter(Boolean);
  const modifiers = new Set();
  let key = null;
  for (const part of parts) {
    if (MODIFIERS.has(part)) {
      modifiers.add(MODIFIERS.get(part));
    } else {
      if (key) return null;
      key = NAMED.get(part) ?? (/^([a-z0-9]|f([1-9]|1\d|2[0-4]))$/.test(part) ? part.toUpperCase() : null);
      if (!key) return null;
    }
  }
  if (!key || (modifiers.size === 0 && !STANDALONE.test(key))) return null;
  return [...['Ctrl', 'Alt', 'Shift', 'Super'].filter((name) => modifiers.has(name)), key].join('+');
}

/**
 * Kayıtlı ayarı okur. Eski sürümün varsayılanı olan Shift+Tab bir kez değiştirilir (`version` yoksa);
 * yeni gelen bir kısayol, kullanıcının başka işe verdiği tuşla çakışırsa boş bir tuşa kayar.
 */
function readShortcuts(saved) {
  const result = {
    overlay: parseShortcut(saved.shortcut),
    death: parseShortcut(saved.deathShortcut),
    slay: parseShortcut(saved.defeatShortcut),
    undo: parseShortcut(saved.undoShortcut),
    pause: parseShortcut(saved.pauseShortcut),
  };
  if (!saved.version && result.overlay === 'Shift+Tab') result.overlay = null;
  for (const name of Object.keys(DEFAULTS)) {
    const used = Object.values(result);
    result[name] ??= [DEFAULTS[name], 'F6', 'F9', 'F10', 'F11', 'F5', 'F4'].find((key) => !used.includes(key));
  }
  return result;
}

module.exports = { DEFAULTS, parseShortcut, readShortcuts };
