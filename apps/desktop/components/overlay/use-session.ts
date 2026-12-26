import { useCallback, useEffect, useRef, useState } from "react"
import type { Boss } from "@kulliyat/core"
import { bridge } from "@/lib/electron"
import { tracker } from "@/lib/tracker"

const SAVE_MS = 60_000
// Bilgisayar uykudan döndüğünde aradaki saatler savaş süresi sayılmaz.
const MAX_GAP_MS = 150_000

/** Takip edilen bossta geçen süreyi ölçer; dakikada bir ve arayüz kapanırken kaydeder. */
export function useSession(boss: Boss | null, canEdit: boolean) {
  const [elapsed, setElapsed] = useState(0)
  const started = useRef(0)
  const target = useRef<Boss | null>(null)
  const id = canEdit ? (boss?.id ?? null) : null

  useEffect(() => {
    target.current = boss
  }, [boss])

  const flush = useCallback(() => {
    if (!started.current || !target.current) return
    const gap = Date.now() - started.current
    const seconds = Math.floor(gap / 1000)
    if (seconds < 1) return
    started.current += seconds * 1000
    if (gap <= MAX_GAP_MS) tracker.addSeconds(target.current, seconds)
    setElapsed(0)
  }, [])

  useEffect(() => {
    if (!id) return
    started.current = Date.now()
    const tick = setInterval(() => {
      const gap = Date.now() - started.current
      if (gap >= SAVE_MS) flush()
      else setElapsed(Math.floor(gap / 1000))
    }, 1000)
    const stop = bridge()?.onOverlayFlush(flush)
    return () => {
      clearInterval(tick)
      stop?.()
      started.current = 0
      setElapsed(0)
    }
  }, [id, flush])

  return { seconds: (boss?.seconds ?? 0) + (id ? elapsed : 0), flush }
}
