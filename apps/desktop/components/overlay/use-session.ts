import { useCallback, useEffect, useRef, useState } from "react"
import type { Boss } from "@kulliyat/core"
import { bridge } from "@/lib/electron"
import { tracker } from "@/lib/tracker"
import { activeSeconds, IDLE_LIMIT } from "@/lib/session"

const SAVE_MS = 60_000
const IDLE_CHECK_MS = 15_000

/**
 * Takip edilen bossta geçen süreyi ölçer; dakikada bir ve arayüz kapanırken kaydeder.
 * Klavye ve fareye uzun süre dokunulmazsa durur: masadan kalkılan zaman savaş sayılmaz.
 * Kısayol tuşları da dokunuş sayılır; oyun koluyla oynayan biri her ölümde sayacı canlı tutar.
 */
export function useSession(boss: Boss | null, canEdit: boolean) {
  const [elapsed, setElapsed] = useState(0)
  const [paused, setPaused] = useState(false)
  const started = useRef(0)
  const lastInput = useRef(0)
  const target = useRef<Boss | null>(null)
  const id = canEdit ? (boss?.id ?? null) : null

  useEffect(() => {
    target.current = boss
  }, [boss])

  const flush = useCallback(() => {
    if (!started.current || !target.current) return
    const now = Date.now()
    const seconds = activeSeconds(started.current, now, lastInput.current)
    if (now - started.current < 1000) return
    // Artan saniye kesri bir sonraki sayıma kalır; durduğu süre kalmaz.
    const counted = started.current + seconds * 1000
    started.current = now - counted < 1000 ? counted : now
    if (seconds > 0) tracker.addSeconds(target.current, seconds)
    setElapsed(0)
  }, [])

  useEffect(() => {
    if (!id) return
    started.current = Date.now()
    lastInput.current = Date.now()
    const look = async () => {
      const idle = (await bridge()?.idleSeconds()) ?? 0
      lastInput.current = Math.max(lastInput.current, Date.now() - idle * 1000)
      setPaused(idle > IDLE_LIMIT)
    }
    const tick = setInterval(() => {
      if (Date.now() - started.current >= SAVE_MS) flush()
      else setElapsed(activeSeconds(started.current, Date.now(), lastInput.current))
    }, 1000)
    const watch = setInterval(look, IDLE_CHECK_MS)
    const stop = bridge()?.onOverlayFlush(flush)
    return () => {
      clearInterval(tick)
      clearInterval(watch)
      stop?.()
      started.current = 0
      setElapsed(0)
      setPaused(false)
    }
  }, [id, flush])

  return { seconds: (boss?.seconds ?? 0) + (id ? elapsed : 0), paused, flush }
}
