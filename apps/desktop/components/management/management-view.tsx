"use client"

import { useState } from "react"
import { EyeOff, Trash2 } from "lucide-react"
import type { LibraryGame } from "@kulliyat/core"
import { ConfirmDialog, type Confirmation } from "@/components/confirm-dialog"
import { PageHeader } from "@/components/page-header"
import type { useDesktop } from "@/lib/electron"
import type { ShowToast } from "@/lib/hooks"
import { tracker } from "@/lib/tracker"
import { BossForm, GameForm } from "./add-forms"
import { Packages } from "./packages"
import { ShortcutSettings } from "./shortcut-settings"

type Props = { library: LibraryGame[]; canEdit: boolean; desktop: ReturnType<typeof useDesktop>; showToast: ShowToast }

export function ManagementView({ library, canEdit, desktop, showToast }: Props) {
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)

  const askRemove = (game: LibraryGame) => setConfirmation({
    title: `${game.title} silinsin mi?`,
    message: "Oyun kütüphaneden çıkar; o oyundaki bütün ölüm, süre ve zafer kayıtları kalıcı olarak silinir.",
    action: "Oyunu sil",
    onConfirm: () => tracker.removeGame(game.id),
  })
  const askReset = () => setConfirmation({
    title: "Bütün kayıtlar silinsin mi?",
    message: "Bu dünyadaki bütün oyunlar, bosslar ve ölümler kalıcı olarak silinir. Bağlı cihazlarda da silinir ve geri alınamaz.",
    action: "Hepsini sil",
    onConfirm: async () => {
      if (await tracker.reset()) showToast({ type: "info", message: "Bütün kayıtlar silindi." })
    },
  })

  return (
    <div className="flex-1 overflow-y-auto">
      <PageHeader title="Yönetim" description="Oyunlar, bosslar ve kısayollar" />
      <div className="grid grid-cols-2 items-start gap-6 px-8 py-6">
        {canEdit ? (
          <>
            <Packages library={library} showToast={showToast} />
            <section className="panel space-y-7">
              <GameForm showToast={showToast} />
              {library.length > 0 && <BossForm library={library} showToast={showToast} />}
            </section>
          </>
        ) : (
          <p className="panel col-span-2 flex items-center gap-3 text-sm text-muted-foreground">
            <EyeOff className="h-5 w-5 shrink-0" aria-hidden /> Gözlemci olarak oyun ve boss ekleyemezsin. Kısayollar bu bilgisayara aittir, değiştirebilirsin.
          </p>
        )}
        <ShortcutSettings desktop={desktop} />
        {canEdit && (
          <section className="panel col-span-2">
            <h2 className="mb-1 font-semibold">Kütüphanendeki oyunlar</h2>
            {library.length ? (
              <ul className="mt-4 grid grid-cols-2 gap-2">
                {library.map((game) => (
                  <li key={game.id} className="flex items-center justify-between gap-3 rounded-xl border bg-black/20 py-1.5 pr-1.5 pl-4">
                    <span lang={game.custom ? "tr" : "en"} className="truncate text-sm font-medium">{game.title}</span>
                    <button type="button" onClick={() => askRemove(game)} aria-label={`${game.title} oyununu sil`} className="button-danger px-3 py-1.5 text-xs">
                      <Trash2 className="h-3.5 w-3.5" aria-hidden /> Sil
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Henüz oyun yok.</p>
            )}
            <div className="mt-6 flex items-center justify-between gap-4 border-t pt-5">
              <p className="text-sm text-muted-foreground">Bu dünyadaki bütün oyun ve boss kayıtlarını siler.</p>
              <button type="button" onClick={askReset} disabled={!library.length} className="button-danger shrink-0">Hepsini sıfırla</button>
            </div>
          </section>
        )}
      </div>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </div>
  )
}
