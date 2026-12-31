"use client"

import { useState } from "react"
import { Copy } from "lucide-react"
import { RECOVERY_LENGTH, cleanCode, formatRecovery, t as translate } from "@kulliyat/core"
import { ConfirmDialog, Coop, useT, type Confirmation } from "@kulliyat/ui"
import type { ShowToast, useTracker } from "@/lib/hooks"
import { tracker } from "@/lib/tracker"

const messageOf = (error: unknown) => (error instanceof Error ? error.message : translate("Bir sorun oluştu."))

export function CoopView({ state, showToast }: { state: ReturnType<typeof useTracker>; showToast: ShowToast }) {
  const ready = state.status === "ready"
  return (
    <main className="min-h-0 flex-1 overflow-y-auto px-16 pt-8 pb-12">
      <Coop tracker={tracker} state={state} ready={ready} notify={(type, message) => showToast({ type, message })}>
        <Recovery ready={ready} count={state.bosses.length + state.past.length} showToast={showToast} />
      </Coop>
    </main>
  )
}

function Recovery({ ready, count, showToast }: { ready: boolean; count: number; showToast: ShowToast }) {
  const t = useT()
  const [saved, setSaved] = useState("")
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError("")
    try {
      await action()
    } catch (problem) {
      setError(messageOf(problem))
    }
    setBusy(false)
  }
  const recover = () =>
    run(async () => {
      await tracker.recover(code)
      setCode("")
      setSaved("")
      showToast({ type: "info", message: t("Kayıtların bu bilgisayara taşındı.") })
    })

  return (
    <section className="card col-span-2">
      <h2 className="title text-[30px]">{t("Kayıtların kaybolmasın")}</h2>
      <p className="mt-2 mb-4 text-muted">
        {t("Bilgisayarı değiştirirsen ya da uygulamanın verisi silinirse listen kurtarma koduyla geri gelir. Kodu bir yere yaz ve kimseyle paylaşma.")}
      </p>
      <div className="grid grid-cols-2 gap-6">
        {saved ? (
          <div className="flex items-center gap-3">
            <output className="flex h-13 flex-1 items-center justify-center rounded-xl bg-ground font-mono text-lg select-all">{formatRecovery(saved)}</output>
            <button type="button" className="button-raised h-13" onClick={() => navigator.clipboard.writeText(formatRecovery(saved)).then(() => showToast({ type: "info", message: t("Kurtarma kodu kopyalandı.") }), () => setError(t("Kod kopyalanamadı. Elle yazabilirsin.")))}>
              <Copy className="size-4" aria-hidden /> {t("Kopyala")}
            </button>
            <button
              type="button"
              disabled={busy}
              className="button-raised h-13"
              onClick={() => setConfirmation({
                title: t("Kod yenilensin mi?"),
                message: t("Eski kod bir daha çalışmaz. Yeni kodu bir yere yaz."),
                action: t("Yenile"),
                onConfirm: () => run(async () => setSaved(await tracker.recoveryCode({ renew: true }))),
              })}
            >
              {t("Yenile")}
            </button>
          </div>
        ) : (
          <button type="button" disabled={busy || !ready} onClick={() => run(async () => setSaved(await tracker.recoveryCode()))} className="button-accent h-13">
            {t("Kurtarma kodumu göster")}
          </button>
        )}
        <form
          className="flex items-center gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (!count) return void recover()
            setConfirmation({
              title: t("Kayıtlar taşınsın mı?"),
              message: t("Koddaki liste bu bilgisayara taşınır. Buradaki {n} boss kaydının yerine geçer ve o kayıtlara bir daha dönülemez.", { n: count }),
              action: t("Taşı"),
              onConfirm: recover,
            })
          }}
        >
          <input
            aria-label={t("Kurtarma kodu")}
            autoComplete="off"
            spellCheck={false}
            value={formatRecovery(code)}
            onChange={(event) => setCode(cleanCode(event.target.value, RECOVERY_LENGTH))}
            placeholder={t("Kurtarma kodun varsa yaz")}
            className="field flex-1 bg-ground font-mono"
          />
          <button type="submit" disabled={busy || !ready || code.length !== RECOVERY_LENGTH} className="button-raised h-13">{t("Geri getir")}</button>
        </form>
      </div>
      <p role="alert" className="mt-3 text-accent empty:hidden">{error}</p>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </section>
  )
}
