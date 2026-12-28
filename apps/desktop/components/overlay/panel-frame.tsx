"use client"

import { useEffect, useRef, useState, type RefObject } from "react"
import { X } from "lucide-react"
import { useT } from "@kulliyat/ui"
import { bridge } from "@/lib/electron"

const KEY = "overlay_corner"
const MARGIN = 24
const WIDTH = 320
type Point = { x: number; y: number }

export const TOOL = "grid size-9 place-items-center rounded-lg text-muted hover:bg-line hover:text-ink"

/** Panel hep ekranda kalır; çözünürlük değişse de tutulup taşınabilir. */
const clamp = ({ x, y }: Point): Point => ({
  x: Math.min(window.innerWidth - 160, Math.max(160 - WIDTH, x)),
  y: Math.min(window.innerHeight - 80, Math.max(0, y)),
})

/** Sol üst köşenin yeri. İlk açılışta sağ üsttedir: oyunun ortasını kapatmaz, liste uzayınca aşağı büyür. */
function savedPosition(): Point {
  if (typeof window === "undefined") return { x: 0, y: 0 }
  try {
    const { x, y } = JSON.parse(localStorage.getItem(KEY) ?? "")
    if (Number.isFinite(x) && Number.isFinite(y)) return clamp({ x, y })
  } catch {
    // Kayıt yok ya da bozuk: köşede açılır.
  }
  return clamp({ x: window.innerWidth - WIDTH - MARGIN, y: MARGIN })
}

/**
 * Tıklamaları yalnız fare panelin üstündeyken yakalar; kalan her yerde oyuna bırakır. Boss seçilince uzun liste gider,
 * yerine küçük panel gelir: fare kıpırdamadan dışarıda kalabilir ve kapanan panel için "fare çıktı" olayı gelmez.
 * Bu yüzden panelin kendi olaylarına değil, farenin ekranda neyin üstünde olduğuna bakılır.
 */
function useMouseCapture(panel: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let inside = false
    const set = (next: boolean) => {
      if (next !== inside) bridge()?.overlayHover(next)
      inside = next
    }
    const look = (event: PointerEvent) => {
      const over = event.type === "pointerout" ? event.relatedTarget : event.target
      set(over instanceof Node && panel.current?.contains(over) === true)
    }
    const events = ["pointermove", "pointerover", "pointerout"] as const
    for (const name of events) document.addEventListener(name, look)
    // Panel gizlenip açılınca ana süreç fareyi yeniden oyuna bırakır.
    const stop = bridge()?.onOverlayState(() => { inside = false })
    return () => {
      for (const name of events) document.removeEventListener(name, look)
      stop?.()
      set(false)
    }
  }, [panel])
}

/** Boş yerinden tutulup taşınan panel. Araç düğmeleri yalnız fare üstündeyken görünür; oyunda yer kaplamaz. */
export function PanelFrame({ children, tools }: { children: React.ReactNode; tools?: React.ReactNode }) {
  const t = useT()
  const [position, setPosition] = useState(savedPosition)
  const drag = useRef<Point | null>(null)
  const panel = useRef<HTMLElement>(null)
  useMouseCapture(panel)

  return (
    <section
      ref={panel}
      suppressHydrationWarning
      onPointerDown={(event) => {
        if ((event.target as Element).closest("button, input, ul")) return
        drag.current = { x: event.clientX - position.x, y: event.clientY - position.y }
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={(event) => {
        if (drag.current) setPosition(clamp({ x: event.clientX - drag.current.x, y: event.clientY - drag.current.y }))
      }}
      onLostPointerCapture={() => {
        drag.current = null
        localStorage.setItem(KEY, JSON.stringify(position))
      }}
      style={{ transform: `translate(${position.x}px, ${position.y}px)`, width: WIDTH }}
      className="group absolute top-0 left-0 cursor-grab touch-none active:cursor-grabbing"
    >
      <div className="flex max-h-[70vh] flex-col overflow-hidden rounded-[20px] border bg-ground/92 shadow-2xl">{children}</div>
      <div className="flex justify-end pt-1.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
        <div className="flex gap-0.5 rounded-xl border bg-ground/92 p-1">
          {tools}
          <button type="button" onClick={() => bridge()?.toggleOverlay()} aria-label={t("Paneli gizle")} title={t("Gizle")} className={TOOL}><X className="size-4" /></button>
        </div>
      </div>
    </section>
  )
}
