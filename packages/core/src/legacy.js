import { bossId, searchBosses } from "./catalog.js";
import { gameId, isKnownGame } from "./games.js";
import { fold } from "./text.js";

const count = (value) => (Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : 0);

const event = (item) => ({
  kind: item?.kind === "slain" ? "slain" : "died",
  // Eski kayıtlarda yalnız saat yazıyordu; tarihi bilinmediği için etiketiyle taşınır.
  ...(Number.isFinite(item?.at) ? { at: item.at } : { label: String(item?.label ?? "").slice(0, 60) }),
});

/**
 * v1 belgesini (tek dizide bütün bosslar) v2'ye çevirir. Üç uygulama aynı bossu farklı yazımlarla
 * eklemiş olabilir; bunlar tek kayıtta birleşir ve ölümleri toplanır.
 */
export function convertLegacy(data, now) {
  const bosses = new Map();
  let tracked = null;
  (Array.isArray(data.bosslar) ? data.bosslar : []).forEach((old, index) => {
    const typed = String(old?.isim ?? "").trim().slice(0, 120);
    if (!typed) return;
    const game = gameId(old.oyun);
    const known = searchBosses(typed, { game, limit: Infinity }).find((boss) => fold(boss.name) === fold(typed));
    const name = known?.name ?? typed;
    const id = bossId(game, name);
    const next = {
      id, name, game,
      gameTitle: isKnownGame(game) ? null : String(old.oyun ?? "Diğer").slice(0, 80),
      deaths: count(old.olumler),
      slain: old.kesildiMi === true,
      slainAt: Number.isFinite(old.kesilmeTarihi) ? old.kesilmeTarihi : null,
      seconds: count(old.gecenSure),
      // Web ve mobil elle eklenen bossa kimlik veriyordu, masaüstü vermiyordu.
      added: old.manuelEklenen === true || Number.isFinite(Number(old.id ?? NaN)),
      history: (Array.isArray(old.kayitlar) ? old.kayitlar : []).slice(-500).map(event),
      createdAt: now + index,
    };
    const previous = bosses.get(id);
    bosses.set(id, previous
      ? {
          ...previous,
          deaths: previous.deaths + next.deaths,
          slain: previous.slain || next.slain,
          slainAt: Math.max(previous.slainAt ?? 0, next.slainAt ?? 0) || null,
          seconds: previous.seconds + next.seconds,
          added: previous.added || next.added,
          history: [...previous.history, ...next.history],
        }
      : next);
    if (old.isTracking === true && !next.slain) tracked = id;
  });

  const games = {};
  (Array.isArray(data.ekliOyunlar) ? data.ekliOyunlar : []).forEach((old, index) => {
    if (!old?.id) return;
    const id = gameId(old.id);
    const cover = typeof old.cover === "string" && /^https:\/\//.test(old.cover) ? old.cover.slice(0, 500) : null;
    games[id] = { title: isKnownGame(id) ? null : String(old.id).slice(0, 80), cover, addedAt: now + index };
  });
  return {
    bosses: [...bosses.values()],
    games,
    activeGame: data.activeGame ? gameId(data.activeGame) : null,
    tracked: bosses.get(tracked)?.slain ? null : tracked,
  };
}
