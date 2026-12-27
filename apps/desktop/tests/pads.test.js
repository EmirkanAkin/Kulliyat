const assert = require('node:assert/strict');
const { mock, test } = require('node:test');
const { clash, createMatcher, createPads, createRecorder, openReader, padLabel, readCombos } = require('../electron/pads');

const LB_RB = ['xbox:LB', 'xbox:RB'];

test('kol: iki tuş kısa süre tutulunca bir kez sayılır', () => {
  const match = createMatcher(400);
  const combos = { death: LB_RB, slay: null };
  const [both, more] = [new Set(LB_RB), new Set([...LB_RB, 'xbox:B'])];
  assert.deepEqual(match(both, combos, 0), []);
  assert.deepEqual(match(both, combos, 200), []);
  assert.deepEqual(match(more, combos, 400), ['death']); // koşarken basılı duran başka tuş bozmaz
  for (let at = 440; at < 5000; at += 40) assert.deepEqual(match(both, combos, at), []);
  // Dövüşte bir an birlikte basılması sayılmaz.
  match(new Set(['xbox:LB']), combos, 5000);
  assert.deepEqual(match(both, combos, 5040), []);
  assert.deepEqual(match(new Set(), combos, 5300), []);
  assert.deepEqual(match(both, combos, 5500), []);
  assert.deepEqual(match(both, combos, 5900), ['death']);
});

test('kol: seçim kaydı, çakışma ve bozuk ayar', () => {
  const step = createRecorder();
  assert.equal(step(new Set(['kol:5'])), null);
  assert.equal(step(new Set(['kol:5', 'kol:6', ...LB_RB])), null);
  assert.equal(step(new Set(['xbox:LB'])), null);
  assert.deepEqual(step(new Set()), { combo: LB_RB });
  assert.equal(clash([...LB_RB, 'xbox:A'], { death: LB_RB, slay: null }, 'slay'), 'death');
  assert.equal(clash(LB_RB, { death: LB_RB }, 'death'), null);
  assert.deepEqual(readCombos({ death: LB_RB, slay: ['xbox:A'], undo: 'x', pause: ['<b>', 'xbox:A'] }, ['death', 'slay', 'undo', 'pause']), { death: LB_RB, slay: null, undo: null, pause: null });
  assert.deepEqual(['ps:L1', 'kol:5', 'kol:Sol'].map(padLabel), ['L1', '5. tuş', 'Sol']);
});

/** Windows'un kol işlevlerinin yerine geçer. */
function fakeWindows({ xbox = null, joy = null }) {
  const calls = {
    XInputGetState: (index, state) => {
      if (index !== 1 || !xbox.now) return 1167;
      state.fill(0);
      state.writeUInt16LE(xbox.now.buttons ?? 0, 4);
      state[6] = xbox.now.lt ?? 0;
      state.writeInt16LE(xbox.now.x ?? 0, 8);
      return 0;
    },
    joyGetDevCapsW: (id, caps) => {
      if (id > 1) return 165;
      caps.writeUInt16LE(id ? 0x054c : 0x045e, 0);
      for (const offset of [68, 76]) caps.writeUInt32LE(65535, offset + 4);
      return 0;
    },
    joyGetPosEx: (id, info) => {
      if (!joy.now) return 167;
      for (const offset of [8, 12]) info.writeUInt32LE(32767, offset);
      info.writeUInt32LE(joy.now.buttons ?? 0, 32);
      info.writeUInt32LE(joy.now.hat ?? 65535, 40);
      return 0;
    },
    joyConfigChanged: () => 0,
  };
  return { load: () => ({ func: (signature) => calls[/(\w+)\(/.exec(signature)[1]] }) };
}

test('kol: Xbox ve PlayStation tuşları okunur, takılıp çıkarılan kol görülür', () => {
  const [xbox, joy] = [{ now: { buttons: 0x0300, lt: 200 } }, { now: { buttons: 0b110000, hat: 27000 } }];
  const read = openReader(fakeWindows({ xbox, joy }));
  assert.deepEqual([...read(0).pressed].sort(), ['ps:L1', 'ps:R1', 'ps:Sol', 'xbox:LB', 'xbox:LT', 'xbox:RB']);
  joy.now = null;
  xbox.now = { x: 3000 }; // çubuğun boştaki titremesi
  assert.deepEqual(read(40), { pressed: new Set(), touched: false, connected: true });
  xbox.now = { x: -20000 };
  assert.equal(read(80).touched, true);
  xbox.now = null;
  assert.equal(read(120).connected, false);
  xbox.now = { buttons: 0x1000 };
  assert.equal(read(160).connected, false);
  assert.deepEqual([...read(3200).pressed], ['xbox:A']);
});

test('kol: yalnız gerektiğinde okunur, okunamıyorsa uygulama sürer', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  t.mock.method(console, 'error', () => {});
  let [clock, pressed, reads] = [0, new Set(), 0];
  const onAction = mock.fn();
  const pads = createPads({ combos: () => ({ death: LB_RB }), onAction, now: () => clock, open: () => () => (reads++, { pressed, touched: pressed.size > 0, connected: true }) });
  const pass = (ms) => { for (let i = 0; i < ms; i += 40) { clock += 40; t.mock.timers.tick(40); } };
  pass(400);
  assert.equal(reads, 0);
  pads.listen(true);
  pressed = new Set(LB_RB);
  pass(2000);
  assert.deepEqual(onAction.mock.calls.map(({ arguments: [name] }) => name), ['death']);
  assert.ok(pads.idleSeconds() < 1);
  pads.listen(false);
  const seen = reads;
  pass(400);
  assert.equal(reads, seen);
  // Tuş seçerken basılanlar ölüm sayılmaz.
  pads.listen(true);
  pressed = new Set();
  const recorded = pads.record();
  pressed = new Set(LB_RB);
  pass(1000);
  pressed = new Set();
  pass(80);
  assert.deepEqual(await recorded, { ok: true, combo: LB_RB });
  assert.equal(onAction.mock.callCount(), 1);
  const late = pads.record();
  pass(10_100);
  assert.equal((await late).message, 'İki tuşa birlikte basılmadı.');

  const broken = createPads({ combos: () => ({}), onAction, open: () => { throw new Error('dll yok'); } });
  broken.listen(true);
  assert.equal((await broken.record()).ok, false);
  assert.equal(broken.idleSeconds(), Infinity);
});
