import assert from "node:assert/strict";
import { test } from "node:test";
import { BOSS_ALIASES } from "../src/data/aliases.js";
import { BOSSES } from "../src/data/bosses.js";
import { ENGLISH } from "../src/data/english.js";
import { KINDS } from "../src/data/kinds.js";
import { MINOR_BOSSES } from "../src/data/minor-bosses.js";
import {
  ACCENTS, GAMES, NO_CHOICE, ROAD, bossId, buildLibrary, bossesOf, cleanCode, convertLegacy, contrast, createCode, currentView, deathsTitle, fold, followTracked, formatDuration, gameArt, gameId, gameInfo, gamePalette, hardestBosses, heroPosition, historyDays, initials,
  formatDate, getLanguage, isCompleteCode, isRoad, kindOf, needsRecovery, normalizeRole, onLanguage, pickLanguage, setLanguage, t, translator, paletteFromPixels, progressBars, progressText, resolveBoss, roadId, searchBosses, searchGames, searchSteam, slug, splitBosses, splitName, summary, titleOf, totals,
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
  assert.equal(resolveBoss("malenia").name, "Malenia, Blade of Miquella");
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
  // Seçili oyun varken başka oyunun bossu gelmez.
  assert.equal(resolveBoss("elden ring malenia", "sekiro"), null);
});

test("tanıma: oyuncunun oyunları öne geçer", () => {
  assert.equal(resolveBoss("hattori hanzo", undefined, { prefer: ["elden-ring", "nioh-2"] }).game, "nioh-2");
  assert.equal(resolveBoss("nameless king").game, "dark-souls-iii");
  assert.equal(resolveBoss("nameless king", undefined, { prefer: ["elden-ring-nightreign"] }).game, "elden-ring-nightreign");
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
  for (const { id } of GAMES) for (const url of [gameArt({ id }).hero, gameArt({ id }).cover]) assert.match(url, /^https:\/\/(shared\.akamai\.steamstatic|image\.api\.playstation)\.com\/[^:]+$/, id);
  assert.equal(gameArt({ id: "ori" }).hero, null);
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
  assert.equal(game.bosses.filter((boss) => !isRoad(boss)).length, bossesOf("dark-souls-ii").length);
  assert.deepEqual([game.slain, game.deaths, game.progress], [1, 3, 0]);
  assert.deepEqual(game.runs, []);
  assert.deepEqual(summary([record]), { total: 1, slain: 1, deaths: 3, seconds: 9 });
});

test("boss türleri: yüzde yalnız ana bosslardan çıkar, hikâye bitince 100 olur", () => {
  for (const [game, kinds] of Object.entries(KINDS)) {
    const names = Object.values(kinds).flat();
    for (const name of names) assert.ok(BOSSES[game]?.includes(name), `${game}: ${name}`);
    assert.equal(new Set(names).size, names.length, game);
    assert.ok(!(kinds.main && kinds.side), game);
  }
  const kill = (game, name) => ({ id: bossId(game, name), name, game, gameTitle: null, deaths: 1, slain: true, slainAt: 5, seconds: 0, added: false, history: [] });
  const main = KINDS.bloodborne.main.map((name) => kill("bloodborne", name));
  const [half] = buildLibrary([], [...main.slice(0, 4), kill("bloodborne", "Orphan of Kos"), kill("bloodborne", "Benim Bossum")]);
  assert.equal(half.progress, 50);
  assert.deepEqual(half.groups.map(({ kind, slain }) => [kind, slain]), [["main", 4], ["side", 1], ["dlc", 1]]);
  assert.equal(buildLibrary([], main)[0].progress, 100);
  const [own] = buildLibrary([], [{ ...kill("kendi", "Dev"), gameTitle: "Kendi" }]);
  assert.deepEqual([own.progress, own.groups], [100, [{ kind: "main", total: 1, slain: 1 }]]);
  assert.equal(kindOf({ id: bossId("sekiro", "Lady Butterfly"), game: "sekiro" }), "side");
});

test("biten turlar oyunun altında sırayla durur, toplamlar hepsini sayar", () => {
  const owl = (deaths, slain) => ({ id: "sekiro__owl", name: "Owl", game: "sekiro", gameTitle: null, deaths, slain, slainAt: null, seconds: 0, added: false, note: "", history: [], createdAt: 1 });
  const [game] = buildLibrary([], [owl(2, false)], [{ ...owl(9, true), endedAt: 20 }, { ...owl(30, true), endedAt: 10 }]);
  assert.deepEqual(game.runs.map(({ number, endedAt, deaths }) => [number, endedAt, deaths]), [[1, 10, 30], [2, 20, 9]]);
  assert.deepEqual([game.deaths, game.allDeaths, game.slain, game.allSlain], [2, 41, 0, 2]);
  assert.equal(game.runs[0].bosses.filter((boss) => !isRoad(boss)).length, bossesOf("sekiro").length);
  // Yeni turda henüz bir şey sayılmasa da oyun listede kalır.
  assert.equal(buildLibrary([], [], [{ ...owl(9, true), endedAt: 20 }])[0].runs.length, 1);
  // Kurtarma kodu hatırlatması eski turun ölümlerini de sayar.
  const state = { status: "ready", remindRecovery: true, ownId: "a", worldId: "a", bosses: [] };
  assert.deepEqual([needsRecovery({ ...state, past: [owl(10, true)] }), needsRecovery({ ...state, past: [owl(9, true)] })], [true, false]);
});

test("dil: karşılıkların yer tutucuları aynı, açılış dili doğru seçilir", () => {
  const holes = (text) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort().join();
  for (const [turkish, found] of Object.entries(ENGLISH)) {
    for (const english of [found].flat()) assert.ok(english && (Array.isArray(found) || holes(english) === holes(turkish)), turkish);
    if (Array.isArray(found)) assert.ok(found.length === 2 && holes(found[1]) === holes(turkish), turkish);
    assert.doesNotMatch([found].flat().join(" "), /[çğışÇĞİŞ]/, turkish);
  }
  assert.equal(translator("tr")("{n} sa", { n: 2 }), "2 sa");
  assert.equal(translator("en")("Karşılığı olmayan metin"), "Karşılığı olmayan metin");
  assert.deepEqual([pickLanguage("en", { device: "tr-TR" }), pickLanguage(null, { device: "tr" }), pickLanguage("xx", { device: "de-DE" }), pickLanguage(null), pickLanguage(null, { returning: true, device: "en-US" })], ["en", "tr", "en", "en", "tr"]);

  let heard = 0;
  const stop = onLanguage(() => heard++);
  try {
    setLanguage("en"); setLanguage("en"); setLanguage("xx");
    assert.deepEqual([getLanguage(), heard, t("{n} sa", { n: 2 }), formatDuration(3725), formatDate(Date.UTC(2026, 11, 27, 12))], ["en", 1, "2h", "1h 2m", "27 December"]);
  } finally {
    setLanguage("tr");
    stop();
  }
  assert.equal(formatDate(Date.UTC(2026, 11, 27, 12), "date"), "27 Aralık 2026");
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

test("seçim: yeni takibi izler, takip bitince ekrandaki boss yerinde kalır", () => {
  const record = (name, deaths, slain = false, createdAt = 1) => ({ id: bossId("sekiro", name), name, game: "sekiro", gameTitle: null, deaths, slain, slainAt: null, seconds: 0, added: false, note: "", history: [], createdAt });
  const ape = record("Guardian Ape", 34, false, 1);
  const owl = record("Owl", 3, false, 9);
  const state = (tracked, bosses) => ({ status: "ready", tracked, bosses, games: [], activeGame: null, library: buildLibrary([], bosses) });

  // Oyundaki panel bossu takibe aldı: ekran ona geçer.
  const before = state(ape.id, [ape, owl]);
  const following = followTracked(NO_CHOICE, before);
  assert.deepEqual(following, { game: "sekiro", boss: ape.id, tracked: ape.id });
  assert.equal(followTracked(following, before), following);
  assert.equal(currentView(before, following).next.id, owl.id);

  // Boss kesilince takip biter; ekranda kesilen boss ve sıradaki kalır.
  const after = state(null, [{ ...ape, slain: true }, owl]);
  const kept = followTracked(following, after);
  const view = currentView(after, kept);
  assert.deepEqual([view.boss.id, view.boss.slain, view.next.id], [ape.id, true, owl.id]);
  // Aynı boss yeniden takibe alınırsa, arada başkası seçilmiş olsa da ekran ona döner.
  assert.equal(followTracked({ ...kept, boss: owl.id }, before).boss, ape.id);

  // Seçim yoksa son eklenen canlı boss; oyun bitince sıradaki yoktur.
  assert.equal(currentView(after, NO_CHOICE).boss.id, owl.id);
  const done = buildLibrary([], bossesOf("sekiro").map((name) => record(name, 1, true)));
  assert.equal(currentView({ ...state(null, []), library: done }, NO_CHOICE).next, null);
  assert.deepEqual(currentView(state(null, []), NO_CHOICE), { game: null, boss: null, met: [], waiting: [], next: null });
  // Liste daha açılmadıysa saklanan seçim bozulmaz.
  const stored = { game: "sekiro", boss: owl.id, tracked: ape.id };
  assert.equal(followTracked(stored, { status: "loading", tracked: null, bosses: [] }), stored);
  assert.equal(followTracked(stored, before), stored);
  // Takip edilen bossun kaydı daha gelmediyse seçim değişmez.
  assert.equal(followTracked(kept, state("sekiro__yok", [owl])), kept);
});

test("ilerleme çubukları türlere ayrılır, tek türlü oyunda adı Boss olur", () => {
  const [sekiro] = buildLibrary([{ id: "sekiro", title: "Sekiro" }], []);
  assert.deepEqual(progressBars(sekiro).map(({ kind, label }) => [kind, label]), [["main", "Ana boss"], ["side", "Yan boss"]]);
  assert.equal(progressText(sekiro), `Ana boss 0 / ${sekiro.groups[0].total}`);
  const [own] = buildLibrary([], [{ id: "kendi__dev", name: "Dev", game: "kendi", gameTitle: "Kendi", deaths: 1, slain: true, history: [] }]);
  assert.deepEqual(progressBars(own), [{ kind: "main", slain: 1, total: 1, label: "Boss" }]);
  assert.equal(progressText({ groups: [] }), "");
});

test("istatistik: her tur ayrı satır, toplamlar hepsini sayar", () => {
  const boss = (game, name, deaths, slain, endedAt) => ({ id: bossId(game, name), name, game, gameTitle: null, deaths, slain, slainAt: null, seconds: 60, added: false, note: "", history: [], createdAt: 1, ...(endedAt && { endedAt }) });
  const library = buildLibrary([{ id: "bloodborne", title: "Bloodborne" }], [boss("sekiro", "Owl", 5, false), boss("elden-ring", "Morgott, the Omen King", 0, true)], [boss("sekiro", "Owl", 9, true, 10)]);
  const all = totals(library);
  assert.deepEqual([all.deaths, all.kills, all.flawless, all.seconds, all.played.map(({ id }) => id)], [14, 2, 1, 180, ["sekiro", "elden-ring"]]);
  assert.deepEqual(hardestBosses(library, 8).map(({ boss: { deaths }, run }) => [deaths, run]), [[9, 1], [5, 2]]);
  assert.equal(hardestBosses(library, 1).length, 1);
  assert.equal(deathsTitle(all, t), "İki oyunda 14 kere öldün");
  assert.equal(deathsTitle({ ...all, played: all.played.slice(0, 1) }, t), "Bir oyunda 14 kere öldün");
});

test("yolda: her oyunda bir tanedir; ölümü toplama girer, ilerlemeye ve boss listelerine girmez", () => {
  const road = { id: roadId("sekiro"), name: ROAD, game: "sekiro", gameTitle: null, deaths: 40, slain: false, slainAt: null, seconds: 0, added: false, note: "", history: [] };
  const [empty] = buildLibrary([{ id: "sekiro" }], []);
  const [game] = buildLibrary([{ id: "sekiro" }], [road], [{ ...road, deaths: 7, endedAt: 5 }]);
  assert.equal(empty.bosses.filter(isRoad).length, 1);
  assert.equal(game.bosses.filter(isRoad).length, 1);
  assert.deepEqual([game.deaths, game.allDeaths, game.progress], [40, 47, 0]);
  assert.deepEqual(game.groups, empty.groups);
  const { met, waiting, first } = splitBosses(game.bosses, road.id);
  assert.equal([...met, ...waiting, first].some(isRoad), false);
  assert.deepEqual(hardestBosses([game], 5), []);
  assert.equal(totals([game]).deaths, 47);
  // Oyunda başka boss yoksa ekranda boş oyun görünür; eskiden küçük harfle eklenmiş "yolda" da aynı sayaçtır.
  const [custom] = buildLibrary([{ id: "ozel", title: "Özel" }], [{ ...road, id: roadId("ozel"), name: "yolda", game: "ozel" }]);
  assert.equal(custom.bosses.length, 1);
  assert.equal(splitBosses(custom.bosses, null).first, null);
  assert.equal(titleOf(custom.bosses[0]).title, "Yolda");
});

test("geçmiş günlere bölünür, anı bilinmeyen kayıtlar sonda kalır", () => {
  const at = (day, hour, minute) => new Date(2026, 11, day, hour, minute).getTime();
  const days = historyDays({ history: [
    { kind: "died", label: "21:45" }, { kind: "died", at: at(30, 23, 50) }, { kind: "died", at: at(31, 0, 34) }, { kind: "slain", at: at(31, 2, 46) },
  ] });
  assert.deepEqual(days.map(({ title, range, deaths }) => [title, range, deaths]), [["31 Aralık 2026", "00.34 - 02.46", 1], ["30 Aralık 2026", "23.50", 1], ["", "21:45", 1]]);
  assert.deepEqual(days[0].events.map(({ kind, time }) => [kind, time]), [["slain", "02.46"], ["died", "00.34"]]);
  assert.deepEqual(historyDays({ history: [] }), []);
});
