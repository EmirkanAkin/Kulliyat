"use client"

import { useState } from "react"
import { List, Volume2, VolumeX } from "lucide-react"
import { formatDuration, isCatalogBoss, splitName, type Boss } from "@kulliyat/core"
import type { OverlayAction, Shortcuts } from "@/lib/electron"
import { isMuted, setMuted } from "@/lib/sound"
import { tracker } from "@/lib/tracker"
import { PanelFrame, TOOL } from "./panel-frame"

const ACTIONS = [["death", "Öldüm"], ["slay", "Kestim"], ["undo", "Geri al"]] as const

type Props = { boss: Boss; seconds: number; paused: boolean; canEdit: boolean; shortcuts: Shortcuts; onAct: (action: OverlayAction) => void }

export function BossPanel({ boss, seconds, paused, canEdit, shortcuts, onAct }: Props) {
  const [muted, setMutedState] = useState(isMuted)
  const { title, epithet } = splitName(boss.name)
  const toggleSound = () => {
    setMuted(!muted)
    setMutedState(!muted)
  }

  return (
    <PanelFrame
      tools={
        <>
          {canEdit && <button type="button" onClick={() => tracker.track(null)} aria-label="Başka boss seç" title="Başka boss seç" className={TOOL}><List className="size-4" /></button>}
          <button type="button" onClick={toggleSound} aria-pressed={!muted} aria-label="Ses" title={muted ? "Sesi aç" : "Sesi kapat"} className={TOOL}>
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
        </>
      }
    >
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 lang={isCatalogBoss(boss.game, boss.name) ? "en" : "tr"} className={`title line-clamp-2 ${title.length > 12 ? "text-[28px]" : "text-[38px]"}`}>{title}</h1>
            {epithet && <p lang="en" className="mt-1 truncate text-[15px] text-muted">{epithet}</p>}
          </div>
          <p aria-label={`${boss.deaths} ölüm`} className="title text-[70px] leading-[0.78] text-accent"><span key={boss.deaths} className="inline-block animate-pop">{boss.deaths}</span></p>
        </div>
        <p className="mt-3 text-sm text-muted tabular-nums">{paused ? "Süre durdu, " : ""}{formatDuration(seconds)}{!canEdit && ", canlı izliyorsun"}</p>
      </div>
      {canEdit && (
        <div className="flex flex-wrap gap-2 border-t p-3">
          {ACTIONS.map(([action, label]) => (
            <button key={action} type="button" disabled={action === "undo" && !boss.deaths} onClick={() => onAct(action)} className="flex h-9 flex-auto items-center justify-center gap-1.5 rounded-lg border border-edge bg-raised px-1.5 text-sm font-medium not-disabled:hover:border-ink disabled:opacity-45">
              <kbd className="font-sans font-bold text-accent">{shortcuts[action]}</kbd> {label}
            </button>
          ))}
        </div>
      )}
    </PanelFrame>
  )
}
