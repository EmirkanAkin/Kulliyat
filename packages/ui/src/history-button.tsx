"use client"

import { useEffect, useRef, useState } from "react"
import { historyDays, splitName, type Boss } from "../../core/src/index.js"
import { Icon } from "./icon"
import { nameLang } from "./look"
import { useT } from "./language"

/** Bossta ne zaman öldüğünü ve ne zaman kestiğini gösteren pencereyi açar. Geçmişi olmayan bossta görünmez. */
export function HistoryButton({ boss, className }: { boss: Boss; className: string }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  if (!boss.history.length) return null
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={t("{title}: geçmiş", { title: splitName(boss.name).title })} title={t("Geçmiş")} className={className}><Icon name="history" /></button>
      {open && <HistoryDialog boss={boss} onClose={() => setOpen(false)} />}
    </>
  )
}

function HistoryDialog({ boss, onClose }: { boss: Boss; onClose: () => void }) {
  const t = useT()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  const days = historyDays(boss)
  return (
    <dialog
      ref={dialog} onClose={onClose} aria-labelledby="history-title"
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close() }}
      className="m-auto w-[min(28rem,calc(100%-2.5rem))] overflow-hidden rounded-[22px] bg-panel text-ink shadow-2xl backdrop:bg-black/75"
    >
      <div className="flex max-h-[70vh] flex-col">
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4">
          <div className="min-w-0">
            <h2 id="history-title" lang={nameLang(boss, boss)} className="title text-3xl text-balance">{splitName(boss.name).title}</h2>
            <p className="mt-1.5 text-muted">{t("{n} ölüm", { n: boss.deaths })}</p>
          </div>
          <button type="button" onClick={() => dialog.current?.close()} aria-label={t("Kapat")} title={t("Kapat")} className="icon-raised size-11 shrink-0"><Icon name="x" /></button>
        </div>
        <div className="overflow-y-auto px-6 pb-5">
          {days.map((day, index) => (
            <details key={day.at} open={index === 0} className="group border-t">
              <summary className="flex min-h-15 cursor-pointer list-none items-center justify-between gap-4 py-2 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 leading-snug">
                  <span className="block font-semibold">{day.title || t("Tarihi bilinmeyen")}</span>
                  <span className="block text-sm text-muted">{day.range}</span>
                </span>
                <span className="flex items-center gap-3">
                  {day.deaths > 0 && <span className="font-semibold"><span className="title text-2xl text-accent">{day.deaths}</span> {t("ölüm", { n: day.deaths })}</span>}
                  <Icon name="chevron-down" size={18} className="text-muted transition-transform group-open:rotate-180" />
                </span>
              </summary>
              <ul className={`grid gap-2 pb-4 text-center text-sm ${day.at ? "grid-cols-4" : "grid-cols-2"}`}>
                {day.events.map(({ kind, text, time }, place) => (kind === "died"
                  ? <li key={place} className="rounded-lg bg-ground py-1.5"><span className="sr-only">{t(text)}: </span>{time}</li>
                  : <li key={place} className={`col-span-full flex justify-between rounded-lg bg-ground px-3 py-1.5 font-semibold ${kind === "slain" ? "text-accent" : ""}`}><span>{t(text)}</span> <span>{time}</span></li>))}
              </ul>
            </details>
          ))}
        </div>
      </div>
    </dialog>
  )
}
