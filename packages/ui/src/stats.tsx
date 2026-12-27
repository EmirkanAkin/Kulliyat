"use client"

import { formatDuration, isCatalogBoss, lastSession, sessionTime, splitName, summary, type Boss, type LibraryGame, type Session } from "../../core/src/index.js"
import { Cover } from "./art"
import { artOf, paletteStyle } from "./look"
import { drawSession } from "./session-image"
import { download, fileDate, useTask, type Notify } from "./task"

const NUMBERS = ["Sıfır", "Bir", "İki", "Üç", "Dört", "Beş", "Altı", "Yedi", "Sekiz", "Dokuz", "On"]
const TOP = 8
const SESSION_ROWS = 4

/** Süre yalnız dakika olarak gösterilir. */
const minutes = (seconds: number) => formatDuration(Math.floor(seconds / 60) * 60)
const langOf = (boss: { game: string; name: string }) => (isCatalogBoss(boss.game, boss.name) ? "en" : "tr")

type Props = { library: LibraryGame[]; bosses: Boss[]; onSelect: (gameId: string, bossId?: string) => void; notify: Notify }

/** İstatistikler: son oturum, oyunlar ve en çok uğraştıranlar. */
export function StatsContent({ library, bosses, onSelect, notify }: Props) {
  const played = library.filter((game) => game.deaths || game.slain).sort((a, b) => b.deaths - a.deaths)
  const { deaths, slain, seconds } = summary(bosses)
  const flawless = bosses.filter((boss) => boss.slain && !boss.deaths).length
  const games = new Map(library.map((game) => [game.id, game]))
  const hardest = bosses.filter((boss) => boss.deaths > 0).sort((a, b) => b.deaths - a.deaths).slice(0, TOP)
  const session = lastSession(bosses)
  const heading = "title text-[clamp(44px,5.5vw,64px)] text-balance"

  if (!played.length) {
    return (
      <>
        <h1 className={heading}>Daha hiç ölmedin</h1>
        <p className="mt-4 text-lg text-muted">İlk ölümünü saydığında rakamların burada çıkar.</p>
      </>
    )
  }
  return (
    <>
      <h1 className={heading}>{NUMBERS[played.length] ?? played.length} oyunda {deaths} kere öldün</h1>
      <p className="mt-3 mb-7 text-lg text-muted">
        {slain} boss kestin{flawless > 0 && `, ${flawless} tanesini hiç ölmeden`}{seconds >= 60 && `. ${minutes(seconds)} savaştın`}.
      </p>
      {session && <SessionCard session={session} game={games.get(session.bosses[0].game)!} notify={notify} />}

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fill,minmax(210px,1fr))] md:gap-5">
        {played.map((game) => (
          <li key={game.id} style={paletteStyle(game)}>
            <button type="button" onClick={() => onSelect(game.id)} className="block size-full overflow-hidden rounded-[20px] bg-panel text-left text-ink transition-transform hover:-translate-y-1">
              <Cover game={{ ...game, cover: artOf(game).hero ?? artOf(game).cover }} className="block h-28 w-full md:h-[150px]" />
              <span className="block p-4 md:px-4.5">
                <span className="block truncate font-semibold">{game.title}</span>
                <span className="title my-3 block text-[58px] leading-[0.85] text-accent">{game.deaths}</span>
                <span className="text-[15px] text-muted">{game.slain} / {game.bosses.length} boss kesildi</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {hardest.length > 0 && (
        <section className="mt-10">
          <h2 className="title mb-3 text-[30px]">Seni en çok uğraştıranlar</h2>
          <ol className="flex flex-col gap-1">
            {hardest.map((boss) => {
              const game = games.get(boss.game)!
              return (
                <li key={boss.id} style={paletteStyle(game)}>
                  <button type="button" onClick={() => onSelect(boss.game, boss.id)} title={`${boss.name}, ${game.title}: ${boss.deaths} ölüm`} className="-mx-2 grid w-full grid-cols-[32px_1fr] items-center gap-x-4 gap-y-1 rounded-xl px-2 py-1 text-left text-ink hover:bg-panel md:grid-cols-[32px_190px_1fr]">
                    <Cover game={game} className="row-span-2 block h-[46px] w-8 rounded-md md:row-span-1" />
                    <span lang={langOf(boss)} className="truncate font-medium">{splitName(boss.name).title}</span>
                    <span className="col-start-2 flex items-center gap-3 md:col-start-3">
                      <span aria-hidden className="h-3.5 rounded-r bg-accent" style={{ width: `${(boss.deaths / hardest[0].deaths) * 76}%` }} />
                      <span className="title text-2xl">{boss.deaths}<span className="sr-only"> ölüm</span></span>
                      {boss.seconds >= 60 && <span className="hidden text-[15px] text-muted md:inline">{minutes(boss.seconds)}</span>}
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

function SessionCard({ session, game, notify }: { session: Session; game: LibraryGame; notify: Notify }) {
  const { busy, error, run } = useTask()
  const save = () => run(async () => download(await drawSession(session, game), `Kulliyat-${fileDate(session.start)}.png`))
  const copy = () =>
    run(async () => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": drawSession(session, game) })])
      } catch (problem) {
        console.error(problem)
        throw new Error("Resim kopyalanamadı. “Resmi kaydet” ile dosya olarak al.")
      }
      notify("info", "Resim kopyalandı.")
    })
  const length = (session.end - session.start) / 1000
  const rest = session.bosses.length - SESSION_ROWS
  return (
    <section aria-label="Son oturum" style={paletteStyle(game)} className="mb-7 grid gap-x-10 gap-y-6 rounded-[20px] bg-panel p-5 text-ink md:grid-cols-[auto_1fr_auto] md:items-center md:p-6">
      <div>
        <h2 className="title text-[30px]">Son oturum</h2>
        <p className="mt-1 text-[15px] text-muted">{sessionTime(session)}</p>
        <p className="mt-5 flex items-end gap-3">
          <span className="title text-[84px] leading-[0.76] text-accent">{session.deaths}</span>
          <span className="leading-snug">
            <span className="block font-semibold">ölüm</span>
            {length >= 60 && <span className="block text-[15px] text-muted">{minutes(length)} içinde</span>}
          </span>
        </p>
      </div>
      <ul className="min-w-0 self-center">
        {session.bosses.slice(0, SESSION_ROWS).map((boss) => (
          <li key={boss.id} className="flex items-baseline gap-3 py-0.5">
            <span className="title w-9 text-right text-2xl text-accent">{boss.deaths}<span className="sr-only"> ölüm</span></span>
            <span lang={langOf(boss)} className="min-w-0 truncate font-medium">{splitName(boss.name).title}</span>
            {boss.slain && <span className="shrink-0 text-[15px] text-muted">kesildi</span>}
          </li>
        ))}
        {rest > 0 && <li className="py-0.5 pl-12 text-[15px] text-muted">ve {rest} boss daha</li>}
      </ul>
      <div className="flex gap-2.5 md:flex-col">
        <button type="button" disabled={busy} onClick={save} className="button-raised min-h-11 flex-1 px-4">Resmi kaydet</button>
        <button type="button" disabled={busy} onClick={copy} className="button-raised min-h-11 flex-1 px-4">Resmi kopyala</button>
      </div>
      <p role="alert" className="text-[15px] text-accent empty:hidden md:col-span-3">{error}</p>
    </section>
  )
}
