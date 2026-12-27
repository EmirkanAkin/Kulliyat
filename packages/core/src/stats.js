import { bossesOf, bossId, kindOf } from "./catalog.js";
import { gameInfo, isKnownGame } from "./games.js";
import { t } from "./language.js";

const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0);

/** Aktif listede görünecek boss: üzerinde ölünmüş, takip edilen ya da elle eklenmiş. */
export const isActive = (boss, tracked) => !boss.slain && (boss.deaths > 0 || boss.added || boss.id === tracked);

/**
 * Oyunun boss listesi: oynananlar en çok öldürenden başlar, kesilenler aralarında durur. Henüz denenmeyenler ayrı
 * verilir ki uzun oyunlarda listeyi sıfırlarla doldurmasın. `first`, seçim yapılmadıysa açılacak bosstur.
 */
export function splitBosses(bosses, tracked) {
  const isMet = (boss) => boss.slain || isActive(boss, tracked);
  const met = bosses.filter(isMet).sort((a, b) => b.deaths - a.deaths || (b.createdAt ?? 0) - (a.createdAt ?? 0));
  const waiting = bosses.filter((boss) => !isMet(boss));
  const alive = met.filter((boss) => !boss.slain).sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  return { met, waiting, first: alive[0] ?? waiting[0] ?? met[0] ?? null };
}

/** Kurtarma kodu şimdi hatırlatılsın mı? Boş ya da yeni başlanmış listede rahatsız etmez. */
export const needsRecovery = ({ status, remindRecovery, ownId, worldId, bosses, past }) =>
  status === "ready" && remindRecovery && ownId === worldId && (bosses.length + past.length >= 3 || sum([...bosses, ...past], (boss) => boss.deaths) >= 10);

export function summary(bosses) {
  return {
    total: bosses.length,
    slain: bosses.filter((boss) => boss.slain).length,
    deaths: sum(bosses, (boss) => boss.deaths),
    seconds: sum(bosses, (boss) => boss.seconds),
  };
}

/** Oyuncunun oyunları, en son oynadığı başta: boss adı birkaç oyuna uyuyorsa bunlar öne geçer. */
export function ownGames({ activeGame, tracked, bosses, games }) {
  const last = (boss) => boss.history?.at(-1)?.at ?? boss.createdAt ?? 0;
  return [...new Set([
    bosses.find((boss) => boss.id === tracked)?.game,
    activeGame,
    ...[...bosses].sort((a, b) => last(b) - last(a)).map((boss) => boss.game),
    ...games.map((game) => game.id),
  ].filter(Boolean))];
}

const KIND_ORDER = ["main", "side", "dlc"];

/** Bossları türlerine ayırır; boşta kalan tür dönmez. */
export const byKind = (bosses) => KIND_ORDER.map((kind) => ({ kind, bosses: bosses.filter((boss) => kindOf(boss) === kind) })).filter((group) => group.bosses.length);

/** Boss listesinin toplamları. Yüzde yalnız ana bosslardan çıkar; hikâye bitince 100 olur. */
function tally(bosses) {
  const groups = byKind(bosses).map(({ kind, bosses: list }) => ({ kind, total: list.length, slain: list.filter((boss) => boss.slain).length }));
  const goal = groups[0] ?? { slain: 0, total: 0 };
  return {
    groups, slain: sum(groups, (group) => group.slain), deaths: sum(bosses, (boss) => boss.deaths),
    progress: goal.total ? Math.floor((goal.slain / goal.total) * 100) : 0,
  };
}

/** Tür başlıkları; ekranda `t` ile yazılır. */
export const KIND_TITLES = { main: "Ana bosslar", side: "Yan bosslar", dlc: "Ek paket" };

/** Ana olmayan bossun adının yanındaki kısa not. */
export const kindNote = (boss) => ({ side: t("yan boss"), dlc: t("ek paket") })[kindOf(boss)] ?? "";

/** "3 / 22 kesildi" ya da türleri ayrılmış oyunda "ana 3 / 8, yan 1 / 9, ek paket 0 / 5". */
export function progressText({ groups, slain, bosses }) {
  if (groups.length < 2) return t("{count} kesildi", { count: `${slain} / ${bosses.length}` });
  const names = { main: "ana {count}", side: "yan {count}", dlc: "ek paket {count}" };
  return groups.map((group) => t(names[group.kind], { count: `${group.slain} / ${group.total}` })).join(", ");
}

const EMPTY_BOSS = { deaths: 0, slain: false, slainAt: null, seconds: 0, added: false, note: "", history: [], recorded: false };

/** Bilinen bossların tam listesi, kaydı olanlar kendi kaydıyla. */
function fullList(id, records) {
  const list = bossesOf(id).map((name) => ({ ...EMPTY_BOSS, id: bossId(id, name), name, game: id }));
  const places = new Map(list.map((boss, index) => [boss.id, index]));
  for (const record of records) {
    const entry = { ...record, recorded: true };
    if (places.has(record.id)) list[places.get(record.id)] = entry;
    else list.push(entry);
  }
  return list;
}

/** `Map.groupBy` telefonun JavaScript motorunda yok. */
function groupBy(list, key) {
  const groups = new Map();
  for (const item of list) groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return groups;
}

/**
 * Kütüphane: eklenen oyunlar ve kaydı olan oyunlar; bilinen oyunlarda bütün boss listesiyle. `runs`: biten turlar, eskisi
 * başta. Sayılar şimdiki turundur; `allDeaths` ve `allSlain` bütün turları toplar.
 */
export function buildLibrary(games, bosses, past = []) {
  const [now, before] = [bosses, past].map((list) => groupBy(list, (boss) => boss.game));
  const looks = new Map(games.map((game) => [game.id, game]));
  const titles = new Map([...past, ...bosses].map((boss) => [boss.game, boss.gameTitle]));
  return [...new Set([...looks.keys(), ...now.keys(), ...before.keys()])].map((id) => {
    const look = looks.get(id);
    const list = fullList(id, now.get(id) ?? []);
    const runs = [...groupBy(before.get(id) ?? [], (boss) => boss.endedAt)].sort(([a], [b]) => a - b)
      .map(([endedAt, records], index) => {
        const run = fullList(id, records);
        return { number: index + 1, endedAt, bosses: run, ...tally(run) };
      });
    const totals = tally(list);
    return {
      ...gameInfo(id, look?.title ?? titles.get(id)), custom: !isKnownGame(id),
      cover: look?.cover ?? null, hero: look?.hero ?? null, accent: look?.accent ?? null, ground: look?.ground ?? null,
      bosses: list, ...totals, runs,
      allDeaths: totals.deaths + sum(runs, (run) => run.deaths), allSlain: totals.slain + sum(runs, (run) => run.slain),
    };
  });
}

/** 3725 → "1 sa 2 dk", 65 → "1 dk 5 sn" */
export function formatDuration(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const parts = hours ? [t("{n} sa", { n: hours }), minutes && t("{n} dk", { n: minutes })]
    : minutes ? [t("{n} dk", { n: minutes }), total % 60 && t("{n} sn", { n: total % 60 })] : [t("{n} sn", { n: total })];
  return parts.filter(Boolean).join(" ");
}
