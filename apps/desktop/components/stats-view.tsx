"use client"

import { Gamepad2, Skull, Star, Swords, Timer, Trophy, type LucideIcon } from "lucide-react"
import { formatDuration, gameInfo, summary, type Boss, type LibraryGame } from "@kulliyat/core"
import { PageHeader } from "@/components/page-header"

const highest = (bosses: Boss[], pick: (boss: Boss) => number) =>
  bosses.reduce<Boss | null>((best, boss) => (pick(boss) > (best ? pick(best) : 0) ? boss : best), null)

export function StatsView({ library, bosses }: { library: LibraryGame[]; bosses: Boss[] }) {
  const met = bosses.filter((boss) => boss.deaths > 0 || boss.slain || boss.seconds > 0)
  const totals = summary(met)
  const deadliest = highest(met, (boss) => boss.deaths)
  const longest = highest(met, (boss) => boss.seconds)
  const flawless = met.filter((boss) => boss.slain && boss.deaths === 0)
  const byDeaths = library.filter((game) => game.deaths > 0).sort((a, b) => b.deaths - a.deaths)
  const cards: [string, string | number, LucideIcon][] = [
    ["Oyun", library.length, Gamepad2],
    ["Karşılaşılan boss", met.length, Swords],
    ["Kesilen boss", totals.slain, Trophy],
    ["Ölüm", totals.deaths, Skull],
  ]

  return (
    <div className="flex-1 overflow-y-auto">
      <PageHeader title="İstatistikler" description={totals.seconds ? `Takip edilen süre: ${formatDuration(totals.seconds)}` : "Bütün oyunlarının özeti"} />
      <div className="space-y-8 px-8 py-6">
        <dl className="grid grid-cols-4 gap-4">
          {cards.map(([label, value, Icon]) => (
            <div key={label} className="flex flex-col-reverse rounded-2xl border bg-card/50 p-5">
              <dt className="mt-1 text-sm text-muted-foreground">{label}</dt>
              <dd className="font-mono text-3xl font-bold tabular-nums">
                <Icon className="mb-3 h-5 w-5 text-gold" aria-hidden />
                {value}
              </dd>
            </div>
          ))}
        </dl>

        <section>
          <h2 className="eyebrow mb-4">Öne çıkanlar</h2>
          <div className="grid grid-cols-3 gap-4">
            <Highlight title="En kanlı savaş" icon={Skull} tone="border-red-500/25 bg-red-500/5 text-red-400" empty="Henüz kimseye ölmedin."
              value={deadliest && `${deadliest.deaths} ölüm`} name={deadliest?.name} detail={deadliest && gameInfo(deadliest.game, deadliest.gameTitle).title} />
            <Highlight title="En uzun savaş" icon={Timer} tone="border-sky-500/25 bg-sky-500/5 text-sky-400" empty="Süre, oyun üstü arayüz açıkken ölçülür."
              value={longest && formatDuration(longest.seconds)} name={longest?.name} detail={longest && gameInfo(longest.game, longest.gameTitle).title} />
            <Highlight title="Kusursuz zaferler" icon={Star} tone="border-emerald-500/25 bg-emerald-500/5 text-emerald-400" empty="Hiç ölmeden kestiğin boss yok."
              value={flawless.length ? `${flawless.length} boss` : null} name={flawless.slice(0, 2).map((boss) => boss.name).join(", ")}
              detail={flawless.length > 2 ? `ve ${flawless.length - 2} boss daha` : null} />
          </div>
        </section>

        <section className="panel">
          <h2 className="eyebrow mb-5">Oyun başına ölüm</h2>
          {byDeaths.length ? (
            <ul className="space-y-4">
              {byDeaths.map((game) => (
                <li key={game.id} className="grid grid-cols-[10rem_1fr_3.5rem] items-center gap-4 text-sm">
                  <span lang={game.custom ? "tr" : "en"} className="truncate font-medium">{game.title}</span>
                  <span className="h-3 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full bg-gold" style={{ width: `${(game.deaths / byDeaths[0].deaths) * 100}%` }} />
                  </span>
                  <span className="text-right font-mono text-muted-foreground tabular-nums">{game.deaths}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Ölüm kaydı yok.</p>
          )}
        </section>
      </div>
    </div>
  )
}

type HighlightProps = {
  title: string; icon: LucideIcon; tone: string; empty: string
  value?: string | null; name?: string; detail?: string | null
}

function Highlight({ title, icon: Icon, tone, empty, value, name, detail }: HighlightProps) {
  return (
    <div className={`rounded-2xl border p-5 ${tone}`}>
      <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold"><Icon className="h-4 w-4" aria-hidden />{title}</h3>
      {value ? (
        <>
          <p className="font-mono text-2xl font-bold tabular-nums">{value}</p>
          <p className="mt-3 font-serif text-lg leading-snug font-bold text-foreground">{name}</p>
          {detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{empty}</p>
      )}
    </div>
  )
}
