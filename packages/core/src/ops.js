// Boss üzerindeki her değişiklik küçük bir işlemdir: { type, boss: { id, name, game, gameTitle }, at }
// İnternet yokken işlemler telefonda sırada bekler. Uygulama gönderimin tam ortasında kapanmış olabilir;
// bu yüzden aynı işlem iki kez uygulanırsa ikincisi hiçbir şeyi değiştirmez.
// Oyun listesi ve seçim de aynı sıraya girer: game-add { game }, game-remove { id }, select { id }, track { boss }. Not: note { boss, note }.
// Sayıyı elle yazma: count { boss, by, gone }. `by` eklenecek fark, `gone` sayı küçülünce geçmişten çıkacak ölümlerdir.
// Yeni tur: run { id: oyun, at }. O ana kadarki kayıtlar `past` listesine geçer, oyun baştan başlar.
import { isCatalogBoss } from "./catalog.js";
import { cleanLook, moment } from "./clean.js";
import { gameInfo } from "./games.js";

const EVENTS = { death: "died", slay: "slain", restore: "restored" };
const NEW_BOSS = { deaths: 0, slain: false, slainAt: null, seconds: 0, added: false, note: "", history: [] };

const has = (boss, kind, at) => boss.history.some((event) => event.kind === kind && event.at === at);

/** Geri alınacak ölüm. Çok eski kayıtlarda ölümün zamanı yazılı değildir (`at` yok). */
export const diedEvent = (boss, at) => boss.history.findLast((event) => event.kind === "died" && (event.at ?? null) === at);

const LASTING = ["add", "remove", "game-add", "game-remove", "run"];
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
    case "count": return { ...boss, deaths: Math.max(0, boss.deaths + op.by), history: boss.history.filter((item) => !op.gone.some(({ kind, at }) => item.kind === kind && item.at === at)) };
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

const isPlayed = (boss) => boss.deaths > 0 || boss.slain || boss.seconds > 0;

/**
 * Yeni tura girerken eski tura geçecek kayıtlar. Turdan sonra savaşılan boss sayılmaz; işlem ikinci kez uygulanınca yeni
 * turun ölümleri eskiye karışmaz.
 */
export const endingRun = (bosses, { id, at }) => bosses.filter((boss) => boss.game === id && isPlayed(boss) && !(boss.history.at(-1)?.at > at));

/** Bossun yeni turdaki hâli: notu ve kullanıcının eklediği boss kalır, gerisi `null` döner ve listeye sıfırdan gelir. */
export const freshBoss = (boss) =>
  boss.note || keepsPlace(boss) ? { ...boss, deaths: 0, slain: false, slainAt: null, seconds: 0, added: keepsPlace(boss), history: [] } : null;

/** İşlemi listeye uygular; zaten uygulanmışsa aynı listeyi döndürür. */
export function applyOp(bosses, op) {
  const index = bosses.findIndex((boss) => boss.id === op.boss.id);
  if (op.type === "remove") return index < 0 ? bosses : bosses.filter((boss) => boss.id !== op.boss.id);
  if (index < 0) return op.type === "undo" || op.type === "time" || op.by < 0 ? bosses : [...bosses, change({ ...NEW_BOSS, ...op.boss, createdAt: op.at }, op)];
  const next = change(bosses[index], op);
  return next === bosses[index] ? bosses : bosses.map((boss, i) => (i === index ? next : boss));
}

/** Oyunun ekranda kullanılan hâli; bilinen oyunun adı kayıttan değil listeden gelir. */
export const readGame = (id, game) => ({
  id, title: gameInfo(id, typeof game?.title === "string" ? game.title : null).title, ...cleanLook(game), addedAt: moment(game?.addedAt, 0),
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
      if (!gone.length && ![...world.games.map((game) => game.id), ...world.past.map((boss) => boss.game)].includes(op.id)) return world;
      return {
        ...world,
        games: world.games.filter((game) => game.id !== op.id),
        bosses: world.bosses.filter((boss) => boss.game !== op.id),
        past: world.past.filter((boss) => boss.game !== op.id),
        activeGame: world.activeGame === op.id ? null : world.activeGame,
        tracked: gone.some((boss) => boss.id === world.tracked) ? null : world.tracked,
      };
    }
    case "run": {
      const ending = new Set(endingRun(world.bosses, op));
      if (!ending.size) return world;
      const kept = world.past.filter((old) => old.endedAt !== op.at || ![...ending].some((boss) => boss.id === old.id));
      return {
        ...world,
        bosses: world.bosses.map((boss) => (ending.has(boss) ? freshBoss(boss) : boss)).filter(Boolean),
        past: [...kept, ...[...ending].map((boss) => ({ ...boss, endedAt: op.at }))],
        tracked: [...ending].some((boss) => boss.id === world.tracked) ? null : world.tracked,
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
