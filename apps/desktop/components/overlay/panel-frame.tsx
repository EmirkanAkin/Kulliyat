"use client"

import { useRef, useState } from "react"
import { GripHorizontal, X } from "lucide-react"
import { bridge } from "@/lib/electron"

const KEY = "overlay_corner"
const MARGIN = 24
const WIDTH = 416
type Point = { x: number; y: number }

/** Panelin başlığı hep ekranda kalır; çözünürlük değişse de tutulup taşınabilir. */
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

export function PanelFrame({ children, actions }: { children: React.ReactNode; actions?: React.ReactNode }) {
  const [position, setPosition] = useState(savedPosition)
  const drag = useRef<Point | null>(null)

  return (
    <section
      suppressHydrationWarning
      onPointerEnter={() => bridge()?.overlayHover(true)}
      onPointerLeave={() => { if (!drag.current) bridge()?.overlayHover(false) }}
      style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
      className="absolute top-0 left-0 flex max-h-[70vh] w-[26rem] flex-col overflow-hidden rounded-2xl border border-gold/30 bg-neutral-950/95 shadow-2xl"
    >
      <div
        className="flex h-11 shrink-0 cursor-grab touch-none items-center justify-between border-b border-gold/20 pr-2 pl-4 active:cursor-grabbing"
        onPointerDown={(event) => {
          if ((event.target as Element).closest("button")) return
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
      >
        <GripHorizontal className="h-4 w-4 text-white/40" aria-hidden />
        <div className="flex items-center gap-1">
          {actions}
          <button type="button" onClick={() => bridge()?.toggleOverlay()} aria-label="Arayüzü gizle" title="Gizle" className="grid h-8 w-8 place-items-center rounded-lg text-neutral-300 hover:bg-red-700 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      {children}
    </section>
  )
}
