import { formatDate, getLanguage } from "./language.js";

/** Bu kadar ara verilirse yeni oturum sayılır. */
const GAP_MS = 3 * 3_600_000;

/**
 * Son oturum: aralarında üç saatten uzun boşluk olmayan son ölümler ve kesmeler. Ayrı bir kayıt tutulmaz, bossların
 * geçmişinden çıkar. Kesildikten sonra tiki kaldırılan boss kesilmiş sayılmaz. Hiç olay yoksa `null` döner.
 */
export function lastSession(bosses) {
  const events = bosses
    .flatMap((boss) => boss.history.filter(({ kind, at }) => Number.isFinite(at) && (kind === "died" || (kind === "slain" && boss.slain && boss.slainAt === at))).map((event) => ({ ...event, boss })))
    .sort((a, b) => a.at - b.at);
  if (!events.length) return null;
  let first = events.length - 1;
  while (first > 0 && events[first].at - events[first - 1].at <= GAP_MS) first--;
  const fought = new Map();
  for (const { boss, kind } of events.slice(first)) {
    const entry = fought.get(boss.id) ?? { id: boss.id, name: boss.name, game: boss.game, deaths: 0, slain: false };
    if (kind === "died") entry.deaths++;
    else entry.slain = true;
    fought.set(boss.id, entry);
  }
  const list = [...fought.values()].sort((a, b) => b.deaths - a.deaths);
  return {
    start: events[first].at, end: events.at(-1).at,
    deaths: list.reduce((total, boss) => total + boss.deaths, 0),
    slain: list.filter((boss) => boss.slain).length,
    bosses: list,
  };
}

const CLOCK = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" });

/** "27 Aralık, 19.40 - 22.15" */
export function sessionTime({ start, end }) {
  const [from, to] = [start, end].map((at) => CLOCK.format(at).replace(":", getLanguage() === "tr" ? "." : ":"));
  return `${formatDate(start)}, ${from === to ? from : `${from} - ${to}`}`;
}
