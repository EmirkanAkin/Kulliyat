import assert from "node:assert/strict";
import { test } from "node:test";
import { BOSS_ALIASES } from "../src/data/aliases.js";
import { BOSSES } from "../src/data/bosses.js";
import { MINOR_BOSSES } from "../src/data/minor-bosses.js";
import {
  ACCENTS, GAMES, bossId, buildLibrary, bossesOf, cleanCode, convertLegacy, contrast, createCode, fold, formatDuration, gameArt, gameId, gameInfo, gamePalette, heroPosition, initials,
  isCompleteCode, normalizeRole, paletteFromPixels, resolveBoss, searchBosses, searchGames, searchSteam, slug, splitBosses, splitName, suggestGame, summary,
} from "../src/index.js";

test("oyun adları tek kimliğe iner", () => {
  for (const [name, id] of [
    ["Elden Ring", "elden-ring"], ["elden-ring", "elden-ring"], ["ELDEN RİNG", "elden-ring"],
    ["Dark Souls", "dark-souls"], ["Dark Souls II", "dark-souls-ii"], ["dark-souls-3", "dark-souls-iii"],
    ["Demon's Souls", "demons-souls"], ["Demon’s Souls", "demons-souls"], ["Sekiro: Shadows Die Twice", "sekiro"],
    ["other", "diger"], ["Diğer", "diger"], ["", "diger"], [undefined, "diger"], ["Hollow Knight", "hollow-knight"],
    ["Hollow Knight: Silksong", "silksong"], ["ds3", "dark-souls-iii"], ["Black Myth: Wukong", "black-myth-wukong"], ["Hades 2", "hades-ii"],
    ["Clair Obscur: Expedition 33", "expedition-33"], ["Star Wars Jedi: Survivor", "jedi-survivor"], ["Ori", "ori"],
  ]) assert.equal(gameId(name), id, String(name));
  assert.equal(new Set(GAMES.map((game) => game.id)).size, GAMES.length);
  assert.ok(GAMES.length >= 50);
  for (const game of GAMES) assert.equal(gameId(game.id), game.id, game.id);
  assert.equal(gameInfo("dark-souls-ii").title, "Dark Souls II");
  assert.equal(gameInfo("ori", "Ori").title, "Ori");
  assert.equal(searchGames("wukong")[0].id, "black-myth-wukong");
  assert.equal(searchGames("ds2")[0].id, "dark-souls-ii");
  assert.equal(searchGames("nioh")[0].id, "nioh");
  assert.equal(searchGames("").length, GAMES.length);
});

test("her oyunun boss listesi var ve kimlikler çakışmıyor", () => {
  const ids = GAMES.flatMap((game) => bossesOf(game.id).map((name) => bossId(game.id, name)));
  assert.equal(new Set(ids).size, ids.length);
  for (const game of GAMES) assert.ok(bossesOf(game.id).length >= 5, game.id);
  assert.deepEqual(Object.keys(BOSSES).sort(), GAMES.map((game) => game.id).sort());
  // Kayıtlar bu kimliklere bağlı: yayınlanmış adlar değişmemeli.
  for (const id of ["elden-ring__malenia-blade-of-miquella", "sekiro__owl-father", "bloodborne__logarius", "lies-of-p__nameless-puppet"]) assert.ok(ids.includes(id), id);
  for (const [game, names] of Object.entries(MINOR_BOSSES)) {
    for (const name of names) assert.ok(!ids.includes(bossId(game, name)), `${game} ${name}`);
  }
  for (const [game, names] of Object.entries(BOSS_ALIASES)) {
    for (const name of Object.keys(names)) assert.ok([...bossesOf(game), ...(MINOR_BOSSES[game] ?? [])].includes(name), `${game} ${name}`);
  }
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

test("tanıma: her boss kendi adıyla bulunur", () => {
  for (const game of GAMES) for (const name of bossesOf(game.id)) assert.equal(resolveBoss(name, game.id)?.name, name);
});

test("tanıma: yazım yanlışı, takma ad, sözcük sırası ve sorguda geçen oyun adı", () => {
  for (const [typed, name, game] of [
    ["malenya", "Malenia, Blade of Miquella", "elden-ring"],
    ["rikard", "Rykard, Lord of Blasphemy", "elden-ring"],
    ["god rick", "Godrick the Grafted", "elden-ring"],
    ["mog", "Mohg, Lord of Blood", "elden-ring"],
    ["sword saint isshin", "Isshin, the Sword Saint", "sekiro"],
    ["martyr logarius", "Logarius", "bloodborne"],
    ["twin princes", "Lothric, Younger Prince", "dark-souls-iii"],
    ["manus", "Manus, Father of the Abyss", "dark-souls"],
    ["o&s", "Ornstein & Smough", "dark-souls"],
    ["ds3 nameless king", "Nameless King", "dark-souls-iii"],
    ["nioh 2 hattori hanzo", "Hattori Hanzo", "nioh-2"],
    ["hades 2 kronos", "Chronos", "hades-ii"],
    ["eveque", "Évêque", "expedition-33"],
    ["nkg", "Nightmare King Grimm", "hollow-knight"],
  ]) assert.deepEqual(resolveBoss(typed), { name, game }, typed);
});

test("tanıma: belirsizse ya da yalnız sesi benziyorsa bağlamaz", () => {
  for (const typed of ["isshin", "radahn", "king", "knight", "boss", "yeni boss", "hattori hanzo", "gaius", "Morgana", "the", "", null]) {
    assert.equal(resolveBoss(typed), null, String(typed));
  }
  assert.equal(suggestGame("radahn"), "elden-ring");
  assert.equal(suggestGame("hattori hanzo"), null);
  // Seçili oyun varken başka oyunun bossu gelmez.
  assert.equal(resolveBoss("elden ring malenia", "sekiro"), null);
});

test("tanıma: oyuncunun oyunları öne geçer", () => {
  assert.equal(resolveBoss("hattori hanzo", undefined, { prefer: ["elden-ring", "nioh-2"] }).game, "nioh-2");
  assert.equal(resolveBoss("nameless king").game, "dark-souls-iii");
  assert.equal(resolveBoss("nameless king", undefined, { prefer: ["elden-ring-nightreign"] }).game, "elden-ring-nightreign");
  assert.equal(suggestGame("gaius", { prefer: ["elden-ring"] }), "elden-ring");
  assert.equal(searchBosses("mezuki", { prefer: ["wo-long"] })[0].game, "wo-long");
});

test("renkler: her oyunun takımı okunur, eklenen oyununki hep aynı çıkar", () => {
  for (const game of GAMES) {
    const colors = gamePalette(game);
    assert.ok(contrast(colors.accent, colors.ground) >= 4.5, game.id);
    assert.ok(contrast(colors.muted, colors.panel) >= 4.5, game.id);
    assert.ok(contrast(colors.onAccent, colors.accent) >= 4.5, game.id);
    // Düğmenin kenarı zeminden ve panelden, yazısı dolgusundan ayrılmalı.
    assert.ok(contrast(colors.edge, colors.ground) >= 3 && contrast(colors.edge, colors.panel) >= 3, game.id);
    assert.ok(contrast(colors.text, colors.raised) >= 7, game.id);
  }
  assert.deepEqual(gamePalette({ id: "ori", title: "Ori" }), gamePalette({ id: "ori", title: "ORİ" }));
  for (const accent of ACCENTS) assert.ok(contrast(gamePalette({ id: "x", accent }).accent, gamePalette({ id: "x", accent }).ground) >= 8);
  const red = paletteFromPixels(Array.from({ length: 200 }, (_, i) => (i % 2 ? [220, 60, 50, 255] : [10, 14, 30, 255])).flat());
  assert.ok(contrast(red.accent, red.ground) >= 8);
  assert.equal(initials("Ori and the Blind Forest"), "OA");
  assert.equal(initials("Furi"), "FU");
  assert.equal(gameArt({ id: "bloodborne" }).hero, null);
  assert.equal(heroPosition(0, "wide"), 0);
  assert.equal(heroPosition(0.5, "tall"), 50);
  assert.equal(heroPosition(1, "wide"), 100);
  assert.match(gameArt({ id: "elden-ring" }).hero, /^https:\/\/shared\.akamai\.steamstatic\.com\/.*library_hero\.jpg$/);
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
      { id: NaN, isim: "Kuro", oyun: "ORİ", olumler: "5" },
      { isim: "  " }, null,
    ],
    ekliOyunlar: [{ id: "Dark Souls III", cover: "/covers/x.png" }, { id: "Ori", cover: "https://ornek.com/a.png", isCustom: true }],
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
  assert.deepEqual(bosses.find((boss) => boss.game === "ori").deaths, 5);
  assert.deepEqual(Object.keys(games), ["dark-souls-iii", "ori"]);
  assert.equal(games["dark-souls-iii"].cover, null);
  assert.equal(games.ori.title, "Ori");
  assert.deepEqual(convertLegacy({}, 0), { bosses: [], games: {}, activeGame: null, tracked: null });
});

test("kütüphane bütün bossları gösterir, kaydı olanı işler", () => {
  const record = { id: bossId("dark-souls-ii", "Pursuer"), name: "Pursuer", game: "dark-souls-ii", gameTitle: null, deaths: 3, slain: true, slainAt: 5, seconds: 9, added: false, history: [] };
  const [game] = buildLibrary([{ id: "dark-souls-ii", title: "Dark Souls II", cover: null, addedAt: 0 }], [record]);
  assert.equal(game.fullTitle, "Dark Souls II");
  assert.equal(game.bosses.length, bossesOf("dark-souls-ii").length);
  assert.deepEqual([game.slain, game.deaths, game.progress], [1, 3, 2]);
  assert.deepEqual(summary([record]), { total: 1, slain: 1, deaths: 3, seconds: 9 });
});

test("süre yazımı", () => {
  assert.equal(formatDuration(3725), "1 sa 2 dk");
  assert.equal(formatDuration(65), "1 dk 5 sn");
  assert.equal(formatDuration(undefined), "0 sn");
});

test("Steam araması: yalnız oyunlar, görselleriyle gelir", async () => {
  const asked = [];
  const request = async (url) => {
    asked.push(url);
    const body = url.includes("storesearch")
      ? { items: [{ type: "app", id: 1 }, { type: "app", id: 2 }, { type: "sub", id: 3 }] }
      : { response: { store_items: [
          { appid: 1, type: 0, name: "Ori™ and the Will", assets: { asset_url_format: "steam/apps/1/${FILENAME}?t=5", library_hero: "library_hero.jpg", library_capsule: "ab/library_capsule.jpg" } },
          { appid: 2, type: 4, name: "Ori Soundtrack", assets: { asset_url_format: "steam/apps/2/${FILENAME}" } },
        ] } };
    return { ok: true, json: async () => body };
  };
  const [game, ...rest] = await searchSteam(" ori & will ", { request });
  assert.equal(rest.length, 0);
  assert.equal(game.title, "Ori and the Will");
  assert.match(game.hero, /apps\/1\/library_hero\.jpg\?t=5$/);
  assert.match(game.cover, /ab\/library_capsule\.jpg/);
  assert.match(asked[0], /term=ori%20%26%20will$/);
  assert.deepEqual(await searchSteam("a", { request }), []);
  await assert.rejects(searchSteam("ori", { request: async () => ({ ok: false, status: 429 }) }), /429/);
});

test("boss adı ve unvanı ayrılır", () => {
  assert.deepEqual(splitName("Malenia, Blade of Miquella"), { title: "Malenia", epithet: "Blade of Miquella" });
  assert.deepEqual(splitName("Laxasia the Complete"), { title: "Laxasia", epithet: "the Complete" });
  for (const name of ["Fire Giant", "Deacons of the Deep", "Scylla and the Sirens", "Watcher at the Edge", "Şövalye"]) {
    assert.deepEqual(splitName(name), { title: name, epithet: "" });
  }
});

test("boss listesi: oynananlar ölüme göre, denenmeyenler ayrı", () => {
  const boss = (id, deaths, slain, createdAt) => ({ id, deaths, slain, createdAt, added: false });
  const list = [boss("yeni", 0, false), boss("zor", 87, false, 1), boss("kesik", 41, true, 3), boss("son", 5, false, 9)];
  const { met, waiting, first } = splitBosses(list, null);
  assert.deepEqual(met.map((b) => b.id), ["zor", "kesik", "son"]);
  assert.deepEqual(waiting.map((b) => b.id), ["yeni"]);
  assert.equal(first.id, "son");
  assert.equal(splitBosses(list, "yeni").met.at(-1).id, "yeni");
  assert.equal(splitBosses([], null).first, null);
});

test("boss sayılmayan kayıtlar tanınır ama ilerlemeye girmez; önceden kaydedilen listede kalır", () => {
  const moved = [["bloodborne", "Alfred, Hunter of Vilebloods"], ["dark-souls-iii", "Lorian, Elder Prince"], ["dark-souls-iii", "Father Ariandel"],
    ["dark-souls", "Dragon Slayer Ornstein"], ["dark-souls", "Executioner Smough"], ["demons-souls", "Garl Vinland"]];
  for (const [game, name] of moved) {
    assert.equal(resolveBoss(name, game)?.name, name);
    assert.ok(!bossesOf(game).includes(name), name);
  }
  const old = { id: bossId("dark-souls", "Executioner Smough"), name: "Executioner Smough", game: "dark-souls", deaths: 3, slain: true, history: [] };
  const [game] = buildLibrary([], [old]);
  assert.ok(game.bosses.some((boss) => boss.id === old.id && boss.deaths === 3));
});
