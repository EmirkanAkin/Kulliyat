"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { GAMES, isRoad, titleOf } from "@kulliyat/core"
import { paletteStyle, refOf, useT } from "@kulliyat/ui"
import { AVAILABLE, DEATH_SCREENS } from "@/lib/death-screen"
import { bridge, useDesktop, type OverlayAction } from "@/lib/electron"
import { useTracker } from "@/lib/hooks"
import { followLanguage } from "@/lib/language"
import { playSound } from "@/lib/sound"
import { tracker } from "@/lib/tracker"
import { lastDone, remember, type Done } from "@/lib/undo"
import { BossPicker } from "./boss-picker"
import { BossPanel } from "./boss-panel"
import { useDeathWatch } from "./use-death-watch"
import { useSession } from "./use-session"

const TOAST_MS = 2200
/** Aynı ölümü hem oyuncu hem ekran sayarsa ikincisi atlanır. */
const SAME_DEATH_MS = 8000

export function BossOverlay() {
  const t = useT()
  const { library, bosses, tracked, activeGame, canEdit, role, status } = useTracker()
  const { shortcuts, autoDeath } = useDesktop()
  const [visible, setVisible] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const game = library.find((item) => item.id === activeGame) ?? null
  const boss = bosses.find((item) => item.id === tracked && item.game === activeGame && !item.slain) ?? null
  const fighting = isRoad(boss) ? null : boss
  const road = game && refOf(game.bosses.find(isRoad)!, game)
  const session = useSession(fighting, canEdit) // yolda geçen süre ölçülmez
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

  // En son ne zaman ölüm sayıldı ve kim saydı.
  const counted = useRef({ at: -Infinity, auto: false })

  const act = (action: OverlayAction, auto = false) => {
    if (!canEdit) return say(role === "observer" ? t("Gözlemci olarak değiştiremezsin.") : t("Bağlantı henüz hazır değil."))
    if (action === "undo") {
      counted.current.at = -Infinity
      const found = lastDone(newest.current, tracker.getState().bosses)
      setDone(found?.rest ?? [])
      if (found?.done.type === "slay") {
        tracker.restore(found.boss)
        tracker.track(found.boss)
        return say(t("{name} geri alındı, savaş sürüyor.", { name: titleOf(found.boss).title }))
      }
      // Panel yeni açıldıysa eldeki bossun son ölümü geri alınır.
      const target = found?.boss ?? boss
      if (!target?.deaths) return say(t("Geri alınacak bir işlem yok."))
      session.flush()
      tracker.undoDeath(target)
      return say(t("Geri alındı. {name}: {n} ölüm", { name: titleOf(target).title, n: target.deaths - 1 }))
    }
    // Boss seçili değilken ölen yoldadır: bosslar arasında düşen, sıradan düşmana yenilen.
    const target = action === "death" ? boss ?? road : fighting
    if (!target) return say(t("Önce hangi bossta olduğunu seç."))
    const deaths = tracker.getState().bosses.find((item) => item.id === target.id)?.deaths ?? 0
    const { title } = titleOf(target)
    if (action === "pause") {
      session.hold(!session.held)
      return say(t(session.held ? "Süre işliyor." : "Süre durdu."))
    }
    const repeated = action === "death" && auto !== counted.current.auto && performance.now() - counted.current.at < SAME_DEATH_MS
    const autoText = (n: number) => t("{name}: {n} ölüm, kendiliğinden sayıldı. Yanlışsa {key}", { name: title, n, key: shortcuts.undo })
    if (repeated) return auto ? undefined : say(autoText(deaths))
    session.hold(false) // savaşıyor demektir
    session.flush()
    if (action === "death") {
      tracker.addDeath(target)
      setDone(remember(newest.current, "death", target.id, tracker.getState().bosses))
      counted.current = { at: performance.now(), auto }
      say(auto ? autoText(deaths + 1) : t("{name}: {n} ölüm", { name: title, n: deaths + 1 }))
      playSound("death")
    } else {
      tracker.slay(target)
      setDone(remember(newest.current, "slay", target.id, tracker.getState().bosses))
      say(t("{name} kesildi!", { name: title }))
      playSound("slay")
    }
  }

  useEffect(followLanguage, [])
  useDeathWatch(
    AVAILABLE && autoDeath && canEdit && activeGame !== null && DEATH_SCREENS.includes(activeGame),
    () => {
      bridge()?.overlayPeek()
      act("death", true)
    },
    () => {
      bridge()?.overlayPeek()
      say(t("Ekran okunamadı, ölümü elle say."))
    },
  )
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
