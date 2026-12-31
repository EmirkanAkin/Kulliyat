"use client"

import { progressBars, type ProgressBar, type Tally } from "../../core/src/index.js"
import { useT } from "./language"

const Fill = ({ slain, total }: ProgressBar) => (
  <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-accent" style={{ width: `${(slain / total) * 100}%` }} /></span>
)

/** Ana boss, yan boss ve ek paket ilerlemesi. */
export function ProgressBars({ tally, className = "" }: { tally: Pick<Tally, "groups">; className?: string }) {
  const t = useT()
  return (
    <ul className={`flex gap-3.5 md:gap-7 ${className}`}>
      {progressBars(tally).map((bar) => (
        <li key={bar.kind} className="min-w-0 flex-1 md:w-[170px] md:flex-initial">
          <p className="mb-1.5 flex justify-between gap-2 text-sm whitespace-nowrap md:text-[15px]"><span className="truncate text-muted">{t(bar.label)}</span><span className="font-semibold">{bar.slain} / {bar.total}</span></p>
          <Fill {...bar} />
        </li>
      ))}
    </ul>
  )
}

/** Yalnız hikâyenin çubuğu; oyun kartlarında durur. */
export function StoryBar({ tally }: { tally: Pick<Tally, "groups"> }) {
  const t = useT()
  const [bar] = progressBars(tally)
  if (!bar) return null
  return (
    <span className="block">
      <Fill {...bar} />
      <span className="mt-1.5 block text-[15px] text-muted">{t(bar.label)} {bar.slain} / {bar.total}</span>
    </span>
  )
}
