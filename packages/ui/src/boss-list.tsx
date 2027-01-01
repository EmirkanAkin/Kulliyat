"use client"

import { useRef, useState, type ReactNode } from "react"
import { KIND_TITLES, bossId, byKind, fold, formatDate, gameInfo, isCatalogBoss, isKnownGame, isRoad, kindNote, resolveBoss, searchBosses, roadId, splitBosses, titleOf, type LibraryBoss, type LibraryGame } from "../../core/src/index.js"
import { ConfirmDialog, type Confirmation } from "./confirm-dialog"
import { minutes, refOf, useRunQuestion, type BossActions } from "./fight"
import { Icon } from "./icon"
import { useT } from "./language"
import { nameLang } from "./look"
import { ProgressBars } from "./progress"
import { RunSelect } from "./run-select"
import { Segment } from "./segment"

const FILTERS = [["all", "Hepsi"], ["alive", "Kalan"], ["slain", "Kesilen"]] as const
type Filter = (typeof FILTERS)[number][0]
const GRID = "grid gap-2 md:grid-cols-2 md:gap-x-4"

type Props = {
  game: LibraryGame; met: LibraryBoss[]; waiting: LibraryBoss[]; selected: LibraryBoss | null; canEdit: boolean; actions: BossActions
  /** Oyuncunun oyunları: yazılan boss bu oyunda yoksa ötekilerde bu sırayla aranır. */
  prefer: string[]
  onSelect: (id: string) => void
  onAdd: (name: string, game?: string) => void
  /** Verilirse listenin sonunda oyunu çıkarma düğmesi durur. */
  onRemoveGame?: (game: LibraryGame) => void
}

/** Oyunun ilerlemesi ve boss listesi: arama, ekleme, süzme, turlar. */
export function BossList({ game, met, waiting, selected, canEdit, actions, prefer, onSelect, onAdd, onRemoveGame }: Props) {
  const t = useT()
  const [filter, setFilter] = useState<Filter>("all")
  const [query, setQuery] = useState("")
  // Hiç oynanmamış oyunda baştan açıktır; ilk boss seçilince kullanıcının önünden kapanmaz.
  const [open, setOpen] = useState(!met.length)
  const [chosen, setChosen] = useState<number | null>(null)
  const [removing, setRemoving] = useState<Confirmation | null>(null)
  const question = useRunQuestion(game, actions.startRun)
  // Biten tur yalnız gösterilir.
  const run = game.runs.find(({ number }) => number === chosen) ?? null
  const editable = canEdit && !run
  const input = useRef<HTMLInputElement>(null)
  const typed = query.trim()
  const searching = typed.length >= 2
  // Arama, listede görünmeyen küçük bossları da bulur; onlar seçilince eklenir.
  const found = searching ? searchBosses(typed, { game: game.id, limit: 24 }).map(({ name }) => ({ name, boss: game.bosses.find((boss) => boss.id === bossId(game.id, name)) ?? null })) : []
  const own = searching ? game.bosses.filter((boss) => !isCatalogBoss(boss.game, boss.name) && !isRoad(boss) && fold(boss.name).includes(fold(typed)) && !found.some((item) => item.boss?.id === boss.id)) : []
  const rows = searching
    ? [...own.map((boss) => ({ name: boss.name, boss })), ...found]
    : (run ? splitBosses(run.bosses, null).met : met).filter((boss) => filter === "all" || boss.slain === (filter === "slain")).map((boss) => ({ name: boss.name, boss }))
  const elsewhere = canEdit && searching && !rows.length && isKnownGame(game.id) ? searchBosses(typed, { prefer, limit: 6 }) : []
  const rest = searching || run || filter === "slain" ? [] : waiting
  const road = (run ?? game).bosses.find(isRoad)!
  const roadShown = searching ? fold(t("Yolda")).includes(fold(typed)) : filter === "all"
  const canCreate = canEdit && searching && bossId(game.id, typed) !== roadId(game.id) && !rows.some((row) => fold(row.name) === fold(typed))

  const add = (name: string, target?: string) => {
    onAdd(name, target)
    setQuery("")
  }
  const choose = (row: (typeof rows)[number]) => {
    if (!row.boss) return add(row.name)
    onSelect(row.boss.id)
    setQuery("")
  }
  const submit = () => {
    if (!searching) return input.current?.focus()
    const match = isKnownGame(game.id) ? resolveBoss(typed, game.id) : null
    const row = rows.find((item) => item.name === match?.name) ?? (rows.length === 1 ? rows[0] : null)
    if (row) return choose(row)
    // Birkaç boss uyuyorsa hangisi olduğuna kullanıcı karar verir.
    if (rows.length || elsewhere.length || !canCreate) return input.current?.focus()
    add(typed)
  }
  const askRemove = () => {
    const count = [game, ...game.runs].flatMap(({ bosses }) => bosses).filter((boss) => boss.recorded).length
    setRemoving({
      title: t("{title} kaldırılsın mı?", { title: game.title }),
      message: count ? t("Bu oyundaki {n} boss kaydı ve {deaths} ölüm silinir.", { n: count, deaths: game.allDeaths }) : t("Oyunu istediğin zaman yeniden ekleyebilirsin."),
      action: t("Kaldır"),
      onConfirm: () => onRemoveGame?.(game),
    })
  }

  const label = canEdit ? t("Boss ara ya da ekle") : t("Boss ara")
  const empty = searching ? "Bu ada uyan boss yok." : filter === "slain" ? "Bu oyunda henüz boss kesmedin." : filter === "alive" ? "Kesilmeyen boss kalmadı." : run ? "Bu turda kayıt yok." : ""
  const card = (boss: LibraryBoss, onOpen: (() => void) | null) => <BossCard key={boss.id} boss={boss} game={game} selected={!run && boss.id === selected?.id} canEdit={editable} actions={actions} onOpen={onOpen} />

  return (
    <section aria-label={t("Bosslar")} className="mt-6 md:mt-11">
      <div className="group/tools mb-3 flex flex-wrap items-center gap-x-2 gap-y-3 lg:flex-nowrap md:mb-4 md:items-end md:gap-x-3">
        <div className="mr-auto min-w-0 max-md:flex-1 lg:flex-1">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span role="heading" aria-level={2} lang={nameLang(game)} className="title text-2xl md:text-[28px]">{game.title}</span>
            <span className="text-[15px] text-muted md:text-base">{t("{n} ölüm", { n: (run ?? game).deaths })}</span>
          </p>
          {/* Orta genişlikte arama açılınca çubuklara yer kalmaz; yazıları yarım kalacağına o süre gizlenir. */}
          <ProgressBars tally={run ?? game} className={`mt-3 max-md:hidden lg:max-xl:group-has-[input:focus]/tools:invisible ${query ? "lg:max-xl:invisible" : ""}`} />
        </div>
        {editable && <button type="button" onClick={submit} className="button-raised min-h-11 shrink-0 gap-1.5 px-4 md:order-3"><Icon name="plus" size={18} /> {t("Boss ekle")}</button>}
        <ProgressBars tally={run ?? game} className="w-full md:hidden" />
        {!run && (
          // Dar ekranda “Boss ekle” ile açılır, geniş ekranda büyüteç düğmesi olarak durur.
          <form
            onSubmit={(event) => { event.preventDefault(); submit() }}
            className={`relative flex shrink-0 items-center overflow-hidden rounded-xl bg-raised focus-within:border-accent md:order-2 md:h-11 md:border md:border-edge md:transition-[width] md:focus-within:w-64 lg:max-xl:focus-within:w-48 max-md:w-full max-md:focus-within:mb-0 max-md:focus-within:h-12 max-md:focus-within:border ${query ? "border border-edge max-md:h-12 md:w-64 lg:max-xl:w-48" : "max-md:-mb-3 max-md:h-0 md:w-11"}`}
          >
            <Icon name="search" size={16} className="pointer-events-none absolute left-3.5" />
            <input
              ref={input} type="text" aria-label={label} title={label} placeholder={canEdit ? t("Boss ara ya da adını yaz") : label} maxLength={120} autoComplete="off" value={query}
              onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => event.key === "Escape" && setQuery("")}
              className="h-full w-full shrink-0 bg-transparent pr-3 pl-10 outline-none placeholder:text-ellipsis max-md:text-base md:w-64 lg:max-xl:w-48 md:cursor-pointer md:placeholder:text-transparent md:focus:cursor-text md:focus:placeholder:text-ink/75"
            />
          </form>
        )}
        <Segment label={t("Süz")} options={FILTERS.map(([id, name]) => [id, t(name)] as const)} value={searching ? null : filter} onChange={(id) => { setFilter(id); setQuery("") }} className="max-md:flex-1 md:order-4" />
        <RunSelect runs={game.runs} value={run?.number ?? null} onChange={(number) => { setChosen(number); setQuery("") }} />
      </div>

      {roadShown && <RoadCard boss={road} selected={!run && isRoad(selected)} onOpen={run ? null : () => choose({ name: road.name, boss: road })} />}
      <ul className={GRID}>
        {rows.map((row) => (row.boss ? card(row.boss, run ? null : () => choose(row)) : canEdit && <AddCard key={row.name} onClick={() => choose(row)}><span lang="en" className="truncate">{row.name}</span></AddCard>))}
        {elsewhere.map((boss) => (
          <AddCard key={`${boss.game}-${boss.name}`} onClick={() => add(boss.name, boss.game)}>
            <span lang="en" className="truncate">{boss.name}</span> <span lang="en" className="ml-auto shrink-0 text-sm text-muted">{gameInfo(boss.game).title}</span>
          </AddCard>
        ))}
        {canCreate && <AddCard onClick={() => add(typed)}><span className="truncate">{t("“{name}” adıyla ekle", { name: typed })}</span></AddCard>}
      </ul>
      {rest.length > 0 && (
        <>
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-5 mb-2 flex min-h-11 items-center gap-2.5 text-left">
            <span className="title text-[22px]">{t("Sırada bekleyenler")}</span> <span className="text-muted">{rest.length}</span>
            <Icon name="chevron-down" size={16} className={`text-muted transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
          {open && byKind(rest).map(({ kind, bosses }, _, groups) => (
            <div key={kind}>
              {groups.length > 1 && <h3 className="pt-3 pb-2 font-semibold text-muted">{t(KIND_TITLES[kind])}</h3>}
              <ul className={GRID}>{bosses.map((boss) => card(boss, () => onSelect(boss.id)))}</ul>
            </div>
          ))}
        </>
      )}
      {!rows.length && !rest.length && !canCreate && !(searching && roadShown) && empty && <p className="py-6 text-muted">{t(empty)}</p>}
      {editable && (
        <div className="mt-7 flex flex-wrap gap-3 empty:hidden">
          {game.bosses.some((boss) => boss.deaths || boss.slain) && <button type="button" onClick={question.ask} className="button-raised min-h-11 px-5">{t(game.progress === 100 ? "Ana bosslar bitti, yeni tura başla" : "Yeni tur başlat")}</button>}
          {onRemoveGame && <button type="button" onClick={askRemove} className="button-raised min-h-11 px-5">{t("Bu oyunu listemden çıkar")}</button>}
        </div>
      )}
      {question.dialog}
      <ConfirmDialog confirmation={removing} onClose={() => setRemoving(null)} />
    </section>
  )
}

const AddCard = ({ children, onClick }: { children: ReactNode; onClick: () => void }) => (
  <li>
    <button type="button" onClick={onClick} className="flex h-15 w-full items-center gap-3.5 rounded-[14px] border border-edge bg-raised px-3.5 text-left font-medium">
      <Icon name="plus" className="text-accent" /> {children}
    </button>
  </li>
)

/** Boss dışındaki ölümler: listenin en üstünde tek satır. Kesilecek bir şey olmadığı için işaret kutusu yoktur. */
function RoadCard({ boss, selected, onOpen }: { boss: LibraryBoss; selected: boolean; onOpen: (() => void) | null }) {
  const t = useT()
  return (
    <button type="button" disabled={!onOpen} aria-pressed={selected} onClick={() => onOpen?.()} className={`mb-2 flex h-15 w-full items-center rounded-[14px] border pr-4 text-left transition-colors md:pr-5 ${selected ? "border-accent bg-panel" : "border-edge/60 bg-panel/70 hover:border-edge"}`}>
      <span className="grid w-13 shrink-0 place-items-center text-muted"><Icon name="skull" size={24} /></span>
      <span className="min-w-0 flex-1 leading-tight"><span className="block font-semibold">{t("Yolda")}</span><span className="block truncate text-sm text-muted">{t("Boss dışındaki ölümler")}</span></span>
      <span aria-label={t("{n} ölüm", { n: boss.deaths })} className={`title text-[34px] leading-none ${boss.deaths ? "" : "text-muted/50"}`}>{boss.deaths}</span>
    </button>
  )
}

type CardProps = { boss: LibraryBoss; game: LibraryGame; selected: boolean; canEdit: boolean; actions: BossActions; onOpen: (() => void) | null }

function BossCard({ boss, game, selected, canEdit, actions, onOpen }: CardProps) {
  const t = useT()
  const { title, epithet } = titleOf(boss)
  const time = minutes(boss.seconds)
  const known = boss.slain || boss.deaths || boss.added
  const note = [known && kindNote(boss), !epithet && (time ? t("{time} savaştın", { time }) : boss.slainAt && formatDate(boss.slainAt))].filter(Boolean).join(", ")
  const target = refOf(boss, game)
  return (
    <li className={`flex h-15 items-center rounded-[14px] border transition-colors ${selected ? "border-accent bg-panel" : "border-edge/60 bg-panel/70 hover:border-edge"}`}>
      <button
        type="button" disabled={!canEdit} aria-pressed={boss.slain} aria-label={t(boss.slain ? "{title}: kesilmedi yap" : "{title}: kestim", { title })} title={canEdit ? t(boss.slain ? "Kesilmedi yap" : "Kestim") : undefined}
        onClick={() => (boss.slain ? actions.restore(target) : actions.slay(target))}
        className="group grid h-full w-13 shrink-0 place-items-center disabled:cursor-default"
      >
        <span className={`grid size-[26px] place-items-center rounded-full border-2 ${boss.slain ? "border-accent bg-accent text-on-accent" : "border-muted text-transparent group-enabled:group-hover:text-muted"}`}><Icon name="check" size={16} weight={3} /></span>
      </button>
      <button type="button" disabled={!onOpen} aria-pressed={selected} onClick={onOpen ?? undefined} className="flex h-full min-w-0 flex-1 items-center justify-between gap-4 pr-4 text-left md:pr-5">
        <span className="min-w-0 leading-tight">
          <span lang={nameLang(game, boss)} className="block truncate font-semibold">{title}</span>
          {(epithet || note) && <span className="block truncate text-sm text-muted">{epithet && <span lang="en">{epithet}</span>}{epithet && note && ", "}{note}</span>}
        </span>
        <span aria-label={t("{n} ölüm", { n: boss.deaths })} className={`title text-[34px] leading-none ${boss.deaths ? "" : "text-muted/50"}`}>{boss.deaths}</span>
      </button>
    </li>
  )
}
