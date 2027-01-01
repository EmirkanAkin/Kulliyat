// Üç uygulamanın kullandığı veri katmanını gerçek kurallarla, ayrı oturumlarla dener.
import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { deleteApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, deleteUser, getAuth, signInAnonymously, updateCurrentUser } from "firebase/auth";
import * as fs from "firebase/firestore";
import { BOSS_LIMIT, ROAD, TrackerStore, bossId, createEraser, isRoad, readBackup, roadId, splitBosses, watchStream } from "../../packages/core/src/index.js";

const PROJECT = "demo-kulliyat";
const HOST = "http://127.0.0.1:8080";
const DOCUMENTS = `${HOST}/v1/projects/${PROJECT}/databases/(default)/documents`;
const admin = { Authorization: "Bearer owner", "Content-Type": "application/json" };
const apps = [];
const stores = [];
let serial = 0;

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return { get: async (key) => data.get(key) ?? null, set: async (key, value) => void data.set(key, value), remove: async (key) => void data.delete(key) };
}

async function client(device, initial, options = {}) {
  const app = initializeApp({ projectId: PROJECT, apiKey: "demo" }, `c${serial++}`);
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = fs.getFirestore(app);
  fs.connectFirestoreEmulator(db, "127.0.0.1", 8080);
  const storage = initial?.get ? initial : memoryStorage(initial);
  const store = new TrackerStore({ fs, db, storage, device, signIn: async () => (await signInAnonymously(auth)).user.uid, signOut: () => deleteUser(auth.currentUser), ...options });
  const notices = [];
  store.onNotice((notice) => notices.push(notice.message));
  stores.push(store);
  await store.start();
  await until(store, (state) => state.status === "ready");
  return { store, storage, notices, db, auth };
}
const tokenOf = ({ auth }) => auth.currentUser.getIdToken();

function until(store, check, ms = 6000) {
  return new Promise((resolve, reject) => {
    let unsubscribe = () => {};
    const timer = setTimeout(() => { unsubscribe(); reject(new Error(`beklenen durum gelmedi: ${check}\n${JSON.stringify(store.getState(), null, 1).slice(0, 1500)}`)); }, ms);
    const look = () => { if (check(store.getState())) { clearTimeout(timer); unsubscribe(); resolve(store.getState()); } };
    unsubscribe = store.subscribe(look);
    look();
  });
}

const value = (input) =>
  input === null ? { nullValue: null }
  : typeof input === "boolean" ? { booleanValue: input }
  : typeof input === "number" ? (Number.isInteger(input) ? { integerValue: String(input) } : { doubleValue: input })
  : typeof input === "string" ? { stringValue: input }
  : Array.isArray(input) ? { arrayValue: { values: input.map(value) } }
  : { mapValue: { fields: Object.fromEntries(Object.entries(input).map(([key, item]) => [key, value(item)])) } };

const seed = async (path, data) => {
  const response = await fetch(`${DOCUMENTS}/${path}`, { method: "PATCH", headers: admin, body: JSON.stringify(value(data).mapValue) });
  assert.ok(response.ok, await response.text());
};
const boss = (state, name) => state.bosses.find((item) => item.name === name);
const hidden = (task) => { const { error } = console; console.error = () => {}; return task().finally(() => { console.error = error; }); };

/** Yayın sayfası: ayrı bir oturum, yalnız izler. */
async function watch(key) {
  const app = initializeApp({ projectId: PROJECT, apiKey: "demo" }, `c${serial++}`);
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = fs.getFirestore(app);
  fs.connectFirestoreEmulator(db, "127.0.0.1", 8080);
  const seen = { world: null, gone: false };
  const stop = await watchStream({ fs, db, uid: (await signInAnonymously(auth)).user.uid, key, onChange: (world) => { seen.world = world; }, onGone: () => { seen.gone = true; } });
  return { seen, stop };
}
const eventually = async (check, ms = 6000) => {
  for (const end = Date.now() + ms; !check(); await wait(25)) assert.ok(Date.now() < end, `beklenen olmadı: ${check}`);
};

beforeEach(async () => {
  while (stores.length) stores.pop().stop();
  await fetch(`${HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });
});
after(async () => { stores.forEach((store) => store.stop()); await Promise.all(apps.map(deleteApp)); });

test("yeni kullanıcı kendi dünyasını açar, boss ekler, ölür, keser, geri alır", async () => {
  const { store } = await client("web");
  assert.equal(store.getState().ownId, store.getState().uid);
  store.addBoss("malenia");
  await until(store, (state) => state.bosses.length === 1);
  const malenia = boss(store.getState(), "Malenia, Blade of Miquella");
  assert.equal(malenia.game, "elden-ring");
  store.addDeath(malenia); store.addDeath(malenia); store.addDeath(malenia);
  await until(store, (state) => state.bosses[0].deaths === 3);
  store.undoDeath(malenia);
  await until(store, (state) => state.bosses[0].deaths === 2);
  store.slay(malenia);
  await until(store, (state) => state.bosses[0].slain && state.bosses[0].slainAt);
  store.restore(malenia);
  await until(store, (state) => !state.bosses[0].slain && state.bosses[0].slainAt === null);
  assert.deepEqual(store.getState().bosses[0].history.map((item) => item.kind), ["died", "died", "slain", "restored"]);
  assert.throws(() => store.addBoss("Malenia, Blade of Miquella"), /zaten/);
  for (let i = 0; i < 5; i++) store.undoDeath(malenia); // sıfırın altına inmez
  await until(store, (state) => state.bosses[0].deaths === 0);
  assert.deepEqual(store.getState().bosses[0].history.map((item) => item.kind), ["slain", "restored"]);
  await store.removeBoss(malenia.id);
  await until(store, (state) => state.bosses.length === 0);
});

test("üç cihaz: yoldaş birlikte yazar, gözlemci yalnız izler, kayıt kaybolmaz", async () => {
  const web = await client("web");
  const desktop = await client("desktop");
  const mobile = await client("mobile");
  web.store.addBoss("Nameless King", "Dark Souls III");
  const editor = await web.store.share("editor");
  const observer = await web.store.share("observer");
  assert.match(editor.code, /^[2-9A-Z]{6}$/);

  assert.deepEqual(await desktop.store.connect(` ${editor.code.toLowerCase()} `), { role: "editor" });
  assert.deepEqual(await mobile.store.connect(observer.code), { role: "observer" });
  for (const { store } of [desktop, mobile]) await until(store, (state) => state.status === "ready" && state.bosses.length === 1);
  await until(web.store, (state) => state.members.length === 2);

  const id = bossId("dark-souls-iii", "Nameless King");
  const target = { id, name: "Nameless King", game: "dark-souls-iii" };
  for (let i = 0; i < 10; i++) { web.store.addDeath(target); desktop.store.addDeath(target); }
  for (const { store } of [web, desktop, mobile]) await until(store, (state) => state.bosses[0].deaths === 20);

  // Aynı bossu iki cihaz aynı anda eklerse tek kayıt olur; farklı bosslar birbirini silmez.
  web.store.addBoss("Vordt of the Boreal Valley"); desktop.store.addBoss("Vordt of the Boreal Valley"); desktop.store.addBoss("Iudex Gundyr");
  await until(mobile.store, (state) => state.bosses.length === 3);

  await hidden(async () => mobile.store.addDeath(target));
  assert.match(mobile.notices.at(-1), /Gözlemci/);
  assert.equal(mobile.store.getState().bosses.find((item) => item.id === id).deaths, 20);
  // Arayüz atlansa bile sunucu reddeder.
  await assert.rejects(hidden(() => fs.updateDoc(fs.doc(mobile.db, "hunters", web.store.getState().ownId, "bosses", id), { deaths: 0 })), { code: "permission-denied" });

  // Yoldaş "+" bastığında kendi listesi sahibin listesinin yerine geçmez.
  assert.equal(web.store.getState().bosses.length, 3);
  desktop.store.track(target);
  await until(web.store, (state) => state.tracked === id);
  desktop.store.slay(target);
  await until(web.store, (state) => state.tracked === null && state.bosses.find((item) => item.id === id).slain);
});

test("bağlantı uygulama kapanınca sürer; sahip kaldırınca biter", async () => {
  const web = await client("web");
  const mobile = await client("mobile");
  web.store.addBoss("Owl", "Sekiro");
  const { code } = await web.store.share("editor");
  await mobile.store.connect(code);
  await until(mobile.store, (state) => state.bosses.length === 1);

  mobile.store.stop();
  await mobile.store.start();
  const state = await until(mobile.store, (current) => current.status === "ready" && current.bosses.length === 1);
  assert.equal(state.role, "editor");
  assert.equal(state.worldId, web.store.getState().ownId);

  await until(web.store, (current) => current.members.length === 1);
  await hidden(async () => {
    await web.store.removeMember(mobile.store.getState().uid);
    await until(mobile.store, (current) => current.worldId === current.ownId && current.status === "ready");
  });
  assert.match(mobile.notices.at(-1), /bağlantın kesildi/);
  assert.equal(mobile.store.getState().role, "owner");
  assert.equal(await mobile.storage.get("paired_hunter_id"), null);
  await assert.rejects(hidden(() => fs.getDocs(fs.collection(mobile.db, "hunters", web.store.getState().ownId, "bosses"))), { code: "permission-denied" });
});

test("paylaşma ekranı: açıkken herkes bağlanır, kapanınca kod silinir ve bağlananlar kalır", async () => {
  const web = await client("web");
  const [phone, friend, late] = await Promise.all([client("mobile"), client("desktop"), client("mobile")]);
  await web.store.openInvite("editor");
  const { code, role } = web.store.getState().invite;
  assert.equal(role, "editor");
  await phone.store.connect(code);
  await friend.store.connect(code);
  await until(web.store, (state) => state.members.length === 2);
  web.store.closeInvite();
  assert.equal(web.store.getState().invite, null);
  await until(web.store, () => true);
  await wait(300);
  await assert.rejects(late.store.connect(code), { code: "not_found" });
  web.store.addBoss("Owl", "Sekiro");
  await until(phone.store, (state) => state.bosses[0]?.name === "Owl");
  assert.equal(web.store.getState().members.length, 2);
  assert.equal(await web.storage.get("invites"), "[]");
});

test("paylaşma ekranı: süre dolmadan yeni kod gelir, eskisi bir süre daha çalışır, kapanınca ikisi de silinir", async (context) => {
  let clock = Date.now();
  let tick;
  const real = globalThis.setInterval;
  context.mock.method(globalThis, "setInterval", (run, ms, ...rest) => (ms === 5000 && String(run).includes("sharing") ? void (tick = run) : real(run, ms, ...rest)));
  const web = await client("web", undefined, { now: () => clock });
  const [phone, friend] = await Promise.all([client("mobile"), client("mobile")]);
  await web.store.openInvite("observer");
  const first = web.store.getState().invite.code;
  await tick();
  assert.equal(web.store.getState().invite.code, first, "süre varken değişmez");
  clock += 14.5 * 60_000;
  await tick();
  const second = web.store.getState().invite.code;
  assert.notEqual(second, first);
  assert.deepEqual(await phone.store.connect(first), { role: "observer" });
  web.store.closeInvite();
  await wait(300);
  for (const code of [first, second]) await assert.rejects(friend.store.connect(code), { code: "not_found" });
});

test("paylaşma ekranı: kod hazırlanırken kapanırsa kod ortada kalmaz", async () => {
  const web = await client("web");
  const opening = web.store.openInvite("editor");
  web.store.closeInvite();
  await opening;
  assert.equal(web.store.getState().invite, null);
  assert.equal(await web.storage.get("invites"), "[]");
});

test("paylaşma ekranı açıkken cihaz kaldırılınca eski kod ölür, ekrana yenisi gelir", async () => {
  const web = await client("web");
  const phone = await client("mobile");
  await web.store.openInvite("editor");
  const { code } = web.store.getState().invite;
  await phone.store.connect(code);
  await until(web.store, (state) => state.members.length === 1);
  await hidden(async () => {
    await web.store.removeMember(phone.store.getState().uid);
    await until(phone.store, (state) => state.worldId === state.ownId && state.status === "ready");
  });
  const next = web.store.getState().invite.code;
  assert.notEqual(next, code);
  await assert.rejects(phone.store.connect(code), { code: "not_found" });
  await phone.store.connect(next);
  web.store.closeInvite();
});

test("sayfa kapanırken davet kodu Firestore bağlantısı olmadan da silinir", async () => {
  let token;
  const web = await client("web", undefined, { eraser: createEraser({ projectId: PROJECT, emulator: "127.0.0.1", token: async () => token }) });
  const phone = await client("mobile");
  token = await tokenOf(web);
  await web.store.openInvite("editor");
  const { code } = web.store.getState().invite;
  await fs.disableNetwork(web.db);
  web.store.closeInvite({ leaving: true });
  await wait(400);
  await assert.rejects(phone.store.connect(code), { code: "not_found" });
});

test("yenilenen kurtarma kodunun eskisi çalışmaz", async () => {
  const web = await client("web");
  const old = await web.store.recoveryCode();
  const code = await web.store.recoveryCode({ renew: true });
  assert.notEqual(code, old);
  assert.equal(await web.store.recoveryCode(), code);
  const mobile = await client("mobile");
  await assert.rejects(mobile.store.recover(old), { code: "not_found" });
  const { ownId } = web.store.getState();
  await mobile.store.recover(code);
  await until(mobile.store, (state) => state.ownId === ownId && state.status === "ready");
});

test("kaldırılan cihaz eski davet koduyla geri giremez", async () => {
  const web = await client("web");
  const mobile = await client("mobile");
  const { code } = await web.store.share("editor");
  await mobile.store.connect(code);
  await until(web.store, (state) => state.members.length === 1);
  const { uid } = mobile.store.getState();
  await hidden(async () => {
    await web.store.removeMember(uid);
    await until(mobile.store, (state) => state.worldId === state.ownId && state.status === "ready");
    await assert.rejects(mobile.store.connect(code), { code: "not_found" });
    // Arayüz atlansa bile sunucu reddeder.
    const member = fs.doc(mobile.db, "hunters", web.store.getState().ownId, "members", uid);
    await assert.rejects(fs.setDoc(member, { role: "editor", code, device: "mobile", joinedAt: 1 }), { code: "permission-denied" });
  });
  // Sahip yeni kod verirse yeniden bağlanabilir.
  await mobile.store.connect((await web.store.share("observer")).code);
  await until(web.store, (state) => state.members[0]?.role === "observer");
});

test("bağlantı denemeleri seyrekleşir, liste açılınca baştan başlar", async (context) => {
  const waits = [];
  const real = globalThis.setTimeout;
  context.mock.method(globalThis, "setTimeout", (run, ms, ...rest) => {
    if (ms >= 4000 && ms <= 30_000 && run === store?.start) { waits.push(ms); return real(run, 0); }
    return real(run, ms, ...rest);
  });
  let [failing, store] = [6, null];
  store = new TrackerStore({ fs: { ...fs, doc: () => ({}), getDoc: async () => { throw new Error("yok"); } }, db: null, storage: memoryStorage(), device: "web", signIn: async () => { if (!failing--) store.stop(); throw new Error("yok"); } });
  stores.push(store);
  await hidden(async () => { await store.start(); await eventually(() => waits.length >= 6); });
  const limits = [5000, 10_000, 20_000, 30_000, 30_000, 30_000];
  limits.forEach((limit, i) => assert.ok(waits[i] <= limit && waits[i] >= limit * 0.8, `${i}: ${waits[i]}`));
});

test("kendi isteğiyle ayrılan cihaz kendi dünyasına döner", async () => {
  const web = await client("web");
  const mobile = await client("mobile");
  mobile.store.addBoss("Owl", "Sekiro");
  await mobile.store.connect((await web.store.share("editor")).code);
  await until(web.store, (state) => state.members.length === 1);
  await mobile.store.disconnect();
  await until(mobile.store, (state) => state.status === "ready" && state.bosses[0]?.name === "Owl");
  await until(web.store, (state) => state.members.length === 0);
  assert.equal(web.store.getState().bosses.length, 0);
});

test("hatalı, süresi dolmuş ve kendi kodu anlaşılır hata verir", async () => {
  const web = await client("web");
  const mobile = await client("mobile");
  await assert.rejects(mobile.store.connect("7392"), { code: "bad_code" });
  await assert.rejects(mobile.store.connect("ZZZZZZ"), { code: "not_found" });
  await assert.rejects(web.store.connect((await web.store.share("editor")).code), { code: "own_code" });
  await seed("pairing_sessions/AAAAAA", { hunterId: web.store.getState().ownId, owner: "x", role: "editor", createdAt: 0 });
  const past = new Date(Date.now() - 16 * 60_000).toISOString();
  await fetch(`${DOCUMENTS}/pairing_sessions/AAAAAA`, { method: "PATCH", headers: admin, body: JSON.stringify({ fields: {
    hunterId: value(web.store.getState().ownId), owner: value("x"), role: value("editor"), createdAt: { timestampValue: past } } }) });
  await assert.rejects(mobile.store.connect("AAAAAA"), { code: "not_found" });
  assert.equal(mobile.store.getState().worldId, mobile.store.getState().ownId);
});

test("eski sürümün kaydı ilk açılışta kayıpsız taşınır ve yalnız o cihaza ait olur", async () => {
  const old = "HUNTER-4X9A-B2M7-K1P9";
  await seed(`hunters/${old}`, {
    bosslar: [
      { id: 1, isim: "Margit, the Fell Omen", oyun: "Elden Ring", olumler: 11, kesildiMi: true, manuelEklenen: true },
      { isim: "Nameless King", oyun: "Dark Souls III", olumler: 7, kesildiMi: false, gecenSure: 90, isTracking: true },
    ],
    ekliOyunlar: [{ id: "Dark Souls III", cover: "/covers/dark-souls-iii.png", isCustom: false }],
    activeGame: "Dark Souls III",
  });
  const web = await client("web", { hunter_id: old });
  const state = web.store.getState();
  assert.equal(state.ownId, old);
  assert.equal(boss(state, "Margit, the Fell Omen").deaths, 11);
  assert.equal(boss(state, "Nameless King").seconds, 90);
  assert.equal(state.activeGame, "dark-souls-iii");
  assert.equal(state.tracked, bossId("dark-souls-iii", "Nameless King"));
  assert.deepEqual(state.games.map((game) => game.title), ["Dark Souls III"]);
  const raw = await (await fetch(`${DOCUMENTS}/hunters/${old}`, { headers: admin })).json();
  assert.equal(raw.fields.bosslar.arrayValue.values.length, 2, "eski dizi yedek olarak durur");

  // İkinci açılış kayıtları yeniden taşımaz.
  web.store.addDeath(boss(state, "Nameless King"));
  await until(web.store, (current) => boss(current, "Nameless King").deaths === 8);
  web.store.stop();
  await web.store.start();
  await until(web.store, (current) => current.status === "ready" && current.bosses.length === 2);
  assert.equal(boss(web.store.getState(), "Nameless King").deaths, 8);

  // Kimliği bilen başka bir cihaz artık bu dünyayı alamaz; kendi dünyası açılır.
  const thief = await hidden(() => client("web", { hunter_id: old }));
  assert.notEqual(thief.store.getState().ownId, old);
  assert.equal(thief.store.getState().bosses.length, 0);
});

test("yarıda kalan taşıma bir sonraki açılışta tamamlanır", async () => {
  const storage = memoryStorage({ hunter_id: "user-1700000000000-42" });
  await seed("hunters/user-1700000000000-42", { bosslar: [{ id: 3, isim: "OWL", oyun: "sekiro", olumler: 2, kesildiMi: false, kayitlar: [] }] });
  const failing = { ...fs, writeBatch: () => { throw new Error("bağlantı koptu"); } };
  const app = initializeApp({ projectId: PROJECT, apiKey: "demo" }, `c${serial++}`);
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = fs.getFirestore(app);
  fs.connectFirestoreEmulator(db, "127.0.0.1", 8080);
  const signIn = async () => (auth.currentUser ?? (await signInAnonymously(auth)).user).uid;
  const first = new TrackerStore({ fs: failing, db, storage, device: "mobile", signIn });
  await hidden(() => first.start());
  assert.equal(first.getState().status, "error");
  first.stop();
  const second = new TrackerStore({ fs, db, storage, device: "mobile", signIn });
  stores.push(second);
  await second.start();
  await until(second, (state) => state.status === "ready" && state.bosses.length === 1);
  assert.deepEqual([second.getState().bosses[0].name, second.getState().bosses[0].deaths], ["Owl", 2]);
});

test("eski sürümden kalan bağlantı açık bir mesajla sona erer", async () => {
  const web = await client("web");
  const mobile = await hidden(() => client("mobile", { paired_hunter_id: web.store.getState().ownId, paired_role: "gozlemci" }));
  await until(mobile.store, (state) => state.worldId === state.ownId && state.status === "ready");
  assert.match(mobile.notices[0], /yeni bir kod/);
  assert.equal(mobile.notices.length, 1);
});

test("oyun ekleme, özel oyun ve oyun silme", async () => {
  const { store } = await client("desktop");
  store.addGame("Dark Souls II");
  store.addGame("Ori", { cover: "https://ornek.com/kapak.png", hero: "https://ornek.com/genis.jpg", accent: "#86c5ee", ground: "kırmızı" });
  await until(store, (state) => state.games.length === 2);
  assert.throws(() => store.addGame("dark souls ii"), /zaten/);
  assert.throws(() => store.addGame("X", "http://ornek.com/a.png"), /https/);
  assert.throws(() => store.addGame("Y", { hero: "javascript:1" }), /https/);
  const { title, cover, hero, accent, ground } = store.getState().games.find((game) => game.id === "ori");
  assert.deepEqual([title, cover, hero, accent, ground], ["Ori", "https://ornek.com/kapak.png", "https://ornek.com/genis.jpg", "#86c5ee", null]);
  store.addBoss("Kuro", "Ori");
  store.addBoss("Pursuer", "Dark Souls II");
  await until(store, (state) => state.bosses.length === 2);
  store.setActiveGame("ori");
  store.track(boss(store.getState(), "Kuro"));
  store.addSeconds(boss(store.getState(), "Kuro"), 61.4);
  await until(store, (state) => state.tracked && boss(state, "Kuro").seconds === 61);
  await store.removeGame("ori");
  await until(store, (state) => state.games.length === 1 && state.bosses.length === 1 && !state.activeGame && !state.tracked);
});

test("iki pencere: diğer pencere dünya değişince onu izler", async () => {
  const web = await client("web");
  web.store.addBoss("Owl", "Sekiro");
  const main = await client("desktop");
  const { code } = await web.store.share("editor");
  await main.store.connect(code);
  // Aynı depoyu paylaşan ikinci pencere, aynı oturumla.
  const uid = main.store.getState().uid;
  const overlay = new TrackerStore({ fs, db: main.db, storage: main.storage, device: "desktop", signIn: async () => uid });
  stores.push(overlay);
  await overlay.start();
  await until(overlay, (state) => state.worldId === web.store.getState().ownId && state.bosses.length === 1);
  await main.store.disconnect();
  await overlay.syncWorld();
  await until(overlay, (state) => state.worldId === state.ownId && state.status === "ready");
});

/** Aynı oturumla yeni bir Firestore: telefonda uygulamanın kapanıp yeniden açılması. */
async function reopen(previous, { online }) {
  const app = initializeApp({ projectId: PROJECT, apiKey: "demo" }, `c${serial++}`);
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = fs.getFirestore(app);
  fs.connectFirestoreEmulator(db, "127.0.0.1", 8080);
  if (!online) await fs.disableNetwork(db);
  const store = new TrackerStore({ fs, db, storage: previous.storage, device: "mobile", offline: true, signIn: async () => (await signedIn(auth, previous)).uid });
  stores.push(store);
  return { store, db, storage: previous.storage, auth };
}
const signedIn = async (auth, previous) => {
  if (!auth.currentUser) await updateCurrentUser(auth, previous.auth.currentUser);
  return auth.currentUser;
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test("telefon: internetsiz yazılanlar uygulama kapansa da kaybolmaz ve bir kez gönderilir", async () => {
  const storage = memoryStorage();
  const app = initializeApp({ projectId: PROJECT, apiKey: "demo" }, `c${serial++}`);
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  await signInAnonymously(auth);
  const first = await reopen({ storage, auth }, { online: true });
  await first.store.start();
  await until(first.store, (state) => state.status === "ready");
  const owl = first.store.addBoss("Owl", "Sekiro");
  first.store.addDeath(owl);
  await until(first.store, (state) => state.bosses[0]?.deaths === 1);
  await wait(600);
  assert.equal(await storage.get("outbox"), "[]", "sunucunun onayladığı işlem sırada kalmaz");

  // Açıkken bağlantı kesilir, iki ölüm yazılır ve uygulama öldürülür.
  await fs.disableNetwork(first.db);
  first.store.addDeath(owl); first.store.addDeath(owl);
  await wait(600);
  first.store.stop();

  // Bağlantısız açılış: liste dolu gelir, yazmaya devam edilir.
  await hidden(async () => {
    const second = await reopen({ storage, auth }, { online: false });
    second.store.start();
    await until(second.store, (state) => state.status === "ready" && state.offline);
    assert.equal(second.store.getState().bosses[0].deaths, 3);
    second.store.addDeath(owl); second.store.undoDeath(owl); second.store.addDeath(owl);
    second.store.addBoss("Genichiro Ashina", "Sekiro");
    assert.deepEqual(second.store.getState().bosses.map((item) => item.deaths), [4, 0]);
    assert.equal(await second.store.track(owl), true);
    // Oyun ekleme, seçme ve silme de sıraya girer.
    second.store.addGame("Lies of P"); second.store.addGame("Kendi Oyunum", { accent: "#aabbcc" }); second.store.addGame("Sekiro");
    second.store.setActiveGame("sekiro");
    second.store.addBoss("Parrying Dummy", "Kendi Oyunum");
    second.store.removeGame("lies-of-p");
    assert.deepEqual(second.store.getState().games.map((game) => game.title), ["Kendi Oyunum", "Sekiro"]);
    assert.equal(second.store.getState().tracked, owl.id);
    await wait(50);
    second.store.stop();
  });

  // Bağlantı gelince hepsi bir kez gönderilir; ikinci açılış yeniden göndermez.
  for (let turn = 0; turn < 2; turn++) {
    const third = await reopen({ storage, auth }, { online: true });
    await third.store.start();
    await until(third.store, (state) => state.status === "ready" && !state.offline && state.bosses.length === 3);
    await wait(500);
    const { games, activeGame, tracked } = third.store.getState();
    assert.deepEqual(games.map((game) => game.title), ["Kendi Oyunum", "Sekiro"]);
    assert.equal(games[0].accent, "#aabbcc");
    assert.deepEqual([activeGame, tracked], ["sekiro", owl.id]);
    assert.equal(await storage.get("outbox"), "[]");
    third.store.stop();
  }
  const uid = auth.currentUser.uid;
  const raw = await (await fetch(`${DOCUMENTS}/hunters/${uid}/bosses/${owl.id}`, { headers: admin })).json();
  assert.equal(raw.fields.deaths.integerValue, "4");
  assert.equal(raw.fields.history.arrayValue.values.length, 4);
});

test("telefon: bağlantı gelince bekleyen ölümler yeni bir şey yazılmadan gider", async () => {
  let up = true;
  let resets = 0;
  const network = {
    reachable: async () => up,
    reset: async () => { resets++; await fs.disableNetwork(phone.db); await fs.enableNetwork(phone.db); },
  };
  const phone = await client("mobile", {}, { offline: true, network });
  const desktop = await client("desktop");
  await desktop.store.connect((await phone.store.share("editor")).code);
  const owl = phone.store.addBoss("Owl", "Sekiro");
  for (let i = 0; i < 3; i++) phone.store.addDeath(owl);
  await until(desktop.store, (state) => boss(state, "Owl")?.deaths === 3);

  up = false;
  await fs.disableNetwork(phone.db);
  for (let i = 0; i < 7; i++) phone.store.addDeath(owl);
  await until(phone.store, (state) => state.offline && state.bosses[0].deaths === 10);
  assert.deepEqual([boss(desktop.store.getState(), "Owl").deaths, resets], [3, 0]);

  up = true;
  await until(desktop.store, (state) => boss(state, "Owl").deaths === 10);
  await until(phone.store, (state) => !state.offline);
  await wait(300);
  assert.deepEqual([boss(phone.store.getState(), "Owl").deaths, await phone.storage.get("outbox"), resets], [10, "[]", 1]);
});

test("telefon: gönderilmiş ama onayı görülmemiş işlem ikinci kez sayılmaz", async () => {
  const { store, storage } = await client("mobile", undefined, { offline: true });
  const owl = store.addBoss("Owl", "Sekiro");
  store.addDeath(owl);
  await until(store, (state) => state.bosses[0]?.deaths === 1);
  await wait(500);
  const { at } = store.getState().bosses[0].history[0];
  store.stop();
  await storage.set("outbox", JSON.stringify([{ type: "death", boss: owl, at, silent: false, world: store.getState().ownId, sent: true }]));
  const app = apps.at(-1);
  const again = new TrackerStore({ fs, db: fs.getFirestore(app), storage, device: "mobile", offline: true, signIn: async () => getAuth(app).currentUser.uid });
  stores.push(again);
  await again.start();
  await until(again, (state) => state.status === "ready");
  await wait(500);
  assert.equal(again.getState().bosses[0].deaths, 1);
  assert.equal(await storage.get("outbox"), "[]");
});

test("kurtarma kodu kayıtları yeni cihaza taşır, eski cihaz kilitlenmez", async () => {
  const old = await client("web");
  old.store.addBoss("Owl", "Sekiro");
  await until(old.store, (state) => state.bosses.length === 1);
  const code = await old.store.recoveryCode();
  assert.match(code, /^[2-9A-Z]{16}$/);
  assert.equal(await old.store.recoveryCode(), code, "kod değişmez");
  await assert.rejects(old.store.recover(code), { code: "own_code" });

  const fresh = await client("mobile");
  await assert.rejects(fresh.store.recover("ABCD"), { code: "bad_code" });
  await assert.rejects(fresh.store.recover("ZZZZ-ZZZZ-ZZZZ-ZZZZ"), { code: "not_found" });
  await hidden(async () => {
    await fresh.store.recover(code.toLowerCase().replace(/(.{4})/g, "$1 "));
    await until(fresh.store, (state) => state.status === "ready" && state.bosses[0]?.name === "Owl");
    assert.equal(fresh.store.getState().role, "owner");
    fresh.store.addDeath(fresh.store.getState().bosses[0]);
    await until(fresh.store, (state) => state.bosses[0].deaths === 1);
    assert.equal(await fresh.store.recoveryCode(), code);

    // Eski cihaz kayıtlara artık erişemez; boş bir listeyle çalışmayı sürdürür, yeniden açılınca da.
    old.store.stop();
    for (let turn = 0; turn < 2; turn++) {
      await old.store.start();
      await until(old.store, (state) => state.status === "ready" && state.ownId !== fresh.store.getState().ownId);
      assert.equal(old.store.getState().bosses.length, 0);
    }
    assert.equal(old.notices.filter((notice) => /taşınmış/.test(notice)).length, 1);
  });

  // Uygulama yeniden açılınca taşınan liste gelir.
  fresh.store.stop();
  await fresh.store.start();
  await until(fresh.store, (state) => state.status === "ready" && state.bosses[0]?.deaths === 1);
});

test("telefon: internetsiz silinen oyun, bağlantı gelince bosslarıyla birlikte sunucudan da gider", async () => {
  const { store, storage } = await client("mobile", undefined, { offline: true });
  store.addGame("Sekiro"); store.setActiveGame("sekiro");
  store.track(store.addBoss("Owl", "Sekiro")); store.addBoss("Malenia", "Elden Ring");
  await wait(600);
  store.stop();
  const app = apps.at(-1);
  await fs.disableNetwork(fs.getFirestore(app));
  const again = new TrackerStore({ fs, db: fs.getFirestore(app), storage, device: "mobile", offline: true, signIn: async () => getAuth(app).currentUser.uid });
  stores.push(again);
  await hidden(async () => {
    again.start();
    await until(again, (state) => state.status === "ready");
    assert.equal(await again.removeGame("sekiro"), true);
    const { games, bosses, activeGame, tracked } = again.getState();
    assert.deepEqual([games.length, bosses.length, activeGame, tracked], [0, 1, null, null]);
    await fs.enableNetwork(fs.getFirestore(app));
    await again.start();
    await until(again, (state) => state.status === "ready" && !state.offline);
  });
  await wait(600);
  assert.equal(await storage.get("outbox"), "[]");
  const { ownId } = again.getState();
  const raw = await (await fetch(`${DOCUMENTS}/hunters/${ownId}/bosses`, { headers: admin })).json();
  assert.deepEqual(raw.documents.map((item) => item.fields.name.stringValue), ["Malenia, Blade of Miquella"]);
  const world = await (await fetch(`${DOCUMENTS}/hunters/${ownId}`, { headers: admin })).json();
  assert.deepEqual([world.fields.games.mapValue.fields ?? {}, "nullValue" in world.fields.activeGame, "nullValue" in world.fields.tracked], [{}, true, true]);
});

const stored = async () => {
  const names = [];
  for (const id of ["hunters", "bosses", "members", "private", "recovery", "pairing_sessions"]) {
    const part = await fetch(`${DOCUMENTS}:runQuery`, { method: "POST", headers: admin, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: id, allDescendants: true }] } }) });
    names.push(...(await part.json()).filter((row) => row.document).map((row) => row.document.name.split("/documents/")[1]));
  }
  return names;
};

test("her şeyi sil: sunucuda ve cihazda bir şey kalmaz, başkasının listesi durur, yeniden başlanabilir", async () => {
  const friend = await client("web");
  friend.store.addBoss("Owl", "Sekiro");
  const { store, storage } = await client("mobile", undefined, { offline: true });
  store.addGame("Sekiro"); store.addBoss("Malenia");
  const own = await store.share("observer");
  const code = await store.recoveryCode();
  const key = await store.streamKey();
  (await watch(key)).stop();
  await friend.store.connect(own.code);
  await friend.store.disconnect();
  await store.connect((await friend.store.share("editor")).code);
  await until(store, (state) => state.status === "ready" && state.role === "editor");
  const { ownId, uid } = store.getState();

  await store.deleteEverything();
  assert.deepEqual([store.getState().uid, store.getState().bosses], [null, []]);
  for (const key of ["hunter_id", "paired_hunter_id", "paired_role", "world_cache", "outbox", "invites", "recovery_saved", "past_worlds", "recovery_later"]) assert.equal(await storage.get(key), null, key);
  const left = await stored();
  assert.deepEqual(left.filter((path) => [ownId, uid, code, own.code, key].some((id) => path.includes(id))), []);
  assert.ok(left.some((path) => path.startsWith(`hunters/${friend.store.getState().ownId}/bosses/`)), "arkadaşın listesi durur");

  await store.start();
  await until(store, (state) => state.status === "ready");
  assert.notEqual(store.getState().uid, uid);
  assert.deepEqual(store.getState().bosses, []);
});

test("her şeyi sil: kurtarmadan önceki liste de gider; bağlantı yoksa hiçbir şey silinmez", async () => {
  const old = await client("web");
  old.store.addBoss("Owl", "Sekiro");
  const code = await old.store.recoveryCode();
  const fresh = await client("web");
  const { ownId: first } = fresh.store.getState();
  fresh.store.addBoss("Malenia");
  await wait(300);
  old.store.stop();
  await fresh.store.recover(code);
  await until(fresh.store, (state) => state.status === "ready" && state.bosses[0]?.name === "Owl");
  const { ownId } = fresh.store.getState();

  await hidden(async () => {
    await fs.disableNetwork(fresh.db);
    await assert.rejects(fresh.store.deleteEverything(), { name: "Error" });
    await fs.enableNetwork(fresh.db);
  });
  assert.equal(await fresh.storage.get("hunter_id"), ownId);
  assert.ok((await stored()).some((path) => path.startsWith(`hunters/${ownId}/bosses/`)));

  await fresh.store.deleteEverything();
  assert.deepEqual((await stored()).filter((path) => path.includes(ownId) || path.includes(first) || path.includes(code)), []);
});

test("kurtarma hatırlatması ertelenince bir hafta susar", async () => {
  let time = Date.now();
  const { store } = await client("web", undefined, { now: () => time });
  await until(store, (state) => state.remindRecovery);
  store.remindLater();
  for (const [days, expected] of [[6, false], [2, true]]) {
    time += days * 86_400_000;
    await store.start();
    await wait(300);
    assert.equal(store.getState().remindRecovery, expected, `${days} gün`);
  }
});

test("süresi geçen davet kodları bir sonraki açılışta silinir", async () => {
  let time = Date.now();
  const { store } = await client("web", undefined, { now: () => time });
  const { code } = await store.share("editor");
  time += 14 * 60_000;
  const second = await store.share("editor");
  assert.ok((await stored()).includes(`pairing_sessions/${code}`));
  time += 2 * 60_000;
  store.stop();
  await store.start();
  await wait(500);
  const left = await stored();
  assert.ok(!left.includes(`pairing_sessions/${code}`));
  assert.ok(left.includes(`pairing_sessions/${second.code}`), "süresi geçmeyen kod durur");
});

test("kurtarma kodu alınmadıysa durum bunu söyler, alınınca susar", async () => {
  const { store } = await client("web");
  await until(store, (state) => state.remindRecovery);
  await store.recoveryCode();
  assert.equal(store.getState().remindRecovery, false);
  await store.start();
  await wait(300);
  assert.equal(store.getState().remindRecovery, false);
});

/** Ekranda sırayla görünen değerler; aynı kalanlar bir kez yazılır. */
const shown = (store, pick) => {
  const seen = [pick(store.getState())];
  const stop = store.subscribe(() => { const next = pick(store.getState()); if (next !== seen.at(-1)) seen.push(next); });
  return () => { stop(); return seen; };
};

for (const [device, options] of [["desktop", {}], ["mobile", { offline: true }]]) {
  test(`sayı ve süre ekranda geri sıçramaz (${device})`, async () => {
    const { store, db } = await client(device, undefined, options);
    const owl = store.addBoss("Owl", "sekiro");
    for (let i = 0; i < 3; i++) store.addDeath(owl);
    await fs.waitForPendingWrites(db);
    await until(store, (state) => state.bosses[0]?.deaths === 3);

    const deaths = shown(store, (state) => state.bosses[0].deaths);
    const seconds = shown(store, (state) => state.bosses[0].seconds);
    // Oyundaki panel her ölümde önce süreyi, sonra ölümü yazar.
    store.addSeconds(owl, 42);
    store.addDeath(owl);
    store.addDeath(owl);
    store.addSeconds(owl, 8);
    store.undoDeath(owl);
    await fs.waitForPendingWrites(db);
    await new Promise((resolve) => setTimeout(resolve, 300));
    assert.deepEqual(deaths(), [3, 4, 5, 4]);
    assert.deepEqual(seconds(), [0, 42, 50]);
    const [saved] = (await fs.getDocsFromServer(fs.collection(db, "hunters", store.getState().worldId, "bosses"))).docs;
    assert.deepEqual([saved.data().deaths, saved.data().seconds, saved.data().history.length], [4, 50, 4]);
  });
}

test("reddedilen değişiklik ekrandan geri alınır", async () => {
  const { store, notices, db } = await client("desktop");
  const owl = store.addBoss("Owl", "sekiro");
  store.addDeath(owl);
  await fs.waitForPendingWrites(db);
  const { id, ...record } = boss(store.getState(), "Owl");
  await seed(`hunters/${store.getState().worldId}/bosses/${id}`, { ...record, deaths: 1_000_000 });
  await until(store, (state) => state.bosses[0].deaths === 1_000_000);
  await hidden(async () => {
    store.addDeath(owl);
    assert.equal(store.getState().bosses[0].deaths, 1_000_001);
    await until(store, (state) => state.bosses[0].deaths === 1_000_000);
  });
  assert.deepEqual(notices, ["Bu değişikliğe iznin yok."]);
});

test("tiki kaldırılan ölümsüz boss bekleyenlere döner; elle eklenen yerinde kalır", async () => {
  const { store } = await client("web");
  const owl = { id: bossId("sekiro", "Owl (Father)"), name: "Owl (Father)", game: "sekiro", gameTitle: null };
  store.slay(owl);
  store.restore(owl);
  const mine = store.addBoss("Benim Bossum", "sekiro", { exact: true });
  store.slay(mine);
  store.restore(mine);
  const { waiting, met } = splitBosses(store.getState().bosses, null);
  assert.deepEqual([waiting.map((item) => item.name), met.map((item) => item.name)], [["Owl (Father)"], ["Benim Bossum"]]);
});

test("liste sınırına gelince yeni boss eklenmez, eldekiler sayılmaya devam eder", async () => {
  const { store } = await client("web");
  const { ownId } = store.getState();
  const fields = (i) => value({ name: `Boss ${i}`, game: "diger", gameTitle: "Diğer", deaths: 0, slain: false, slainAt: null, seconds: 0, added: true, history: [], createdAt: i }).mapValue.fields;
  const names = Array.from({ length: BOSS_LIMIT }, (_, i) => i);
  await Promise.all([0, 1, 2, 3, 4, 5].map((part) => fetch(`${DOCUMENTS}:commit`, {
    method: "POST", headers: admin,
    body: JSON.stringify({ writes: names.filter((i) => i % 6 === part).map((i) => ({ update: { name: `projects/${PROJECT}/databases/(default)/documents/hunters/${ownId}/bosses/diger__boss-${i}`, fields: fields(i) } })) }),
  }).then(async (response) => assert.ok(response.ok, await response.text()))));
  await until(store, (state) => state.bosses.length === BOSS_LIMIT, 20_000);
  assert.throws(() => store.addBoss("malenia"), { code: "limit" });
  store.addDeath(boss(store.getState(), "Boss 7"));
  await until(store, (state) => boss(state, "Boss 7").deaths === 1);
});

test("yayın ekranı: telefondan sayılan ölüm görünür, adres değişince eskisi kapanır", async () => {
  const { store } = await client("desktop");
  const key = await store.streamKey();
  assert.equal(await store.streamKey(), key);
  const { seen } = await watch(key);
  await eventually(() => seen.world);
  assert.deepEqual([seen.world.bosses, seen.world.tracked], [[], null]);

  const phone = await client("mobile", undefined, { offline: true });
  await phone.store.connect((await store.share("editor")).code);
  await until(phone.store, (state) => state.status === "ready" && state.role === "editor");
  phone.store.track(phone.store.addBoss("Owl", "Sekiro"));
  phone.store.addDeath(boss(phone.store.getState(), "Owl"));
  const started = Date.now();
  await eventually(() => seen.world.bosses[0]?.deaths === 1 && seen.world.tracked === "sekiro__owl");
  assert.ok(Date.now() - started < 3000);

  const next = await store.streamKey({ renew: true });
  assert.notEqual(next, key);
  await eventually(() => seen.gone);
  assert.equal((await watch(key)).seen.gone, true);
  const again = await watch(next);
  await eventually(() => again.seen.world?.bosses.length === 1);
  again.stop();
});

test("elle yazılan ölüm sayısı: öteki cihazın o sırada saydığı ölüm kaybolmaz", async () => {
  const phone = await client("mobile", undefined, { offline: true });
  const desktop = await client("desktop");
  await desktop.store.connect((await phone.store.share("editor")).code);
  const owl = phone.store.addBoss("Owl", "Sekiro");
  phone.store.addDeath(owl); phone.store.addDeath(owl);
  await until(desktop.store, (state) => boss(state, "Owl")?.deaths === 2);

  // Masaüstü bağlantısızken bir ölüm sayar; telefon o arada sayıyı 30 yapar. İkisi de kalır.
  await fs.disableNetwork(desktop.db);
  desktop.store.addDeath(owl);
  phone.store.setDeaths(owl, 30);
  assert.equal(boss(phone.store.getState(), "Owl").deaths, 30);
  await fs.enableNetwork(desktop.db);
  for (const { store } of [phone, desktop]) await until(store, (state) => boss(state, "Owl").deaths === 31 && boss(state, "Owl").history.length === 3);

  // Küçülünce geçmişte sayıdan çok ölüm kalmaz; en eskisi durur.
  const [first] = boss(phone.store.getState(), "Owl").history;
  phone.store.setDeaths(owl, 1);
  for (const { store } of [phone, desktop]) await until(store, (state) => boss(state, "Owl").deaths === 1 && boss(state, "Owl").history.length === 1);
  assert.deepEqual(boss(desktop.store.getState(), "Owl").history, [first]);

  // Kaydı olmayan boss ve "Yolda" ilk yazılan sayıyla açılır.
  const genichiro = { id: bossId("sekiro", "Genichiro Ashina"), name: "Genichiro Ashina", game: "sekiro" };
  const road = { id: roadId("sekiro"), name: ROAD, game: "sekiro" };
  desktop.store.setDeaths(genichiro, 12);
  desktop.store.addDeath(road);
  await until(phone.store, (state) => boss(state, "Genichiro Ashina")?.deaths === 12 && state.bosses.find(isRoad)?.deaths === 1);
  desktop.store.setDeaths(genichiro, 12); desktop.store.setDeaths(genichiro, Number("x"));
  desktop.store.setDeaths(genichiro, 0);
  await until(phone.store, (state) => boss(state, "Genichiro Ashina").deaths === 0);
  await wait(600);
  assert.equal(await phone.storage.get("outbox"), "[]");
  assert.deepEqual([phone.notices, desktop.notices], [[], []]);
});

test("boss notu öteki cihaza geçer, silinince boşalır", async () => {
  const { store } = await client("web");
  const owl = store.addBoss("Owl", "Sekiro");
  store.setNote(owl, "  Ateşe zayıf  ");
  const friend = await client("desktop");
  await friend.store.connect((await store.share("editor")).code);
  await until(friend.store, (state) => boss(state, "Owl")?.note === "Ateşe zayıf");
  friend.store.setNote(owl, "");
  await until(store, (state) => boss(state, "Owl").note === "");
});

test("yedek: dosyadan geri gelir, listedeki ötekilere dokunmaz", async () => {
  const old = await client("web");
  old.store.addGame("Kendi Oyunum");
  const owl = old.store.addBoss("Owl", "Sekiro");
  old.store.addDeath(owl); old.store.addDeath(owl); old.store.setNote(owl, "sabır");
  old.store.addBoss("Dev", "Kendi Oyunum", { exact: true });
  const file = JSON.stringify(old.store.backup());

  const { store } = await client("desktop");
  store.addBoss("Malenia");
  store.addDeath(store.addBoss("Owl", "Sekiro"));
  await store.restoreBackup(readBackup(file));
  const state = await until(store, (now) => now.bosses.length === 3 && now.games.length === 1);
  assert.deepEqual([boss(state, "Owl").deaths, boss(state, "Owl").note, boss(state, "Owl").history.length], [2, "sabır", 2]);
  assert.deepEqual([state.games[0].title, boss(state, "Dev").gameTitle, state.bosses.some((item) => item.name.startsWith("Malenia") && item.added)], ["Kendi Oyunum", "Kendi Oyunum", true]);
});

test("yeni tur: iki cihaz da görür, notlar kalır; yedek, oyun silme ve her şeyi silme eski turu da kapsar", async () => {
  const { store } = await client("web");
  const owl = store.addBoss("Owl", "Sekiro");
  store.addDeath(owl); store.addDeath(owl); store.slay(owl);
  const demon = store.addBoss("Demon of Hatred", "Sekiro");
  store.addDeath(demon); store.setNote(demon, "şemsiye"); store.track(demon);
  const friend = await client("desktop");
  await friend.store.connect((await store.share("editor")).code);
  await until(friend.store, (state) => state.bosses.length === 2 && boss(state, "Demon of Hatred").note === "şemsiye");

  assert.equal(await friend.store.startRun("sekiro"), true);
  for (const one of [store, friend.store]) {
    const state = await until(one, (now) => now.past.length === 2 && now.bosses.length === 1);
    assert.deepEqual([state.tracked, state.bosses[0].deaths, state.bosses[0].history, state.bosses[0].note], [null, 0, [], "şemsiye"]);
    assert.deepEqual(state.past.map(({ name, deaths, slain }) => [name, deaths, slain]).sort(), [["Demon of Hatred", 1, false], ["Owl", 2, true]]);
  }
  assert.equal(await store.startRun("sekiro"), false);
  store.addDeath(owl);
  const now = await until(friend.store, (state) => boss(state, "Owl")?.deaths === 1);
  assert.equal(now.past.length, 2);

  const file = JSON.stringify(store.backup());
  const other = await client("web");
  await other.store.restoreBackup(readBackup(file));
  await until(other.store, (state) => state.past.length === 2 && state.bosses.length === 2);
  assert.equal(await other.store.removeGame("sekiro"), true);
  await until(other.store, (state) => !state.past.length && !state.bosses.length);

  const { ownId } = store.getState();
  await store.deleteEverything();
  const left = await fetch(`${DOCUMENTS}/hunters/${ownId}/past`, { headers: admin }).then((response) => response.json());
  assert.deepEqual(left, {});
});

test("telefon: internetsiz başlatılan yeni tur bağlantı gelince bir kez gönderilir", async () => {
  const storage = memoryStorage();
  const first = await client("mobile", storage, { offline: true });
  const owl = first.store.addBoss("Owl", "Sekiro");
  first.store.addDeath(owl);
  await until(first.store, (state) => boss(state, "Owl").deaths === 1);
  await fs.disableNetwork(first.db);
  first.store.addDeath(owl);
  first.store.startRun("sekiro");
  first.store.addDeath(owl);
  await until(first.store, (state) => state.past[0]?.deaths === 2 && boss(state, "Owl").deaths === 1);
  await fs.enableNetwork(first.db);
  const { ownId } = first.store.getState();
  const read = async (path) => (await fetch(`${DOCUMENTS}/hunters/${ownId}/${path}`, { headers: admin }).then((response) => response.json())).documents ?? [];
  let [bosses, past] = [[], []];
  for (const end = Date.now() + 6000; Date.now() < end && !(past.length && bosses[0]?.fields.deaths.integerValue === "1"); await wait(50)) [bosses, past] = [await read("bosses"), await read("past")];
  assert.deepEqual([past.length, past[0].fields.deaths.integerValue, bosses.length, bosses[0].fields.deaths.integerValue], [1, "2", 1, "1"]);
});
