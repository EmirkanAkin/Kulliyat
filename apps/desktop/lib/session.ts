/** Bu kadar saniye klavye, fare ve oyun koluna dokunulmazsa savaş süresi durur. */
export const IDLE_LIMIT = 10 * 60
// Bilgisayar uykudan döndüğünde aradaki saatler savaş süresi sayılmaz.
const MAX_GAP_MS = 150_000

/** `from` ile `now` arasının savaş sayılan kısmı (saniye). Sınır, son dokunuştan sonra işler. */
export function activeSeconds(from: number, now: number, lastInput: number) {
  if (now - from > MAX_GAP_MS) return 0
  return Math.max(0, Math.floor((Math.min(now, lastInput + IDLE_LIMIT * 1000) - from) / 1000))
}

type Counts = { seconds: number; deaths: number }

/** Boss hâlâ aynı turda mı? Silinen bossun kaydı yoktur; yeni turda sayılar sıfırdan başlar. */
export const sameRun = (before: Counts, now: Counts | undefined) =>
  now !== undefined && now.seconds >= before.seconds && !(before.deaths > 0 && now.deaths === 0)
