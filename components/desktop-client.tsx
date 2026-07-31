"use client"

import { useState, useMemo, useEffect } from "react"
import { WindowTitlebar } from "@/components/window-titlebar"
import { AppSidebar, type NavId } from "@/components/app-sidebar"
import { LibraryView } from "@/components/library-view"
import { StatsView } from "@/components/stats-view"
import { CoopView } from "@/components/coop-view"
import { ActionPanel } from "@/components/action-panel"
import { ManagementView } from "@/components/management-view"
import { FirebaseProvider, useFirebase } from "@/components/firebase-provider"
import type { Game } from "@/lib/games"
import { games as hardcodedGames } from "@/lib/games"
import { doc, setDoc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { BOSS_DATABASE } from "@/lib/boss-database"

function DesktopClientInner() {
  const [nav, setNav] = useState<NavId>("library")
  const { syncedBosses, ekliOyunlar, activeGame, activeHunterId } = useFirebase()

  const dynamicGames = useMemo(() => {
    if (!ekliOyunlar) return []

    const gamesMap: Record<string, Game> = {}
    
    // 1. BOSS_DATABASE'i oyunlara göre önceden indeksleyelim (O(N) yerine O(1))
    const dbBossesByGame = BOSS_DATABASE.reduce((acc, boss) => {
      if (!acc[boss.oyun]) acc[boss.oyun] = []
      acc[boss.oyun].push(boss)
      return acc
    }, {} as Record<string, typeof BOSS_DATABASE>)

    // Önce ekli oyunları oluştur
    for (const g of ekliOyunlar) {
      const gameId = g.id
      const hc = hardcodedGames.find(x => x.title.toLowerCase().includes(gameId.toLowerCase()) || x.id === gameId)
      
      gamesMap[gameId] = {
        id: gameId,
        title: hc ? hc.title : gameId,
        studio: hc ? hc.studio : "Topluluk",
        cover: g.cover || (hc ? hc.cover : `/covers/${gameId.toLowerCase().replace(/\s+/g, '-').replace(/'/g, '')}.png`),
        hero: hc ? hc.hero : "/headers/generic-hero.png",
        playtime: hc ? hc.playtime : "0 sa",
        lastPlayed: "Şu An",
        progress: 0,
        bosses: []
      }
      
      // Eğer bu oyun özel değilse, veritabanındaki (BOSS_DATABASE) orijinal bosslarını yükle
      if (!g.isCustom) {
        const dbBosses = dbBossesByGame[gameId] || []
        for (const dbb of dbBosses) {
          gamesMap[gameId].bosses.push({
            name: dbb.isim,
            deaths: 0,
            status: "active",
            gecenSure: 0,
            kesilmeTarihi: undefined
          })
        }
      }
    }

    // 2. O(1) erişim için bosses array'ini name'e göre indeksleyelim
    const bossesByGameAndName: Record<string, Record<string, any>> = {}
    for (const gameId in gamesMap) {
      bossesByGameAndName[gameId] = {}
      for (const b of gamesMap[gameId].bosses) {
        bossesByGameAndName[gameId][b.name] = b
      }
    }

    // Şimdi Firebase'deki "müdahale edilmiş" (syncedBosses) bossların ölümlerini/durumlarını içeri aktar
    for (const b of syncedBosses) {
      const gameId = b.oyun || "Diğer"
      
      // Eğer oyun ekliOyunlar'da yoksa (manuel eklenip silinmiş vs.), boş bir oyun açalım
      if (!gamesMap[gameId]) {
        gamesMap[gameId] = {
          id: gameId,
          title: gameId,
          studio: "Bilinmiyor",
          cover: b.cover || `/covers/${gameId.toLowerCase().replace(/\s+/g, '-').replace(/'/g, '')}.png`,
          hero: "/headers/generic-hero.png",
          playtime: "0 sa",
          lastPlayed: "Şu An",
          progress: 0,
          bosses: []
        }
        bossesByGameAndName[gameId] = {}
      }
      
      const existingBoss = bossesByGameAndName[gameId][b.isim]
      if (existingBoss) {
        existingBoss.deaths = b.olumler || 0
        existingBoss.status = b.kesildiMi ? "defeated" : "active"
        existingBoss.gecenSure = b.gecenSure || 0
        existingBoss.kesilmeTarihi = b.kesilmeTarihi
      } else {
        // Boss lokal veritabanında yoksa, özel eklenmiş bir bosstur, manuel ekle.
        const newBoss = {
          name: b.isim,
          deaths: b.olumler || 0,
          status: b.kesildiMi ? "defeated" : "active",
          gecenSure: b.gecenSure || 0,
          kesilmeTarihi: b.kesilmeTarihi
        }
        gamesMap[gameId].bosses.push(newBoss)
        bossesByGameAndName[gameId][b.isim] = newBoss
      }
    }

    const result = Object.values(gamesMap)
    for (const g of result) {
      const defeated = g.bosses.filter(x => x.status === "defeated").length
      g.progress = g.bosses.length > 0 ? Math.round((defeated / g.bosses.length) * 100) : 0
    }
    
    return result
  }, [syncedBosses, ekliOyunlar])

  const [selectedId, setSelectedId] = useState("")
  const [isTrackingRunning, setIsTrackingRunning] = useState(false)

  const toggleTracking = async () => {
    if (!isTrackingRunning) {
      await setDoc(doc(db, "hunters", activeHunterId), { activeGame: selectedId }, { merge: true })
      localStorage.setItem("running_game_id", selectedId) // Yedek olarak localde de tutalım
    } else {
      await setDoc(doc(db, "hunters", activeHunterId), { activeGame: null }, { merge: true })
      localStorage.removeItem("running_game_id")
    }
    setIsTrackingRunning(!isTrackingRunning)
  }


  useEffect(() => {
    if (dynamicGames.length > 0 && !dynamicGames.find(g => g.id === selectedId)) {
      setSelectedId(dynamicGames[0].id)
    }
  }, [dynamicGames, selectedId])

  const selectedGame = dynamicGames.find((g) => g.id === selectedId)

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0a0a0a]">
      <WindowTitlebar />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <AppSidebar active={nav} onChange={setNav} />

        {nav === "library" && (
          <div className="flex flex-1 overflow-hidden">
            <LibraryView games={dynamicGames} selectedId={selectedId} onSelect={setSelectedId} />
            {selectedGame && (
              <ActionPanel 
                game={selectedGame} 
                isTrackingRunning={isTrackingRunning && activeGame === selectedGame.id} 
                toggleTracking={toggleTracking} 
              />
            )}
          </div>
        )}

        {nav === "stats" && <StatsView games={dynamicGames} />}

        {nav === "coop" && <CoopView />}

        {nav === "management" && <ManagementView games={dynamicGames} />}
      </div>
    </div>
  )
}

export function DesktopClient() {
  return (
    <FirebaseProvider>
      <DesktopClientInner />
    </FirebaseProvider>
  )
}
