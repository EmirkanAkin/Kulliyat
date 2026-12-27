"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { GAMES, splitName } from "@kulliyat/core"
import { paletteStyle } from "@kulliyat/ui"
import { bridge, useDesktop, type OverlayAction } from "@/lib/electron"
import { useTracker } from "@/lib/hooks"
import { playSound } from "@/lib/sound"
import { tracker } from "@/lib/tracker"
import { lastDone, remember, type Done } from "@/lib/undo"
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
  // Panelden yapılanlar, en son yapılan sonda. Boss değişse de son işlem geri alınır.
  const [stack, setStack] = useState<Done[]>([])
  const last = lastDone(stack, bosses)
  // Art arda basılınca ekran henüz yenilenmemiş olabilir; yığının güncel hâli burada durur.
  const newest = useRef(stack)
  const setDone = (next: Done[]) => {
    newest.current = next
    setStack(next)
  }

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
    if (action === "undo") {
      const found = lastDone(newest.current, tracker.getState().bosses)
      setDone(found?.rest ?? [])
      if (found?.done.type === "slay") {
        tracker.restore(found.boss)
        tracker.track(found.boss)
        return say(`${splitName(found.boss.name).title} geri alındı, savaş sürüyor.`)
      }
      // Panel yeni açıldıysa eldeki bossun son ölümü geri alınır.
      const target = found?.boss ?? boss
      if (!target?.deaths) return say("Geri alınacak bir işlem yok.")
      session.flush()
      tracker.undoDeath(target)
      return say(`Geri alındı. ${splitName(target.name).title}: ${target.deaths - 1} ölüm`)
    }
    if (!boss) return say("Önce hangi bossta olduğunu seç.")
    if (action === "pause") {
      session.hold(!session.held)
      return say(session.held ? "Süre işliyor." : "Süre durdu.")
    }
    session.hold(false) // savaşıyor demektir
    session.flush()
    if (action === "death") {
      tracker.addDeath(boss)
      setDone(remember(newest.current, "death", boss.id, tracker.getState().bosses))
      say(`${splitName(boss.name).title}: ${boss.deaths + 1} ölüm`)
      playSound("death")
    } else {
      tracker.slay(boss)
      setDone(remember(newest.current, "slay", boss.id, tracker.getState().bosses))
      say(`${splitName(boss.name).title} kesildi!`)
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
    <main style={paletteStyle(game ?? GAMES[0])} className="fixed inset-0 text-ink">
      <div role="status" className="pointer-events-none fixed inset-x-0 top-6 z-20 flex justify-center">
        {message && (
          <p className="title animate-rise rounded-2xl bg-ink px-6 py-3 text-2xl text-ground shadow-2xl">{message}</p>
        )}
      </div>
      <div inert={!visible} className={`absolute inset-0 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}>
        {boss ? (
          <BossPanel boss={boss} seconds={session.seconds} paused={session.paused} held={session.held} canUndo={last !== null || boss.deaths > 0} canEdit={canEdit} shortcuts={shortcuts} onAct={act} />
        ) : (
          <BossPicker game={game} canEdit={canEdit} loading={status === "loading"} undoable={canEdit && last?.done.type === "slay" ? last.boss : null} onUndo={() => act("undo")} />
        )}
      </div>
    </main>
  )
}
