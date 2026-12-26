import { useState } from "react"
import { splitBosses, type BossRef, type LibraryGame } from "@kulliyat/core"
import type { useTracker } from "@/lib/hooks"

type State = ReturnType<typeof useTracker>

export const refOf = (boss: BossRef, game: LibraryGame): BossRef => ({ id: boss.id, name: boss.name, game: boss.game, gameTitle: game.custom ? game.title : null })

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
  const { met, waiting, first } = splitBosses(game?.bosses ?? [], tracked)
  const boss = game?.bosses.find((item) => item.id === current.boss) ?? game?.bosses.find((item) => item.id === tracked) ?? first

  return {
    game, boss, met, waiting,
    select: (gameId: string, bossId: string | null = null) => setChoice({ game: gameId, boss: bossId, tracked }),
  }
}
