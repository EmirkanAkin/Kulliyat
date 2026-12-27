"use client"

import { useEffect, useRef } from "react"
import { useT } from "@kulliyat/ui"

export type Confirmation = { title: string; message: string; action: string; onConfirm: () => void }

/** Tarayıcının kendi iletişim kutusu: odağı içeride tutar, Esc ile kapanır. */
export function ConfirmDialog({ confirmation, onClose }: { confirmation: Confirmation | null; onClose: () => void }) {
  const t = useT()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (confirmation) dialog.current?.showModal()
    else dialog.current?.close()
  }, [confirmation])

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="confirm-title"
      className="m-auto w-full max-w-md rounded-[22px] bg-panel p-6 text-ink shadow-2xl backdrop:bg-black/75"
    >
      <h2 id="confirm-title" className="title mb-3 text-3xl">{confirmation?.title}</h2>
      <p className="mb-6 text-muted">{confirmation?.message}</p>
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onClose} className="button-raised">{t("Vazgeç")}</button>
        <button
          type="button"
          className="button-accent"
          onClick={() => {
            confirmation?.onConfirm()
            onClose()
          }}
        >
          {confirmation?.action}
        </button>
      </div>
    </dialog>
  )
}
