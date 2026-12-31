import { useCallback, useEffect, useRef, useState } from "react"
import type { Boss } from "@kulliyat/core"
import { bridge } from "@/lib/electron"
import { tracker } from "@/lib/tracker"
import { activeSeconds, IDLE_LIMIT, sameRun } from "@/lib/session"

const SAVE_MS = 60_000
const IDLE_CHECK_MS = 15_000
/** Takip bitince son süre bu kadar sonra yazılır. */
const SETTLE_MS = 1500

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
  /** Takibi yeni biten bossun yazılmayı bekleyen süresi. */
  const late = useRef<(() => void) | null>(null)
  const id = canEdit ? (boss?.id ?? null) : null

  useEffect(() => {
    target.current = boss
  }, [boss])

  /** Son kayıttan bu yana geçen süreyi verir; sayım oradan sürer. */
  const take = useCallback(() => {
    const now = Date.now()
    if (!started.current || holding.current || now - started.current < 1000) return 0
    const seconds = activeSeconds(started.current, now, lastInput.current)
    // Artan saniye kesri bir sonraki sayıma kalır; durduğu süre kalmaz.
    const counted = started.current + seconds * 1000
    started.current = now - counted < 1000 ? counted : now
    return seconds
  }, [])

  const flush = useCallback(() => {
    if (!target.current) return
    const seconds = take()
    if (seconds > 0) tracker.addSeconds(target.current, seconds)
    setElapsed(0)
  }, [take])

  /**
   * Takip bitti: son süre eski bossa yazılır. Takip, boss silindiği ya da yeni tur başladığı için de bitmiş olabilir ve
   * bunun haberi ayrı gelir; o yüzden biraz beklenir, boss aynı listede ve aynı turda değilse yazılmaz.
   */
  const settle = useCallback((worldId: string | null) => {
    const seconds = take()
    const old = target.current
    if (!seconds || !old) return
    late.current?.()
    const save = () => {
      clearTimeout(timer)
      late.current = null
      const { worldId: open, bosses } = tracker.getState()
      if (tracker.canEdit && open === worldId && sameRun(old, bosses.find((item) => item.id === old.id))) tracker.addSeconds(old, seconds)
    }
    const timer = setTimeout(save, SETTLE_MS)
    late.current = save
  }, [take])
  useEffect(() => bridge()?.onOverlayFlush(() => late.current?.()), [])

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
    const { worldId } = tracker.getState()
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
      settle(worldId)
      started.current = 0
      setElapsed(0)
      setIdle(false)
      holding.current = false
      setHeld(false)
    }
  }, [id, flush, settle])

  return { seconds: (boss?.seconds ?? 0) + (id ? elapsed : 0), paused: idle || held, held, hold, flush }
}
