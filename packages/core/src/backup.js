import { bossId } from "./catalog.js";
import { gameId, isKnownGame } from "./games.js";

const KINDS = ["died", "slain", "restored"];
const MAX_HISTORY = 3000;
export const NOTE_LIMIT = 1000;

const text = (value, limit) => (typeof value === "string" && value.trim() ? value.trim().slice(0, limit) : null);
const whole = (value, limit = Number.MAX_SAFE_INTEGER) => (Number.isFinite(value) ? Math.min(limit, Math.max(0, Math.floor(value))) : 0);
const color = (value) => (/^#[0-9a-f]{6}$/i.test(value ?? "") ? value : null);
const image = (value) => (/^https:\/\/\S+$/.test(value ?? "") ? value.slice(0, 500) : null);

/** Oyunun kaydedilecek görünümü; tanınmayan değerler boş bırakılır. */
export const cleanLook = (look) => ({ cover: image(look?.cover), hero: image(look?.hero), accent: color(look?.accent), ground: color(look?.ground) });

/** Listenin dosyaya yazılacak hâli. */
export const makeBackup = ({ games, bosses }, now) => ({ app: "kulliyat", version: 1, savedAt: now, games, bosses });

/** Yedek dosyasını okur. Dosya elle değiştirilmiş olabilir; her alan kuralların kabul edeceği biçime getirilir. */
export function readBackup(content) {
  let data;
  try {
    data = JSON.parse(content);
  } catch {
    data = null;
  }
  if (data?.app !== "kulliyat" || !Array.isArray(data.bosses) || !Array.isArray(data.games)) throw new Error("Bu dosya bir Külliyat yedeği değil.");
  if (data.version !== 1) throw new Error("Bu yedek daha yeni bir sürümden. Önce uygulamayı güncelle.");

  const bosses = new Map();
  for (const saved of data.bosses) {
    const name = text(saved?.name, 120);
    if (!name || !text(saved.game, 100)) continue;
    const game = gameId(saved.game);
    const id = bossId(game, name);
    bosses.set(id, {
      id, name, game,
      gameTitle: isKnownGame(game) ? null : text(saved.gameTitle, 80) ?? "Diğer",
      deaths: whole(saved.deaths, 1_000_000), seconds: whole(saved.seconds),
      slain: saved.slain === true, slainAt: saved.slain === true && Number.isFinite(saved.slainAt) ? saved.slainAt : null,
      added: saved.added === true, note: text(saved.note, NOTE_LIMIT) ?? "",
      history: (Array.isArray(saved.history) ? saved.history : [])
        .filter((event) => KINDS.includes(event?.kind)).slice(-MAX_HISTORY)
        .map(({ kind, at, label }) => ({ kind, ...(Number.isFinite(at) ? { at } : { label: String(label ?? "").slice(0, 60) }) })),
      createdAt: Number.isFinite(saved.createdAt) ? saved.createdAt : 0,
    });
  }
  const games = new Map();
  for (const saved of data.games) {
    const title = text(saved?.title, 80);
    if (!title) continue;
    const id = gameId(title);
    games.set(id, { id, title: isKnownGame(id) ? null : title, ...cleanLook(saved), addedAt: Number.isFinite(saved.addedAt) ? saved.addedAt : 0 });
  }
  return { savedAt: Number.isFinite(data.savedAt) ? data.savedAt : null, games: [...games.values()], bosses: [...bosses.values()] };
}
