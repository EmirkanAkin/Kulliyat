"use client"

import { useState } from "react"
import { Eye, Flame, Play, Square } from "lucide-react"
import type { LibraryGame } from "@kulliyat/core"
import { heroOf } from "@/lib/artwork"
import { bridge, type useDesktop } from "@/lib/electron"
import type { ShowToast, useTracker } from "@/lib/hooks"
import { tracker } from "@/lib/tracker"

type Props = { game: LibraryGame; state: ReturnType<typeof useTracker>; desktop: ReturnType<typeof useDesktop>; showToast: ShowToast }

export function ActionPanel({ game, state, desktop, showToast }: Props) {
  const [busy, setBusy] = useState(false)
  const { overlay, shortcuts } = desktop
  const observer = state.role === "observer"
  // Gözlemci oyunu seçemez; dünyanın sahibi hangi oyundaysa onu izler.
  const open = overlay.enabled && (observer || state.activeGame === game.id)
  const next = game.bosses.find((boss) => !boss.slain)

  const toggle = async () => {
    const desktopBridge = bridge()
    if (!desktopBridge) return showToast({ type: "error", message: "Oyun üstü arayüz yalnız masaüstü uygulamasında açılır." })
    setBusy(true)
    if (state.canEdit) tracker.setActiveGame(open ? null : game.id)
    const { failed } = await desktopBridge.setOverlay(!open)
    setBusy(false)
    if (failed.length) showToast({ type: "error", message: `${failed.join(", ")} başka bir programda kullanılıyor. Yönetim bölümünden değiştir.` })
  }

  return (
    <aside className="flex w-72 shrink-0 flex-col gap-4 border-l bg-sidebar p-5">
      <div className="overflow-hidden rounded-2xl border bg-card/60">
        <div className="relative h-28">
          <img src={heroOf(game.id)} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-card to-transparent" />
        </div>
        <div className="p-4">
          <p className="eyebrow text-gold">Seçili oyun</p>
          <h2 lang="en" className="mt-1 text-lg leading-tight font-bold text-balance">{game.title}</h2>
          {next && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
              <Flame className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden />
              <span>Sıradaki: <span className="font-medium text-foreground">{next.name}</span></span>
            </p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={toggle}
        disabled={busy || state.status !== "ready"}
        className={`flex items-center justify-center gap-2.5 rounded-xl px-4 py-4 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
          open ? "border border-danger/40 bg-danger/10 text-danger hover:bg-danger/20" : "bg-gold text-neutral-950 hover:brightness-110"
        }`}
      >
        {open ? <Square className="h-4 w-4 fill-current" aria-hidden /> : observer ? <Eye className="h-5 w-5" aria-hidden /> : <Play className="h-5 w-5 fill-current" aria-hidden />}
        {open ? "Arayüzü kapat" : observer ? "Yoldaşını izle" : "Takip arayüzünü aç"}
      </button>
      <dl className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 px-1 text-xs text-muted-foreground">
        {([["Arayüzü göster / gizle", shortcuts.overlay], ["+1 ölüm", shortcuts.death], ["Boss kesildi", shortcuts.slay]] as const).map(([label, keys]) => (
          <div key={label} className="contents">
            <dt>{label}</dt>
            <dd><kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">{keys}</kbd></dd>
          </div>
        ))}
      </dl>
      <p className="px-1 text-xs leading-relaxed text-muted-foreground">
        Kısayollar yalnız arayüz açıkken çalışır. Oyun tam ekranda arayüzü göstermiyorsa oyunu kenarlıksız pencereye al.
      </p>
    </aside>
  )
}
