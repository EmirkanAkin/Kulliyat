"use client"

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { buildLibrary, t, type Notice, type TrackerState } from "@kulliyat/core"
import { tracker } from "./tracker"

const INITIAL: TrackerState = {
  status: "loading", error: null, uid: null, ownId: null, worldId: null, role: "owner", offline: false, remindRecovery: false,
  bosses: [], past: [], games: [], activeGame: null, tracked: null, members: [],
}
const noop = () => () => {}
const TOAST_MS = 3200

export function useTracker() {
  const state = useSyncExternalStore(tracker?.subscribe ?? noop, tracker?.getState ?? (() => INITIAL), () => INITIAL)
  const library = useMemo(() => buildLibrary(state.games, state.bosses, state.past), [state.games, state.bosses, state.past])
  return { ...state, library, canEdit: state.status === "ready" && state.role !== "observer" }
}

/** İki tıkla onaylanan düğme: ilk tık sorar, bir süre sonra vazgeçer. */
export function useConfirm(ms = 3500): [boolean, (asking: boolean) => void] {
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    if (!asking) return
    const timer = setTimeout(() => setAsking(false), ms)
    return () => clearTimeout(timer)
  }, [asking, ms])
  return [asking, setAsking]
}

export type ShowToast = (toast: Notice) => void

export function useToast(): [Notice | null, ShowToast] {
  const [toast, setToast] = useState<Notice | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const show = useCallback<ShowToast>((next) => {
    clearTimeout(timer.current)
    setToast(next)
    timer.current = setTimeout(() => setToast(null), TOAST_MS)
  }, [])

  useEffect(() => {
    const stop = tracker.onNotice(show)
    return () => {
      stop()
      clearTimeout(timer.current)
    }
  }, [show])
  return [toast, show]
}

/** Çekirdekteki işlemler geçersiz girişte hata fırlatır; mesajı kullanıcıya gösterir. */
export function attempt(action: () => void, showToast: ShowToast) {
  try {
    action()
    return true
  } catch (error) {
    showToast({ type: "error", message: error instanceof Error ? error.message : t("Bir sorun oluştu.") })
    return false
  }
}
