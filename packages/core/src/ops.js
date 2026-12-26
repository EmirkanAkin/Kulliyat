// Boss üzerindeki her değişiklik küçük bir işlemdir: { type, boss: { id, name, game, gameTitle }, at }
// İnternet yokken işlemler telefonda sırada bekler. Uygulama gönderimin tam ortasında kapanmış olabilir;
// bu yüzden aynı işlem iki kez uygulanırsa ikincisi hiçbir şeyi değiştirmez.

const EVENTS = { death: "died", slay: "slain", restore: "restored" };
const NEW_BOSS = { deaths: 0, slain: false, slainAt: null, seconds: 0, added: false, history: [] };

const has = (boss, kind, at) => boss.history.some((event) => event.kind === kind && event.at === at);

/** Geri alınacak ölüm. Çok eski kayıtlarda ölümün zamanı yazılı değildir (`at` yok). */
export const diedEvent = (boss, at) => boss.history.findLast((event) => event.kind === "died" && (event.at ?? null) === at);

/** Olayı geçmişe yazılmayan işlemin uygulanıp uygulanmadığı sonradan anlaşılamaz. */
export const isTraceable = (op) => op.type === "add" || op.type === "remove" || (Number.isFinite(op.at) && !op.silent);

function change(boss, op) {
  const event = EVENTS[op.type] && !op.silent ? [{ kind: EVENTS[op.type], at: op.at }] : [];
  if (event.length && has(boss, event[0].kind, op.at)) return boss;
  const history = [...boss.history, ...event];
  switch (op.type) {
    case "add": return boss.added ? boss : { ...boss, added: true };
    case "death": return { ...boss, deaths: boss.deaths + 1, history };
    case "slay": return { ...boss, slain: true, slainAt: op.at, history };
    case "restore": return { ...boss, slain: false, slainAt: null, added: true, history };
    case "undo": {
      const last = diedEvent(boss, op.at);
      if (!boss.deaths || (isTraceable(op) && !last)) return boss;
      return { ...boss, deaths: boss.deaths - 1, history: boss.history.filter((item) => item !== last) };
    }
    default: return boss;
  }
}

/** İşlemi listeye uygular; zaten uygulanmışsa aynı listeyi döndürür. */
export function applyOp(bosses, op) {
  const index = bosses.findIndex((boss) => boss.id === op.boss.id);
  if (op.type === "remove") return index < 0 ? bosses : bosses.filter((boss) => boss.id !== op.boss.id);
  if (index < 0) return op.type === "undo" ? bosses : [...bosses, change({ ...NEW_BOSS, ...op.boss, createdAt: op.at }, op)];
  const next = change(bosses[index], op);
  return next === bosses[index] ? bosses : bosses.map((boss, i) => (i === index ? next : boss));
}
