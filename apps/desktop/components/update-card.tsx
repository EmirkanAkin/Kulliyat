"use client"

import { Download } from "lucide-react"
import { bridge, type UpdateState } from "@/lib/electron"

export function UpdateCard({ update }: { update: UpdateState }) {
  const { status, version, notes = [], percent = 0, message } = update
  return (
    <section aria-label="Güncelleme" className="rounded-xl border border-gold/30 bg-gold/5 p-3 text-xs leading-relaxed">
      <p className="font-semibold text-gold">Yeni sürüm: {version}</p>
      {status === "available" && notes.length > 0 && (
        <ul className="mt-1.5 max-h-40 list-disc space-y-1 overflow-y-auto pl-4 text-muted-foreground">
          {notes.map((note) => <li key={note}>{note}</li>)}
        </ul>
      )}
      {status === "failed" && <p role="alert" className="mt-1 text-danger">{message}</p>}
      {(status === "available" || status === "failed") && (
        <button
          type="button"
          onClick={() => bridge()?.installUpdate()}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-gold px-3 py-2 font-semibold text-neutral-950 transition hover:brightness-110"
        >
          <Download className="h-4 w-4" aria-hidden />
          {status === "failed" ? "Yeniden dene" : "Güncelle"}
        </button>
      )}
      {status === "downloading" && (
        <>
          <p className="mt-1 text-muted-foreground">İndiriliyor… %{percent}</p>
          <div role="progressbar" aria-label="İndirme" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-gold transition-[width]" style={{ width: `${percent}%` }} />
          </div>
        </>
      )}
      {status === "restarting" && <p role="status" className="mt-1 text-muted-foreground">Kuruluyor, birazdan yeniden açılacak…</p>}
    </section>
  )
}
