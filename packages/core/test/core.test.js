import assert from "node:assert/strict";
import { test } from "node:test";
import {
  GAMES, bossId, buildLibrary, bossesOf, cleanCode, convertLegacy, createCode, fold, formatDuration, gameId, gameInfo,
  isCompleteCode, normalizeRole, resolveBoss, searchBosses, slug, suggestGame, summary,
} from "../src/index.js";

test("oyun adları tek kimliğe iner", () => {
  for (const [name, id] of [
    ["Elden Ring", "elden-ring"], ["elden-ring", "elden-ring"], ["ELDEN RİNG", "elden-ring"],
    ["Dark Souls", "dark-souls"], ["Dark Souls II", "dark-souls-ii"], ["dark-souls-3", "dark-souls-iii"],
    ["Demon's Souls", "demons-souls"], ["Demon’s Souls", "demons-souls"], ["Sekiro: Shadows Die Twice", "sekiro"],
    ["other", "diger"], ["Diğer", "diger"], ["", "diger"], [undefined, "diger"], ["Hollow Knight", "hollow-knight"],
  ]) assert.equal(gameId(name), id, String(name));
  assert.equal(new Set(GAMES.map((game) => game.id)).size, 8);
  assert.equal(gameInfo("dark-souls-ii").title, "Dark Souls II");
  assert.equal(gameInfo("hollow-knight", "Hollow Knight").title, "Hollow Knight");
});

test("her oyunun boss listesi var ve kimlikler çakışmıyor", () => {
  const ids = GAMES.flatMap((game) => bossesOf(game.id).map((name) => bossId(game.id, name)));
  assert.equal(ids.length, 228);
  assert.equal(new Set(ids).size, 228);
});

test("kimlik üretimi", () => {
  assert.equal(fold("MARGİT, THE FELL OMEN"), "margit, the fell omen");
  assert.equal(slug("Lud & Zallen, the King's Pets"), "lud-zallen-the-kings-pets");
  assert.notEqual(slug("ボス"), slug("敵"));
  assert.match(slug("ボス"), /^x-/);
});

test("arama: belirsiz ad tahmin edilmez, seçilen oyun korunur", () => {
  assert.equal(resolveBoss("dragon"), null);
  assert.equal(suggestGame("dragon"), null);
  assert.equal(resolveBoss("malenia").name, "Malenia, Blade of Miquella");
  assert.equal(suggestGame("malenia"), "elden-ring");
  assert.equal(resolveBoss("owl", "sekiro").name, "Owl");
  assert.equal(resolveBoss("dragon", "sekiro").name, "Divine Dragon");
  assert.equal(resolveBoss("malenia", "sekiro"), null);
  assert.equal(searchBosses("m").length, 0);
  assert.equal(searchBosses("godskin")[0].name, "Godskin Duo");
});

test("eşleşme kodu", () => {
  for (let i = 0; i < 200; i++) assert.match(createCode(), /^[2-9A-HJ-NP-Z]{6}$/);
  assert.equal(new Set(Array.from({ length: 500 }, () => createCode())).size, 500);
  assert.equal(cleanCode(" abc-d23x "), "ABCD23");
  assert.ok(isCompleteCode("abc d23"));
  assert.ok(!isCompleteCode("7392"));
  assert.equal(normalizeRole("gozlemci"), "observer");
  assert.equal(normalizeRole(undefined), "observer");
  assert.equal(normalizeRole("editor"), "editor");
});

test("eski kayıtlar kayıpsız taşınır", () => {
  const { bosses, games, activeGame, tracked } = convertLegacy({
    bosslar: [
      { id: 1, isim: "Margit, the Fell Omen", oyun: "Elden Ring", olumler: 4, kesildiMi: false },
      { id: 2, isim: "MARGİT, THE FELL OMEN", oyun: "elden-ring", olumler: 3, kesildiMi: true, kayitlar: [{ id: "9", kind: "died", label: "21:45" }] },
      { isim: "Nameless King", oyun: "Dark Souls III", olumler: 7, gecenSure: 125, isTracking: true, kesildiMi: false },
      { isim: "Vordt of the Boreal Valley", oyun: "Dark Souls III", olumler: 2, kesildiMi: true, kesilmeTarihi: 1700000000000 },
      { id: NaN, isim: "Hornet", oyun: "HOLLOW KNIGHT", olumler: "5" },
      { isim: "  " }, null,
    ],
    ekliOyunlar: [{ id: "Dark Souls III", cover: "/covers/x.png" }, { id: "Hollow Knight", cover: "https://ornek.com/a.png", isCustom: true }],
    activeGame: "Dark Souls III",
  }, 1000);
  assert.equal(bosses.length, 4);
  const margit = bosses.find((boss) => boss.game === "elden-ring");
  assert.deepEqual([margit.name, margit.deaths, margit.slain, margit.added], ["Margit, the Fell Omen", 7, true, true]);
  assert.deepEqual(margit.history, [{ kind: "died", label: "21:45" }]);
  const vordt = bosses.find((boss) => boss.name.startsWith("Vordt"));
  assert.equal(vordt.slainAt, 1700000000000);
  assert.equal(vordt.added, false);
  const king = bosses.find((boss) => boss.name === "Nameless King");
  assert.equal(king.seconds, 125);
  assert.equal(tracked, king.id);
  assert.equal(activeGame, "dark-souls-iii");
  assert.deepEqual(bosses.find((boss) => boss.game === "hollow-knight").deaths, 5);
  assert.deepEqual(Object.keys(games), ["dark-souls-iii", "hollow-knight"]);
  assert.equal(games["dark-souls-iii"].cover, null);
  assert.equal(games["hollow-knight"].title, "Hollow Knight");
  assert.deepEqual(convertLegacy({}, 0), { bosses: [], games: {}, activeGame: null, tracked: null });
});

test("kütüphane bütün bossları gösterir, kaydı olanı işler", () => {
  const record = { id: bossId("dark-souls-ii", "Pursuer"), name: "Pursuer", game: "dark-souls-ii", gameTitle: null, deaths: 3, slain: true, slainAt: 5, seconds: 9, added: false, history: [] };
  const [game] = buildLibrary([{ id: "dark-souls-ii", title: "Dark Souls II", cover: null, addedAt: 0 }], [record]);
  assert.equal(game.fullTitle, "Dark Souls II");
  assert.equal(game.bosses.length, 35);
  assert.deepEqual([game.slain, game.deaths, game.progress], [1, 3, 3]);
  assert.deepEqual(summary([record]), { total: 1, slain: 1, deaths: 3, seconds: 9 });
});

test("süre yazımı", () => {
  assert.equal(formatDuration(3725), "1 sa 2 dk");
  assert.equal(formatDuration(65), "1 dk 5 sn");
  assert.equal(formatDuration(undefined), "0 sn");
});
