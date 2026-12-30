import { BOSS_ALIASES } from "./data/aliases.js";
import { BOSSES } from "./data/bosses.js";
import { KINDS } from "./data/kinds.js";
import { gameNames, isKnownGame } from "./games.js";
import { MINOR_BOSSES } from "./data/minor-bosses.js";
import { fold, slug } from "./text.js";

/** Tanımada önemsiz sözcükler: "sword saint isshin" ile "Isshin, the Sword Saint" aynı sayılır. */
const FILLER = new Set(["the", "of", "and", "a", "an", "from", "in", "ve", "ile"]);

const words = (value) => fold(value).replace(/'/g, "").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const meaningful = (list) => {
  const kept = list.filter((word) => !FILLER.has(word));
  return kept.length ? kept : list;
};

/** Duyulduğu gibi yazılan adlar için ses karşılığı: "Rikard" ile "Rykard", "Kronos" ile "Chronos" aynı olur. */
const sound = (word) => word
  .replace(/ph/g, "f").replace(/ck|ch|c|q/g, "k").replace(/x/g, "ks").replace(/y/g, "i").replace(/w/g, "v").replace(/z/g, "s")
  .replace(/(?!^)h/g, "").replace(/(.)\1+/g, "$1");

function form(value) {
  const all = words(value);
  const tokens = meaningful(all);
  const head = String(value).includes(",") ? words(String(value).split(",")[0]).join(" ") : null;
  return { text: all.join(" "), head, tokens, sorted: [...tokens].sort().join(" "), joined: tokens.join(""), sounds: tokens.map(sound) };
}

const entries = (lists, minor) => Object.entries(lists).flatMap(([game, names]) => names.map((name) => ({
  name, game, minor, forms: [name, ...(BOSS_ALIASES[game]?.[name] ?? [])].map(form),
})));
const CATALOG = [...entries(BOSSES, false), ...entries(MINOR_BOSSES, true)];

export const bossId = (game, name) => `${game}__${slug(name)}`;

// Kullanıcının oyunu "constructor" gibi bir ad da taşıyabilir; yalnız listenin kendi oyunlarına bakılır.
export const bossesOf = (game) => (isKnownGame(game) ? BOSSES[game] ?? [] : []);

// head: adın unvandan önceki kısmı ("Gwyn, Lord of Cinder" için "gwyn").
const RANK = { exact: 0, alias: 1, head: 2, start: 3, word: 4, words: 5, sound: 6, inside: 7, typo: 8, none: 9 };

/** Her sözcük, adın ayrı bir sözcüğüne uyuyor mu; sıraları önemsiz. */
function everyWord(wanted, tokens, matches) {
  const left = [...tokens];
  return wanted.every((word) => {
    const index = left.findIndex((token) => matches(word, token));
    if (index < 0) return false;
    left.splice(index, 1);
    return true;
  });
}

function rankOf(target, wanted) {
  if (target.text === wanted.text) return RANK.exact;
  // Tek sözcükte "the" önemlidir: "knight" yazan "The Knight"ı arıyor olmayabilir.
  if (target.sorted === wanted.sorted) return wanted.tokens.length > 1 ? RANK.exact : RANK.start;
  if (target.head === wanted.text) return RANK.head;
  if (target.text.startsWith(wanted.text)) return RANK.start;
  if (target.text.includes(` ${wanted.text}`)) return RANK.word;
  if (everyWord(wanted.tokens, target.tokens, (word, token) => token.startsWith(word))) return RANK.words;
  // "god rick", "hoarahloux" gibi bitişik ya da ayrı yazımlar.
  if (wanted.joined.length >= 4 && target.joined.startsWith(wanted.joined)) return RANK.words;
  if (wanted.joined.length >= 3 && everyWord(wanted.sounds, target.sounds, (word, token) => token.startsWith(word))) return RANK.sound;
  return wanted.text.length >= 3 && target.text.includes(wanted.text) ? RANK.inside : RANK.none;
}

/** İki sözcük arasındaki yazım farkı; `limit` aşılınca sayımı bırakır. */
function distance(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let before = [];
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const swap = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? before[j - 2] + 1 : Infinity;
      row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), swap);
    }
    if (Math.min(...row) > limit) return limit + 1;
    before = previous;
    previous = row;
  }
  return previous[b.length];
}

const tolerance = (length) => (length < 4 ? 0 : length < 8 ? 1 : 2);

/** Yazım yanlışı payıyla uyuyor mu; yarım yazılmış sözcük için adın o kadarlık başına bakılır. */
function nearly(word, token) {
  const limit = tolerance(word.length);
  if (!limit) return token.startsWith(word);
  return distance(word, token, limit) <= limit || (token.length > word.length && distance(word, token.slice(0, word.length), limit) <= limit);
}

function isTypo(target, wanted) {
  if (everyWord(wanted.tokens, target.tokens, nearly)) return true;
  const limit = tolerance(wanted.joined.length);
  return wanted.joined.length >= 6 && distance(wanted.joined, target.joined, limit) <= limit;
}

/** "ds3 nameless king" ya da "malenia elden ring" yazıldıysa oyunun adını ayırır. */
function splitGame(query) {
  const list = words(query);
  for (const { id, tokens } of gameNames()) {
    if (list.length <= tokens.length) continue;
    const same = (part) => part.every((word, i) => word === tokens[i]);
    if (same(list.slice(0, tokens.length))) return { game: id, rest: list.slice(tokens.length).join(" ") };
    if (same(list.slice(-tokens.length))) return { game: id, rest: list.slice(0, -tokens.length).join(" ") };
  }
  return null;
}

function rankAll(query, game) {
  const wanted = form(query);
  if (wanted.text.length < 2) return [];
  const pool = game ? CATALOG.filter((boss) => boss.game === game) : CATALOG;
  const ranked = pool.flatMap((boss) => {
    const rank = Math.min(...boss.forms.map((target, i) => {
      const value = rankOf(target, wanted);
      return i && value === RANK.exact ? RANK.alias : value;
    }));
    return rank < RANK.none ? [{ boss, rank }] : [];
  });
  if (ranked.length) return ranked;
  return pool.filter((boss) => boss.forms.some((target) => isTypo(target, wanted))).map((boss) => ({ boss, rank: RANK.typo }));
}

function find(query, { game, prefer = [] }) {
  let ranked = rankAll(query, game);
  if (!ranked.length || ranked.every(({ rank }) => rank === RANK.typo)) {
    const split = splitGame(query);
    // Seçili oyun varken başka bir oyunun adı yazılsa da arama seçili oyunda kalır.
    if (split && (!game || split.game === game)) {
      const inside = rankAll(split.rest, split.game);
      if (inside.length) ranked = inside;
    }
  }
  const known = (boss) => {
    const index = prefer.indexOf(boss.game);
    return index < 0 ? prefer.length : index;
  };
  return ranked.sort((a, b) => a.rank - b.rank || known(a.boss) - known(b.boss) || a.boss.minor - b.boss.minor
    || a.boss.name.length - b.boss.name.length);
}

const plain = ({ boss }) => ({ name: boss.name, game: boss.game });

/**
 * Yazılana uyan bosslar, en iyi eşleşme başta. Sözcük sırası, eksik "the", takma ad ve küçük yazım
 * yanlışları tanınır. `game` verilirse yalnız o oyunda arar; `prefer` oyuncunun oyunlarını öne alır.
 */
export function searchBosses(query, { game, prefer, limit = 8 } = {}) {
  return find(query, { game, prefer }).slice(0, limit).map(plain);
}

const only = (list) => (list.length === 1 ? list[0] : null);

/**
 * Yazılanı tek bir bossa bağlar. Birden çok boss uyuyorsa önce tam yazılmış ada, sonra oyuncunun oyunlarına,
 * sonra ana bosslara bakar; hâlâ belirsizse tahmin etmez, null döner.
 */
export function resolveBoss(query, game, { prefer = [] } = {}) {
  const ranked = find(query, { game, prefer });
  const tier = (from, to) => ranked.filter(({ rank }) => rank >= from && rank <= to);
  const full = tier(RANK.exact, RANK.alias);
  // Aynı oyunda tam ad takma addan önce gelir; başka oyundaki takma ad ise belirsizliktir.
  const named = full.filter(({ boss, rank }) => rank === RANK.exact || !full.some((other) => other.boss.game === boss.game && other.rank === RANK.exact));
  // "Manus" yeter; ama "Isshin" yetmez, çünkü aynı oyunda "Isshin Ashina" da var.
  const heads = tier(RANK.head, RANK.head).filter(({ boss }) => !ranked.some((other) => other.boss !== boss
    && other.boss.game === boss.game && !other.boss.minor && other.rank <= RANK.word));
  // Kısa bir ad yalnız sesi benzediği için başka bir bossa bağlanmaz ("boss" yazınca "Umi-Bozu" çıkmaz).
  const guess = words(query).join("").length > 4 ? RANK.typo : RANK.words;
  const pool = [named, heads, tier(RANK.head, Math.min(guess, RANK.sound)), tier(RANK.inside, guess)].find((list) => list.length) ?? [];
  const mine = pool.filter(({ boss }) => prefer.includes(boss.game));
  const narrowed = mine.length ? mine : pool;
  const match = only(narrowed) ?? only(narrowed.filter(({ boss }) => !boss.minor));
  return match && plain(match);
}

/** Seçili oyun yokken yazılana göre oyun önerir; eşleşmeler farklı oyunlardaysa önermez. */
export function suggestGame(query, { prefer = [] } = {}) {
  const match = resolveBoss(query, undefined, { prefer });
  if (match) return match.game;
  const ranked = find(query, { prefer });
  const games = new Set(ranked.map(({ boss }) => boss.game));
  const mine = prefer.filter((id) => games.has(id));
  return only([...games]) ?? only(mine);
}

/** Adı birebir yazılmış bilinen boss; eski kayıtlar taşınırken kullanılır. */
export const exactBoss = (game, name) => CATALOG.find((boss) => boss.game === game && fold(boss.name) === fold(name)) ?? null;

export const isCatalogBoss = (game, name) => bossesOf(game).some((known) => slug(known) === slug(name));

const kinds = new Map(Object.entries(BOSSES).flatMap(([game, names]) => {
  const { main, side = [], dlc = [] } = KINDS[game] ?? {};
  return names.map((name) => [bossId(game, name), dlc.includes(name) ? "dlc" : side.includes(name) || (main && !main.includes(name)) ? "side" : "main"]);
}));

/** Bossun türü: "main", "side" ya da "dlc". Bilinen oyunda listede olmayan boss yan sayılır, ana yüzdeyi değiştirmez. */
export const kindOf = ({ id, game }) => kinds.get(id) ?? (bossesOf(game).length ? "side" : "main");
