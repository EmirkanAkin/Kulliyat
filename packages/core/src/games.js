import { GAME_ALIASES } from "./data/aliases.js";
import { t } from "./language.js";
import { fold, slug } from "./text.js";

export const OTHER_GAME = "diger";

// `steam`: görsellerin alındığı mağaza numarası; PlayStation'a özel oyunlarda yoktur. Renkler palettes.js'te.
export const GAMES = [
  { id: "elden-ring", title: "Elden Ring", fullTitle: "Elden Ring", studio: "FromSoftware", steam: 1245620 },
  { id: "sekiro", title: "Sekiro", fullTitle: "Sekiro: Shadows Die Twice", studio: "FromSoftware", steam: 814380 },
  { id: "bloodborne", title: "Bloodborne", fullTitle: "Bloodborne", studio: "FromSoftware" },
  { id: "dark-souls-iii", title: "Dark Souls III", fullTitle: "Dark Souls III", studio: "FromSoftware", steam: 374320 },
  { id: "dark-souls-ii", title: "Dark Souls II", fullTitle: "Dark Souls II", studio: "FromSoftware", steam: 335300 },
  { id: "dark-souls", title: "Dark Souls", fullTitle: "Dark Souls", studio: "FromSoftware", steam: 570940 },
  { id: "demons-souls", title: "Demon's Souls", fullTitle: "Demon's Souls", studio: "FromSoftware / Bluepoint" },
  { id: "lies-of-p", title: "Lies of P", fullTitle: "Lies of P", studio: "Neowiz", steam: 1627720 },
  { id: "elden-ring-nightreign", title: "Elden Ring Nightreign", fullTitle: "Elden Ring Nightreign", studio: "FromSoftware", steam: 2622380 },
  { id: "black-myth-wukong", title: "Black Myth: Wukong", fullTitle: "Black Myth: Wukong", studio: "Game Science", steam: 2358720 },
  { id: "hollow-knight", title: "Hollow Knight", fullTitle: "Hollow Knight", studio: "Team Cherry", steam: 367520 },
  { id: "silksong", title: "Silksong", fullTitle: "Hollow Knight: Silksong", studio: "Team Cherry", steam: 1030300 },
  { id: "nioh", title: "Nioh", fullTitle: "Nioh", studio: "Team Ninja", steam: 485510 },
  { id: "nioh-2", title: "Nioh 2", fullTitle: "Nioh 2", studio: "Team Ninja", steam: 1325200 },
  { id: "nioh-3", title: "Nioh 3", fullTitle: "Nioh 3", studio: "Team Ninja", steam: 3681010 },
  { id: "wo-long", title: "Wo Long", fullTitle: "Wo Long: Fallen Dynasty", studio: "Team Ninja", steam: 1448440 },
  { id: "khazan", title: "Khazan", fullTitle: "The First Berserker: Khazan", studio: "Neople", steam: 2680010 },
  { id: "wuchang", title: "Wuchang", fullTitle: "Wuchang: Fallen Feathers", studio: "Leenzee", steam: 2277560 },
  { id: "lords-of-the-fallen", title: "Lords of the Fallen", fullTitle: "Lords of the Fallen", studio: "Hexworks", steam: 1501750 },
  { id: "phantom-blade-zero", title: "Phantom Blade Zero", fullTitle: "Phantom Blade Zero", studio: "S-GAME", steam: 4115450 },
  { id: "mortal-shell", title: "Mortal Shell", fullTitle: "Mortal Shell", studio: "Cold Symmetry", steam: 1110910 },
  { id: "mortal-shell-ii", title: "Mortal Shell II", fullTitle: "Mortal Shell II", studio: "Cold Symmetry", steam: 2584270 },
  { id: "beast-of-reincarnation", title: "Beast of Reincarnation", fullTitle: "Beast of Reincarnation", studio: "Game Freak", steam: 2001760 },
  { id: "stellar-blade", title: "Stellar Blade", fullTitle: "Stellar Blade", studio: "Shift Up", steam: 3489700 },
  { id: "expedition-33", title: "Expedition 33", fullTitle: "Clair Obscur: Expedition 33", studio: "Sandfall Interactive", steam: 1903340 },
  { id: "code-vein", title: "Code Vein", fullTitle: "Code Vein", studio: "Bandai Namco", steam: 678960 },
  { id: "code-vein-ii", title: "Code Vein II", fullTitle: "Code Vein II", studio: "Bandai Namco", steam: 2362060 },
  { id: "remnant", title: "Remnant", fullTitle: "Remnant: From the Ashes", studio: "Gunfire Games", steam: 617290 },
  { id: "remnant-ii", title: "Remnant II", fullTitle: "Remnant II", studio: "Gunfire Games", steam: 1282100 },
  { id: "the-surge", title: "The Surge", fullTitle: "The Surge", studio: "Deck13", steam: 378540 },
  { id: "the-surge-2", title: "The Surge 2", fullTitle: "The Surge 2", studio: "Deck13", steam: 644830 },
  { id: "steelrising", title: "Steelrising", fullTitle: "Steelrising", studio: "Spiders", steam: 1283400 },
  { id: "ai-limit", title: "AI Limit", fullTitle: "AI Limit", studio: "SenseGames", steam: 2407270 },
  { id: "thymesia", title: "Thymesia", fullTitle: "Thymesia", studio: "OverBorder Studio", steam: 1343240 },
  { id: "blasphemous", title: "Blasphemous", fullTitle: "Blasphemous", studio: "The Game Kitchen", steam: 774361 },
  { id: "blasphemous-2", title: "Blasphemous 2", fullTitle: "Blasphemous 2", studio: "The Game Kitchen", steam: 2114740 },
  { id: "salt-and-sanctuary", title: "Salt and Sanctuary", fullTitle: "Salt and Sanctuary", studio: "Ska Studios", steam: 283640 },
  { id: "nine-sols", title: "Nine Sols", fullTitle: "Nine Sols", studio: "Red Candle Games", steam: 1809540 },
  { id: "ender-lilies", title: "Ender Lilies", fullTitle: "Ender Lilies: Quietus of the Knights", studio: "Live Wire", steam: 1369630 },
  { id: "another-crabs-treasure", title: "Another Crab's Treasure", fullTitle: "Another Crab's Treasure", studio: "Aggro Crab", steam: 1887840 },
  { id: "dead-cells", title: "Dead Cells", fullTitle: "Dead Cells", studio: "Motion Twin", steam: 588650 },
  { id: "hades", title: "Hades", fullTitle: "Hades", studio: "Supergiant Games", steam: 1145360 },
  { id: "hades-ii", title: "Hades II", fullTitle: "Hades II", studio: "Supergiant Games", steam: 1145350 },
  { id: "cuphead", title: "Cuphead", fullTitle: "Cuphead", studio: "Studio MDHR", steam: 268910 },
  { id: "furi", title: "Furi", fullTitle: "Furi", studio: "The Game Bakers", steam: 423230 },
  { id: "jedi-fallen-order", title: "Jedi: Fallen Order", fullTitle: "Star Wars Jedi: Fallen Order", studio: "Respawn", steam: 1172380 },
  { id: "jedi-survivor", title: "Jedi: Survivor", fullTitle: "Star Wars Jedi: Survivor", studio: "Respawn", steam: 1774580 },
  { id: "god-of-war", title: "God of War", fullTitle: "God of War", studio: "Santa Monica Studio", steam: 1593500 },
  { id: "god-of-war-ragnarok", title: "God of War Ragnarök", fullTitle: "God of War Ragnarök", studio: "Santa Monica Studio", steam: 2322010 },
  { id: "valor-mortis", title: "Valor Mortis", fullTitle: "Valor Mortis", studio: "One More Level", steam: 2828710 },
  { id: "mina-the-hollower", title: "Mina the Hollower", fullTitle: "Mina the Hollower", studio: "Yacht Club Games", steam: 1875580 },
  { id: "shadow-of-the-colossus", title: "Shadow of the Colossus", fullTitle: "Shadow of the Colossus", studio: "Team Ico / Bluepoint" },
];

const BY_ID = new Map(GAMES.map((game) => [game.id, game]));

const NAMES = GAMES.flatMap((game) => [game.title, game.fullTitle, ...(GAME_ALIASES[game.id] ?? [])].map((name) => [slug(name), game.id]));
const ALIASES = new Map([...NAMES, ["other", OTHER_GAME]]);

const TOKENS = [...new Map(NAMES)]
  .map(([name, id]) => ({ id, tokens: name.split("-") }))
  .sort((a, b) => b.tokens.length - a.tokens.length);

/** Oyunların bütün yazılışları, uzun olan başta ("hades ii", "hades"ten önce denenir). */
export const gameNames = () => TOKENS;

/** Oyun adını ya da eski bir kimliği tek kimliğe çevirir. */
export function gameId(value) {
  const id = slug(value);
  return ALIASES.get(id) ?? (id || OTHER_GAME);
}

export const isKnownGame = (id) => BY_ID.has(id);

/** Oyunun görünen bilgisi. Listede olmayan oyunlar kullanıcının yazdığı adla görünür. */
export function gameInfo(id, customTitle) {
  const known = BY_ID.get(id);
  if (known) return known;
  const title = customTitle || (id === OTHER_GAME ? t("Diğer") : id);
  return { id, title, fullTitle: title, studio: "" };
}

/** Yazılana uyan bilinen oyunlar; kısaltmalar da tanınır ("ds3", "wukong"). Boş aramada hepsi döner. */
export function searchGames(query) {
  const wanted = fold(query);
  if (!wanted) return GAMES;
  const exact = ALIASES.get(slug(query));
  const rank = (game) => {
    if (game.id === exact) return 0;
    const names = [game.fullTitle, game.title, ...(GAME_ALIASES[game.id] ?? [])].map(fold);
    if (names.some((name) => name.startsWith(wanted))) return 1;
    if (names.some((name) => name.includes(` ${wanted}`))) return 2;
    return names.some((name) => name.includes(wanted)) ? 3 : 4;
  };
  return GAMES.map((game) => ({ game, rank: rank(game) })).filter(({ rank }) => rank < 4).sort((a, b) => a.rank - b.rank).map(({ game }) => game);
}
