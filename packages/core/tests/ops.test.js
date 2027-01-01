import assert from "node:assert/strict";
import { test } from "node:test";
import { emulatorHost } from "../src/emulator.js";
import { applyOp, applyWorldOp, isTraceable } from "../src/ops.js";

const boss = { id: "sekiro__owl", name: "Owl", game: "sekiro", gameTitle: null };
const run = (ops, list = []) => ops.reduce(applyOp, list);

test("işlemler sırayla uygulanır", () => {
  const [owl] = run([
    { type: "add", boss, at: 1 }, { type: "death", boss, at: 2 }, { type: "death", boss, at: 3 },
    { type: "undo", boss, at: 3 }, { type: "slay", boss, at: 4 },
  ]);
  assert.deepEqual([owl.deaths, owl.slain, owl.slainAt, owl.added], [1, true, 4, true]);
  assert.deepEqual(owl.history, [{ kind: "died", at: 2 }, { kind: "slain", at: 4 }]);
  const [back] = run([{ type: "restore", boss, at: 5 }], [owl]);
  assert.deepEqual([back.slain, back.slainAt], [false, null]);
  assert.deepEqual(run([{ type: "remove", boss, at: 6 }], [owl]), []);
});

test("elle yazılan sayı fark olarak eklenir; küçülünce fazla ölümler geçmişten çıkar", () => {
  const count = (by, gone = []) => ({ type: "count", boss, by, gone, at: 9, silent: true });
  const died = [{ kind: "died", at: 2 }, { kind: "died", at: 3 }];
  const list = run([{ type: "death", boss, at: 2 }, { type: "death", boss, at: 3 }, count(28)]);
  assert.deepEqual([list[0].deaths, list[0].history], [30, died]);
  const [less] = applyOp(list, count(-29, [died[1]]));
  assert.deepEqual([less.deaths, less.history], [1, [died[0]]]);
  assert.equal(applyOp([], count(12))[0].deaths, 12);
  assert.deepEqual(applyOp([], count(-3)), []); // o arada silinmiş boss geri gelmez
  assert.equal(isTraceable(count(1)), false); // telefon gönderdiğini ikinci kez göndermez
});

test("aynı işlem ikinci kez uygulanınca liste değişmez", () => {
  for (const op of [{ type: "add", boss, at: 1 }, { type: "death", boss, at: 2 }, { type: "slay", boss, at: 3 }]) {
    const once = run([op]);
    assert.equal(applyOp(once, op), once, op.type);
  }
  const list = run([{ type: "death", boss, at: 2 }, { type: "death", boss, at: 3 }]);
  const undone = applyOp(list, { type: "undo", boss, at: 3 });
  assert.equal(undone[0].deaths, 1);
  assert.equal(applyOp(undone, { type: "undo", boss, at: 3 }), undone);
  assert.deepEqual(applyOp([], { type: "undo", boss, at: 3 }), []);
});

test("zamanı yazılmamış eski ölüm de geri alınır, sayı sıfırın altına inmez", () => {
  const old = [{ ...boss, deaths: 2, slain: false, slainAt: null, seconds: 0, added: true, history: [{ kind: "died", label: "eski" }] }];
  const [first] = applyOp(old, { type: "undo", boss, at: null });
  assert.deepEqual([first.deaths, first.history], [1, []]);
  const [second] = applyOp([first], { type: "undo", boss, at: null });
  assert.equal(second.deaths, 0);
  assert.equal(applyOp([second], { type: "undo", boss, at: null })[0].deaths, 0);
});

const empty = { bosses: [], past: [], games: [], activeGame: null, tracked: null };
const own = { id: "kendi", title: "Kendi", cover: null, hero: null, accent: "#aabbcc", ground: null, addedAt: 5 };

test("oyun ekleme, seçme, takip ve silme listeye uygulanır; ikinci kez bir şey değiştirmez", () => {
  const ops = [
    { type: "game-add", game: { ...own } }, { type: "select", id: "kendi" },
    { type: "add", boss: { id: "kendi__ejder", name: "Ejder", game: "kendi", gameTitle: "Kendi" }, at: 1 },
    { type: "add", boss, at: 2 }, { type: "track", boss: { id: "kendi__ejder", name: "Ejder", game: "kendi", gameTitle: "Kendi" }, at: 3 },
  ];
  const world = ops.reduce(applyWorldOp, empty);
  assert.deepEqual([world.games, world.activeGame, world.tracked, world.bosses.length], [[own], "kendi", "kendi__ejder", 2]);
  for (const op of ops) assert.equal(applyWorldOp(world, op), world, op.type);

  const after = applyWorldOp(world, { type: "game-remove", id: "kendi" });
  assert.deepEqual([after.games, after.activeGame, after.tracked, after.bosses.map((item) => item.id)], [[], null, null, [boss.id]]);
  assert.equal(applyWorldOp(after, { type: "game-remove", id: "kendi" }), after);
  assert.equal(applyWorldOp(world, { type: "game-remove", id: "baska" }), world);
});

test("listede olmayan boss takip edilince listeye de girer", () => {
  const world = applyWorldOp(empty, { type: "track", boss, at: 7 });
  assert.deepEqual([world.tracked, world.bosses[0].id, world.bosses[0].added, world.bosses[0].createdAt], [boss.id, boss.id, false, 7]);
  assert.equal(applyWorldOp(world, { type: "track", boss: null, at: 8 }).tracked, null);
});

test("yeni tur: sayılar eski tura geçer, oyun sıfırdan başlar, öteki oyunlara dokunulmaz", () => {
  const mine = { id: "sekiro__benim", name: "Benim", game: "sekiro", gameTitle: null };
  const other = { id: "bloodborne__logarius", name: "Logarius", game: "bloodborne", gameTitle: null };
  const world = [
    { type: "death", boss, at: 1 }, { type: "slay", boss, at: 2 }, { type: "add", boss: mine, at: 3 }, { type: "death", boss: mine, at: 4 },
    { type: "note", boss: mine, note: "ateş", at: 5 }, { type: "death", boss: other, at: 6 }, { type: "track", boss: mine, at: 7 },
  ].reduce(applyWorldOp, empty);
  const op = { type: "run", id: "sekiro", at: 8 };
  const next = applyWorldOp(world, op);
  assert.deepEqual(next.past.map(({ id, deaths, slain, endedAt }) => [id, deaths, slain, endedAt]), [[boss.id, 1, true, 8], [mine.id, 1, false, 8]]);
  assert.deepEqual(next.bosses.map(({ id, deaths, note, history }) => [id, deaths, note, history.length]), [[mine.id, 0, "ateş", 0], [other.id, 1, "", 1]]);
  assert.equal(next.tracked, null);
  assert.equal(applyWorldOp(next, op), next);

  // Sunucu işlemi uyguladıktan sonra yeni turda ölünmüşse, tekrar gelen işlem o ölümü eskiye taşımaz.
  const later = applyWorldOp(next, { type: "death", boss, at: 9 });
  assert.equal(applyWorldOp(later, op), later);
  assert.deepEqual(applyWorldOp(later, { type: "run", id: "sekiro", at: 10 }).past.map((old) => old.endedAt), [8, 8, 10]);
  assert.deepEqual(applyWorldOp(later, { type: "game-remove", id: "sekiro" }).past, []);
});

test("deneme sunucusu ayarı: boş kapalı, 1 ve true açık, adres aynen, anlaşılmayan hata", () => {
  for (const off of [undefined, "", " ", "0", "false"]) assert.equal(emulatorHost(off), null);
  for (const on of ["1", "true", " TRUE ", "yes"]) assert.equal(emulatorHost(on), "127.0.0.1");
  assert.equal(emulatorHost("192.168.1.20"), "192.168.1.20");
  assert.equal(emulatorHost("localhost"), "localhost");
  for (const bad of ["ture", "http://127.0.0.1", "evil.example", "2"]) assert.throws(() => emulatorHost(bad), /anlaşılamadı/);
});
