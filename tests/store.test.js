// Üç uygulamanın kullandığı veri katmanını gerçek kurallarla, ayrı oturumlarla dener.
import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { deleteApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInAnonymously } from "firebase/auth";
import * as fs from "firebase/firestore";
import { TrackerStore, bossId } from "../packages/core/src/index.js";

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
  const store = new TrackerStore({ fs, db, storage, device, signIn: async () => (await signInAnonymously(auth)).user.uid, ...options });
  const notices = [];
  store.onNotice((notice) => notices.push(notice.message));
  stores.push(store);
  await store.start();
  await until(store, (state) => state.status === "ready");
  return { store, storage, notices, db };
}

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
  assert.match(mobile.notices.at(-1), /sona ermiş/);
  assert.equal(mobile.store.getState().role, "owner");
  assert.equal(await mobile.storage.get("paired_hunter_id"), null);
  await assert.rejects(hidden(() => fs.getDocs(fs.collection(mobile.db, "hunters", web.store.getState().ownId, "bosses"))), { code: "permission-denied" });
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

test("oyun ekleme, özel oyun, oyun silme ve sıfırlama", async () => {
  const { store } = await client("desktop");
  store.addGame("Dark Souls II");
  store.addGame("Hollow Knight", "https://ornek.com/kapak.png");
  await until(store, (state) => state.games.length === 2);
  assert.throws(() => store.addGame("dark souls ii"), /zaten/);
  assert.throws(() => store.addGame("X", "http://ornek.com/a.png"), /https/);
  store.addBoss("Hornet", "Hollow Knight");
  store.addBoss("Pursuer", "Dark Souls II");
  await until(store, (state) => state.bosses.length === 2);
  store.setActiveGame("hollow-knight");
  store.track(boss(store.getState(), "Hornet"));
  store.addSeconds(boss(store.getState(), "Hornet"), 61.4);
  await until(store, (state) => state.tracked && boss(state, "Hornet").seconds === 61);
  await store.removeGame("hollow-knight");
  await until(store, (state) => state.games.length === 1 && state.bosses.length === 1 && !state.activeGame && !state.tracked);
  await store.reset();
  await until(store, (state) => state.games.length === 0 && state.bosses.length === 0);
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
