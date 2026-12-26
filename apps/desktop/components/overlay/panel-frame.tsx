"use client"

import { useRef, useState } from "react"
import { GripHorizontal, X } from "lucide-react"
import { bridge } from "@/lib/electron"

const KEY = "overlay_position"
type Point = { x: number; y: number }

/** Panelin en az bir köşesi ekranda kalır; çözünürlük değişse de kaybolmaz. */
const clamp = ({ x, y }: Point): Point => {
  const limitX = Math.max(0, window.innerWidth / 2 - 120)
  const limitY = Math.max(0, window.innerHeight / 2 - 80)
  return { x: Math.min(limitX, Math.max(-limitX, x)), y: Math.min(limitY, Math.max(-limitY, y)) }
}

function savedPosition(): Point {
  if (typeof window === "undefined") return { x: 0, y: 0 }
  try {
    const { x, y } = JSON.parse(localStorage.getItem(KEY) ?? "")
    if (Number.isFinite(x) && Number.isFinite(y)) return clamp({ x, y })
  } catch {
    // Kayıt yok ya da bozuk: ortada açılır.
  }
  return { x: 0, y: 0 }
}

export function PanelFrame({ children, actions }: { children: React.ReactNode; actions?: React.ReactNode }) {
  const [position, setPosition] = useState(savedPosition)
  const drag = useRef<Point | null>(null)

  return (
    <section
      suppressHydrationWarning
      style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
      className="flex max-h-[70vh] w-[26rem] flex-col overflow-hidden rounded-2xl border border-gold/30 bg-neutral-950/95 shadow-2xl"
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
