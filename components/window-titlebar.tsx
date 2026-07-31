"use client"

import { Minus, X } from "lucide-react"
import { getIpcRenderer } from "@/lib/electron"

export function WindowTitlebar() {
  const handleMinimize = () => {
    const ipcRenderer = getIpcRenderer()
    if (ipcRenderer) {
      ipcRenderer.send("window-minimize")
    }
  }

  const handleClose = () => {
    const ipcRenderer = getIpcRenderer()
    if (ipcRenderer) {
      ipcRenderer.send("window-close")
    }
  }

  return (
    <div className="flex h-9 shrink-0 items-center justify-between border-b border-border bg-background/60 px-4 backdrop-blur-xl drag-region">
      <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full bg-gold/80" aria-hidden />
        <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted-foreground">
          KÜLLİYAT Client
        </span>
      </div>

      <div className="flex items-center gap-1">
        <WindowButton label="Küçült" onClick={handleMinimize}>
          <Minus className="h-3.5 w-3.5" />
        </WindowButton>
        <WindowButton label="Kapat" danger onClick={handleClose}>
          <X className="h-3.5 w-3.5" />
        </WindowButton>
      </div>
    </div>
  )
}

function WindowButton({
  children,
  label,
  danger,
  onClick,
}: {
  children: React.ReactNode
  label: string
  danger?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`no-drag-region grid h-6 w-8 place-items-center rounded text-muted-foreground transition-colors hover:bg-muted ${
        danger ? "hover:bg-destructive hover:text-foreground" : "hover:text-foreground"
      }`}
    >
      {children}
    </button>
  )
}
