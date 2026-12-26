"use client"

import { formatDuration, isCatalogBoss, splitName, summary, type Boss, type LibraryGame } from "@kulliyat/core"
import { Cover } from "@/components/art"
import { artOf, paletteStyle } from "@/lib/look"

const NUMBERS = ["Sıfır", "Bir", "İki", "Üç", "Dört", "Beş", "Altı", "Yedi", "Sekiz", "Dokuz", "On"]
const TOP = 8

export function StatsView({ library, bosses, onSelect }: { library: LibraryGame[]; bosses: Boss[]; onSelect: (gameId: string, bossId?: string) => void }) {
  const played = library.filter((game) => game.deaths || game.slain).sort((a, b) => b.deaths - a.deaths)
  const { deaths, slain, seconds } = summary(bosses)
  const flawless = bosses.filter((boss) => boss.slain && !boss.deaths).length
  const games = new Map(library.map((game) => [game.id, game]))
  const hardest = bosses.filter((boss) => boss.deaths > 0).sort((a, b) => b.deaths - a.deaths).slice(0, TOP)

  if (!played.length) {
    return (
      <main className="flex-1 px-16 pt-8">
        <h1 className="title text-[64px]">Daha hiç ölmedin</h1>
        <p className="mt-4 text-lg text-muted">İlk ölümünü saydığında rakamların burada çıkar.</p>
      </main>
    )
  }
  return (
    <main className="min-h-0 flex-1 overflow-y-auto px-16 pt-8 pb-12">
      <h1 className="title text-[64px]">{NUMBERS[played.length] ?? played.length} oyunda {deaths} kere öldün</h1>
      <p className="mt-3 mb-7 text-lg text-muted">
        {slain} boss kestin{flawless > 0 && `, ${flawless} tanesini hiç ölmeden`}{seconds >= 60 && `. ${formatDuration(Math.floor(seconds / 60) * 60)} savaştın`}.
      </p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-5">
        {played.map((game) => (
          <li key={game.id} style={paletteStyle(game)}>
            <button type="button" onClick={() => onSelect(game.id)} className="block size-full overflow-hidden rounded-[20px] bg-panel text-left text-ink transition-transform hover:-translate-y-1">
              <Cover game={{ ...game, cover: artOf(game).hero ?? artOf(game).cover }} className="block h-[150px] w-full" />
              <span className="block px-4.5 py-4">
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
                  <button type="button" onClick={() => onSelect(boss.game, boss.id)} title={`${boss.name}, ${game.title}: ${boss.deaths} ölüm`} className="-mx-2 grid w-full grid-cols-[32px_190px_1fr] items-center gap-4 rounded-xl px-2 py-1 text-left text-ink hover:bg-panel">
                    <Cover game={game} className="block h-[46px] w-8 rounded-md" />
                    <span lang={isCatalogBoss(boss.game, boss.name) ? "en" : "tr"} className="truncate font-medium">{splitName(boss.name).title}</span>
                    <span className="flex items-center gap-3">
                      <span aria-hidden className="h-3.5 rounded-r bg-accent" style={{ width: `${(boss.deaths / hardest[0].deaths) * 80}%` }} />
                      <span className="title text-2xl">{boss.deaths}<span className="sr-only"> ölüm</span></span>
                      {boss.seconds >= 60 && <span className="text-[15px] text-muted">{formatDuration(Math.floor(boss.seconds / 60) * 60)}</span>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </section>
      )}
    </main>
  )
}
