import { useEffect, useState } from "react"

export type OverlayState = { enabled: boolean; visible: boolean }
export type ShortcutName = "overlay" | "death" | "slay" | "undo" | "pause"
export type Shortcuts = Record<ShortcutName, string>
export type OverlayAction = "death" | "slay" | "undo" | "pause"
export type UpdateState = {
  status: "none" | "available" | "downloading" | "restarting" | "failed"
  version?: string
  notes?: string[]
  percent?: number
  message?: string
}
export type UpdateCheck = "available" | "current" | "failed" | "unsupported"
/** Az önce yapılan güncellemenin sonucu. */
export type Updated = { ok: boolean; version: string } | null

type Bridge = {
  minimize(): void
  close(): void
  toggleOverlay(): void
  /** Fare panelin üstünde mi? Değilse tıklamalar oyuna gider. */
  overlayHover(inside: boolean): void
  /** Klavye ve fareye son dokunuştan bu yana geçen süre. */
  idleSeconds(): Promise<number>
  overlayIdle(): void
  getState(): Promise<{ overlay: OverlayState; shortcuts: Shortcuts; version: string; update: UpdateState; updated: Updated }>
  setOverlay(enabled: boolean): Promise<{ failed: string[] }>
  setShortcut(name: ShortcutName, value: string): Promise<{ ok: true; value: string } | { ok: false; message: string }>
  /** Yeni sürüme şimdi bakar; bulunursa `onUpdateState` da haber verir. */
  checkUpdate(): Promise<UpdateCheck>
  installUpdate(): void
  /** Steam mağazasına ana süreç sorar; pencere başka siteye bağlanamaz. Ulaşılamazsa `null` döner. */
  steam(url: string): Promise<unknown>
  onUpdateState(listener: (state: UpdateState) => void): () => void
  onOverlayState(listener: (state: OverlayState) => void): () => void
  onOverlayAction(listener: (action: OverlayAction) => void): () => void
  onOverlayFlush(listener: () => void): () => void
}

declare global {
  interface Window {
    kulliyat?: Bridge
  }
}

/** Tarayıcıda (`next dev` ile) açılırsa boştur; pencere ve kısayol özellikleri o zaman çalışmaz. */
export const bridge = () => (typeof window === "undefined" ? undefined : window.kulliyat)

export function useDesktop() {
  const [overlay, setOverlay] = useState<OverlayState>({ enabled: false, visible: false })
  const [shortcuts, setShortcuts] = useState<Shortcuts>({ overlay: "F9", death: "F7", slay: "F8", undo: "F6", pause: "F10" })
  const [version, setVersion] = useState("")
  const [update, setUpdate] = useState<UpdateState>({ status: "none" })
  const [updated, setUpdated] = useState<Updated>(null)

  useEffect(() => {
    const desktop = bridge()
    if (!desktop) return
    desktop.getState().then((state) => {
      setOverlay(state.overlay)
      setShortcuts(state.shortcuts)
      setVersion(state.version)
      setUpdate(state.update)
      setUpdated(state.updated)
    })
    const stops = [desktop.onOverlayState(setOverlay), desktop.onUpdateState(setUpdate)]
    return () => stops.forEach((stop) => stop())
  }, [])

  return { overlay, shortcuts, setShortcuts, version, update, updated }
}
