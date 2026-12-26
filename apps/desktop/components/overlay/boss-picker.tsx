"use client"

import { useState } from "react"
import { Search, Target, Undo2 } from "lucide-react"
import { fold, type Boss, type LibraryGame } from "@kulliyat/core"
import { tracker } from "@/lib/tracker"
import { PanelFrame } from "./panel-frame"

type Props = { game: LibraryGame | null; canEdit: boolean; loading: boolean; undoable: Boss | null; onUndo: () => void }

export function BossPicker({ game, canEdit, loading, undoable, onUndo }: Props) {
  const [search, setSearch] = useState("")
  if (loading || !canEdit || !game) {
    return (
      <PanelFrame>
        <p className="px-6 py-10 text-center text-sm text-neutral-200">
          {loading ? "Kayıtlar açılıyor…" : canEdit ? "Külliyat'tan bir oyun seçip takip arayüzünü yeniden aç." : "Yoldaşın henüz bir boss seçmedi."}
        </p>
      </PanelFrame>
    )
  }

  const alive = game.bosses.filter((boss) => !boss.slain)
  const found = alive.filter((boss) => fold(boss.name).includes(fold(search)))
  return (
    <PanelFrame>
      <div className="shrink-0 space-y-3 border-b p-4">
        <div className="text-center">
          <h1 className="text-lg font-semibold">Hangi bosstasın?</h1>
          <p lang="en" className="text-xs text-gold">{game.fullTitle}</p>
        </div>
        {undoable && (
          <button type="button" onClick={onUndo} className="button-plain w-full">
            <Undo2 className="h-4 w-4" aria-hidden /> {undoable.name} kesildi, geri al
          </button>
        )}
        <label className="flex items-center gap-2 rounded-lg border bg-black/40 px-3 py-2 text-sm focus-within:border-gold/60">
          <Search className="h-4 w-4 text-neutral-400" aria-hidden />
          <input type="search" aria-label="Boss ara" placeholder="Boss ara" value={search} onChange={(event) => setSearch(event.target.value)} className="w-full bg-transparent outline-none placeholder:text-neutral-400" />
        </label>
      </div>
      <ul className="space-y-2 overflow-y-auto p-4">
        {found.map((boss) => (
          <li key={boss.id}>
            <button
              type="button"
              onClick={() => tracker.track({ id: boss.id, name: boss.name, game: boss.game, gameTitle: game.custom ? game.title : null })}
              className="flex w-full items-center justify-between gap-3 rounded-xl border bg-white/5 p-3 text-left text-sm font-medium transition-colors hover:border-gold/50 hover:bg-white/10"
            >
              {boss.name}
              <span className="flex shrink-0 items-center gap-2 text-xs text-neutral-300">
                {boss.deaths > 0 && `${boss.deaths} ölüm`} <Target className="h-4 w-4" aria-hidden />
              </span>
            </button>
          </li>
        ))}
        {!found.length && (
          <li className="py-4 text-center text-sm text-neutral-300">{alive.length ? "Eşleşen boss yok." : "Bu oyunda yaşayan boss kalmadı."}</li>
        )}
      </ul>
    </PanelFrame>
  )
}
