"use client"

import { useState } from "react"
import { deathsTitle, formatDate, hardestBosses, isRoad, sessionLead, sessions, sessionTime, titleOf, totals, type LibraryGame, type Session } from "../../core/src/index.js"
import { Cover } from "./art"
import { minutes } from "./fight"
import { useT } from "./language"
import { artOf, nameLang, paletteStyle } from "./look"
import { StoryBar } from "./progress"
import { drawSession } from "./session-image"
import { download, fileDate, useTask, type Notify } from "./task"

const TOP = 8
const SESSION_ROWS = 4
const PAST_ROWS = 5

type Props = { library: LibraryGame[]; onSelect: (gameId: string, bossId?: string) => void; notify: Notify }

/** İstatistikler: son oturum, oyunlar ve en çok uğraştıranlar. Biten turlar da sayılır. */
export function StatsContent({ library, onSelect, notify }: Props) {
  const t = useT()
  const all = totals(library)
  const { played, records, seconds, kills, flawless } = all
  const games = new Map(library.map((game) => [game.id, game]))
  const hardest = hardestBosses(library, TOP)
  const list = sessions(records)
  const [picked, setPicked] = useState<number | null>(null)
  const [open, setOpen] = useState(false)
  const session = list.find(({ start }) => start === picked) ?? list[0]
  const heading = "title text-[clamp(44px,5.5vw,64px)] text-balance"

  if (!played.length) {
    return (
      <>
        <h1 className={heading}>{t("Daha hiç ölmedin")}</h1>
        <p className="mt-4 text-lg text-muted">{t("İlk ölümünü saydığında rakamların burada çıkar.")}</p>
      </>
    )
  }
  return (
    <>
      <h1 className={heading}>{deathsTitle(all, t)}</h1>
      <p className="mt-3 mb-7 text-lg text-muted">
        {t("{n} boss kestin", { n: kills })}{flawless > 0 && `, ${t("{n} tanesini hiç ölmeden", { n: flawless })}`}{seconds >= 60 && `. ${t("{time} savaştın", { time: minutes(seconds) })}`}.
      </p>
      {session && <SessionCard session={session} game={games.get(sessionLead(session).boss.game)!} last={session === list[0]} notify={notify} />}

      {list.length > 1 && (
        <section className="mb-9">
          <h2 className="title mb-2 text-[30px]">{t("Oturumların")}</h2>
          <ul>
            {list.slice(0, open ? undefined : PAST_ROWS).map((item) => {
              const { boss: top, others } = sessionLead(item)
              const game = games.get(top.game)!
              const chosen = item === session
              return (
                <li key={item.start} style={paletteStyle(game)} className="border-t">
                  <button type="button" aria-pressed={chosen} onClick={() => setPicked(item.start)} className={`-mx-2 grid w-[calc(100%+1rem)] grid-cols-[32px_1fr_auto] items-center gap-x-4 rounded-xl px-2 py-2 text-left text-ink hover:bg-panel md:grid-cols-[32px_230px_1fr_auto] ${chosen ? "bg-panel" : ""}`}>
                    <Cover game={game} className="row-span-2 block h-[46px] w-8 rounded-md md:row-span-1" />
                    <span className="truncate font-medium max-md:text-[15px]">{sessionTime(item)}</span>
                    <span className="col-start-2 truncate text-[15px] text-muted md:col-start-3">{[titleOf(top).title, others > 0 && t("ve {n} boss daha", { n: others })].filter(Boolean).join(" ")}{item.slain > 0 && `, ${t("{n} boss kesildi", { n: item.slain })}`}</span>
                    <span className="title col-start-3 row-span-2 row-start-1 text-[30px] text-accent md:col-start-4 md:row-span-1"><span aria-hidden>{item.deaths}</span><span className="sr-only">{t("{n} ölüm", { n: item.deaths })}</span></span>
                  </button>
                </li>
              )
            })}
          </ul>
          {list.length > PAST_ROWS && !open && <button type="button" onClick={() => setOpen(true)} className="button-raised mt-3 min-h-11 px-5">{t("Hepsini göster")}</button>}
        </section>
      )}

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fill,minmax(210px,1fr))] md:gap-5">
        {played.map((game) => (
          <li key={game.id} style={paletteStyle(game)}>
            <button type="button" onClick={() => onSelect(game.id)} className="flex size-full flex-col overflow-hidden rounded-[20px] bg-panel text-left text-ink transition-transform hover:-translate-y-1">
              <Cover game={{ ...game, cover: artOf(game).hero ?? artOf(game).cover }} className="block h-28 w-full shrink-0 md:h-[150px]" />
              <span className="block p-4 md:px-4.5">
                <span className="flex items-baseline gap-2"><span className="truncate font-semibold">{game.title}</span>{game.runs.length > 0 && <span className="shrink-0 text-sm text-muted">{t("{n}. tur", { n: game.runs.length + 1 })}</span>}</span>
                <span className="title my-3 block text-[58px] leading-[0.85] text-accent">{game.allDeaths}</span>
                <StoryBar tally={game} />
              </span>
            </button>
          </li>
        ))}
      </ul>

      {hardest.length > 0 && (
        <section className="mt-10">
          <h2 className="title mb-3 text-[30px]">{t("Seni en çok uğraştıranlar")}</h2>
          <ol className="flex flex-col gap-1">
            {hardest.map(({ boss, game, run }) => {
              const lap = run ? t("{n}. tur", { n: run }) : ""
              return (
                <li key={`${boss.id}-${run}`} style={paletteStyle(game)}>
                  <button type="button" onClick={() => onSelect(boss.game, boss.id)} title={`${boss.name}, ${game.title}${lap && `, ${lap}`}: ${t("{n} ölüm", { n: boss.deaths })}`} className="-mx-2 grid w-full grid-cols-[32px_1fr] items-center gap-x-4 gap-y-1 rounded-xl px-2 py-1 text-left text-ink hover:bg-panel md:grid-cols-[32px_190px_1fr]">
                    <Cover game={game} className="row-span-2 block h-[46px] w-8 rounded-md md:row-span-1" />
                    <span className="min-w-0 leading-tight"><span lang={nameLang(game, boss)} className="block truncate font-medium">{titleOf(boss).title}</span>{lap && <span className="block text-sm text-muted">{lap}</span>}</span>
                    <span className="col-start-2 flex items-center gap-3 md:col-start-3">
                      <span aria-hidden className="h-3.5 rounded-r bg-accent" style={{ width: `${(boss.deaths / hardest[0].boss.deaths) * 76}%` }} />
                      <span className="title text-2xl"><span aria-hidden>{boss.deaths}</span><span className="sr-only">{t("{n} ölüm", { n: boss.deaths })}</span></span>
                      {minutes(boss.seconds) && <span className="hidden text-[15px] text-muted md:inline">{minutes(boss.seconds)}</span>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </section>
      )}
    </>
  )
}

function SessionCard({ session, game, last, notify }: { session: Session; game: LibraryGame; last: boolean; notify: Notify }) {
  const { busy, error, run } = useTask()
  const t = useT()
  const save = () => run(async () => download(await drawSession(session, game), `Kulliyat-${fileDate(session.start)}.png`))
  const copy = () =>
    run(async () => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": drawSession(session, game) })])
      } catch (problem) {
        console.error(problem)
        throw new Error(t("Resim kopyalanamadı. “Resmi kaydet” ile dosya olarak al."))
      }
      notify("info", t("Resim kopyalandı."))
    })
  const length = (session.end - session.start) / 1000
  const rest = session.bosses.slice(SESSION_ROWS).filter((boss) => !isRoad(boss)).length
  return (
    <section aria-label={t("Son oturum")} style={paletteStyle(game)} className="mb-7 grid gap-x-10 gap-y-6 rounded-[20px] bg-panel p-5 text-ink md:grid-cols-[auto_1fr_auto] md:items-center md:p-6">
      <div>
        <h2 className="title text-[30px]">{last ? t("Son oturum") : formatDate(session.start, "date")}</h2>
        <p className="mt-1 text-[15px] text-muted">{last ? sessionTime(session) : sessionTime(session).split(", ").at(-1)}</p>
        <p className="mt-5 flex items-end gap-3">
          <span className="title text-[84px] leading-[0.76] text-accent">{session.deaths}</span>
          <span className="leading-snug">
            <span className="block font-semibold">{t("ölüm", { n: session.deaths })}</span>
            {length >= 60 && <span className="block text-[15px] text-muted">{t("{time} içinde", { time: minutes(length) })}</span>}
          </span>
        </p>
      </div>
      <ul className="min-w-0 self-center">
        {session.bosses.slice(0, SESSION_ROWS).map((boss) => (
          <li key={boss.id} className="flex items-baseline gap-3 py-0.5">
            <span className="title w-9 text-right text-2xl text-accent"><span aria-hidden>{boss.deaths}</span><span className="sr-only">{t("{n} ölüm", { n: boss.deaths })}</span></span>
            <span lang={nameLang(game, boss)} className="min-w-0 truncate font-medium">{titleOf(boss).title}</span>
            {boss.slain && <span className="shrink-0 text-[15px] text-muted">{t("kesildi")}</span>}
          </li>
        ))}
        {rest > 0 && <li className="py-0.5 pl-12 text-[15px] text-muted">{t("ve {n} boss daha", { n: rest })}</li>}
      </ul>
      <div className="flex gap-2.5 md:flex-col">
        <button type="button" disabled={busy} onClick={save} className="button-raised min-h-11 flex-1 px-4">{t("Resmi kaydet")}</button>
        <button type="button" disabled={busy} onClick={copy} className="button-raised min-h-11 flex-1 px-4">{t("Resmi kopyala")}</button>
      </div>
      <p role="alert" className="text-[15px] text-accent empty:hidden md:col-span-3">{error}</p>
    </section>
  )
}
