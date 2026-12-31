import { formatDate, formatTime } from "./language.js";

const TEXT = { died: "Öldün", slain: "Kestin", restored: "Kesilmedi yaptın" };

const known = (kind) => (kind in TEXT ? kind : "died");

const dayOf = (at) => (at ? new Date(at).setHours(0, 0, 0, 0) : 0);

/**
 * Bütün geçmiş günlere bölünür, en yeni gün başta. Anı bilinmeyen eski kayıtlar en sonda, `at` 0 olan tek günde toplanır.
 * `text` çevrilecek metindir; `range`: günün ilk ve son saati.
 */
export function historyDays({ history }) {
  const days = new Map();
  for (const { kind, at, label } of [...history].reverse()) {
    const key = dayOf(at);
    const day = days.get(key) ?? { at: key, title: key ? formatDate(at, "date") : "", deaths: 0, events: [] };
    if (known(kind) === "died") day.deaths++;
    day.events.push({ kind: known(kind), text: TEXT[known(kind)], time: at ? formatTime(at) : label ?? "" });
    days.set(key, day);
  }
  return [...days.values()].sort((a, b) => b.at - a.at).map((day) => {
    const [last, first] = [day.events[0].time, day.events.at(-1).time];
    return { ...day, range: day.at && first !== last ? `${first} - ${last}` : first };
  });
}
