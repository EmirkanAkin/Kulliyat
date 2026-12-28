"use client"

import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { LANGUAGES, progressText, type LibraryGame } from "@kulliyat/core"
import { BackupBox, Cover, nameLang, paletteStyle, useLanguage, useT } from "@kulliyat/ui"
import { ConfirmDialog, type Confirmation } from "@/components/confirm-dialog"
import { PadSettings } from "@/components/pad-settings"
import { ShortcutSettings } from "@/components/shortcut-settings"
import { VersionInfo } from "@/components/version-info"
import { AVAILABLE } from "@/lib/death-screen"
import { bridge, type useDesktop } from "@/lib/electron"
import type { ShowToast } from "@/lib/hooks"
import { chooseLanguage } from "@/lib/language"
import { tracker } from "@/lib/tracker"

type Props = { library: LibraryGame[]; count: number; canEdit: boolean; watching: boolean; desktop: ReturnType<typeof useDesktop>; showToast: ShowToast; onAddGame: () => void }

export function SettingsView({ library, count, canEdit, watching, desktop, showToast, onAddGame }: Props) {
  const t = useT()
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const askRemove = (game: LibraryGame) => setConfirmation({
    title: t("{name} silinsin mi?", { name: game.title }),
    message: t("Oyun listenden çıkar; o oyundaki bütün ölüm, süre ve boss kayıtları geri gelmemek üzere silinir."),
    action: t("Oyunu sil"),
    onConfirm: () => tracker.removeGame(game.id),
  })
  const askReset = () => setConfirmation({
    title: t("Her şey silinsin mi?"),
    message: t("Oyunların, bossların, ölümlerin ve kurtarma kodun sunucudan ve bu bilgisayardan silinir. Listene bağlı cihazlar da ayrılır. Geri alınamaz."),
    action: t("Hepsini sil"),
    onConfirm: async () => {
      try {
        await tracker.deleteEverything()
        location.reload()
      } catch (error) {
        showToast({ type: "error", message: error instanceof Error ? error.message : t("Silinemedi. Yeniden dene.") })
      }
    },
  })

  return (
    <main className="min-h-0 flex-1 overflow-y-auto px-16 pt-8 pb-12">
      <div className="mb-7 flex items-center justify-between gap-6">
        <h1 className="title text-[64px]">{t("Ayarlar")}</h1>
        {desktop.version && <VersionInfo version={desktop.version} update={desktop.update} />}
      </div>
      <div className="grid grid-cols-2 items-start gap-6">
        <div className="grid gap-6">
          <ShortcutSettings desktop={desktop} />
          {AVAILABLE && <AutoDeath on={desktop.autoDeath} undoKey={desktop.shortcuts.undo} />}
          <section className="card">
            <h2 className="title mb-2 text-[30px]">{t("Yedek")}</h2>
            <BackupBox tracker={tracker} canEdit={canEdit} count={count} notify={(type, message) => showToast({ type, message })} />
            <button type="button" onClick={askReset} className="mt-4 min-h-11 text-[15px] text-muted underline-offset-4 hover:text-ink hover:underline">{t("Bütün kayıtlarımı sil")}</button>
          </section>
        </div>
        <div className="grid gap-6">
          <PadSettings desktop={desktop} />
          <section className="card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="title text-[30px]">{t("Oyunların")}</h2>
              {canEdit && <button type="button" onClick={onAddGame} className="button-raised min-h-11 px-4"><Plus className="size-4" aria-hidden /> {t("Oyun ekle")}</button>}
            </div>
            {library.length ? (
              <ul>
                {library.map((game) => (
                  <li key={game.id} className="flex items-center gap-4 border-t py-2">
                    <span style={paletteStyle(game)}><Cover game={game} className="block h-[46px] w-8 rounded-md" /></span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span lang={nameLang(game)} className="block truncate font-medium">{game.title}</span>
                      <span className="text-[15px] text-muted">{t("{n} ölüm", { n: game.deaths })}, {progressText(game)}</span>
                    </span>
                    {canEdit && <button type="button" onClick={() => askRemove(game)} aria-label={t("{title} oyununu sil", { title: game.title })} title={t("Sil")} className="icon-button hover:bg-ground"><Trash2 className="size-[18px]" /></button>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">{t("Henüz oyun yok.")}</p>
            )}
            {watching && <p className="mt-2 text-[15px] text-muted">{t("Yoldaşının listesini izlerken oyun ekleyip silemezsin.")}</p>}
          </section>
          <LanguageChoice />
        </div>
      </div>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </main>
  )
}

function Choice<Id extends string>({ label, options, value, onChange }: { label: string; options: Record<Id, string>; value: Id; onChange: (id: Id) => void }) {
  return (
    <div role="group" aria-label={label} className="flex h-11 shrink-0 items-center rounded-xl border border-edge bg-raised px-1">
      {(Object.entries(options) as [Id, string][]).map(([id, name]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={`h-9 rounded-lg px-3.5 font-medium transition-colors ${value === id ? "bg-ink text-ground" : "text-ink hover:bg-ground/40"}`}>{name}</button>
      ))}
    </div>
  )
}

/** Ölümü ekrandaki yazıdan sayma denemesi. */
function AutoDeath({ on, undoKey }: { on: boolean; undoKey: string }) {
  const t = useT()
  return (
    <section className="card">
      <div className="flex items-center justify-between gap-6">
        <div>
          <h2 className="title text-[30px]">{t("Kendiliğinden say")}</h2>
          <p className="mt-1 text-[15px] text-accent">{t("Deneysel")}</p>
        </div>
        <Choice label={t("Kendiliğinden say")} options={{ off: t("Kapalı"), on: t("Açık") }} value={on ? "on" : "off"} onChange={(id) => bridge()?.setAutoDeath(id === "on")} />
      </div>
      <p className="mt-3 text-muted">{t("Oyundaki panel açıkken ekranda “YOU DIED” yazınca ölümü sayar. Elden Ring, Dark Souls, Demon's Souls ve Bloodborne'da çalışır. Yanlış sayarsa {key} ile geri al.", { key: undoKey })}</p>
      <p className="mt-2 text-muted">{t("Oyuna dokunmaz, yalnız ekrana bakar. Görüntü saklanmaz ve bilgisayarından çıkmaz.")}</p>
    </section>
  )
}

function LanguageChoice() {
  const t = useT()
  const current = useLanguage()
  return (
    <section className="card flex items-center justify-between gap-6">
      <h2 className="title text-[30px]">{t("Dil")}</h2>
      <Choice label={t("Dil")} options={LANGUAGES} value={current} onChange={chooseLanguage} />
    </section>
  )
}
