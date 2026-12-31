"use client"

import { formatDate, type Run } from "../../core/src/index.js"
import { Icon } from "./icon"
import { useT } from "./language"

/** Şimdiki tur ile biten turlar arasında geçiş. `value`: biten turun numarası, şimdikinde `null`. Tur yoksa görünmez. */
export function RunSelect({ runs, value, onChange }: { runs: Run[]; value: number | null; onChange: (number: number | null) => void }) {
  const t = useT()
  if (!runs.length) return null
  const label = (run: Run | undefined) => (run ? t("{n}. tur, {date}", { n: run.number, date: formatDate(run.endedAt, "date") }) : t("{n}. tur, sürüyor", { n: runs.length + 1 }))
  return (
    // Dar ekranda yalnız turun numarası yazar; tarihler açılan listededir.
    <span className="relative flex h-11 shrink-0 items-center gap-2 rounded-xl border border-edge bg-raised pr-3 pl-4 font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
      <span aria-hidden className="md:hidden">{t("{n}. tur", { n: value ?? runs.length + 1 })}</span>
      <span aria-hidden className="max-md:hidden">{label(runs.find(({ number }) => number === value))}</span>
      <Icon name="chevron-down" size={16} />
      <select
        aria-label={t("Tur")} value={value ?? ""} onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}
        className="absolute inset-0 size-full cursor-pointer bg-panel text-ink opacity-0 scheme-dark"
      >
        <option value="">{label(undefined)}</option>
        {runs.toReversed().map((run) => <option key={run.number} value={run.number}>{label(run)}</option>)}
      </select>
    </span>
  )
}
