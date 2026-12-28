"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { readHistory, splitName, type Boss } from "../../core/src/index.js"
import { nameLang } from "./look"
import { useT } from "./language"

const Icon = ({ children }: { children: ReactNode }) => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)

/** Bossta ne zaman öldüğünü ve ne zaman kestiğini gösteren pencereyi açar. Geçmişi olmayan bossta görünmez. */
export function HistoryButton({ boss, className }: { boss: Boss; className: string }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  if (!boss.history.length) return null
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={t("{title}: geçmiş", { title: splitName(boss.name).title })} title={t("Geçmiş")} className={className}><Icon><path d="M3.5 12a8.5 8.5 0 1 0 2.7-6.2L3.5 8.4M3.5 4v4.4h4.4M12 7.5V12l3 2" /></Icon></button>
      {open && <HistoryDialog boss={boss} onClose={() => setOpen(false)} />}
    </>
  )
}

function HistoryDialog({ boss, onClose }: { boss: Boss; onClose: () => void }) {
  const t = useT()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  const { events, older } = readHistory(boss)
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
          <button type="button" onClick={() => dialog.current?.close()} aria-label={t("Kapat")} title={t("Kapat")} className="icon-raised size-11 shrink-0"><Icon><path d="M18 6 6 18M6 6l12 12" /></Icon></button>
        </div>
        <ul className="overflow-y-auto px-6 pb-5">
          {events.map(({ kind, text, when }, index) => (
            <li key={index} className="flex min-h-11 items-center justify-between gap-4 border-t">
              <span className={kind === "slain" ? "font-semibold text-accent" : "font-medium"}>{t(text)}</span>
              <span className="text-[15px] text-muted tabular-nums">{when}</span>
            </li>
          ))}
          {older > 0 && <li className="border-t pt-3 text-[15px] text-muted">{t("Daha eski {n} kayıt var.", { n: older })}</li>}
        </ul>
      </div>
    </dialog>
  )
}
