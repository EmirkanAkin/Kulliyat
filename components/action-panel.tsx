"use client"

import { useState, useEffect, useRef } from "react"
import { Play, Zap, Flame } from "lucide-react"
import type { Game } from "@/lib/games"
import { getIpcRenderer } from "@/lib/electron"
import { useFirebase } from "./firebase-provider"

export function ActionPanel({ game, isTrackingRunning, toggleTracking }: { game: Game, isTrackingRunning?: boolean, toggleTracking?: () => void }) {
  const { activeRole } = useFirebase()
  const [launching, setLaunching] = useState(false)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  function handleLaunch() {
    setLaunching(true)
    const ipcRenderer = getIpcRenderer()
    if (ipcRenderer) {
      if (isTrackingRunning) {
        // Durduruluyor
        ipcRenderer.send("disable-overlay")
      } else {
        // Başlatılıyor
        ipcRenderer.send("enable-overlay")
      }
    }
    if (toggleTracking) {
      toggleTracking()
    }
    timeoutRef.current = setTimeout(() => setLaunching(false), 800)
  }

  const active = game.bosses.find((b) => b.status === "active")

  return (
    <aside className="flex w-80 shrink-0 flex-col gap-4 border-l border-border bg-sidebar/70 p-5 backdrop-blur-xl">
      {/* Selected game card */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card/60">
        <div className="relative h-28">
          <img
            src={game.hero || game.cover || "/placeholder.svg"}
            alt=""
            className="h-full w-full object-cover"
            aria-hidden
          />
          <div className="absolute inset-0 bg-gradient-to-t from-card to-transparent" />
        </div>
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">Seçili Oyun</p>
          <h2 className="mt-1 text-lg font-bold leading-tight text-foreground text-balance">
            {game.title} Seçildi
          </h2>
          {active && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Flame className="h-3.5 w-3.5 text-gold" />
              Sıradaki: <span className="font-medium text-foreground">{active.name}</span>
            </p>
          )}
        </div>
      </div>

      {/* Launch button */}
      <button
        type="button"
        onClick={handleLaunch}
        disabled={launching || activeRole === "observer"}
        className="group relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-xl bg-gold px-4 py-4 font-semibold tracking-wide text-primary-foreground shadow-lg shadow-gold/20 transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:brightness-100"
      >
        {activeRole === "observer" ? (
          <>
            <Zap className="h-5 w-5 text-muted-foreground" />
            <span className="text-muted-foreground">İZLEYİCİ MODU (ARAYÜZ AÇILAMAZ)</span>
          </>
        ) : isTrackingRunning ? (
          <>
            <Zap className="h-5 w-5 animate-pulse text-red-500" />
            ARAYÜZÜ KAPAT
          </>
        ) : launching ? (
          <>
            <Zap className="h-5 w-5 animate-pulse" />
            BAŞLATILIYOR...
          </>
        ) : (
          <>
            <Play className="h-5 w-5 fill-current" />
            TAKİP ARAYÜZÜNÜ AÇ
          </>
        )}
      </button>
      <p className="-mt-1 px-1 text-center text-xs leading-relaxed text-muted-foreground text-pretty">
        (Oyuna girdikten sonra <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">Shift</kbd>
        {" + "}
        <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">Tab</kbd> ile arayüzü
        açabilirsiniz)
      </p>


    </aside>
  )
}
