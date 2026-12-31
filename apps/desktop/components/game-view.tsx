"use client"

import { ownGames, type LibraryBoss, type LibraryGame, type TrackerState } from "@kulliyat/core"
import { Backdrop, BossList, EmptyGame, Fight, GameRail, type BossActions } from "@kulliyat/ui"

type Props = {
  state: TrackerState & { library: LibraryGame[]; canEdit: boolean }
  game: LibraryGame
  boss: LibraryBoss | null
  next: LibraryBoss | null
  met: LibraryBoss[]
  waiting: LibraryBoss[]
  actions: BossActions
  onSelect: (gameId: string, bossId?: string | null) => void
  onAddGame: () => void
  onAddBoss: (name: string, gameId?: string) => void
}

/** Boss ekranı: solda oyunlar, sağda savaşılan boss ve liste. Parçaları web ile ortaktır. */
export function GameView({ state, game, boss, next, met, waiting, actions, onSelect, onAddGame, onAddBoss }: Props) {
  const { library, canEdit } = state
  const open = (id: string) => onSelect(game.id, id)
  return (
    <>
      <Backdrop game={game} className="absolute inset-x-0 top-[72px] h-[480px]" />
      <div className="relative flex min-h-0 flex-1">
        <GameRail library={library} selected={game} canEdit={canEdit} onSelect={onSelect} onAdd={onAddGame} className="w-[108px] overflow-y-auto pt-4 pb-6" />
        <main key={game.id} className="min-w-0 flex-1 overflow-y-auto pt-6 pr-10 pb-10 pl-5">
          {boss ? <Fight boss={boss} next={next} game={game} canEdit={canEdit} actions={actions} onSelect={open} /> : <EmptyGame game={game} />}
          <BossList game={game} met={met} waiting={waiting} selected={boss} canEdit={canEdit} actions={actions} prefer={ownGames(state)} onSelect={open} onAdd={onAddBoss} />
        </main>
      </div>
    </>
  )
}
