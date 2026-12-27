"use client"

import { useState } from "react"
import { getLanguage, streamUrl, type TrackerStore } from "../../core/src/index.js"
import { useT } from "./language"
import { useTask } from "./task"

/** OBS'e yapıştırılacak adres. Adres ekranda açık yazmaz: yayındayken görünürse listeyi herkes izleyebilir. */
export function StreamBox({ tracker, disabled = false, site, prepare }: { tracker: TrackerStore; disabled?: boolean; site?: string; prepare?: () => Promise<unknown> }) {
  const [plain, setPlain] = useState(false)
  const [note, setNote] = useState("")
  const [shown, setShown] = useState("")
  const [asking, setAsking] = useState(false)
  const { busy, error, run } = useTask()
  const t = useT()

  const copy = (renew: boolean) =>
    run(async () => {
      setNote("")
      setShown("")
      setAsking(false)
      await prepare?.()
      const url = streamUrl(await tracker.streamKey({ renew }), { plain, site, language: getLanguage() })
      try {
        await navigator.clipboard.writeText(url)
        setNote(t(renew ? "Eski adres kapandı, yenisi kopyalandı." : "Adres kopyalandı."))
      } catch {
        setShown(url)
      }
    })

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted">{t("OBS'te kaynak olarak “Tarayıcı” ekle, adresi yapıştır. Boyutu 640 × 220 yap. Hangi cihazdan sayarsan say, yayında birkaç saniye içinde değişir.")}</p>
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input type="checkbox" checked={plain} onChange={(event) => setPlain(event.target.checked)} className="size-5 accent-(--accent) scheme-dark" />
        {t("Arkasında zemin olmasın")}
      </label>
      <button type="button" disabled={busy || disabled} onClick={() => copy(false)} className="button-accent">{t("Yayın adresini kopyala")}</button>
      {shown && <output className="rounded-xl bg-ground p-3 text-[15px] break-all select-all">{shown}</output>}
      <p role="status" className="text-[15px] empty:hidden">{note}</p>
      <p role="alert" className="text-[15px] text-accent empty:hidden">{error}</p>
      <p className="text-[15px] text-muted">
        {t("Adresi bilen listeni izleyebilir ama değiştiremez.")}{" "}
        <button type="button" disabled={busy || disabled} onBlur={() => setAsking(false)} onClick={() => (asking ? copy(true) : setAsking(true))} className="min-h-11 text-ink underline underline-offset-4 disabled:opacity-50">
          {t(asking ? "Eskisi çalışmayacak, emin misin?" : "Adresi değiştir")}
        </button>
      </p>
    </div>
  )
}
