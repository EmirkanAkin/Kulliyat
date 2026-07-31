"use client"

import { useMemo } from "react"
import { Skull, Trophy, Gamepad2, Swords, Timer, Star } from "lucide-react"
import type { Game } from "@/lib/games"

function formatTime(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  if (h > 0) return `${h}s ${m}d ${s}sn`
  if (m > 0) return `${m}d ${s}sn`
  return `${s}sn`
}

export function StatsView({ games }: { games: Game[] }) {
  const { 
    totalDeaths, 
    totalBosses, 
    totalEncountered, 
    totalGames, 
    maxDeathsByGame, 
    maxDeathBoss, 
    maxTimeBoss, 
    flawlessBosses 
  } = useMemo(() => {
    const allBosses: (import("@/lib/games").Boss & { gameTitle: string })[] = []
    games.forEach(g => {
      g.bosses.forEach(b => {
        allBosses.push({ ...b, gameTitle: g.title })
      })
    })

    const totalDeaths = allBosses.reduce((sum, b) => sum + b.deaths, 0)
    const totalBosses = allBosses.filter((b) => b.status === "defeated").length
    const totalEncountered = allBosses.length
    const totalGames = games.length

    const maxDeathsByGame = Math.max(...games.map((g) => g.bosses.reduce((s, b) => s + b.deaths, 0)), 1)

    // Highlights
    const maxDeathBoss = allBosses.length > 0 
      ? allBosses.reduce((prev, current) => (prev.deaths > current.deaths) ? prev : current) 
      : null
    
    const maxTimeBoss = allBosses.length > 0 
      ? allBosses.reduce((prev, current) => ((prev.gecenSure || 0) > (current.gecenSure || 0)) ? prev : current) 
      : null
      
    const flawlessBosses = allBosses.filter(b => b.deaths === 0 && b.status === "defeated")

    return { 
      totalDeaths, totalBosses, totalEncountered, totalGames, 
      maxDeathsByGame, maxDeathBoss, maxTimeBoss, flawlessBosses 
    }
  }, [games])

  const stats = [
    { label: "Toplam Oyun", value: totalGames, icon: Gamepad2 },
    { label: "Karşılaşılan Boss", value: totalEncountered, icon: Swords },
    { label: "Yenilen Boss", value: totalBosses, icon: Trophy },
    { label: "Toplam Ölüm", value: totalDeaths, icon: Skull },
  ]

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="sticky top-0 z-10 border-b border-border bg-background/70 px-8 py-5 backdrop-blur-xl">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">İstatistikler</h1>
        <p className="text-sm text-muted-foreground">Zorlu yolculuğunun bir özeti</p>
      </div>

      <div className="space-y-8 px-8 py-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((s) => {
            const Icon = s.icon
            return (
              <div
                key={s.label}
                className="rounded-2xl border border-border bg-card/50 p-5"
              >
                <div className="mb-3 grid h-9 w-9 place-items-center rounded-lg border border-gold/20 bg-gold/10">
                  <Icon className="h-4 w-4 text-gold" />
                </div>
                <p className="font-mono text-3xl font-bold tabular-nums text-foreground">{s.value}</p>
                <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{s.label}</p>
              </div>
            )
          })}
        </div>

        {/* Highlights Section */}
        <section>
          <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Öne Çıkanlar
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* En Kanlı Savaş */}
            <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5 relative overflow-hidden group hover:border-red-500/40 transition-colors">
              <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <Skull className="w-32 h-32 text-red-500" />
              </div>
              <div className="flex items-center gap-2 text-red-400 mb-4">
                <Skull className="h-4 w-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider">En Kanlı Savaş</h3>
              </div>
              {maxDeathBoss && maxDeathBoss.deaths > 0 ? (
                <div>
                  <p className="text-xl font-serif font-bold text-neutral-100">{maxDeathBoss.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">{maxDeathBoss.gameTitle}</p>
                  <div className="mt-4 flex items-end gap-1">
                    <span className="text-3xl font-mono font-bold text-red-400 tabular-nums leading-none">{maxDeathBoss.deaths}</span>
                    <span className="text-xs text-red-500/70 mb-1">ÖLÜM</span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground mt-4">Henüz kimseye ölmedin.</p>
              )}
            </div>

            {/* En Uzun Savaş */}
            <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-5 relative overflow-hidden group hover:border-blue-500/40 transition-colors">
              <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <Timer className="w-32 h-32 text-blue-500" />
              </div>
              <div className="flex items-center gap-2 text-blue-400 mb-4">
                <Timer className="h-4 w-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider">En Uzun Savaş</h3>
              </div>
              {maxTimeBoss && (maxTimeBoss.gecenSure || 0) > 0 ? (
                <div>
                  <p className="text-xl font-serif font-bold text-neutral-100">{maxTimeBoss.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">{maxTimeBoss.gameTitle}</p>
                  <div className="mt-4 flex items-end gap-1">
                    <span className="text-2xl font-mono font-bold text-blue-400 tabular-nums leading-none">{formatTime(maxTimeBoss.gecenSure || 0)}</span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground mt-4">Henüz süre kaydedilmedi.</p>
              )}
            </div>

            {/* Kusursuz Zaferler */}
            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 relative overflow-hidden group hover:border-emerald-500/40 transition-colors">
              <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <Star className="w-32 h-32 text-emerald-500" />
              </div>
              <div className="flex items-center gap-2 text-emerald-400 mb-4">
                <Star className="h-4 w-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider">Kusursuz Zaferler</h3>
              </div>
              {flawlessBosses.length > 0 ? (
                <div>
                  <div className="flex items-end gap-1">
                    <span className="text-3xl font-mono font-bold text-emerald-400 tabular-nums leading-none">{flawlessBosses.length}</span>
                    <span className="text-xs text-emerald-500/70 mb-1">BOSS</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                    {flawlessBosses.slice(0, 3).map(b => b.name).join(", ")}
                    {flawlessBosses.length > 3 && " ve daha fazlası..."}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground mt-4">Hiç ölmeden kestiğin boss yok.</p>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card/40 p-6">
          <h2 className="mb-5 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Oyun Başına Ölüm Dağılımı
          </h2>
          <div className="space-y-4">
            {games.map((g) => {
              const deaths = g.bosses.reduce((s, b) => s + b.deaths, 0)
              return (
                <div key={g.id} className="flex items-center gap-4">
                  <span className="w-40 shrink-0 truncate text-sm font-medium text-foreground">
                    {g.title}
                  </span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-gold"
                      style={{ width: `${(deaths / maxDeathsByGame) * 100}%` }}
                    />
                  </div>
                  <span className="w-10 shrink-0 text-right font-mono text-sm tabular-nums text-muted-foreground">
                    {deaths}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
