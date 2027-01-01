"use client"

import { useState } from "react"
import { Plus, Search, Skull, Undo2 } from "lucide-react"
import { bossId, fold, isCatalogBoss, isKnownGame, isRoad, searchBosses, splitBosses, titleOf, type Boss, type LibraryGame } from "@kulliyat/core"
import { nameLang, refOf, useT } from "@kulliyat/ui"
import { tracker } from "@/lib/tracker"
import { PanelFrame } from "./panel-frame"

type Props = { game: LibraryGame | null; canEdit: boolean; loading: boolean; undoable: Boss | null; onUndo: () => void }

export function BossPicker({ game, canEdit, loading, undoable, onUndo }: Props) {
  const t = useT()
  const [query, setQuery] = useState("")
  if (loading || !canEdit || !game) {
    return (
      <PanelFrame>
        <p className="px-6 py-8 text-center text-muted">
          {loading ? t("Listen açılıyor…") : canEdit ? t("Külliyat'ta bir oyun seçip paneli yeniden aç.") : t("Yoldaşın henüz bir boss seçmedi.")}
        </p>
      </PanelFrame>
    )
  }

  const typed = query.trim()
  const road = game.bosses.find(isRoad)!
  const { met, waiting } = splitBosses(game.bosses, null)
  const alive = [...met.filter((boss) => !boss.slain), ...waiting]
  const matching = new Set(searchBosses(typed, { game: game.id, limit: 30 }).map(({ name }) => bossId(game.id, name)))
  const folded = fold(typed)
  const found = typed.length < 2 ? alive : alive.filter((boss) => matching.has(boss.id) || (!isCatalogBoss(boss.game, boss.name) && fold(boss.name).includes(folded)))
  // Listede olmayan küçük bosslar ve kullanıcının kendi yazdığı ad da buradan eklenir.
  const extra = typed.length < 2 ? [] : searchBosses(typed, { game: game.id, limit: 30 }).filter(({ name }) => !game.bosses.some((boss) => boss.id === bossId(game.id, name))).map(({ name }) => name)
  const taken = [...game.bosses.map((boss) => boss.name), ...extra].some((name) => fold(name) === folded)
  const add = (name: string) => tracker.track(tracker.addBoss(name, isKnownGame(game.id) ? game.id : game.title, { exact: true }))
  return (
    <PanelFrame>
      <div className="shrink-0 space-y-3 border-b px-5 pt-5 pb-4">
        <h1 className="title text-[30px]">{t("Hangi bosstasın?")}</h1>
        {undoable && (
          <button type="button" onClick={onUndo} className="button-raised min-h-11 w-full px-3">
            <Undo2 className="size-4 shrink-0" aria-hidden /> <span className="truncate">{t("{name} kesilmedi", { name: titleOf(undoable).title })}</span>
          </button>
        )}
        <label className="flex h-11 items-center gap-2.5 rounded-xl border border-edge bg-panel px-3.5 text-muted focus-within:border-accent">
          <Search className="size-4 shrink-0" aria-hidden />
          <input type="text" aria-label={t("Boss ara ya da ekle")} placeholder={t("Boss ara ya da adını yaz")} maxLength={120} value={query} onChange={(event) => setQuery(event.target.value)} className="w-full min-w-0 bg-transparent text-ink outline-none placeholder:text-muted" />
        </label>
      </div>
      <ul className="cursor-default overflow-y-auto p-2">
        {(typed.length < 2 || fold(t("Yolda")).includes(folded)) && (
          <li className="mb-2 border-b pb-2">
            <button type="button" onClick={() => tracker.track(refOf(road, game))} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left font-medium hover:bg-line">
              <Skull className="size-5 shrink-0 text-muted" aria-hidden /> <span className="flex-1 leading-tight">{t("Yolda")}<span className="block text-sm font-normal text-muted">{t("Boss dışındaki ölümler")}</span></span>
              {road.deaths > 0 && <span className="title text-2xl text-accent">{road.deaths}</span>}
            </button>
          </li>
        )}
        {found.map((boss) => (
          <li key={boss.id}>
            <button type="button" onClick={() => tracker.track(refOf(boss, game))} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left font-medium hover:bg-line">
              <span lang={nameLang(game, boss)}>{boss.name}</span>
              {boss.deaths > 0 && <span className="title text-2xl text-accent">{boss.deaths}</span>}
            </button>
          </li>
        ))}
        {extra.map((name) => <AddRow key={name} label={name} lang="en" onClick={() => add(name)} />)}
        {typed.length >= 2 && !taken && <AddRow label={t("“{name}” adıyla ekle", { name: typed })} onClick={() => add(typed)} />}
        {!found.length && typed.length < 2 && <li className="px-3 py-4 text-muted">{game.bosses.length ? t("Bu oyunda kesilmeyen boss kalmadı.") : t("Bu oyunda boss yok. Adını yazıp ekle.")}</li>}
      </ul>
    </PanelFrame>
  )
}

const AddRow = ({ label, lang, onClick }: { label: string; lang?: string; onClick: () => void }) => (
  <li>
    <button type="button" onClick={onClick} className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium hover:bg-line">
      <Plus className="size-4.5 shrink-0 text-accent" aria-hidden /> <span lang={lang} className="min-w-0 truncate">{label}</span>
    </button>
  </li>
)
