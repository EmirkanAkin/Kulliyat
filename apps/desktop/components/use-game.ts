import { useState } from "react"
import { isActive, type Boss, type BossRef, type LibraryBoss, type LibraryGame } from "@kulliyat/core"
import type { useTracker } from "@/lib/hooks"

type State = ReturnType<typeof useTracker>

export const refOf = (boss: BossRef, game: LibraryGame): BossRef => ({ id: boss.id, name: boss.name, game: boss.game, gameTitle: game.custom ? game.title : null })

/** Önce savaşılanlar (en yenisi başta), sonra bekleyenler, en sonda kesilenler. */
export function sortBosses(bosses: LibraryBoss[], tracked: string | null) {
  const rank = (boss: Boss) => (boss.slain ? 2 : isActive(boss, tracked) ? 0 : 1)
  return [...bosses].sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? (b.createdAt ?? 0) - (a.createdAt ?? 0) : rank(a) === 2 ? (b.slainAt ?? 0) - (a.slainAt ?? 0) : 0))
}

/**
 * Ekrandaki oyun ve boss. Kullanıcı burada seçer; oyun üstü panelde ya da başka cihazda takip edilen boss değişirse
 * ekran onu izler.
 */
export function useSelection(state: State) {
  const { library, tracked, activeGame, bosses } = state
  const [choice, setChoice] = useState<{ game: string | null; boss: string | null; tracked: string | null }>({ game: null, boss: null, tracked: null })
  const current = choice.tracked === tracked ? choice : { game: null, boss: null }

  const trackedGame = bosses.find((boss) => boss.id === tracked)?.game
  const game = [current.game, trackedGame, choice.game, activeGame].map((id) => library.find((item) => item.id === id)).find(Boolean) ?? library[0] ?? null
  const sorted = game ? sortBosses(game.bosses, tracked) : []
  const boss = sorted.find((item) => item.id === current.boss) ?? sorted.find((item) => item.id === tracked) ?? sorted[0] ?? null

  return {
    game, boss, sorted,
    select: (gameId: string, bossId: string | null = null) => setChoice({ game: gameId, boss: bossId, tracked }),
  }
}
