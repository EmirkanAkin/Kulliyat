"use client"

import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import type { LibraryGame } from "@kulliyat/core"
import { BackupBox, Cover, paletteStyle } from "@kulliyat/ui"
import { ConfirmDialog, type Confirmation } from "@/components/confirm-dialog"
import { PadSettings } from "@/components/pad-settings"
import { ShortcutSettings } from "@/components/shortcut-settings"
import { VersionInfo } from "@/components/version-info"
import type { useDesktop } from "@/lib/electron"
import type { ShowToast } from "@/lib/hooks"
import { tracker } from "@/lib/tracker"

type Props = { library: LibraryGame[]; count: number; canEdit: boolean; desktop: ReturnType<typeof useDesktop>; showToast: ShowToast; onAddGame: () => void }

export function SettingsView({ library, count, canEdit, desktop, showToast, onAddGame }: Props) {
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const askRemove = (game: LibraryGame) => setConfirmation({
    title: `${game.title} silinsin mi?`,
    message: "Oyun listenden çıkar; o oyundaki bütün ölüm, süre ve boss kayıtları geri gelmemek üzere silinir.",
    action: "Oyunu sil",
    onConfirm: () => tracker.removeGame(game.id),
  })
  const askReset = () => setConfirmation({
    title: "Her şey silinsin mi?",
    message: "Bütün oyunların, bossların, ölümlerin ve kurtarma kodun sunucudan ve bu bilgisayardan silinir. Listene bağlı cihazlar da ayrılır. Geri alınamaz.",
    action: "Hepsini sil",
    onConfirm: async () => {
      try {
        await tracker.deleteEverything()
        location.reload()
      } catch (error) {
        showToast({ type: "error", message: error instanceof Error ? error.message : "Silinemedi. Yeniden dene." })
      }
    },
  })

  return (
    <main className="min-h-0 flex-1 overflow-y-auto px-16 pt-8 pb-12">
      <div className="mb-7 flex items-center justify-between gap-6">
        <h1 className="title text-[64px]">Ayarlar</h1>
        {desktop.version && <VersionInfo version={desktop.version} update={desktop.update} />}
      </div>
      <div className="grid grid-cols-2 items-start gap-6">
        <div className="grid gap-6">
          <ShortcutSettings desktop={desktop} />
          <section className="card">
            <h2 className="title mb-2 text-[30px]">Yedek</h2>
            <BackupBox tracker={tracker} canEdit={canEdit} count={count} notify={(type, message) => showToast({ type, message })} />
            <button type="button" onClick={askReset} className="mt-4 min-h-11 text-[15px] text-muted underline-offset-4 hover:text-ink hover:underline">Bütün kayıtlarımı sil</button>
          </section>
        </div>
        <div className="grid gap-6">
          <PadSettings desktop={desktop} />
          <section className="card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="title text-[30px]">Oyunların</h2>
              {canEdit && <button type="button" onClick={onAddGame} className="button-raised min-h-11 px-4"><Plus className="size-4" aria-hidden /> Oyun ekle</button>}
            </div>
            {library.length ? (
              <ul>
                {library.map((game) => (
                  <li key={game.id} className="flex items-center gap-4 border-t py-2">
                    <span style={paletteStyle(game)}><Cover game={game} className="block h-[46px] w-8 rounded-md" /></span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span lang={game.custom ? "tr" : "en"} className="block truncate font-medium">{game.title}</span>
                      <span className="text-[15px] text-muted">{game.deaths} ölüm, {game.slain} / {game.bosses.length} kesildi</span>
                    </span>
                    {canEdit && <button type="button" onClick={() => askRemove(game)} aria-label={`${game.title} oyununu sil`} title="Sil" className="icon-button hover:bg-ground"><Trash2 className="size-[18px]" /></button>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">Henüz oyun yok.</p>
            )}
            {!canEdit && <p className="mt-2 text-[15px] text-muted">Yoldaşının listesini izlerken oyun ekleyip silemezsin.</p>}
          </section>
        </div>
      </div>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </main>
  )
}
