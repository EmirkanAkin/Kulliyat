// Oyun kolunu oyun öndeyken de okur. Tarayıcının kendi kol desteği yalnız pencere seçiliyken çalışır; bu yüzden
// Windows'un iki kol arabirimine doğrudan sorulur: Xbox kolları XInput'tan, PlayStation ve ötekiler winmm'den gelir.
const POLL_MS = 40;
const SCAN_MS = 3000;
const HOLD_MS = 400;
const RECORD_MS = 10_000;
const STICK = 12_000; // XInput çubuğunun boştaki titremesi bunun altında kalır
const TRIGGER = 100;
const MICROSOFT = 0x045e;
const SONY = 0x054c;

const XBOX = [[0x1000, 'A'], [0x2000, 'B'], [0x4000, 'X'], [0x8000, 'Y'], [0x0100, 'LB'], [0x0200, 'RB'], [0x0020, 'View'], [0x0010, 'Menu'],
  [0x0040, 'L3'], [0x0080, 'R3'], [0x0001, 'Yukarı'], [0x0002, 'Aşağı'], [0x0004, 'Sol'], [0x0008, 'Sağ']];
const PLAYSTATION = ['Kare', 'Çarpı', 'Yuvarlak', 'Üçgen', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', 'PS', 'Dokunmatik yüzey'];
const HATS = ['Yukarı', 'Sağ', 'Aşağı', 'Sol'];

/** "xbox:LB", "ps:L1" ve "kol:5" biçimindeki tuşun ekranda yazılan adı. */
const padLabel = (button) => {
  const name = button.slice(button.indexOf(':') + 1);
  return button.startsWith('kol:') && /^\d+$/.test(name) ? `${name}. tuş` : name;
};
const isButton = (value) => typeof value === 'string' && /^(xbox|ps|kol):[\p{L}\d ]{1,20}$/u.test(value);

/** Kayıtlı ayarı okur; bozuk değerler boş sayılır. */
function readCombos(saved, names) {
  return Object.fromEntries(names.map((name) => {
    const combo = saved?.[name];
    return [name, Array.isArray(combo) && combo.length >= 2 && combo.length <= 4 && combo.every(isButton) ? combo : null];
  }));
}

/** Biri ötekini içeren iki seçim ayırt edilemez: LB+RB ile LB+RB+A gibi. Çakışan işlemin adını döndürür. */
const clash = (combo, combos, name) =>
  Object.keys(combos).find((other) => other !== name && combos[other] && (combos[other].every((button) => combo.includes(button)) || combo.every((button) => combos[other].includes(button)))) ?? null;

/** Basılı tuşlardan işlem çıkarır: seçilen tuşlar birlikte kısa süre tutulunca bir kez çalışır, bırakılmadan yinelenmez. */
function createMatcher(hold = HOLD_MS) {
  const since = new Map();
  return (pressed, combos, now) => {
    const fired = [];
    for (const [name, combo] of Object.entries(combos)) {
      if (!combo || !combo.every((button) => pressed.has(button))) {
        since.delete(name);
      } else if (!since.has(name)) {
        since.set(name, now);
      } else if (since.get(name) !== null && now - since.get(name) >= hold) {
        since.set(name, null);
        fired.push(name);
      }
    }
    return fired;
  };
}

/** Birlikte basılan en kalabalık tuş takımını toplar; hepsi bırakılınca döndürür. Tek tuş sayılmaz. */
function createRecorder() {
  let best = [];
  return (pressed) => {
    if (pressed.size > best.length) best = [...pressed];
    if (pressed.size || !best.length) return null;
    const combo = best;
    best = [];
    // Bazı kollar iki arabirimde birden görünür; aynı tuş iki adla kaydedilmesin.
    const xbox = combo.filter((button) => button.startsWith('xbox:'));
    return { combo: xbox.length ? xbox : combo };
  };
}

/** Bağlı kollardan basılı tuşları ve kola dokunulup dokunulmadığını okuyan işlevi döndürür. */
function openReader(koffi = require('koffi')) {
  const [xinput, winmm] = [koffi.load('xinput1_4.dll'), koffi.load('winmm.dll')];
  const getState = xinput.func('uint32_t __stdcall XInputGetState(uint32_t index, void *state)');
  const joyCaps = winmm.func('uint32_t __stdcall joyGetDevCapsW(uintptr_t id, void *caps, uint32_t size)');
  const joyState = winmm.func('uint32_t __stdcall joyGetPosEx(uint32_t id, void *info)');
  const joyRefresh = winmm.func('uint32_t __stdcall joyConfigChanged(uint32_t flags)');
  const state = Buffer.alloc(16);
  const caps = Buffer.alloc(728);
  const info = Buffer.alloc(52);
  let [slots, sticks, scanned] = [[], [], -Infinity];

  /** Boş yuvaya sormak pahalıdır; takılan kol birkaç saniyede bir aranır. */
  const scan = () => {
    slots = [0, 1, 2, 3].filter((index) => getState(index, state) === 0);
    if (!sticks.length) joyRefresh(0);
    sticks = [];
    for (let id = 0; id < 16; id++) {
      if (joyCaps(id, caps, caps.length) !== 0) continue;
      const vendor = caps.readUInt16LE(0);
      if (vendor === MICROSOFT) continue; // Xbox kolu; XInput'tan okunuyor
      const axis = (offset) => ({ min: caps.readUInt32LE(offset), max: caps.readUInt32LE(offset + 4) });
      sticks.push({ id, prefix: vendor === SONY ? 'ps' : 'kol', x: axis(68), y: axis(76) });
    }
  };

  const readXbox = (index, pressed) => {
    if (getState(index, state) !== 0) return null;
    const buttons = state.readUInt16LE(4);
    for (const [bit, name] of XBOX) if (buttons & bit) pressed.add(`xbox:${name}`);
    if (state[6] > TRIGGER) pressed.add('xbox:LT');
    if (state[7] > TRIGGER) pressed.add('xbox:RT');
    return buttons !== 0 || state[6] > TRIGGER || state[7] > TRIGGER || [8, 10, 12, 14].some((offset) => Math.abs(state.readInt16LE(offset)) > STICK);
  };

  const readStick = ({ id, prefix, x, y }, pressed) => {
    info.writeUInt32LE(info.length, 0);
    info.writeUInt32LE(0xff, 4); // JOY_RETURNALL
    if (joyState(id, info) !== 0) return null;
    const buttons = info.readUInt32LE(32);
    for (let bit = 0; bit < 32; bit++) if (buttons & (1 << bit)) pressed.add(prefix === 'ps' ? `ps:${PLAYSTATION[bit] ?? bit + 1}` : `kol:${bit + 1}`);
    const hat = info.readUInt32LE(40); // yüzde bir derece; bırakılmışken 65535
    if (hat < 36_000) pressed.add(`${prefix}:${HATS[Math.round(hat / 9000) % 4]}`);
    const pushed = (value, { min, max }) => max > min && Math.abs((value - min) / (max - min) - 0.5) > 0.2;
    return buttons !== 0 || hat < 36_000 || pushed(info.readUInt32LE(8), x) || pushed(info.readUInt32LE(12), y);
  };

  return (now) => {
    if (now - scanned >= SCAN_MS) {
      scanned = now;
      scan();
    }
    const pressed = new Set();
    let touched = false;
    slots = slots.filter((index) => {
      const active = readXbox(index, pressed);
      touched ||= active === true;
      return active !== null;
    });
    sticks = sticks.filter((stick) => {
      const active = readStick(stick, pressed);
      touched ||= active === true;
      return active !== null;
    });
    return { pressed, touched, connected: slots.length + sticks.length > 0 };
  };
}

/**
 * Kolu yalnız gerektiğinde dinler: oyundaki panel açıkken ya da ayarlarda tuş seçilirken.
 * `onAction(ad)`: seçilen tuşlara birlikte basıldı.
 */
function createPads({ combos, onAction, open = openReader, now = () => performance.now() }) {
  let read = null;
  let broken = false;
  let timer = null;
  let playing = false;
  let recording = null;
  let lastTouch = -Infinity;
  let match = createMatcher();

  const fail = (error) => {
    console.error('Oyun kolu okunamıyor:', error);
    broken = true;
    recording?.finish({ ok: false, message: 'Bu bilgisayarda oyun kolu okunamıyor.' });
    settle();
  };
  const tick = () => {
    try {
      const { pressed, touched, connected } = read(now());
      if (touched) lastTouch = now();
      if (recording) return recording.step(pressed, connected);
      if (playing) match(pressed, combos(), now()).forEach(onAction);
    } catch (error) {
      fail(error);
    }
  };
  function settle() {
    const needed = !broken && (playing || recording);
    if (!needed) {
      clearInterval(timer);
      timer = null;
      return;
    }
    if (timer) return;
    try {
      read ??= open();
    } catch (error) {
      return fail(error);
    }
    match = createMatcher();
    timer = setInterval(tick, POLL_MS);
  }

  return {
    listen(on) {
      playing = on;
      settle();
    },
    /** Kola son dokunuştan bu yana geçen saniye. */
    idleSeconds: () => (now() - lastTouch) / 1000,
    /** İki ya da daha çok tuşa birlikte basılıp bırakılmasını bekler. */
    record() {
      recording?.finish({ ok: false, message: '' });
      if (broken) return Promise.resolve({ ok: false, message: 'Bu bilgisayarda oyun kolu okunamıyor.' });
      return new Promise((resolve) => {
        const step = createRecorder();
        let seen = false;
        const finish = (result) => {
          clearTimeout(limit);
          recording = null;
          match = createMatcher();
          resolve(result);
          settle();
        };
        const limit = setTimeout(() => finish({ ok: false, message: seen ? 'İki tuşa birlikte basılmadı.' : 'Bağlı bir oyun kolu bulunamadı.' }), RECORD_MS);
        recording = {
          finish,
          step(pressed, connected) {
            seen ||= connected;
            const done = step(pressed);
            if (done && done.combo.length >= 2 && done.combo.length <= 4) finish({ ok: true, combo: done.combo });
          },
        };
        settle();
      });
    },
    cancel: () => recording?.finish({ ok: false, message: '' }),
  };
}

module.exports = { clash, createMatcher, createPads, createRecorder, openReader, padLabel, readCombos };
