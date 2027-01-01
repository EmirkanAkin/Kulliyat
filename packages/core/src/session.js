import { formatDate, formatTime } from "./language.js";
import { isRoad } from "./road.js";

/** Bu kadar ara verilirse yeni oturum sayılır. */
const GAP_MS = 3 * 3_600_000;

/**
 * Oturumlar, en yenisi başta: aralarında üç saatten uzun boşluk olmayan ölümler ve kesmeler. Ayrı bir kayıt tutulmaz,
 * bossların geçmişinden çıkar. Kesildikten sonra tiki kaldırılan boss kesilmiş sayılmaz.
 */
export function sessions(bosses) {
  const events = bosses
    .flatMap((boss) => boss.history.filter(({ kind, at }) => Number.isFinite(at) && (kind === "died" || (kind === "slain" && boss.slain && boss.slainAt === at))).map((event) => ({ ...event, boss })))
    .sort((a, b) => a.at - b.at);
  const parts = [];
  for (const event of events) {
    if (parts.length && event.at - parts.at(-1).at(-1).at <= GAP_MS) parts.at(-1).push(event);
    else parts.push([event]);
  }
  return parts.reverse().map(summarize);
}

function summarize(events) {
  const fought = new Map();
  for (const { boss, kind } of events) {
    const entry = fought.get(boss.id) ?? { id: boss.id, name: boss.name, game: boss.game, deaths: 0, slain: false };
    if (kind === "died") entry.deaths++;
    else entry.slain = true;
    fought.set(boss.id, entry);
  }
  const list = [...fought.values()].sort((a, b) => b.deaths - a.deaths);
  return {
    start: events[0].at, end: events.at(-1).at,
    deaths: list.reduce((total, boss) => total + boss.deaths, 0),
    slain: list.filter((boss) => boss.slain).length,
    bosses: list,
  };
}

export const lastSession = (bosses) => sessions(bosses)[0] ?? null;

/** Oturumu tek satırda anlatan boss ve ondan başka kaç boss olduğu. "Yolda" yalnız tek başınaysa yazılır. */
export function sessionLead({ bosses }) {
  const fought = bosses.filter((boss) => !isRoad(boss));
  return { boss: fought[0] ?? bosses[0], others: Math.max(0, fought.length - 1) };
}

/** "27 Aralık, 19.40 - 22.15" */
export function sessionTime({ start, end }) {
  const [from, to] = [start, end].map(formatTime);
  return `${formatDate(start)}, ${from === to ? from : `${from} - ${to}`}`;
}
