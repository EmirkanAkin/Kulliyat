"use client"

import { useEffect, useRef } from "react"

export type Confirmation = { title: string; message: string; action: string; onConfirm: () => void }

/** Tarayıcının kendi iletişim kutusu: odağı içeride tutar, Esc ile kapanır. */
export function ConfirmDialog({ confirmation, onClose }: { confirmation: Confirmation | null; onClose: () => void }) {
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
      className="m-auto w-full max-w-sm rounded-2xl border border-gold/30 bg-neutral-950 p-6 text-foreground shadow-2xl backdrop:bg-black/70"
    >
      <h2 id="confirm-title" className="mb-2 text-lg font-semibold">{confirmation?.title}</h2>
      <p className="mb-6 text-sm leading-relaxed text-neutral-300">{confirmation?.message}</p>
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onClose} className="button-plain">Vazgeç</button>
        <button
          type="button"
          className="button-danger"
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
