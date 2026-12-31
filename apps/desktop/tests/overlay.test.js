const assert = require('node:assert/strict');
const { test } = require('node:test');
const { DEFAULTS, parseShortcut, readShortcuts } = require('../electron/shortcuts');
const { activeSeconds, sameRun, IDLE_LIMIT } = require('../lib/session.ts');
const { lastDone, remember } = require('../lib/undo.ts');

test('kısayollar: ilk açılış, eski ayar ve çakışma', () => {
  assert.deepEqual(readShortcuts({}), DEFAULTS);
  assert.ok(!Object.values(DEFAULTS).includes('Shift+Tab'));
  // Eski sürümün varsayılanı bir kez değişir; kullanıcı sonradan bilerek seçerse kalır.
  assert.equal(readShortcuts({ shortcut: 'Shift+Tab', deathShortcut: 'F7', defeatShortcut: 'F8' }).overlay, 'F9');
  assert.equal(readShortcuts({ version: 2, shortcut: 'Shift+Tab' }).overlay, 'Shift+Tab');
  // F6 ve F9 başka işteyse yeni kısayollar boş tuşa kayar; hiçbir tuş iki işte kullanılmaz.
  const busy = readShortcuts({ shortcut: 'Shift+Tab', deathShortcut: 'F6', defeatShortcut: 'F9' });
  assert.deepEqual([busy.death, busy.slay], ['F6', 'F9']);
  // 2.4.0'ın ayarı durur, süre tuşu boş bir tuşa gelir.
  const old = readShortcuts({ version: 2, shortcut: 'F10', deathShortcut: 'F7', defeatShortcut: 'F8', undoShortcut: 'F6' });
  assert.deepEqual([old.overlay, old.pause], ['F10', 'F9']);
  assert.equal(new Set(Object.values(busy)).size, 5);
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

test('geri alma: boss değişse de en son yapılan işlem geri alınır', () => {
  const boss = (id, times, slainAt = null) => ({ id, deaths: times.length, slain: slainAt !== null, slainAt,
    history: [...times.map((at) => ({ kind: 'died', at })), ...(slainAt ? [{ kind: 'slain', at: slainAt }] : [])] });
  // A'da ölündü, B'ye geçildi: B'nin eski ölümüne değil A'nınkine gider.
  let bosses = [boss('a', [10, 20]), boss('b', [5])];
  let stack = remember([], 'death', 'a', bosses);
  assert.deepEqual([lastDone(stack, bosses).boss.id, lastDone(stack, bosses).rest], ['a', []]);
  // A kesildi, B'de ölündü: önce B'nin ölümü, sonra A'nın kesilmesi, sonra A'nın ölümü.
  bosses = [boss('a', [10, 20], 30), boss('b', [5, 40])];
  stack = remember(remember(stack, 'slay', 'a', bosses), 'death', 'b', bosses);
  const first = lastDone(stack, bosses);
  assert.deepEqual([first.done.type, first.boss.id], ['death', 'b']);
  const second = lastDone(first.rest, [bosses[0], boss('b', [5])]);
  assert.deepEqual([second.done.type, second.boss.id], ['slay', 'a']);
  // Tik ana pencereden kaldırılmışsa ya da boss silinmişse atlanır.
  assert.equal(lastDone(first.rest, [boss('a', [10, 20])]).done.type, 'death');
  assert.equal(lastDone(stack, []), null);
  // Yoldaşın ölümü yığında yoktur.
  assert.equal(lastDone([], bosses), null);
});

test('savaş süresi: takip bitince yalnız aynı turdaki bossa yazılır', () => {
  const boss = { seconds: 100, deaths: 2 };
  assert.equal(sameRun(boss, { seconds: 100, deaths: 2 }), true);
  assert.equal(sameRun(boss, { seconds: 160, deaths: 3 }), true);
  assert.equal(sameRun(boss, { seconds: 100, deaths: 1 }), true); // son ölüm geri alındı
  assert.equal(sameRun(boss, undefined), false); // silindi
  assert.equal(sameRun(boss, { seconds: 0, deaths: 0 }), false); // yeni tur
  assert.equal(sameRun({ seconds: 0, deaths: 2 }, { seconds: 0, deaths: 0 }), false);
  assert.equal(sameRun({ seconds: 0, deaths: 0 }, { seconds: 0, deaths: 0 }), true);
});
