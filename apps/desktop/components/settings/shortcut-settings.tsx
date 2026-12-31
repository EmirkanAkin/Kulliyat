"use client"

import { useState } from "react"
import { Check } from "lucide-react"
import { useT } from "@kulliyat/ui"
import { bridge, type ShortcutName, type useDesktop } from "@/lib/electron"

const ROWS: [ShortcutName, string][] = [
  ["death", "Öldüm"],
  ["slay", "Kestim"],
  ["undo", "Son işlemi geri al"],
  ["pause", "Süreyi durdur ya da sürdür"],
  ["overlay", "Paneli göster ya da gizle"],
]

export function ShortcutSettings({ desktop }: { desktop: ReturnType<typeof useDesktop> }) {
  const t = useT()
  const { shortcuts, setShortcuts } = desktop
  return (
    <section className="card space-y-4">
      <div>
        <h2 className="title text-[30px]">{t("Oyundaki tuşlar")}</h2>
        <p className="mt-2 text-muted">{t("Kutuya tıkla ve kullanacağın tuşa bas. Tuşlar yalnız oyundaki panel açıkken çalışır. Panel görünmüyorsa oyunu “kenarlıksız pencere” yap.")}</p>
      </div>
      {ROWS.map(([name, label]) => (
        <ShortcutField key={`${name}-${shortcuts[name]}`} name={name} label={t(label)} current={shortcuts[name]} onSaved={(value) => setShortcuts({ ...shortcuts, [name]: value })} />
      ))}
    </section>
  )
}

const MODIFIER_KEYS = ["Control", "Shift", "Alt", "Meta", "AltGraph"]
const ARROWS: Record<string, string> = { ArrowUp: "Up", ArrowDown: "Down", ArrowLeft: "Left", ArrowRight: "Right" }

/** Basılan tuşları "Ctrl+Shift+A" biçiminde yazar; yalnız Ctrl/Shift/Alt basılıysa bekler. */
function readKeys(event: React.KeyboardEvent) {
  if (MODIFIER_KEYS.includes(event.key)) return null
  const letter = /^(?:Key|Digit)(\w)$/.exec(event.code)?.[1]
  const key = letter ?? ARROWS[event.key] ?? (event.code === "Space" ? "Space" : event.key)
  return [event.ctrlKey && "Ctrl", event.altKey && "Alt", event.shiftKey && "Shift", key].filter(Boolean).join("+")
}

type FieldProps = { name: ShortcutName; label: string; current: string; onSaved: (value: string) => void }

function ShortcutField({ name, label, current, onSaved }: FieldProps) {
  const t = useT()
  const [value, setValue] = useState(current)
  const [error, setError] = useState("")
  const changed = value !== current

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    const result = await bridge()?.setShortcut(name, value)
    if (!result) setError(t("Kısayollar yalnız masaüstü uygulamasında çalışır."))
    else if (result.ok) onSaved(result.value)
    else setError(t(result.message, result.values))
  }

  return (
    <form onSubmit={save}>
      <label htmlFor={`shortcut-${name}`} className="mb-1.5 block font-medium">{label}</label>
      <div className="flex gap-2">
        <input
          id={`shortcut-${name}`}
          readOnly
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={`shortcut-error-${name}`}
          onKeyDown={(event) => {
            // Düz Tab ve Enter klavyeyle gezinmek içindir; kısayol olarak alınmaz.
            if (event.key === "Enter" || (event.key === "Tab" && !event.ctrlKey && !event.altKey && !event.shiftKey)) return
            event.preventDefault()
            const keys = readKeys(event)
            if (keys) {
              setValue(keys)
              setError("")
            }
          }}
          className="field bg-ground font-semibold"
        />
        <button type="submit" disabled={!changed} className="button-raised w-28">{changed ? t("Kaydet") : <Check className="size-4" aria-label={t("Kayıtlı")} />}</button>
      </div>
      <p id={`shortcut-error-${name}`} role="alert" className="mt-1.5 text-[15px] text-accent empty:hidden">{error}</p>
    </form>
  )
}
