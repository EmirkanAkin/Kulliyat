// Boss üzerindeki her değişiklik küçük bir işlemdir: { type, boss: { id, name, game, gameTitle }, at }
// İnternet yokken işlemler telefonda sırada bekler. Uygulama gönderimin tam ortasında kapanmış olabilir;
// bu yüzden aynı işlem iki kez uygulanırsa ikincisi hiçbir şeyi değiştirmez.
// Oyun listesi ve seçim de aynı sıraya girer: game-add { game }, game-remove { id }, select { id }, track { boss }. Not: note { boss, note }.
import { isCatalogBoss } from "./catalog.js";
import { gameInfo } from "./games.js";

const EVENTS = { death: "died", slay: "slain", restore: "restored" };
const NEW_BOSS = { deaths: 0, slain: false, slainAt: null, seconds: 0, added: false, note: "", history: [] };

const has = (boss, kind, at) => boss.history.some((event) => event.kind === kind && event.at === at);

/** Geri alınacak ölüm. Çok eski kayıtlarda ölümün zamanı yazılı değildir (`at` yok). */
export const diedEvent = (boss, at) => boss.history.findLast((event) => event.kind === "died" && (event.at ?? null) === at);

const LASTING = ["add", "remove", "game-add", "game-remove"];
const CHOICES = ["select", "track", "note"];

/**
 * Olayı geçmişe yazılmayan işlemin uygulanıp uygulanmadığı sonradan anlaşılamaz. Seçimler de öyledir: gönderilmiş eski
 * bir seçim ya da not, o arada başka cihazda yapılanın yerine geçmesin.
 */
export const isTraceable = (op) => LASTING.includes(op.type) || (!CHOICES.includes(op.type) && Number.isFinite(op.at) && !op.silent);

function change(boss, op) {
  const event = EVENTS[op.type] && !op.silent ? [{ kind: EVENTS[op.type], at: op.at }] : [];
  if (event.length && has(boss, event[0].kind, op.at)) return boss;
  const history = [...boss.history, ...event];
  switch (op.type) {
    case "add": return boss.added ? boss : { ...boss, added: true };
    case "death": return { ...boss, deaths: boss.deaths + 1, history };
    case "slay": return { ...boss, slain: true, slainAt: op.at, history };
    case "restore": return { ...boss, slain: false, slainAt: null, added: keepsPlace(boss), history };
    case "note": return (boss.note ?? "") === op.note ? boss : { ...boss, note: op.note };
    // Süre toplanarak değil ulaşacağı değerle verilir ki ikinci kez uygulanınca artmasın.
    case "time": return boss.seconds >= op.until ? boss : { ...boss, seconds: op.until };
    case "undo": {
      const last = diedEvent(boss, op.at);
      if (!boss.deaths || (isTraceable(op) && !last)) return boss;
      return { ...boss, deaths: boss.deaths - 1, history: boss.history.filter((item) => item !== last) };
    }
    default: return boss;
  }
}

/** Tiki kaldırılan bilinen boss, ölüm yoksa sırada bekleyenlere döner; kullanıcının kendi eklediği yerinde kalır. */
export const keepsPlace = (boss) => !isCatalogBoss(boss.game, boss.name);

/** İşlemi listeye uygular; zaten uygulanmışsa aynı listeyi döndürür. */
export function applyOp(bosses, op) {
  const index = bosses.findIndex((boss) => boss.id === op.boss.id);
  if (op.type === "remove") return index < 0 ? bosses : bosses.filter((boss) => boss.id !== op.boss.id);
  if (index < 0) return op.type === "undo" || op.type === "time" ? bosses : [...bosses, change({ ...NEW_BOSS, ...op.boss, createdAt: op.at }, op)];
  const next = change(bosses[index], op);
  return next === bosses[index] ? bosses : bosses.map((boss, i) => (i === index ? next : boss));
}

/** Oyunun ekranda kullanılan hâli; bilinen oyunun adı kayıttan değil listeden gelir. */
export const readGame = (id, game) => ({
  id, title: gameInfo(id, game.title).title, cover: game.cover ?? null, hero: game.hero ?? null,
  accent: game.accent ?? null, ground: game.ground ?? null, addedAt: game.addedAt ?? 0,
});

/** İşlemi bütün listeye uygular: bosslar, oyunlar, açık oyun ve takip edilen boss. Değişiklik yoksa aynı nesneyi döndürür. */
export function applyWorldOp(world, op) {
  switch (op.type) {
    case "game-add": {
      const { id, ...game } = op.game;
      return world.games.some((item) => item.id === id) ? world : { ...world, games: [...world.games, readGame(id, game)] };
    }
    case "game-remove": {
      const gone = world.bosses.filter((boss) => boss.game === op.id);
      if (!gone.length && !world.games.some((game) => game.id === op.id)) return world;
      return {
        ...world,
        games: world.games.filter((game) => game.id !== op.id),
        bosses: world.bosses.filter((boss) => boss.game !== op.id),
        activeGame: world.activeGame === op.id ? null : world.activeGame,
        tracked: gone.some((boss) => boss.id === world.tracked) ? null : world.tracked,
      };
    }
    case "select": return world.activeGame === op.id ? world : { ...world, activeGame: op.id };
    case "track": {
      const id = op.boss?.id ?? null;
      const missing = op.boss && !world.bosses.some((boss) => boss.id === id);
      if (world.tracked === id && !missing) return world;
      return { ...world, tracked: id, bosses: missing ? [...world.bosses, { ...NEW_BOSS, ...op.boss, createdAt: op.at }] : world.bosses };
    }
    default: {
      const bosses = applyOp(world.bosses, op);
      return bosses === world.bosses ? world : { ...world, bosses };
    }
  }
}
