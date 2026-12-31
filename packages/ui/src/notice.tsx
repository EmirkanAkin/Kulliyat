"use client"

import { useT } from "./language"

type Props = { text: string; action: string; onAction: () => void; onLater: () => void; className?: string }

/** Tek satırlık haber: kurtarma kodu ya da yeni sürüm. Ekranda aynı anda yalnız biri durur. */
export function Notice({ text, action, onAction, onLater, className = "" }: Props) {
  const t = useT()
  return (
    <div role="status" className={`flex items-center gap-1.5 rounded-xl border border-edge bg-panel py-2 pr-2 pl-4 text-[15px] shadow-[0_6px_20px_rgb(0_0_0/0.45)] md:gap-3 md:text-base ${className}`}>
      <p className="flex-1 leading-snug">{text}</p>
      <button type="button" onClick={onLater} className="min-h-11 px-3 font-semibold text-muted hover:text-ink">{t("Sonra")}</button>
      <button type="button" onClick={onAction} className="button-raised min-h-11 px-4">{action}</button>
    </div>
  )
}
