"use client"

import { useRef, useState } from "react"
import { readBackup, type Backup, type TrackerStore } from "../../core/src/index.js"
import { download, fileDate, useTask, type Notify } from "./task"

const MAX_BYTES = 60_000_000

/** Listeyi dosya olarak alma ve dosyadan geri yükleme. */
export function BackupBox({ tracker, canEdit, count, notify }: { tracker: TrackerStore; canEdit: boolean; count: number; notify: Notify }) {
  const [found, setFound] = useState<Backup | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const { busy, error, run } = useTask()

  const save = () => download(new Blob([JSON.stringify(tracker.backup())], { type: "application/json" }), `Kulliyat-yedek-${fileDate(Date.now())}.json`)
  const read = (file: File | undefined) =>
    run(async () => {
      setFound(null)
      if (!file) return
      if (file.size > MAX_BYTES) throw new Error("Bu dosya bir Külliyat yedeği değil.")
      const backup = readBackup(await file.text())
      if (!backup.bosses.length && !backup.games.length) throw new Error("Bu yedek boş.")
      setFound(backup)
    })
  const restore = () =>
    run(async () => {
      if (!found) return
      await tracker.restoreBackup(found)
      setFound(null)
      notify("info", "Yedek yüklendi.")
    })

  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted">Bütün oyunların, bossların, ölümlerin ve notların tek dosyada. Kurtarma kodundan farkı: dosya sende durur.</p>
      {found ? (
        <>
          <p>
            {found.savedAt && `${new Date(found.savedAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })} tarihli yedekte `}{found.bosses.length} boss kaydı var. Listendeki aynı bossların yerine geçer, ötekilere dokunulmaz.
          </p>
          <div className="flex gap-3">
            <button type="button" disabled={busy} onClick={() => setFound(null)} className="button-raised flex-1">Vazgeç</button>
            <button type="button" disabled={busy} onClick={restore} className="button-accent flex-1">{busy ? "Yükleniyor…" : "Yükle"}</button>
          </div>
        </>
      ) : (
        <div className="flex gap-3">
          <button type="button" disabled={!count} onClick={save} className="button-raised flex-1 px-3">Yedeği kaydet</button>
          {canEdit && <button type="button" disabled={busy} onClick={() => input.current?.click()} className="button-raised flex-1 px-3">Yedekten yükle</button>}
        </div>
      )}
      <input ref={input} type="file" accept=".json,application/json" aria-label="Yedek dosyası" className="hidden" onChange={(event) => { read(event.target.files?.[0]); event.target.value = "" }} />
      <p role="alert" className="text-[15px] text-accent empty:hidden">{error}</p>
    </div>
  )
}
