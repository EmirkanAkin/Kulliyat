"use client"

import React, { useState } from "react"
import { Search, Skull, Check, Swords, Trash2 } from "lucide-react"
import type { Boss, Game } from "@/lib/games"
import { useFirebase } from "./firebase-provider"
import { doc, setDoc } from "firebase/firestore"
import { db } from "@/lib/firebase"

export function LibraryView({
  games,
  selectedId,
  onSelect,
}: {
  games: Game[]
  selectedId: string
  onSelect: (id: string) => void
}) {
  const { activeHunterId, activeRole, syncedBosses } = useFirebase()
  const [searchTerm, setSearchTerm] = useState("")
  
  const filteredGames = games.filter(g => g.title.toLowerCase().includes(searchTerm.toLowerCase()))
  
  // Eğer arama sonucunda seçili oyun gizlendiyse, arama sonucundaki ilk oyunu göster.
  const activeSelectedId = filteredGames.some(g => g.id === selectedId) ? selectedId : filteredGames[0]?.id
  const selected = filteredGames.find((g) => g.id === activeSelectedId)

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Header bar */}
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-border bg-background/70 px-8 py-5 backdrop-blur-xl">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Kütüphane</h1>
          <p className="text-sm text-muted-foreground">{games.length} oyun eklendi</p>
        </div>
        <label className="flex w-64 items-center gap-2 rounded-lg border border-border bg-card/60 px-3 py-2 text-sm text-muted-foreground focus-within:ring-1 focus-within:ring-gold/40">
          <Search className="h-4 w-4" />
          <input
            type="text"
            placeholder="Oyun ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
          />
        </label>
      </div>

      <div className="space-y-8 px-8 py-6">
        {/* Cover grid */}
        <section>
          <h2 className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Oyunların
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
            {filteredGames.length === 0 ? (
              <p className="col-span-full py-8 text-center text-sm font-mono text-muted-foreground">Eşleşen oyun bulunamadı.</p>
            ) : (
              filteredGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  active={game.id === selected?.id}
                  onClick={() => onSelect(game.id)}
                />
              ))
            )}
          </div>
        </section>

        {/* Selected game hero */}
        {selected ? (
          <section className="overflow-hidden rounded-2xl border border-border bg-card/40">
            <div className="relative h-56 w-full">
              <img
                src={selected.hero || "/placeholder.svg"}
                alt={`${selected.title} kapak görseli`}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-card via-card/40 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-4 p-6">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold">{selected.studio}</p>
                  <h3 className="mt-1 text-3xl font-bold tracking-tight text-foreground text-balance">
                    {selected.title}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Boss Takibi Aktif
                  </p>
                </div>
                <div className="hidden shrink-0 text-right sm:block">
                  <p className="font-mono text-3xl font-bold text-gold">%{selected.progress}</p>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">Tamamlanma</p>
                </div>
              </div>
            </div>

            {/* Boss table */}
            <div className="p-6">
              <div className="mb-3 flex items-center gap-2">
                <Skull className="h-4 w-4 text-gold" />
                <h4 className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  Boss Takibi ({selected.bosses.filter(b => b.status === 'defeated').length} / {selected.bosses.length})
                </h4>
              </div>
              <div className="overflow-hidden rounded-xl border border-border">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
                      <th className="px-4 py-3 font-medium">İsim</th>
                      <th className="px-4 py-3 text-center font-medium">Ölüm Sayın</th>
                      <th className="px-4 py-3 text-right font-medium">Durum</th>
                      <th className="w-16 py-3 font-semibold text-muted-foreground"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.bosses.map((boss, i) => (
                      <BossRow 
                        key={boss.name} 
                        boss={boss} 
                        last={i === selected.bosses.length - 1} 
                        gameId={selected.id}
                        activeHunterId={activeHunterId}
                        activeRole={activeRole}
                        syncedBosses={syncedBosses}
                      />
                    ))}
                    {selected.bosses.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-sm font-mono text-muted-foreground">Bu oyun için henüz boss eklenmedi.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Timeline (Zaman Çizelgesi) */}
            <div className="p-6 pt-0">
              <div className="mb-4 flex items-center gap-2 border-t border-border pt-6">
                <Check className="h-4 w-4 text-emerald-500" />
                <h4 className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  Yolculuk Zaman Çizelgesi
                </h4>
              </div>
              
              <div className="space-y-4 relative before:absolute before:inset-0 before:ml-3 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
                {selected.bosses
                  .filter(b => b.status === "defeated" && b.kesilmeTarihi)
                  .sort((a, b) => (a.kesilmeTarihi || 0) - (b.kesilmeTarihi || 0))
                  .map((boss, i) => (
                    <div key={boss.name} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                      <div className="flex items-center justify-center w-6 h-6 rounded-full border border-emerald-500/30 bg-emerald-500/10 shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-[0_0_10px_rgba(16,185,129,0.2)]">
                        <Check className="w-3 h-3 text-emerald-400" />
                      </div>
                      <div className="w-[calc(100%-2rem)] md:w-[calc(50%-1.5rem)] p-3 rounded-lg border border-border bg-card/50 backdrop-blur-sm">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-serif font-bold text-foreground">{boss.name}</span>
                          <span className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-full">
                            {new Date(boss.kesilmeTarihi!).toLocaleString("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {boss.deaths} ölüm <span className="mx-1">•</span> {boss.gecenSure ? Math.floor(boss.gecenSure / 60) : 0} dakika sürdü
                        </p>
                      </div>
                    </div>
                  ))}
                  
                  {selected.bosses.filter(b => b.status === "defeated" && b.kesilmeTarihi).length === 0 && (
                    <div className="text-center py-4 text-xs font-mono text-muted-foreground relative z-10 bg-card/40 border border-border rounded-lg inline-block w-full">
                      Henüz kaydedilmiş bir zafer yok.
                    </div>
                  )}
              </div>
            </div>
          </section>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-center border-t border-border mt-6">
            <div>
              <p className="text-muted-foreground text-sm">Listende henüz bir oyun bulunmuyor.</p>
              <p className="text-gold font-medium text-xs mt-2 uppercase tracking-widest">Yönetim Paneli üzerinden yeni oyun ekleyebilirsin.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function GameCard({
  game,
  active,
  onClick,
}: {
  game: Game
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative overflow-hidden rounded-xl border text-left transition-all ${
        active
          ? "border-gold/60 ring-2 ring-gold/30"
          : "border-border hover:border-gold/30"
      }`}
    >
      <div className="aspect-[3/4] w-full overflow-hidden">
        <img
          src={game.cover || "/placeholder.svg"}
          alt={`${game.title} kapağı`}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/20 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-3">
        <p className="truncate text-sm font-semibold text-foreground">{game.title}</p>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-gold" style={{ width: `${game.progress}%` }} />
        </div>
      </div>
    </button>
  )
}

const STATUS_MAP = {
  defeated: {
    label: "Yenildi",
    icon: Check,
    className: "border-online/30 bg-online/10 text-online",
    color: "text-online"
  },
  active: {
    label: "Aktif",
    icon: Swords,
    className: "border-gold/40 bg-gold/10 text-gold",
    color: "text-gold"
  }
} as const

const BossRow = React.memo(function BossRow({ 
  boss, 
  last, 
  gameId, 
  activeHunterId, 
  activeRole, 
  syncedBosses 
}: { 
  boss: Boss; 
  last: boolean;
  gameId: string;
  activeHunterId: string;
  activeRole: string;
  syncedBosses: any[];
}) {
  const status = STATUS_MAP[boss.status]
  const StatusIcon = status.icon
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const handleToggleStatus = async () => {
    // İzleyici değiştiremez
    if (activeRole === "observer") return
    
    const existingBoss = syncedBosses.find(b => b.oyun === gameId && b.isim === boss.name)
    let simplerDizi

    if (existingBoss) {
      simplerDizi = syncedBosses.map(b => {
        if (b.oyun === gameId && b.isim === boss.name) {
          return { ...b, kesildiMi: boss.status === "defeated" ? false : true }
        }
        return b
      })
    } else {
      simplerDizi = [...syncedBosses, {
        isim: boss.name,
        oyun: gameId,
        olumler: boss.deaths,
        kesildiMi: true, // Tıklanınca defeat oluyor
        kayitlar: []
      }]
    }

    await setDoc(doc(db, "hunters", activeHunterId), { bosslar: simplerDizi }, { merge: true })
  }

  const handleDeleteBoss = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (activeRole === "observer") return
    setShowDeleteConfirm(true)
  }

  const confirmDelete = async () => {
    const yeniDizi = syncedBosses.filter(b => !(b.oyun === gameId && b.isim === boss.name))
    await setDoc(doc(db, "hunters", activeHunterId), { bosslar: yeniDizi }, { merge: true })
    setShowDeleteConfirm(false)
  }

  const handleAddDeath = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (activeRole === "observer") return
    
    const existingBoss = syncedBosses.find(b => b.oyun === gameId && b.isim === boss.name)
    let simplerDizi

    if (existingBoss) {
      simplerDizi = syncedBosses.map(b => {
        if (b.oyun === gameId && b.isim === boss.name) {
          return { ...b, olumler: b.olumler + 1 }
        }
        return b
      })
    } else {
      simplerDizi = [...syncedBosses, {
        isim: boss.name,
        oyun: gameId,
        olumler: boss.deaths + 1,
        kesildiMi: boss.status === "defeated",
        kayitlar: []
      }]
    }

    await setDoc(doc(db, "hunters", activeHunterId), { bosslar: simplerDizi }, { merge: true })
  }

  const row = (
    <tr
      onClick={handleToggleStatus}
      className={`group transition-colors hover:bg-muted/30 cursor-pointer ${last ? "" : "border-b border-border"}`}
    >
      <td className="py-4 font-medium text-foreground">
        <div className="flex items-center gap-3">
          <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${status.color} bg-background/50 border border-border`}>
            <StatusIcon className="h-4 w-4" />
          </div>
          {boss.name}
        </div>
      </td>
      <td className="py-4 text-center font-mono font-bold text-red-500/90 text-lg">
        <div className="flex items-center justify-center gap-2">
          <span>{boss.deaths}</span>
          {activeRole !== "observer" && (
            <button
              onClick={handleAddDeath}
              title="+1 Ölüm Ekle"
              className="flex h-6 w-6 items-center justify-center rounded bg-red-500/10 text-xs font-black text-red-500 hover:bg-red-500/20 active:scale-90 transition-all opacity-0 group-hover:opacity-100"
            >
              +
            </button>
          )}
        </div>
      </td>
      <td className="py-4">
        <div className="flex justify-end">
          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold border ${status.className}`}>
            {status.label}
          </span>
        </div>
      </td>
      <td className="py-4 text-right">
        {activeRole !== "observer" && (
          <button
            onClick={handleDeleteBoss}
            title="Boss'u Sil"
            className="rounded-lg p-2 text-red-500 opacity-0 transition-all hover:bg-red-500/20 group-hover:opacity-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </td>
    </tr>
  )

  return (
    <>
      {/* Silme Onay Modalı */}
      {showDeleteConfirm && (
        <tr>
          <td colSpan={4} className="p-0">
            <div className="flex items-center justify-between gap-3 bg-red-500/5 border-y border-red-500/20 px-4 py-3 animate-in fade-in zoom-in-95 duration-200">
              <p className="text-xs text-neutral-300">
                <span className="font-semibold text-red-400">&quot;{boss.name}&quot;</span> silinecek. Emin misin?
              </p>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(false) }}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-neutral-400 hover:bg-neutral-800 transition-colors"
                >
                  İptal
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); confirmDelete() }}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold bg-red-500/20 text-red-500 border border-red-500/30 hover:bg-red-500/30 transition-colors"
                >
                  Sil
                </button>
              </div>
            </div>
          </td>
        </tr>
      )}
      {row}
    </>
  )
}, (prev, next) => {
  return prev.boss.deaths === next.boss.deaths && 
         prev.boss.status === next.boss.status && 
         prev.activeRole === next.activeRole
})
