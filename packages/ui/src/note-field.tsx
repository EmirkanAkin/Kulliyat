"use client"

import { useState } from "react"
import { NOTE_LIMIT } from "../../core/src/index.js"
import { useT } from "./language"

type Props = { value: string; canEdit: boolean; onSave: (text: string) => void; startOpen?: boolean; onClose?: () => void; className?: string }

/** Boss notu: taktik, zayıf nokta, build. Yazıya tıklanınca düzenlenir, dışarı tıklanınca kaydedilir. */
export function NoteField({ value, canEdit, onSave, startOpen = false, onClose, className = "" }: Props) {
  const [draft, setDraft] = useState<string | null>(startOpen ? value : null)
  const t = useT()
  const close = () => {
    setDraft(null)
    onClose?.()
  }
  if (draft !== null) {
    const save = () => {
      onSave(draft)
      close()
    }
    return (
      <textarea
        autoFocus aria-label={t("Boss notu")} rows={3} maxLength={NOTE_LIMIT} value={draft} placeholder={t("Taktik, zayıf nokta, build…")}
        onChange={(event) => setDraft(event.target.value)} onBlur={save}
        onFocus={(event) => event.target.setSelectionRange(draft.length, draft.length)}
        onKeyDown={(event) => {
          if (event.key === "Escape") close()
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) save()
        }}
        className={`field h-auto min-h-24 resize-y bg-ground py-3 text-base leading-snug ${className}`}
      />
    )
  }
  if (!canEdit) return value ? <p className={`leading-snug whitespace-pre-wrap text-muted ${className}`}>{value}</p> : null
  return (
    <button type="button" onClick={() => setDraft(value)} title={value ? t("Notu düzenle") : undefined} className={`min-h-11 text-left leading-snug whitespace-pre-wrap text-muted underline-offset-4 hover:text-ink ${value ? "" : "hover:underline"} ${className}`}>
      {value || t("Not ekle")}
    </button>
  )
}
