"use client"

import { useEffect, useState } from "react"
import { X } from "lucide-react"
import { bridge, type ShortcutName, type useDesktop } from "@/lib/electron"

const ROWS: [ShortcutName, string][] = [
  ["death", "Öldüm"],
  ["slay", "Kestim"],
  ["undo", "Son işlemi geri al"],
]

/** Oyun koluyla sayma: her işlem için koldan seçilen tuş takımı. */
export function PadSettings({ desktop }: { desktop: ReturnType<typeof useDesktop> }) {
  const { combos, setCombos } = desktop
  const [recording, setRecording] = useState<ShortcutName | null>(null)
  const [error, setError] = useState<{ name: ShortcutName; message: string } | null>(null)

  // Ayarlardan çıkılınca bekleyen seçim bırakılır.
  useEffect(() => () => bridge()?.cancelCombo(), [])

  const apply = async (name: ShortcutName, action: "recordCombo" | "clearCombo") => {
    const desktopBridge = bridge()
    if (!desktopBridge) return setError({ name, message: "Oyun kolu yalnız masaüstü uygulamasında çalışır." })
    setError(null)
    if (action === "recordCombo") setRecording(name)
    const result = await desktopBridge[action](name)
    if (result?.ok) setCombos(result.labels)
    else if (result?.message) setError({ name, message: result.message })
    if (action === "recordCombo") setRecording((now) => (now === name ? null : now))
  }

  return (
    <section className="card">
      <h2 className="title text-[30px]">Oyun kolu</h2>
      <p className="mt-2 mb-3 text-muted">İki tuş seç. Oyunda ikisini birlikte yarım saniye basılı tutunca sayılır. Oyunun kendi kullandığı bir ikili seçme.</p>
      <ul>
        {ROWS.map(([name, label]) => (
          <li key={name} className="border-t py-2">
            <div className="flex min-h-11 items-center gap-2">
              <span className="flex-1 font-medium">{label}</span>
              {recording === name ? (
                <button type="button" onClick={() => bridge()?.cancelCombo()} className="button-accent min-h-11 px-4"><span role="status">Koldan iki tuşa birlikte bas…</span></button>
              ) : (
                <>
                  <button type="button" onClick={() => apply(name, "recordCombo")} aria-label={`${label}: koldan tuş seç`} className="button-raised min-h-11 px-4">{combos[name] ?? "Tuş seç"}</button>
                  {combos[name] && <button type="button" onClick={() => apply(name, "clearCombo")} aria-label={`${label}: kol tuşlarını kaldır`} title="Kaldır" className="icon-button hover:bg-ground"><X className="size-[18px]" /></button>}
                </>
              )}
            </div>
            {error?.name === name && <p role="alert" className="pb-1 text-[15px] text-accent">{error.message}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}
