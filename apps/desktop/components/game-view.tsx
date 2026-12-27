"use client"

import { useRef, useState } from "react"
import { Check, ChevronDown, Plus, Search, Trash2, Undo2 } from "lucide-react"
import { bossId, formatDuration, isCatalogBoss, isKnownGame, resolveBoss, searchBosses, splitName, type LibraryBoss, type LibraryGame } from "@kulliyat/core"
import { Backdrop, Cover, NoteField, paletteStyle } from "@kulliyat/ui"
import { refOf } from "@/components/use-game"
import { useConfirm } from "@/lib/hooks"
import { tracker } from "@/lib/tracker"

const DATE = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" })
const langOf = (boss: LibraryBoss) => (isCatalogBoss(boss.game, boss.name) ? "en" : "tr")
const timeOf = (seconds: number) => (seconds >= 60 ? formatDuration(Math.floor(seconds / 60) * 60) : "")

type Props = {
  library: LibraryGame[]
  game: LibraryGame
  boss: LibraryBoss | null
  met: LibraryBoss[]
  waiting: LibraryBoss[]
  canEdit: boolean
  onSelect: (gameId: string, bossId?: string | null) => void
  onAddGame: () => void
  onAddBoss: (name: string) => void
}

export function GameView({ library, game, boss, met, waiting, canEdit, onSelect, onAddGame, onAddBoss }: Props) {
  return (
    <>
      <Backdrop game={game} className="absolute inset-x-0 top-[72px] h-[480px]" />
      <div className="relative flex min-h-0 flex-1">
        <Rail library={library} selected={game} canEdit={canEdit} onSelect={onSelect} onAdd={onAddGame} />
        <main key={game.id} className="min-w-0 flex-1 overflow-y-auto pt-6 pr-10 pb-10 pl-5">
          {boss ? <Hero boss={boss} game={game} canEdit={canEdit} /> : <Empty game={game} />}
          <BossList game={game} met={met} waiting={waiting} selected={boss} canEdit={canEdit} onSelect={(id) => onSelect(game.id, id)} onAdd={onAddBoss} />
        </main>
      </div>
    </>
  )
}

/** Oyunların kapakları. */
function Rail({ library, selected, canEdit, onSelect, onAdd }: { library: LibraryGame[]; selected: LibraryGame; canEdit: boolean; onSelect: (id: string) => void; onAdd: () => void }) {
  return (
    <nav aria-label="Oyunlar" className="no-scrollbar flex w-[108px] shrink-0 flex-col items-center gap-2 overflow-y-auto pt-4 pb-6">
      {library.map((game) => (
        <button
          key={game.id} type="button" title={game.title} aria-label={game.title} aria-pressed={game.id === selected.id} onClick={() => onSelect(game.id)} style={paletteStyle(game)}
          className={`shrink-0 rounded-[14px] border-2 p-[3px] transition-opacity ${game.id === selected.id ? "border-accent" : "border-transparent opacity-70 hover:opacity-100"}`}
        >
          <Cover game={game} className="block h-[86px] w-[60px] rounded-[9px]" />
        </button>
      ))}
      {canEdit && (
        <button type="button" aria-label="Oyun ekle" title="Oyun ekle" onClick={onAdd} className="icon-raised mt-1 h-[52px] w-[60px]">
          <Plus className="size-5" />
        </button>
      )}
    </nav>
  )
}

const Empty = ({ game }: { game: LibraryGame }) => (
  <section className="flex min-h-[340px] flex-col justify-center">
    <h1 lang={game.custom ? "tr" : "en"} className="title max-w-[760px] text-[clamp(64px,7.5vw,104px)] text-balance">{game.title}</h1>
    <p className="mt-4 text-lg text-muted">Henüz boss yok. İlkini aşağıdaki “Boss ekle” düğmesiyle ekle.</p>
  </section>
)

/** Şu an savaşılan boss: ad, ölüm sayısı ve büyük düğmeler. */
function Hero({ boss, game, canEdit }: { boss: LibraryBoss; game: LibraryGame; canEdit: boolean }) {
  const target = refOf(boss, game)
  const { title, epithet } = splitName(boss.name)
  const time = timeOf(boss.seconds)
  return (
    <section aria-label="Seçili boss" className="group/hero flex min-h-[340px] flex-col justify-end">
      <h1 lang={langOf(boss)} className={`title max-w-[820px] text-balance break-words text-shadow-[0_2px_28px_var(--ground)] ${title.length > 22 ? "text-[clamp(48px,5.2vw,72px)]" : "text-[clamp(64px,7.5vw,104px)]"}`}>{title}</h1>
      {epithet && <p lang="en" className="mt-1.5 font-display text-2xl font-semibold text-muted">{epithet}</p>}
      <p className="mt-6 flex items-end gap-4">
        <span key={boss.deaths} className={`title text-[100px] leading-[0.76] text-accent ${boss.deaths ? "animate-pop" : ""}`}>{boss.deaths}</span>
        <span className="leading-snug">
          <span className="block font-semibold">ölüm</span>
          <span className="block text-muted">
            {boss.slain ? `Kesildi${boss.slainAt ? `, ${DATE.format(boss.slainAt)}` : ""}${time && `, ${time} sürdü`}` : time && `${time} savaştın`}
          </span>
        </span>
      </p>
      {canEdit && (
        <div className="mt-8 flex items-center gap-3">
          {boss.slain ? (
            <button type="button" onClick={() => tracker.restore(target)} className="button-raised min-h-14 px-8 text-[17px]">Kesilmedi yap</button>
          ) : (
            <>
              <button type="button" onClick={() => tracker.addDeath(target)} className="button-accent min-h-14 px-11 text-lg">Öldüm</button>
              <button type="button" onClick={() => tracker.slay(target)} className="button-ink min-h-14 px-8 text-lg">Kestim</button>
              <button type="button" disabled={!boss.deaths} onClick={() => tracker.undoDeath(target)} aria-label="Son ölümü geri al" title="Son ölümü geri al" className="icon-raised size-14">
                <Undo2 className="size-5" />
              </button>
            </>
          )}
          {boss.recorded && <RemoveBoss key={boss.id} boss={boss} />}
        </div>
      )}
      <div className="mt-4 flex max-w-[620px] flex-col text-shadow-[0_1px_12px_var(--ground)]"><NoteField key={boss.id} value={boss.note} canEdit={canEdit} onSave={(text) => tracker.setNote(target, text)} /></div>
    </section>
  )
}

/** Listedeki boss sıfırlanır, elle eklenen boss silinir; ikisi de iki tıkla olur. */
function RemoveBoss({ boss }: { boss: LibraryBoss }) {
  const [asking, setAsking] = useConfirm()
  const reset = isCatalogBoss(boss.game, boss.name)
  const label = reset ? "Kaydı sıfırla" : "Bossu sil"
  return (
    <button
      type="button" aria-label={label} title={label} onBlur={() => setAsking(false)}
      onClick={() => {
        if (asking) tracker.removeBoss(boss.id)
        setAsking(!asking)
      }}
      className={asking ? "button-accent min-h-14 px-5" : "icon-raised size-14 opacity-0 transition-opacity group-hover/hero:opacity-100 focus-visible:opacity-100"}
    >
      {asking ? (reset ? "Sıfırlansın mı?" : "Silinsin mi?") : <Trash2 className="size-5" />}
    </button>
  )
}

const FILTERS = [["all", "Hepsi"], ["alive", "Kalan"], ["slain", "Kesilen"]] as const
type Filter = (typeof FILTERS)[number][0]

type ListProps = { game: LibraryGame; met: LibraryBoss[]; waiting: LibraryBoss[]; selected: LibraryBoss | null; canEdit: boolean; onSelect: (id: string) => void; onAdd: (name: string) => void }

function BossList({ game, met, waiting, selected, canEdit, onSelect, onAdd }: ListProps) {
  const [filter, setFilter] = useState<Filter>("all")
  const [query, setQuery] = useState("")
  const [toggled, setToggled] = useState<boolean | null>(null)
  const open = toggled ?? !met.length
  const input = useRef<HTMLInputElement>(null)
  const typed = query.trim()
  const searching = typed.length >= 2
  // Arama, listede görünmeyen küçük bossları da bulur; onlar seçilince eklenir.
  const found = searching ? searchBosses(typed, { game: game.id, limit: 24 }).map(({ name }) => ({ name, boss: game.bosses.find((boss) => boss.id === bossId(game.id, name)) ?? null })) : []
  const own = searching ? game.bosses.filter((boss) => !isCatalogBoss(boss.game, boss.name) && boss.name.toLocaleLowerCase("tr").includes(typed.toLocaleLowerCase("tr")) && !found.some((item) => item.boss?.id === boss.id)) : []
  const rows = searching
    ? [...own.map((boss) => ({ name: boss.name, boss })), ...found]
    : met.filter((boss) => filter === "all" || boss.slain === (filter === "slain")).map((boss) => ({ name: boss.name, boss }))
  const rest = searching || filter === "slain" ? [] : waiting
  const canCreate = canEdit && searching && !rows.some((row) => row.name.toLocaleLowerCase("tr") === typed.toLocaleLowerCase("tr"))

  const choose = (row: (typeof rows)[number]) => {
    if (row.boss) onSelect(row.boss.id)
    else onAdd(row.name)
    setQuery("")
  }
  const submit = () => {
    if (!searching) return input.current?.focus()
    const match = isKnownGame(game.id) ? resolveBoss(typed, game.id) : null
    const row = rows.find((item) => item.name === match?.name) ?? (rows.length === 1 ? rows[0] : null)
    if (row) return choose(row)
    if (rows.length || !canCreate) return input.current?.focus()
    onAdd(typed)
    setQuery("")
  }

  return (
    <section aria-label="Bosslar" className="mt-11">
      <div className="mb-3.5 flex items-center gap-3.5">
        <h2 lang={game.custom ? "tr" : "en"} className="title shrink-0 text-[26px]">{game.title}</h2>
        <span aria-hidden className="hidden h-1.5 w-[100px] shrink-0 overflow-hidden min-[1240px]:block rounded-full bg-line"><span className="block h-full rounded-full bg-accent" style={{ width: `${game.progress}%` }} /></span>
        <span className="shrink-0 text-muted">{game.slain} / {game.bosses.length} kesildi, {game.deaths} ölüm</span>
        <form onSubmit={(event) => { event.preventDefault(); submit() }} className={`group/find relative ml-auto flex h-11 items-center overflow-hidden rounded-xl border border-edge bg-raised transition-[width] focus-within:w-64 focus-within:border-accent hover:border-ink ${query ? "w-64" : "w-11"}`}>
          <Search className="pointer-events-none absolute left-3.5 size-4" aria-hidden />
          <input
            ref={input} type="text" aria-label={canEdit ? "Boss ara ya da ekle" : "Boss ara"} title={canEdit ? "Boss ara ya da ekle" : "Boss ara"} placeholder={canEdit ? "Boss ara ya da adını yaz" : "Boss ara"} maxLength={120} value={query}
            onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => event.key === "Escape" && setQuery("")}
            className="h-full w-64 shrink-0 cursor-pointer bg-transparent pr-3 pl-10 outline-none placeholder:text-transparent focus:cursor-text focus:placeholder:text-ink/75"
          />
        </form>
        {canEdit && (
          <button type="button" onClick={submit} className="button-raised min-h-11 shrink-0 gap-1.5 px-4">
            <Plus className="size-4.5" aria-hidden /> Boss ekle
          </button>
        )}
        <div role="group" aria-label="Süz" className="flex h-11 shrink-0 items-center rounded-xl border border-edge bg-raised px-1">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={filter === id && !searching} onClick={() => { setFilter(id); setQuery("") }} className={`h-9 rounded-lg px-3.5 font-medium transition-colors ${filter === id && !searching ? "bg-ink text-ground" : "text-ink hover:bg-ground/40"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
        {rows.map((row) => (row.boss
          ? <BossCard key={row.boss.id} boss={row.boss} game={game} selected={row.boss.id === selected?.id} canEdit={canEdit} onSelect={() => choose(row)} />
          : canEdit && <AddCard key={row.name} label={row.name} lang="en" onClick={() => choose(row)} />))}
        {canCreate && <AddCard label={`“${typed}” adıyla ekle`} onClick={() => { onAdd(typed); setQuery("") }} />}
      </ul>
      {rest.length > 0 && (
        <>
          <button type="button" aria-expanded={open} onClick={() => setToggled(!open)} className="mt-5 mb-2 flex min-h-11 items-center gap-2.5 text-left">
            <span className="title text-[22px]">Sırada bekleyenler</span> <span className="text-muted">{rest.length}</span>
            <ChevronDown className={`size-4 text-muted transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
          </button>
          {open && <ul className="grid grid-cols-2 gap-x-4 gap-y-2">{rest.map((boss) => <BossCard key={boss.id} boss={boss} game={game} selected={boss.id === selected?.id} canEdit={canEdit} onSelect={() => onSelect(boss.id)} />)}</ul>}
        </>
      )}
      {!rows.length && !rest.length && !canCreate && <p className="py-6 text-muted">{searching ? "Bu ada uyan boss yok." : filter === "slain" ? "Bu oyunda henüz boss kesmedin." : filter === "alive" ? "Kesilmeyen boss kalmadı." : ""}</p>}
    </section>
  )
}

const AddCard = ({ label, lang, onClick }: { label: string; lang?: string; onClick: () => void }) => (
  <li>
    <button type="button" onClick={onClick} className="flex h-15 w-full items-center gap-3.5 rounded-[14px] border border-dashed border-muted/60 px-3.5 text-left font-medium hover:border-ink">
      <Plus className="size-5 shrink-0 text-accent" aria-hidden /> <span lang={lang} className="truncate">{label}</span>
    </button>
  </li>
)

function BossCard({ boss, game, selected, canEdit, onSelect }: { boss: LibraryBoss; game: LibraryGame; selected: boolean; canEdit: boolean; onSelect: () => void }) {
  const { title, epithet } = splitName(boss.name)
  const time = timeOf(boss.seconds)
  const note = epithet || (time ? `${time} savaştın` : boss.slainAt ? DATE.format(boss.slainAt) : "")
  const target = refOf(boss, game)
  return (
    <li className={`flex h-15 items-center rounded-[14px] border transition-colors ${selected ? "border-accent bg-panel" : "border-edge/60 bg-panel/70 hover:border-edge"}`}>
      <button
        type="button" disabled={!canEdit} aria-pressed={boss.slain} aria-label={`${title}: ${boss.slain ? "kesilmedi yap" : "kestim"}`} title={boss.slain ? "Kesilmedi yap" : "Kestim"}
        onClick={() => (boss.slain ? tracker.restore(target) : tracker.slay(target))}
        className="group grid h-full w-13 shrink-0 place-items-center disabled:cursor-default"
      >
        <span className={`grid size-[26px] place-items-center rounded-full border-2 ${boss.slain ? "border-accent bg-accent text-on-accent" : "border-muted text-transparent group-enabled:group-hover:text-muted"}`}><Check className="size-4" strokeWidth={3} /></span>
      </button>
      <button type="button" aria-pressed={selected} onClick={onSelect} className="flex h-full min-w-0 flex-1 items-center justify-between gap-4 pr-5 text-left">
        <span className="min-w-0 leading-tight">
          <span lang={langOf(boss)} className="block truncate font-semibold">{title}</span>
          {note && <span lang={note === epithet ? "en" : "tr"} className="block truncate text-sm text-muted">{note}</span>}
        </span>
        <span aria-label={`${boss.deaths} ölüm`} className={`title text-[34px] leading-none ${boss.deaths ? "" : "text-muted/50"}`}>{boss.deaths}</span>
      </button>
    </li>
  )
}
