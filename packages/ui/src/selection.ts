"use client"

import { useEffect, useState } from "react"
import { NO_CHOICE, currentView, followTracked, type Choice, type LibraryGame, type TrackerState } from "../../core/src/index.js"

function read(key: string): Choice {
  try {
    return { ...NO_CHOICE, ...JSON.parse(localStorage.getItem(key) ?? "{}") }
  } catch {
    return NO_CHOICE
  }
}

/** Ekrandaki oyun ve boss. `key` verilirse seçim tarayıcıda saklanır ve sayfa kaldığı bossla açılır. */
export function useSelection(state: TrackerState & { library: LibraryGame[] }, key?: string) {
  const [saved, setChoice] = useState<Choice>(() => (key && typeof window !== "undefined" ? read(key) : NO_CHOICE))
  const choice = followTracked(saved, state)
  if (choice !== saved) setChoice(choice)
  useEffect(() => {
    if (key && choice !== NO_CHOICE) localStorage.setItem(key, JSON.stringify(choice))
  }, [key, choice])
  return {
    ...currentView(state, choice),
    select: (game: string, boss: string | null = null) => setChoice({ game, boss, tracked: state.tracked }),
  }
}
