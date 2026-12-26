"use client"

import { useState } from "react"
import { ChevronLeft, Plus, Swords, Timer, Undo2, Volume2, VolumeX } from "lucide-react"
import { formatDuration, type Boss } from "@kulliyat/core"
import type { OverlayAction } from "@/lib/electron"
import { isMuted, setMuted } from "@/lib/sound"
import { tracker } from "@/lib/tracker"
import { PanelFrame } from "./panel-frame"

const ICON_BUTTON = "grid h-8 w-8 place-items-center rounded-lg text-neutral-300 hover:bg-white/10 hover:text-white"

type Props = { boss: Boss; gameTitle: string; seconds: number; paused: boolean; canEdit: boolean; onAct: (action: OverlayAction) => void }

export function BossPanel({ boss, gameTitle, seconds, paused, canEdit, onAct }: Props) {
  const [muted, setMutedState] = useState(isMuted)
  const toggleSound = () => {
    setMuted(!muted)
    setMutedState(!muted)
  }

  return (
    <PanelFrame
      actions={
        <button type="button" onClick={toggleSound} aria-pressed={muted} aria-label="Bildirim sesini kapat" title={muted ? "Sesi aç" : "Sesi kapat"} className={ICON_BUTTON}>
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      }
    >
      <div className="p-5">
        <div className="mb-4 flex items-center justify-between">
          {canEdit ? (
            <button type="button" onClick={() => tracker.track(null)} className="-ml-2 flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-neutral-300 hover:bg-white/10 hover:text-white">
              <ChevronLeft className="h-4 w-4" aria-hidden /> Başka boss
            </button>
          ) : (
            <span className="text-xs text-online">Canlı izliyorsun</span>
          )}
          <span className="flex items-center gap-1.5 rounded-md border border-gold/25 bg-gold/10 px-2.5 py-1 font-mono text-xs text-gold tabular-nums">
            <Timer className="h-3.5 w-3.5" aria-hidden /> {formatDuration(seconds)}{paused && " · durdu"}
          </span>
        </div>
        <h1 className="font-serif text-3xl leading-tight font-semibold text-balance">{boss.name}</h1>
        <p lang="en" className="mt-1.5 text-xs text-gold">{gameTitle}</p>

        <div className="mt-5 flex items-end justify-between gap-4 border-t pt-5">
          <p>
            <span className="block text-xs text-neutral-300">Ölüm</span>
            <span className="font-serif text-5xl leading-none font-bold text-red-500 tabular-nums">{boss.deaths}</span>
          </p>
          {canEdit && (
            <div className="flex flex-col gap-2">
              <button type="button" onClick={() => onAct("death")} className="button border-red-500/40 bg-red-500/10 text-red-300 hover:bg-red-500/20">
                <Plus className="h-4 w-4" aria-hidden /> Öldüm
              </button>
              <button type="button" onClick={() => onAct("slay")} className="button border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20">
                <Swords className="h-4 w-4" aria-hidden /> Kestim
              </button>
              <button type="button" onClick={() => onAct("undo")} disabled={boss.deaths === 0} className="button-plain">
                <Undo2 className="h-4 w-4" aria-hidden /> Geri al
              </button>
            </div>
          )}
        </div>
      </div>
    </PanelFrame>
  )
}
