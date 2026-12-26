import { fold, slug } from "./text.js";

export const OTHER_GAME = "diger";

export const GAMES = [
  { id: "elden-ring", title: "Elden Ring", fullTitle: "Elden Ring", studio: "FromSoftware", color: "#C9A24B" },
  { id: "sekiro", title: "Sekiro", fullTitle: "Sekiro: Shadows Die Twice", studio: "FromSoftware", color: "#C0614F" },
  { id: "bloodborne", title: "Bloodborne", fullTitle: "Bloodborne", studio: "FromSoftware", color: "#B05568" },
  { id: "dark-souls-iii", title: "Dark Souls III", fullTitle: "Dark Souls III", studio: "FromSoftware", color: "#B8794A" },
  { id: "dark-souls-ii", title: "Dark Souls II", fullTitle: "Dark Souls II", studio: "FromSoftware", color: "#7F9A86" },
  { id: "dark-souls", title: "Dark Souls", fullTitle: "Dark Souls", studio: "FromSoftware", color: "#A08F70" },
  { id: "demons-souls", title: "Demon's Souls", fullTitle: "Demon's Souls", studio: "FromSoftware / Bluepoint", color: "#8C8FB0" },
  { id: "lies-of-p", title: "Lies of P", fullTitle: "Lies of P", studio: "Neowiz", color: "#6B8DB3" },
];

const BY_ID = new Map(GAMES.map((game) => [game.id, game]));

// Eski sürümlerin aynı oyun için kullandığı farklı yazımlar.
const ALIASES = new Map([
  ...GAMES.flatMap((game) => [[slug(game.title), game.id], [slug(game.fullTitle), game.id]]),
  ["dark-souls-3", "dark-souls-iii"],
  ["dark-souls-2", "dark-souls-ii"],
  ["dark-souls-1", "dark-souls"],
  ["dark-souls-remastered", "dark-souls"],
  ["other", OTHER_GAME],
]);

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
  const title = customTitle || (id === OTHER_GAME ? "Diğer" : id);
  return { id, title, fullTitle: title, studio: "", color: "#8A7A5F" };
}

export function searchGames(query) {
  const wanted = fold(query);
  return GAMES.filter((game) => fold(game.fullTitle).includes(wanted));
}
