"use client"

import { useState } from "react"
import { RefreshCw } from "lucide-react"
import { bridge, type UpdateCheck, type UpdateState } from "@/lib/electron"

const RESULTS: Record<Exclude<UpdateCheck, "available">, string> = {
  current: "Güncel sürümdesin.",
  failed: "Bakılamadı. Bağlantını denetleyip yeniden dene.",
  unsupported: "Güncelleme yalnız indirdiğin exe ile çalışır.",
}
const UPDATE_TEXT: Record<Exclude<UpdateState["status"], "none">, (update: UpdateState) => string> = {
  available: ({ version }) => `${version} çıktı.`,
  downloading: ({ percent = 0 }) => `İndiriliyor, %${percent}`,
  restarting: () => "Kuruluyor, birazdan yeniden açılacak…",
  failed: ({ message = "" }) => message,
}

/** Kurulu sürüm, yenisi var mı ve varsa güncelleme düğmesi. */
export function VersionInfo({ version, update }: { version: string; update: UpdateState }) {
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<UpdateCheck | null>(null)
  const { status } = update
  const text = status !== "none" ? UPDATE_TEXT[status](update) : checking ? "Bakılıyor…" : result && result !== "available" ? RESULTS[result] : ""

  const check = async () => {
    setChecking(true)
    setResult((await bridge()?.checkUpdate().catch(() => "failed" as const)) ?? "unsupported")
    setChecking(false)
  }

  return (
    <section aria-label="Sürüm" className="flex items-center gap-5">
      <p className="text-right leading-snug">
        <span className="block font-semibold">Sürüm {version}</span>
        <span role="status" className="block text-[15px] text-muted">{text}</span>
      </p>
      {status === "none" ? (
        <button type="button" disabled={checking} onClick={check} className="button-raised min-h-11 px-4">
          <RefreshCw className={`size-4 ${checking ? "animate-spin" : ""}`} aria-hidden /> Güncelleme denetle
        </button>
      ) : (status === "available" || status === "failed") && (
        <button type="button" onClick={() => bridge()?.installUpdate()} className="button-accent min-h-11 px-4">{status === "failed" ? "Yeniden dene" : "Güncelle"}</button>
      )}
    </section>
  )
}
