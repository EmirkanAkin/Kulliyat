"use client"

import { useEffect, useRef, useState } from "react"
import { DEATH_LIMIT } from "../../core/src/index.js"
import { useT } from "./language"

/** Ölüm sayısını elle yazma penceresi. */
export function CountDialog({ name, deaths, onSave, onClose }: { name: string; deaths: number; onSave: (deaths: number) => void; onClose: () => void }) {
  const t = useT()
  const dialog = useRef<HTMLDialogElement>(null)
  const [value, setValue] = useState(String(deaths))
  useEffect(() => dialog.current?.showModal(), [])
  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="count-title" className="m-auto w-[min(26rem,calc(100%-2.5rem))] rounded-[22px] bg-panel p-6 text-ink shadow-2xl backdrop:bg-black/75">
      <form onSubmit={(event) => { event.preventDefault(); if (value) onSave(Number(value)); dialog.current?.close() }}>
        <h2 id="count-title" className="title mb-2 text-3xl text-balance">{name}</h2>
        <p className="text-muted">{t("Külliyat'tan önceki ölümlerini de buraya yazabilirsin.")}</p>
        <input
          autoFocus inputMode="numeric" aria-label={t("Ölüm sayısı")} maxLength={String(DEATH_LIMIT).length} value={value} onFocus={(event) => event.target.select()}
          onChange={(event) => setValue(event.target.value.replace(/\D/g, ""))}
          className="title my-5 h-24 w-full rounded-xl border border-edge bg-ground text-center text-[64px] text-accent focus:border-accent focus:outline-none"
        />
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => dialog.current?.close()} className="button-raised">{t("Vazgeç")}</button>
          <button type="submit" disabled={!value} className="button-accent">{t("Kaydet")}</button>
        </div>
      </form>
    </dialog>
  )
}
