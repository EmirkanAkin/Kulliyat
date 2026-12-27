"use client"

import { useState } from "react"
import { t } from "../../core/src/index.js"

export type Notify = (type: "info" | "error", message: string) => void

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : t("Bir sorun oluştu."))

/** Sunucuya giden işlemlerin bekleme ve hata durumu. */
export function useTask() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const run = async (action: () => Promise<void> | void) => {
    setBusy(true)
    setError("")
    try {
      await action()
    } catch (problem) {
      setError(messageOf(problem))
    }
    setBusy(false)
  }
  return { busy, error, run }
}

/** Dosyayı indirir; masaüstünde Windows nereye kaydedileceğini sorar. */
export function download(content: Blob, name: string) {
  const url = URL.createObjectURL(content)
  Object.assign(document.createElement("a"), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** "2026-12-27": dosya adları tarihe göre sıralansın diye. */
export const fileDate = (at: number) => new Date(at).toLocaleDateString("sv-SE")
