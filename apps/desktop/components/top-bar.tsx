"use client"

import { useState } from "react"
import { Download, Minus, MonitorOff, MonitorUp, X } from "lucide-react"
import { useT } from "@kulliyat/ui"
import { UpdateCard } from "@/components/update-card"
import { bridge, type UpdateState } from "@/lib/electron"

const NAV = [
  { id: "bosses", label: "Bosslar" },
  { id: "stats", label: "İstatistikler" },
  { id: "coop", label: "Birlikte oyna" },
  { id: "settings", label: "Ayarlar" },
] as const

export type NavId = (typeof NAV)[number]["id"]

type Props = {
  /** Yoldaşın listesindeyken kısa not. */
  note: string
  active: NavId; onChange: (id: NavId) => void; update: UpdateState
  overlayOpen: boolean; overlayDisabled: boolean; onOverlay: () => void
}

/** Pencerenin başlık çubuğu da burasıdır: boş yerinden tutulup taşınır. */
export function TopBar({ note, active, onChange, update, overlayOpen, overlayDisabled, onOverlay }: Props) {
  const t = useT()
  // Yeni sürüm bulununca bildirim kendiliğinden açılır.
  const [notes, setNotes] = useState(true)
  return (
    <header className="drag-region relative z-20 flex h-[72px] shrink-0 items-center gap-2 border-b border-edge bg-panel pr-3 pl-8 shadow-[0_6px_20px_rgb(0_0_0/0.45)]">
      <span className="title mr-4 text-[30px] font-bold">{t("Külliyat")}</span>
      <nav aria-label={t("Ana menü")} className="mr-auto flex h-11 items-center rounded-xl border border-edge bg-raised px-1">
        {NAV.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-current={active === id ? "page" : undefined}
            onClick={() => onChange(id)}
            className={`h-9 rounded-lg px-3.5 font-medium transition-colors ${active === id ? "bg-ink text-ground" : "text-ink hover:bg-ground/40"}`}
          >
            {t(label)}
          </button>
        ))}
      </nav>
      {note && <span role="status" className="px-2 text-muted">{note}</span>}
      {update.status !== "none" && (
        <div className="no-drag-region relative">
          <button type="button" aria-expanded={notes} onClick={() => setNotes(!notes)} className="button-accent min-h-11 px-4">
            <Download className="size-4" aria-hidden /> {t("Yeni sürüm")}
          </button>
          {notes && <UpdateCard update={update} onLater={() => setNotes(false)} />}
        </div>
      )}
      <button type="button" onClick={onOverlay} disabled={overlayDisabled} aria-pressed={overlayOpen} className={overlayOpen ? "button-accent min-h-11 px-4.5" : "button-raised min-h-11 px-4.5"}>
        {overlayOpen ? <MonitorOff className="size-[18px]" aria-hidden /> : <MonitorUp className="size-[18px]" aria-hidden />}
        {overlayOpen ? t("Paneli kapat") : t("Oyunda göster")}
      </button>
      <div className="ml-2 flex gap-1.5">
        <button type="button" aria-label={t("Küçült")} onClick={() => bridge()?.minimize()} className="icon-raised size-11"><Minus className="size-4" /></button>
        <button type="button" aria-label={t("Kapat")} onClick={() => bridge()?.close()} className="icon-raised size-11 hover:bg-red-700 hover:text-white"><X className="size-4" /></button>
      </div>
    </header>
  )
}
