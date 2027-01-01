import assert from "node:assert/strict";
import { test } from "node:test";
import { ROAD, bossId, bossOnStream, lastSession, readBackup, readStreamHash, sessionLead, sessionTime, sessions, streamUrl, watchStream } from "../src/index.js";
import { makeBackup } from "../src/backup.js";
import { applyOp } from "../src/ops.js";

const boss = (name, extra = {}) => ({ id: bossId("sekiro", name), name, game: "sekiro", gameTitle: null, deaths: 0, slain: false, slainAt: null, seconds: 0, added: false, note: "", history: [], createdAt: 1, ...extra });
const HOUR = 3_600_000;
const died = (...times) => ({ deaths: times.length, history: times.map((at) => ({ kind: "died", at })) });

test("son oturum: üç saatten uzun ara verilince yenisi başlar", () => {
  const evening = Date.UTC(2026, 11, 27, 17);
  const isshin = boss("Isshin", { ...died(evening - 20 * HOUR, evening, evening + HOUR) });
  const owl = boss("Owl", { deaths: 1, slain: true, slainAt: evening + 2 * HOUR, history: [{ kind: "died", at: evening + 1.5 * HOUR }, { kind: "slain", at: evening + 2 * HOUR }] });
  // Tiki sonradan kaldırılan boss kesilmiş sayılmaz; zamanı yazılmamış eski kayıt oturuma girmez.
  const genichiro = boss("Genichiro", { history: [{ kind: "slain", at: evening + 1.2 * HOUR }, { kind: "restored", at: evening + 1.3 * HOUR }, { kind: "died", label: "21:00" }] });
  const session = lastSession([isshin, owl, genichiro]);
  assert.deepEqual([session.start, session.end, session.deaths, session.slain], [evening, evening + 2 * HOUR, 3, 1]);
  assert.deepEqual(session.bosses.map(({ name, deaths, slain }) => [name, deaths, slain]), [["Isshin", 2, false], ["Owl", 1, true]]);
  assert.match(sessionTime(session), /^\d+ Aralık, \d\d\.\d\d - \d\d\.\d\d$/);
  assert.equal(lastSession([boss("Owl")]), null);
});

test("oturumlar: en yenisi başta, sayılar yalnız o oturumun", () => {
  const hour = 3_600_000;
  const died = (...at) => at.map((time) => ({ kind: "died", at: time * hour }));
  const record = (name, history, slainAt = null) => ({ id: `sekiro__${name}`, name, game: "sekiro", deaths: 50, slain: slainAt !== null, slainAt, history });
  const list = sessions([record("Owl", [...died(1, 2, 30), { kind: "slain", at: 31 * hour }], 31 * hour), record(ROAD, died(3, 30.5))]);
  assert.deepEqual(list.map(({ start, deaths, slain, bosses }) => [start / hour, deaths, slain, bosses.length]), [[30, 2, 1, 2], [1, 3, 0, 2]]);
  assert.deepEqual(list.map(sessionLead).map(({ boss: lead, others }) => [lead.name, others]), [["Owl", 0], ["Owl", 0]]);
  assert.equal(sessionLead(sessions([record(ROAD, died(3))])[0]).boss.name, ROAD);
  assert.deepEqual(sessions([]), []);
});

test("yayın adresi: anahtar okunur, bozuk adres reddedilir", () => {
  const url = streamUrl("ABCDEFGHJKMNPQRS", { plain: true });
  assert.deepEqual(readStreamHash(new URL(url).hash), { key: "ABCDEFGHJKMNPQRS", plain: true, language: "tr" });
  assert.equal(readStreamHash(new URL(streamUrl("ABCDEFGHJKMNPQRS", { language: "en" })).hash).language, "en");
  assert.deepEqual(readStreamHash("#ABC"), { key: null, plain: false, language: "tr" });
});

test("yayında görünen boss: seçilen, sonra ölünen, sonra kesilen", () => {
  const [owl, isshin] = [boss("Owl", died(10)), boss("Isshin", died(20))];
  let world = { bosses: [owl, isshin], tracked: null };
  const step = (next, shown) => bossOnStream(next, { ...world, shown });
  assert.equal(bossOnStream(world, null), isshin.id);
  assert.equal(bossOnStream({ ...world, tracked: owl.id }, null), owl.id);
  assert.equal(step({ bosses: [boss("Owl", died(10, 30)), isshin], tracked: null }, isshin.id), owl.id); // sitede sayılan ölüm
  assert.equal(step({ ...world, tracked: owl.id }, isshin.id), owl.id);
  assert.equal(step({ bosses: [owl, boss("Isshin", { slain: true, slainAt: 40 })], tracked: null }, owl.id), isshin.id);
  world = { bosses: [owl, isshin], tracked: isshin.id };
  assert.equal(step({ bosses: [owl, isshin], tracked: null }, isshin.id), isshin.id);
  assert.equal(step({ bosses: [owl], tracked: null }, isshin.id), null);
});

/** Yayın sayfasının sunucuyla konuşması, sahte bir sunucuyla. `fail(i, error)`: i. dinleyiciye hata gönderir. */
async function openStream() {
  const [listeners, seen] = [[], []];
  const fs = {
    doc: (_db, ...path) => path.join("/"), collection: (_db, ...path) => path.join("/"), setDoc: async () => {},
    getDoc: async () => ({ exists: () => true, data: () => ({ hunterId: "sahip" }) }),
    onSnapshot: (path, next, error) => {
      const listener = { path, next, error, open: true };
      listeners.push(listener);
      return () => { listener.open = false; };
    },
  };
  await watchStream({ fs, db: {}, uid: "obs", key: "K", onChange: (world) => seen.push(world), onGone: () => seen.push("gone"), onLost: () => seen.push("lost") });
  const quietly = (action) => {
    const { error } = console;
    console.error = () => {};
    try { action(); } finally { console.error = error; }
  };
  return { listeners, seen, fail: (index, error) => quietly(() => listeners[index].error(error)) };
}

test("yayın: geçici hatada yeniden bağlanılır, yalnız geçersiz adreste kapanır", async () => {
  for (const [code, result] of [["resource-exhausted", "lost"], ["unavailable", "lost"], ["permission-denied", "gone"]]) {
    const { listeners, seen, fail } = await openStream();
    fail(2, { code });
    fail(1, { code }); // aynı anda düşen öteki dinleyici ikinci kez haber vermez
    assert.deepEqual(seen, [result], code);
    assert.ok(listeners.every(({ open }) => !open), code);
  }
  const { listeners, seen } = await openStream();
  listeners[0].next({ exists: () => false, metadata: { fromCache: true } });
  assert.deepEqual(seen, []);
  listeners[0].next({ exists: () => false, metadata: { fromCache: false } });
  assert.deepEqual(seen, ["gone"]);
});

test("yedek: bozuk alanlar düzelir, yabancı dosya reddedilir", () => {
  const { games, bosses } = readBackup(JSON.stringify({ app: "kulliyat", version: 1, savedAt: 5, games: [{ title: "Sekiro", cover: "javascript:1", addedAt: 3 }, {}], bosses: [
    { name: " Owl ", game: "sekiro", deaths: "9", seconds: 12.7, slain: false, slainAt: 5, note: "x".repeat(2000), history: [{ kind: "died", at: 4 }, { kind: "başka" }] }, { name: "" }, null,
  ] }));
  assert.deepEqual(games, [{ id: "sekiro", title: null, cover: null, hero: null, accent: null, ground: null, addedAt: 3 }]);
  assert.equal(bosses.length, 1);
  const [owl] = bosses;
  assert.deepEqual([owl.id, owl.deaths, owl.seconds, owl.slainAt, owl.note.length, owl.history], ["sekiro__owl", 0, 12, null, 1000, [{ kind: "died", at: 4 }]]);
  for (const bad of ["", "{}", "[]", '{"app":"kulliyat","version":3,"games":[],"bosses":[]}']) assert.throws(() => readBackup(bad), /yedek|yedeği/);
});

test("yedek: biten turlar da gider gelir, tur yoksa dosya eski sürümde de açılır", () => {
  const owl = boss("Owl", died(5));
  const past = [{ ...owl, endedAt: 9 }];
  assert.equal(makeBackup({ games: [], bosses: [owl], past: [] }, 1).version, 1);
  const file = JSON.stringify(makeBackup({ games: [], bosses: [], past: [...past, { ...owl, endedAt: -1 }, { endedAt: 4 }, { ...owl, endedAt: 2 ** 60 }] }, 1));
  assert.equal(JSON.parse(file).version, 2);
  assert.deepEqual(readBackup(file).past, past);
});

test("not: kaydı olmayan bossa da yazılır, ikinci kez uygulanınca bir şey değişmez", () => {
  const op = { type: "note", boss: { id: "sekiro__owl", name: "Owl", game: "sekiro", gameTitle: null }, note: "ateşe zayıf", at: 5 };
  const bosses = applyOp([], op);
  assert.deepEqual([bosses[0].note, bosses[0].deaths, bosses[0].history], ["ateşe zayıf", 0, []]);
  assert.equal(applyOp(bosses, op), bosses);
});
