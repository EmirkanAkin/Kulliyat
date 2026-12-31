"use client"

import { useEffect, useRef } from "react"
import type { LibraryGame } from "../../core/src/index.js"
import { Cover } from "./art"
import { Icon } from "./icon"
import { useT } from "./language"
import { paletteStyle } from "./look"

type Props = { library: LibraryGame[]; selected: LibraryGame; canEdit: boolean; onSelect: (id: string) => void; onAdd: () => void; className?: string }

/** Oyunların kapakları: geniş ekranda solda alt alta, dar ekranda üstte yan yana. */
export function GameRail({ library, selected, canEdit, onSelect, onAdd, className = "" }: Props) {
  const t = useT()
  const current = useRef<HTMLButtonElement>(null)
  // Seçili oyun şeridin görünmeyen yerinde kalmasın; sayfanın kendisi kaymaz.
  useEffect(() => {
    const [tile, rail] = [current.current, current.current?.parentElement]
    if (tile && rail) rail.scrollTo({ left: tile.offsetLeft - (rail.clientWidth - tile.clientWidth) / 2, top: tile.offsetTop - (rail.clientHeight - tile.clientHeight) / 2 })
  }, [selected.id])
  return (
    <nav aria-label={t("Oyunlar")} className={`no-scrollbar relative flex shrink-0 gap-0.5 max-md:overflow-x-auto md:flex-col md:items-center md:gap-2 ${className}`}>
      {library.map((game) => (
        <button
          key={game.id} ref={game.id === selected.id ? current : undefined} type="button" title={game.title} aria-label={game.title} aria-pressed={game.id === selected.id} onClick={() => onSelect(game.id)} style={paletteStyle(game)}
          className={`shrink-0 rounded-xl border-2 p-[3px] transition-opacity md:rounded-[14px] ${game.id === selected.id ? "border-accent" : "border-transparent opacity-70 hover:opacity-100"}`}
        >
          <Cover game={game} className="block h-[55px] w-[38px] rounded-lg md:h-[86px] md:w-[60px] md:rounded-[9px]" />
        </button>
      ))}
      {canEdit && (
        <button type="button" aria-label={t("Oyun ekle")} title={t("Oyun ekle")} onClick={onAdd} className="icon-raised m-[5px] h-[55px] w-[42px] md:m-0 md:mt-1 md:h-[52px] md:w-[60px]">
          <Icon name="plus" />
        </button>
      )}
    </nav>
  )
}
