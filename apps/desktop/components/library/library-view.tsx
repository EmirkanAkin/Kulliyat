"use client"

import { useState } from "react"
import { Check, Search, Skull } from "lucide-react"
import { fold, formatDuration, type LibraryGame } from "@kulliyat/core"
import { PageHeader } from "@/components/page-header"
import { coverOf, heroOf } from "@/lib/artwork"
import type { useTracker } from "@/lib/hooks"
import { BossTable } from "./boss-table"

type Props = {
  state: ReturnType<typeof useTracker>
  selected?: LibraryGame
  onSelect: (id: string) => void
  onManage: () => void
}

export function LibraryView({ state, selected, onSelect, onManage }: Props) {
  const [search, setSearch] = useState("")
  const { library } = state
  const games = library.filter((game) => fold(game.fullTitle).includes(fold(search)))

  return (
    <div className="flex-1 overflow-y-auto">
      <PageHeader title="Kütüphane" description={`${library.length} oyun`}>
        <label className="flex w-60 items-center gap-2 rounded-xl border bg-card/60 px-3 py-2 text-sm focus-within:border-gold/60">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          <input
            type="search"
            aria-label="Oyun ara"
            placeholder="Oyun ara"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full bg-transparent outline-none placeholder:text-neutral-400"
          />
        </label>
      </PageHeader>

      {state.status === "loading" ? (
        <p className="px-8 py-16 text-center text-sm text-muted-foreground">Kayıtlar açılıyor…</p>
      ) : !selected ? (
        <div className="flex flex-col items-center gap-4 px-8 py-20 text-center">
          <Skull className="h-9 w-9 text-gold/70" aria-hidden />
          <p className="text-sm text-muted-foreground">Kütüphanende henüz oyun yok.</p>
          {state.canEdit && <button type="button" onClick={onManage} className="button-gold">Oyun ekle</button>}
        </div>
      ) : (
        <div className="space-y-8 px-8 py-6">
          <section aria-label="Oyunların">
            {games.length ? (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-4">
                {games.map((game) => <GameCard key={game.id} game={game} active={game.id === selected.id} onClick={() => onSelect(game.id)} />)}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">“{search}” ile eşleşen oyun yok.</p>
            )}
          </section>

          <section className="overflow-hidden rounded-2xl border bg-card/40">
            <div className="relative h-52">
              <img src={heroOf(selected.id)} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-card via-card/50 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6">
                <div>
                  <p lang="en" className="font-mono text-xs tracking-[0.15em] text-gold uppercase">{selected.studio}</p>
                  <h2 lang="en" className="mt-1 text-3xl font-bold tracking-tight text-balance">{selected.fullTitle}</h2>
                </div>
                <p className="shrink-0 text-right">
                  <span className="block font-mono text-3xl font-bold text-gold">%{selected.progress}</span>
                  <span className="text-xs text-muted-foreground">{selected.slain} / {selected.bosses.length} boss</span>
                </p>
              </div>
            </div>
            <div className="p-6">
              <BossTable key={selected.id} game={selected} canEdit={state.canEdit} />
              <Timeline game={selected} />
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

function GameCard({ game, active, onClick }: { game: LibraryGame; active: boolean; onClick: () => void }) {
  const cover = coverOf(game)
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`group relative aspect-[3/4] overflow-hidden rounded-xl border bg-card text-left transition-colors ${
        active ? "border-gold/70 ring-2 ring-gold/30" : "hover:border-gold/40"
      }`}
    >
      {cover ? (
        <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      ) : (
        <span className="grid h-full place-items-center p-4 pb-12 text-center font-serif text-lg text-gold/80">{game.title}</span>
      )}
      <span className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/20 to-transparent" />
      <span className="absolute inset-x-0 bottom-0 p-3">
        <span lang={game.custom ? "tr" : "en"} className="block truncate text-sm font-semibold">{game.title}</span>
        <span className="mt-2 block h-1 overflow-hidden rounded-full bg-white/20">
          <span className="block h-full rounded-full bg-gold" style={{ width: `${game.progress}%` }} />
        </span>
      </span>
    </button>
  )
}

const DATE = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })

function Timeline({ game }: { game: LibraryGame }) {
  const wins = game.bosses.filter((boss) => boss.slain && boss.slainAt).sort((a, b) => a.slainAt! - b.slainAt!)
  return (
    <section className="mt-8 border-t pt-6">
      <h3 className="eyebrow mb-4">Zafer çizelgesi</h3>
      {wins.length ? (
        <ol className="ml-3 space-y-3 border-l pl-6">
          {wins.map((boss) => (
            <li key={boss.id} className="relative rounded-lg border bg-card/60 p-3">
              <span className="absolute top-4 -left-9 grid h-6 w-6 place-items-center rounded-full border border-online/40 bg-neutral-950">
                <Check className="h-3 w-3 text-online" aria-hidden />
              </span>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-serif font-bold">{boss.name}</span>
                <time dateTime={new Date(boss.slainAt!).toISOString()} className="shrink-0 text-xs text-muted-foreground">{DATE.format(boss.slainAt!)}</time>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {boss.deaths} ölüm{boss.seconds > 0 && ` · ${formatDuration(boss.seconds)}`}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">Tarihi bilinen bir zafer yok. Bir boss kestiğinde burada görünür.</p>
      )}
    </section>
  )
}
