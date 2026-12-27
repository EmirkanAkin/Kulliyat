"use client"

import { bridge, type UpdateState } from "@/lib/electron"

/** Üst çubuktaki güncelleme bildirimi. */
export function UpdateCard({ update, onLater }: { update: UpdateState; onLater: () => void }) {
  const { status, version, notes = [], percent = 0, message } = update
  return (
    <section aria-label="Güncelleme" className="absolute top-full right-0 mt-2 w-80 animate-rise rounded-[20px] border border-edge bg-panel p-5 shadow-2xl">
      <h2 className="title text-2xl">Külliyat {version}{status === "available" && " çıktı"}</h2>
      {status === "available" && notes.length > 0 && (
        <ul className="mt-3 max-h-56 list-disc space-y-1.5 overflow-y-auto pl-4 text-[15px] text-muted">
          {notes.map((note) => <li key={note}>{note}</li>)}
        </ul>
      )}
      {status === "failed" && <p role="alert" className="mt-2 text-accent">{message}</p>}
      {(status === "available" || status === "failed") && (
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onLater} className="button-raised min-h-11 flex-1 px-4">Sonra</button>
          <button type="button" onClick={() => bridge()?.installUpdate()} className="button-ink min-h-11 flex-1 px-4">{status === "failed" ? "Yeniden dene" : "Güncelle"}</button>
        </div>
      )}
      {status === "downloading" && (
        <>
          <p className="mt-2 text-muted">İndiriliyor, %{percent}</p>
          <div role="progressbar" aria-label="İndirme" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="mt-3 h-2 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-accent transition-[width]" style={{ width: `${percent}%` }} />
          </div>
        </>
      )}
      {status === "restarting" && <p role="status" className="mt-2 text-muted">Kuruluyor, birazdan yeniden açılacak…</p>}
    </section>
  )
}
