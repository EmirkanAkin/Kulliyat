"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Target } from "lucide-react"
import { bridge, type OverlayAction } from "@/lib/electron"
import { useTracker } from "@/lib/hooks"
import { playSound } from "@/lib/sound"
import { tracker } from "@/lib/tracker"
import { BossPicker } from "./boss-picker"
import { BossPanel } from "./boss-panel"
import { useSession } from "./use-session"

const TOAST_MS = 2200

export function BossOverlay() {
  const { library, bosses, tracked, activeGame, canEdit, role, status } = useTracker()
  const [visible, setVisible] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const game = library.find((item) => item.id === activeGame) ?? null
  const boss = bosses.find((item) => item.id === tracked && item.game === activeGame && !item.slain) ?? null
  const session = useSession(boss, canEdit)

  const say = useCallback((text: string) => {
    clearTimeout(timer.current)
    setMessage(text)
    timer.current = setTimeout(() => {
      setMessage(null)
      bridge()?.overlayIdle()
    }, TOAST_MS)
  }, [])

  const act = (action: OverlayAction) => {
    if (!canEdit) return say(role === "observer" ? "Gözlemci olarak değiştiremezsin." : "Bağlantı henüz hazır değil.")
    if (!boss) return say("Önce takip edilecek bossu seç.")
    session.flush()
    if (action === "death") {
      tracker.addDeath(boss)
      say(`${boss.name}: ${boss.deaths + 1} ölüm`)
      playSound("death")
    } else if (action === "slay") {
      tracker.slay(boss)
      say(`${boss.name} kesildi!`)
      playSound("slay")
    }
  }

  // Kısayol dinleyicisi bir kez kurulur ve her zaman en güncel durumu kullanır.
  const latest = useRef(act)
  useEffect(() => {
    latest.current = act
  })
  useEffect(() => {
    const desktop = bridge()
    if (!desktop) return
    desktop.getState().then((state) => setVisible(state.overlay.visible))
    const stops = [desktop.onOverlayState((state) => setVisible(state.visible)), desktop.onOverlayAction((action) => latest.current(action))]
    return () => stops.forEach((stop) => stop())
  }, [])
  useEffect(() => tracker.onNotice((notice) => say(notice.message)), [say])

  return (
    <main className="fixed inset-0">
      <div role="status" className="pointer-events-none fixed inset-x-0 top-6 z-20 flex justify-center">
        {message && (
          <p className="flex items-center gap-2 rounded-full bg-gold px-5 py-2 text-sm font-bold text-neutral-950 shadow-lg animate-in fade-in slide-in-from-top-2">
            <Target className="h-4 w-4" aria-hidden /> {message}
          </p>
        )}
      </div>
      <div inert={!visible} className={`absolute inset-0 grid place-items-center bg-black/60 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}>
        {boss ? (
          <BossPanel boss={boss} gameTitle={game?.fullTitle ?? ""} seconds={session.seconds} canEdit={canEdit} onAct={act} />
        ) : (
          <BossPicker game={game} canEdit={canEdit} loading={status === "loading"} />
        )}
      </div>
    </main>
  )
}
