"use client"

import { useState } from "react"
import { List, Pause, Play, Volume2, VolumeX } from "lucide-react"
import { formatDuration, isRoad, titleOf, type Boss } from "@kulliyat/core"
import { nameLang, useT } from "@kulliyat/ui"
import type { OverlayAction, Shortcuts } from "@/lib/electron"
import { isMuted, setMuted } from "@/lib/sound"
import { tracker } from "@/lib/tracker"
import { PanelFrame, TOOL } from "./panel-frame"

const ACTIONS = [["death", "Öldüm"], ["slay", "Kestim"], ["undo", "Geri al"]] as const

type Props = { boss: Boss; seconds: number; paused: boolean; held: boolean; canUndo: boolean; canEdit: boolean; shortcuts: Shortcuts; onAct: (action: OverlayAction) => void }

export function BossPanel({ boss, seconds, paused, held, canUndo, canEdit, shortcuts, onAct }: Props) {
  const t = useT()
  const [muted, setMutedState] = useState(isMuted)
  const road = isRoad(boss)
  const { title, epithet } = titleOf(boss)
  const toggleSound = () => {
    setMuted(!muted)
    setMutedState(!muted)
  }

  return (
    <PanelFrame
      tools={
        <>
          {canEdit && <button type="button" onClick={() => tracker.track(null)} aria-label={t("Başka boss seç")} title={t("Başka boss seç")} className={TOOL}><List className="size-4" /></button>}
          <button type="button" onClick={toggleSound} aria-pressed={!muted} aria-label={t("Ses")} title={muted ? t("Sesi aç") : t("Sesi kapat")} className={TOOL}>
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
        </>
      }
    >
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 lang={nameLang(boss, boss)} className={`title line-clamp-2 ${title.length > 12 ? "text-[28px]" : "text-[38px]"}`}>{title}</h1>
            {epithet && <p lang="en" className="mt-1 truncate text-[15px] text-muted">{epithet}</p>}
          </div>
          <p aria-label={t("{n} ölüm", { n: boss.deaths })} className="title text-[70px] leading-[0.78] text-accent"><span key={boss.deaths} className="inline-block animate-pop">{boss.deaths}</span></p>
        </div>
        {road ? <p className="mt-3 text-sm text-muted">{t("Boss dışındaki ölümler")}</p> : <div className="mt-3 flex items-center justify-between gap-3 text-sm text-muted">
          <p className="tabular-nums">{paused ? t("Süre durdu, {time}", { time: formatDuration(seconds) }) : formatDuration(seconds)}{!canEdit && `, ${t("canlı izliyorsun")}`}</p>
          {canEdit && (
            <button type="button" onClick={() => onAct("pause")} aria-label={held ? t("Süreyi sürdür") : t("Süreyi durdur")} title={held ? t("Süreyi sürdür") : t("Süreyi durdur")} className="-my-1.5 -mr-1.5 flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-1.5 hover:bg-line hover:text-ink">
              <kbd className="font-sans font-bold">{shortcuts.pause}</kbd> {held ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
            </button>
          )}
        </div>}
        {boss.note && <p className="mt-3 line-clamp-4 border-t pt-3 text-[15px] leading-snug whitespace-pre-wrap">{boss.note}</p>}
      </div>
      {canEdit && (
        <div className="flex flex-wrap gap-2 border-t p-3">
          {ACTIONS.filter(([action]) => action !== "slay" || !road).map(([action, label]) => (
            <button key={action} type="button" disabled={action === "undo" && !canUndo} onClick={() => onAct(action)} className="flex h-9 flex-auto items-center justify-center gap-1.5 rounded-lg border border-edge bg-raised px-1.5 text-sm font-medium transition-[filter] not-disabled:hover:brightness-90 disabled:opacity-45">
              <kbd className="font-sans font-bold text-accent">{shortcuts[action]}</kbd> {t(label)}
            </button>
          ))}
        </div>
      )}
    </PanelFrame>
  )
}
