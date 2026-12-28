import { formatDate } from "./language.js";

const SHOWN = 100;
const TEXT = { died: "Öldün", slain: "Kestin", restored: "Kesilmedi yaptın" };

/** Bossun geçmişi, en yeni başta. `text` çevrilecek metindir; `older`: gösterilmeyen eski kayıt sayısı. */
export function readHistory({ history }) {
  const events = history.slice(-SHOWN).reverse().map(({ kind, at, label }) => {
    const known = kind in TEXT ? kind : "died";
    return { kind: known, text: TEXT[known], when: label ?? (at ? formatDate(at, "moment") : "") };
  });
  return { events, older: history.length - events.length };
}
