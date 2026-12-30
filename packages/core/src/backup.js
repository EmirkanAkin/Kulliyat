import { bossId } from "./catalog.js";
import { cleanHistory, cleanLook, isMoment, moment, whole } from "./clean.js";
import { gameId, isKnownGame } from "./games.js";
import { t } from "./language.js";

const MAX_HISTORY = 3000;
export const NOTE_LIMIT = 1000;

const text = (value, limit) => (typeof value === "string" && value.trim() ? value.trim().slice(0, limit) : null);

/**
 * Listenin dosyaya yazılacak hâli. Eski sürümler biten turları tanımaz: tur varsa sürüm 2 olur ki dosya onlarda sessizce
 * eksik yüklenmesin.
 */
export const makeBackup = ({ games, bosses, past }, now) => ({
  app: "kulliyat", version: past.length ? 2 : 1, savedAt: now, games, bosses, ...(past.length > 0 && { past }),
});

/** Yedek dosyasını okur. Dosya elle değiştirilmiş olabilir; her alan kuralların kabul edeceği biçime getirilir. */
export function readBackup(content) {
  let data;
  try {
    data = JSON.parse(content);
  } catch {
    data = null;
  }
  if (data?.app !== "kulliyat" || !Array.isArray(data.bosses) || !Array.isArray(data.games)) throw new Error(t("Bu dosya bir Külliyat yedeği değil."));
  if (![1, 2].includes(data.version)) throw new Error(t("Bu yedek daha yeni bir sürümden. Önce uygulamayı güncelle."));

  const readRecord = (saved) => {
    const name = text(saved?.name, 120);
    if (!name || !text(saved.game, 100)) return null;
    const game = gameId(saved.game);
    const id = bossId(game, name);
    return {
      id, name, game,
      gameTitle: isKnownGame(game) ? null : text(saved.gameTitle, 80) ?? "Diğer",
      deaths: whole(saved.deaths, 1_000_000), seconds: whole(saved.seconds),
      slain: saved.slain === true, slainAt: saved.slain === true ? moment(saved.slainAt) : null,
      added: saved.added === true, note: text(saved.note, NOTE_LIMIT) ?? "",
      history: cleanHistory(saved.history).slice(-MAX_HISTORY)
        .map(({ kind, at, label }) => ({ kind, ...(Number.isFinite(at) ? { at } : { label: String(label ?? "").slice(0, 60) }) })),
      createdAt: moment(saved.createdAt, 0),
    };
  };
  const bosses = new Map(data.bosses.map(readRecord).filter(Boolean).map((boss) => [boss.id, boss]));
  const past = (Array.isArray(data.past) ? data.past : []).filter((saved) => Number.isInteger(saved?.endedAt) && saved.endedAt > 0 && isMoment(saved.endedAt))
    .map((saved) => ({ ...readRecord(saved), endedAt: saved.endedAt })).filter((boss) => boss.id);
  const games = new Map();
  for (const saved of data.games) {
    const title = text(saved?.title, 80);
    if (!title) continue;
    const id = gameId(title);
    games.set(id, { id, title: isKnownGame(id) ? null : title, ...cleanLook(saved), addedAt: moment(saved.addedAt, 0) });
  }
  return { savedAt: moment(data.savedAt), games: [...games.values()], bosses: [...bosses.values()], past };
}
