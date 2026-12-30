"use client"

import { useEffect } from "react"
import { useT } from "./language"

/** Ekran çizilirken beklenmedik bir hata çıkınca boş sayfanın yerine geçer. Kayıtlar sunucuda durduğu için yenilemek yeter. */
export function ErrorScreen({ error, className = "min-h-dvh bg-ground" }: { error: Error; className?: string }) {
  const t = useT()
  useEffect(() => console.error(error), [error])
  return (
    <main role="alert" className={`flex flex-col items-center justify-center gap-6 p-6 text-center text-ink ${className}`}>
      <p className="title text-4xl">{t("Bir sorun oluştu.")}</p>
      <button type="button" onClick={() => location.reload()} className="button-accent">{t("Yeniden dene")}</button>
    </main>
  )
}
