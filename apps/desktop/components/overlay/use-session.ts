import { useCallback, useEffect, useRef, useState } from "react"
import type { Boss } from "@kulliyat/core"
import { bridge } from "@/lib/electron"
import { tracker } from "@/lib/tracker"
import { activeSeconds, IDLE_LIMIT } from "@/lib/session"

const SAVE_MS = 60_000
const IDLE_CHECK_MS = 15_000

/**
 * Takip edilen bossta geçen süreyi ölçer; dakikada bir, boss değişince ve arayüz kapanırken kaydeder.
 * Klavyeye, fareye ve oyun koluna uzun süre dokunulmazsa durur: masadan kalkılan zaman savaş sayılmaz.
 */
export function useSession(boss: Boss | null, canEdit: boolean) {
  const [elapsed, setElapsed] = useState(0)
  const [idle, setIdle] = useState(false)
  /** Kullanıcı süreyi kendi durdurdu. */
  const [held, setHeld] = useState(false)
  const holding = useRef(false)
  const started = useRef(0)
  const lastInput = useRef(0)
  const target = useRef<Boss | null>(null)
  const id = canEdit ? (boss?.id ?? null) : null

  useEffect(() => {
    target.current = boss
  }, [boss])

  const flush = useCallback(() => {
    if (!started.current || !target.current || holding.current) return
    const now = Date.now()
    const seconds = activeSeconds(started.current, now, lastInput.current)
    if (now - started.current < 1000) return
    // Artan saniye kesri bir sonraki sayıma kalır; durduğu süre kalmaz.
    const counted = started.current + seconds * 1000
    started.current = now - counted < 1000 ? counted : now
    if (seconds > 0) tracker.addSeconds(target.current, seconds)
    setElapsed(0)
  }, [])

  /** Süreyi durdurur ya da sürdürür. Bir saniyeden kısa artık sayılmaz. */
  const hold = useCallback((next: boolean) => {
    if (next === holding.current || !started.current) return
    if (next) flush()
    holding.current = next
    started.current = Date.now()
    lastInput.current = Date.now()
    setElapsed(0)
    setHeld(next)
  }, [flush])

  useEffect(() => {
    if (!id) return
    started.current = Date.now()
    lastInput.current = Date.now()
    const look = async () => {
      const seconds = (await bridge()?.idleSeconds()) ?? 0
      lastInput.current = Math.max(lastInput.current, Date.now() - seconds * 1000)
      setIdle(seconds > IDLE_LIMIT)
    }
    const tick = setInterval(() => {
      if (holding.current) return
      if (Date.now() - started.current >= SAVE_MS) flush()
      else setElapsed(activeSeconds(started.current, Date.now(), lastInput.current))
    }, 1000)
    const watch = setInterval(look, IDLE_CHECK_MS)
    const stop = bridge()?.onOverlayFlush(flush)
    return () => {
      clearInterval(tick)
      clearInterval(watch)
      stop?.()
      // Boss değişti: son kayıttan bu yana geçen süre eski bossa yazılır. Silinen boss bu yüzden geri gelmesin.
      if (tracker.canEdit && tracker.getState().bosses.some((item) => item.id === id)) flush()
      started.current = 0
      setElapsed(0)
      setIdle(false)
      holding.current = false
      setHeld(false)
    }
  }, [id, flush])

  return { seconds: (boss?.seconds ?? 0) + (id ? elapsed : 0), paused: idle || held, held, hold, flush }
}
