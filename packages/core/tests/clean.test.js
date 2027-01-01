// Kuralların içine bakamadığı bozuk veriler (yoldaşın elle yazdığı kayıt, eski sürümün artığı) uygulamayı çökertmemeli.
import assert from "node:assert/strict";
import { test } from "node:test";
import { bossesOf, buildLibrary, formatDate, gameArt, gamePalette, historyDays, initials, lastSession } from "../src/index.js";
import { cleanBoss } from "../src/clean.js";
import { applyOp, readGame } from "../src/ops.js";

const at = Date.UTC(2026, 11, 27);

test("bozuk boss kaydı: geçersiz olaylar ve tarihler atılır, geçerli olay birebir kalır", () => {
  const died = { kind: "died", at };
  const old = { kind: "died", label: "21:00" };
  const boss = cleanBoss("sekiro__owl", {
    name: "Owl", game: "sekiro", gameTitle: { a: 1 }, deaths: 2, seconds: "5", slain: true, slainAt: 1e300, note: ["x"], createdAt: NaN,
    history: [null, 5, "died", { kind: "constructor", at }, { kind: "died", at: 1e300 }, { kind: "died", label: {} }, died, old],
  });
  assert.deepEqual([boss.gameTitle, boss.deaths, boss.seconds, boss.slainAt, boss.note, boss.createdAt], [null, 2, 0, null, "", 0]);
  assert.deepEqual(boss.history, [died, old]);
  assert.equal(boss.history[0], died);
  assert.equal(historyDays(boss).flatMap((day) => day.events).length, 2);
  assert.equal(lastSession([boss]).deaths, 1);
  assert.equal(applyOp([boss], { type: "undo", boss, at })[0].deaths, 1);
  for (const history of [null, "x", { 0: died }]) assert.deepEqual(cleanBoss("a", { history }).history, []);
  assert.doesNotThrow(() => cleanBoss("a", undefined));
});

test("bozuk oyun kaydı: tanınmayan görünüm boş kalır, liste yine kurulur", () => {
  const games = [["bos", null], ["yazi", "x"], ["nesne", { title: {}, cover: ["https://a"], hero: "javascript:1", accent: ["#aabbcc"], ground: 5, addedAt: 1e300 }]].map(([id, game]) => readGame(id, game));
  assert.deepEqual(games[2], { id: "nesne", title: "nesne", cover: null, hero: null, accent: null, ground: null, addedAt: 0 });
  for (const game of buildLibrary(games, [])) {
    assert.match(gamePalette(game).accent, /^#/);
    assert.equal(gameArt(game).cover, null);
    assert.ok(initials(game.title) && formatDate(games[2].addedAt));
  }
});

test("adı JavaScript'in kendi sözcüğü olan oyun da açılır", () => {
  for (const id of ["constructor", "__proto__", "toString"]) {
    assert.deepEqual(bossesOf(id), []);
    assert.match(gamePalette({ id, title: id }).accent, /^#/);
    assert.equal(buildLibrary([readGame(id, { title: id })], [cleanBoss(`${id}__x`, { name: "X", game: id })])[0].bosses[0].name, "X");
  }
});
