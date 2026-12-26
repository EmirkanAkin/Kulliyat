"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { GAMES, splitName, type BossRef } from "@kulliyat/core"
import { bridge, useDesktop, type OverlayAction } from "@/lib/electron"
import { useTracker } from "@/lib/hooks"
import { paletteStyle } from "@/lib/look"
import { playSound } from "@/lib/sound"
import { tracker } from "@/lib/tracker"
import { BossPicker } from "./boss-picker"
import { BossPanel } from "./boss-panel"
import { useSession } from "./use-session"

const TOAST_MS = 2200

export function BossOverlay() {
  const { library, bosses, tracked, activeGame, canEdit, role, status } = useTracker()
  const { shortcuts } = useDesktop()
  const [visible, setVisible] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const game = library.find((item) => item.id === activeGame) ?? null
  const boss = bosses.find((item) => item.id === tracked && item.game === activeGame && !item.slain) ?? null
  const session = useSession(boss, canEdit)
  // Son kesilen boss: yanlış basıldıysa boss listeden çıkmış olsa da geri alınabilir.
  const [slain, setSlain] = useState<BossRef | null>(null)
  const undoable = bosses.find((item) => item.id === slain?.id && item.slain) ?? null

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
    if (action === "undo" && undoable) {
      tracker.restore(undoable)
      tracker.track(undoable)
      setSlain(null)
      return say(`${splitName(undoable.name).title} geri alındı, savaş sürüyor.`)
    }
    if (!boss) return say(action === "undo" ? "Geri alınacak bir işlem yok." : "Önce hangi bossta olduğunu seç.")
    session.flush()
    if (action === "death") {
      tracker.addDeath(boss)
      say(`${splitName(boss.name).title}: ${boss.deaths + 1} ölüm`)
      playSound("death")
    } else if (action === "slay") {
      tracker.slay(boss)
      setSlain(boss)
      say(`${splitName(boss.name).title} kesildi!`)
      playSound("slay")
    } else if (boss.deaths > 0) {
      tracker.undoDeath(boss)
      say(`Geri alındı. ${splitName(boss.name).title}: ${boss.deaths - 1} ölüm`)
    } else {
      say("Geri alınacak ölüm yok.")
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
    <main style={paletteStyle(game ?? GAMES[0])} className="fixed inset-0 text-ink">
      <div role="status" className="pointer-events-none fixed inset-x-0 top-6 z-20 flex justify-center">
        {message && (
          <p className="title animate-rise rounded-2xl bg-ink px-6 py-3 text-2xl text-ground shadow-2xl">{message}</p>
        )}
      </div>
      <div inert={!visible} className={`absolute inset-0 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}>
        {boss ? (
          <BossPanel boss={boss} seconds={session.seconds} paused={session.paused} canEdit={canEdit} shortcuts={shortcuts} onAct={act} />
        ) : (
          <BossPicker game={game} canEdit={canEdit} loading={status === "loading"} undoable={canEdit ? undoable : null} onUndo={() => act("undo")} />
        )}
      </div>
    </main>
  )
}
