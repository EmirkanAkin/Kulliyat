const assert = require('node:assert/strict');
const { test } = require('node:test');
const { DEFAULTS, parseShortcut, readShortcuts } = require('../electron/shortcuts');
const { activeSeconds, IDLE_LIMIT } = require('../lib/session.ts');

test('kısayollar: ilk açılış, eski ayar ve çakışma', () => {
  assert.deepEqual(readShortcuts({}), DEFAULTS);
  assert.ok(!Object.values(DEFAULTS).includes('Shift+Tab'));
  // Eski sürümün varsayılanı bir kez değişir; kullanıcı sonradan bilerek seçerse kalır.
  assert.equal(readShortcuts({ shortcut: 'Shift+Tab', deathShortcut: 'F7', defeatShortcut: 'F8' }).overlay, 'F9');
  assert.equal(readShortcuts({ version: 2, shortcut: 'Shift+Tab' }).overlay, 'Shift+Tab');
  // F6 ve F9 başka işteyse yeni kısayollar boş tuşa kayar; hiçbir tuş iki işte kullanılmaz.
  const busy = readShortcuts({ shortcut: 'Shift+Tab', deathShortcut: 'F6', defeatShortcut: 'F9' });
  assert.deepEqual([busy.death, busy.slay], ['F6', 'F9']);
  assert.equal(new Set(Object.values(busy)).size, 4);
  for (const key of Object.values(busy)) assert.equal(parseShortcut(key), key);
});

test('savaş süresi: dokunulmayan zaman ve uyku sayılmaz', () => {
  const start = 1_000_000_000;
  assert.equal(activeSeconds(start, start + 60_000, start + 59_000), 60);
  const lastInput = start - (IDLE_LIMIT - 20) * 1000;
  assert.equal(activeSeconds(start, start + 60_000, lastInput), 20);
  assert.equal(activeSeconds(start, start + 60_000, start - IDLE_LIMIT * 2000), 0);
  assert.equal(activeSeconds(start, start + 8 * 3600_000, start), 0);
});
