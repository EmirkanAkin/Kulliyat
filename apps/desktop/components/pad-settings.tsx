"use client"

import { useEffect, useState } from "react"
import { X } from "lucide-react"
import type { Translate, Values } from "@kulliyat/core"
import { useT } from "@kulliyat/ui"
import { bridge, type ShortcutName, type useDesktop } from "@/lib/electron"

const ROWS: [ShortcutName, string][] = [
  ["death", "Öldüm"],
  ["slay", "Kestim"],
  ["undo", "Son işlemi geri al"],
]

/** "xbox:LB" + "kol:5" → "LB + 5. tuş" */
const comboText = (combo: string[], t: Translate) => combo.map((button) => {
  const name = button.slice(button.indexOf(":") + 1)
  return /^kol:\d+$/.test(button) ? t("{n}. tuş", { n: name }) : t(name)
}).join(" + ")

/** Oyun koluyla sayma: her işlem için koldan seçilen tuş takımı. */
export function PadSettings({ desktop }: { desktop: ReturnType<typeof useDesktop> }) {
  const t = useT()
  const { combos, setCombos } = desktop
  const [recording, setRecording] = useState<ShortcutName | null>(null)
  const [error, setError] = useState<{ name: ShortcutName; message: string; values?: Values } | null>(null)

  // Ayarlardan çıkılınca bekleyen seçim bırakılır.
  useEffect(() => () => bridge()?.cancelCombo(), [])

  const apply = async (name: ShortcutName, action: "recordCombo" | "clearCombo") => {
    const desktopBridge = bridge()
    if (!desktopBridge) return setError({ name, message: "Oyun kolu yalnız masaüstü uygulamasında çalışır." })
    setError(null)
    if (action === "recordCombo") setRecording(name)
    const result = await desktopBridge[action](name)
    if (result?.ok) setCombos(result.combos)
    else if (result?.message) setError({ name, ...result })
    if (action === "recordCombo") setRecording((now) => (now === name ? null : now))
  }

  return (
    <section className="card">
      <h2 className="title text-[30px]">{t("Oyun kolu")}</h2>
      <p className="mt-2 mb-3 text-muted">{t("İki tuş seç. Oyunda ikisini birlikte yarım saniye basılı tutunca sayılır. Oyunun kendi kullandığı bir ikili seçme.")}</p>
      <ul>
        {ROWS.map(([name, label]) => {
          const combo = combos[name]
          return (
            <li key={name} className="border-t py-2">
            <div className="flex min-h-11 items-center gap-2">
              <span className="flex-1 font-medium">{t(label)}</span>
              {recording === name ? (
                <button type="button" onClick={() => bridge()?.cancelCombo()} className="button-accent min-h-11 px-4"><span role="status">{t("Koldan iki tuşa birlikte bas…")}</span></button>
              ) : (
                <>
                  <button type="button" onClick={() => apply(name, "recordCombo")} aria-label={t("{label}: koldan tuş seç", { label: t(label) })} className="button-raised min-h-11 px-4">{combo ? comboText(combo, t) : t("Tuş seç")}</button>
                  {combo && <button type="button" onClick={() => apply(name, "clearCombo")} aria-label={t("{label}: kol tuşlarını kaldır", { label: t(label) })} title={t("Kaldır")} className="icon-button hover:bg-ground"><X className="size-[18px]" /></button>}
                </>
              )}
            </div>
            {error?.name === name && <p role="alert" className="pb-1 text-[15px] text-accent">{t(error.message, error.values)}</p>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
