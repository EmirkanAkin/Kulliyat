import { BOSSES } from "./bosses.js";
import { fold, slug } from "./text.js";

const CATALOG = Object.entries(BOSSES).flatMap(([game, names]) => names.map((name) => ({ name, game, key: fold(name) })));

export const bossId = (game, name) => `${game}__${slug(name)}`;

export const bossesOf = (game) => BOSSES[game] ?? [];

function score(key, wanted) {
  if (key === wanted) return 0;
  if (key.startsWith(wanted)) return 1;
  if (key.includes(` ${wanted}`)) return 2;
  return key.includes(wanted) ? 3 : 4;
}

/** Yazılana uyan bosslar: tam eşleşme, adın başı, kelime başı, sonra diğerleri. `game` verilirse yalnız o oyunda arar. */
export function searchBosses(query, { game, limit = 8 } = {}) {
  const wanted = fold(query);
  if (wanted.length < 2) return [];
  return CATALOG.map((boss) => ({ boss, rank: game && boss.game !== game ? 4 : score(boss.key, wanted) }))
    .filter(({ rank }) => rank < 4)
    .sort((a, b) => a.rank - b.rank || a.boss.name.length - b.boss.name.length)
    .slice(0, limit)
    .map(({ boss }) => ({ name: boss.name, game: boss.game }));
}

/**
 * Yazılanı tek bir bossa bağlar: ad tam yazıldıysa ya da yalnız bir boss uyuyorsa.
 * Birden çok boss uyuyorsa tahmin etmez, null döner.
 */
export function resolveBoss(query, game) {
  const matches = searchBosses(query, { game, limit: Infinity });
  const exact = matches.filter((boss) => fold(boss.name) === fold(query));
  if (exact.length === 1) return exact[0];
  return matches.length === 1 ? matches[0] : null;
}

/** Seçili oyun yokken yazılana göre oyun önerir; eşleşmeler farklı oyunlardaysa önermez. */
export function suggestGame(query) {
  const exact = resolveBoss(query);
  if (exact) return exact.game;
  const games = new Set(searchBosses(query, { limit: Infinity }).map((boss) => boss.game));
  return games.size === 1 ? [...games][0] : null;
}

export const isCatalogBoss = (game, name) => bossesOf(game).some((known) => slug(known) === slug(name));
