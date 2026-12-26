"use client"

import { Minus, X } from "lucide-react"
import { bridge } from "@/lib/electron"

const BUTTON = "no-drag-region grid h-full w-11 place-items-center text-muted-foreground transition-colors hover:text-foreground"

export function WindowTitlebar() {
  return (
    <div className="drag-region flex h-9 shrink-0 items-center justify-between border-b bg-background pl-4">
      <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full bg-gold/80" aria-hidden />
        <span className="font-mono text-[11px] tracking-[0.25em] text-muted-foreground">KÜLLİYAT</span>
      </div>
      <div className="flex h-full">
        <button type="button" aria-label="Küçült" onClick={() => bridge()?.minimize()} className={`${BUTTON} hover:bg-muted`}>
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button type="button" aria-label="Kapat" onClick={() => bridge()?.close()} className={`${BUTTON} hover:bg-red-700`}>
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
