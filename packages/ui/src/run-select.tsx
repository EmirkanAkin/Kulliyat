"use client"

import { formatDate, type Run } from "../../core/src/index.js"
import { useT } from "./language"

/** Şimdiki tur ile biten turlar arasında geçiş. `value`: biten turun numarası, şimdikinde `null`. Tur yoksa görünmez. */
export function RunSelect({ runs, value, onChange }: { runs: Run[]; value: number | null; onChange: (number: number | null) => void }) {
  const t = useT()
  if (!runs.length) return null
  return (
    <select
      aria-label={t("Tur")} value={value ?? ""} onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}
      className="h-11 shrink-0 cursor-pointer rounded-xl border border-edge bg-raised px-3.5 font-medium text-ink scheme-dark hover:border-ink"
    >
      <option value="">{t("{n}. tur, sürüyor", { n: runs.length + 1 })}</option>
      {runs.toReversed().map(({ number, endedAt }) => <option key={number} value={number}>{t("{n}. tur, {date}", { n: number, date: formatDate(endedAt, "date") })}</option>)}
    </select>
  )
}
