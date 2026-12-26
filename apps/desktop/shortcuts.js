// Kısayol metinleri: "shift + tab", "Shift-Tab" ve "SHIFT+TAB" aynı kısayoldur.
const DEFAULTS = { overlay: 'Shift+Tab', death: 'F7', slay: 'F8' };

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

module.exports = { DEFAULTS, parseShortcut };
