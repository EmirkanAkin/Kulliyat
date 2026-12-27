import { bossesOf, bossId } from "./catalog.js";
import { gameInfo, isKnownGame } from "./games.js";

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
export const needsRecovery = ({ status, remindRecovery, ownId, worldId, bosses }) =>
  status === "ready" && remindRecovery && ownId === worldId && (bosses.length >= 3 || sum(bosses, (boss) => boss.deaths) >= 10);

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

/** Kütüphane: eklenen oyunlar ve kaydı olan oyunlar; bilinen oyunlarda bütün boss listesiyle. */
export function buildLibrary(games, bosses) {
  const library = new Map();
  const open = (id, title, look = {}) => {
    if (!library.has(id)) {
      const names = bossesOf(id).map((name) => ({
        id: bossId(id, name), name, game: id, deaths: 0, slain: false, slainAt: null, seconds: 0, added: false, note: "", history: [], recorded: false,
      }));
      library.set(id, { ...gameInfo(id, title), custom: !isKnownGame(id), cover: look.cover ?? null, hero: look.hero ?? null, accent: look.accent ?? null, ground: look.ground ?? null, bosses: names });
    }
    return library.get(id);
  };
  for (const game of games) open(game.id, game.title, game);
  for (const boss of bosses) {
    const list = open(boss.game, boss.gameTitle).bosses;
    const index = list.findIndex((known) => known.id === boss.id);
    const entry = { ...boss, recorded: true };
    if (index < 0) list.push(entry);
    else list[index] = entry;
  }
  return [...library.values()].map((game) => {
    const slain = game.bosses.filter((boss) => boss.slain).length;
    return { ...game, slain, deaths: sum(game.bosses, (boss) => boss.deaths), progress: game.bosses.length ? Math.round((slain / game.bosses.length) * 100) : 0 };
  });
}

/** 3725 → "1 sa 2 dk", 65 → "1 dk 5 sn" */
export function formatDuration(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours) return minutes ? `${hours} sa ${minutes} dk` : `${hours} sa`;
  if (minutes) return total % 60 ? `${minutes} dk ${total % 60} sn` : `${minutes} dk`;
  return `${total} sn`;
}
