import type { Boss } from "@kulliyat/core"

/** Bu bilgisayarda panelden yapılan işlem. `at`: bossun geçmişindeki olayın anı; geçmiş dolduysa `null`. */
export type Done = { type: "death" | "slay"; id: string; at: number | null }

const LIMIT = 100

/** Yapılan işlemi yığına koyar. `bosses`: işlemden sonraki liste. */
export function remember(stack: Done[], type: Done["type"], id: string, bosses: Boss[]): Done[] {
  const event = bosses.find((boss) => boss.id === id)?.history.at(-1)
  const at = event?.kind === (type === "death" ? "died" : "slain") ? (event.at ?? null) : null
  return [...stack, { type, id, at }].slice(-LIMIT)
}

/**
 * Geri alınacak son işlem ve ondan öncekiler. Başka yoldan geri alınmış ya da silinmiş kayıtlar atlanır.
 * Yalnız bu bilgisayarda yapılanlara bakılır: birlikte oynarken yoldaşın ölümü geri alınmaz.
 */
export function lastDone(stack: Done[], bosses: Boss[]): { done: Done; boss: Boss; rest: Done[] } | null {
  for (let i = stack.length - 1; i >= 0; i--) {
    const done = stack[i]
    const boss = bosses.find((item) => item.id === done.id)
    if (!boss) continue
    const holds = done.type === "slay"
      ? boss.slain && (done.at === null || boss.slainAt === done.at)
      : boss.deaths > 0 && (done.at === null || boss.history.some((event) => event.kind === "died" && event.at === done.at))
    if (holds) return { done, boss, rest: stack.slice(0, i) }
  }
  return null
}
