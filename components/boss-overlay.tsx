"use client"

import { useState, useEffect, useMemo, useRef, useCallback } from "react"
import { Eye, Plus, Swords, ChevronLeft, Target, X, Search, GripHorizontal, Timer, Volume2, VolumeX } from "lucide-react"
import { useFirebase } from "./firebase-provider"
import { doc, setDoc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { BOSS_DATABASE } from "@/lib/boss-database"

// Yardımcı format fonksiyonu (sn -> SS:DD:SS)
function formatTime(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  if (h > 0) return `${h}s ${m}d ${s}sn`
  if (m > 0) return `${m}d ${s}sn`
  return `${s}sn`
}

export function BossOverlay() {
  const { syncedBosses, ekliOyunlar, activeHunterId, activeRole, activeGame } = useFirebase()

  const [runningGameId, setRunningGameId] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [isUIVisible, setIsUIVisible] = useState(true)
  const [isMuted, setIsMuted] = useState(false)

  // Sürükleme (Drag) State
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const dragStartRef = useRef({ x: 0, y: 0 })
  const windowStartRef = useRef({ x: 0, y: 0 })

  // Refs for stale closure prevention
  const syncedBossesRef = useRef(syncedBosses)
  const activeHunterIdRef = useRef(activeHunterId)
  const activeRoleRef = useRef(activeRole)
  const sessionElapsedRef = useRef(0)

  useEffect(() => { syncedBossesRef.current = syncedBosses }, [syncedBosses])
  useEffect(() => { activeHunterIdRef.current = activeHunterId }, [activeHunterId])
  useEffect(() => { activeRoleRef.current = activeRole }, [activeRole])

  useEffect(() => {
    // Sürükleme pozisyonunu geri yükle
    const saved = localStorage.getItem("overlay_position")
    if (saved) {
      try {
        setPosition(JSON.parse(saved))
      } catch {}
    }
    
    // Ses ayarını geri yükle
    const savedMute = localStorage.getItem("overlay_muted")
    if (savedMute) {
      setIsMuted(savedMute === "true")
    }
  }, [])

  function toggleMute() {
    setIsMuted(prev => {
      const newVal = !prev
      localStorage.setItem("overlay_muted", String(newVal))
      return newVal
    })
  }

  function playNotificationSound(type: "death" | "victory") {
    if (isMuted || typeof window === "undefined") return
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext
      if (!AudioContext) return
      const ctx = new AudioContext()
      
      if (type === "death") {
        // Tok bir "hata/ölüm" sesi (low thud)
        const osc = ctx.createOscillator()
        const gainNode = ctx.createGain()
        osc.connect(gainNode)
        gainNode.connect(ctx.destination)
        
        osc.type = "sine"
        osc.frequency.setValueAtTime(150, ctx.currentTime)
        osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.15)
        
        gainNode.gain.setValueAtTime(0.3, ctx.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15)
        
        osc.start()
        osc.stop(ctx.currentTime + 0.15)
      } else {
        // İnce tatlı bir "zafer" çingi
        const osc = ctx.createOscillator()
        const gainNode = ctx.createGain()
        osc.connect(gainNode)
        gainNode.connect(ctx.destination)
        
        osc.type = "triangle"
        osc.frequency.setValueAtTime(440, ctx.currentTime)
        osc.frequency.setValueAtTime(554.37, ctx.currentTime + 0.1) // C#
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.2) // E
        
        gainNode.gain.setValueAtTime(0.1, ctx.currentTime)
        gainNode.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.1)
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5)
        
        osc.start()
        osc.stop(ctx.currentTime + 0.5)
      }
    } catch(e) {}
  }

  function showToast(msg: string) {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3000)
  }

  useEffect(() => {
    const localGame = localStorage.getItem("running_game_id")
    setRunningGameId(activeGame || localGame)
  }, [activeGame])

  const activeBoss = syncedBosses.find(b => b.oyun === runningGameId && b.isTracking)
  const activeBossRef = useRef(activeBoss)
  useEffect(() => { activeBossRef.current = activeBoss }, [activeBoss])


  // Sadece aktif oyundaki kesilmemiş bossların listesi
  const availableBosses = useMemo(() => {
    if (!runningGameId) return []
    const gameInfo = ekliOyunlar?.find(g => g.id === runningGameId)
    const baseBosses = (!gameInfo || !gameInfo.isCustom)
      ? BOSS_DATABASE.filter(b => b.oyun === runningGameId).map(b => b.isim)
      : []

    const syncedNames = syncedBosses.filter(b => b.oyun === runningGameId).map(b => b.isim)
    const allNames = Array.from(new Set([...baseBosses, ...syncedNames]))

    return allNames.filter(name => {
      const sb = syncedBosses.find(b => b.oyun === runningGameId && b.isim === name)
      return !sb || !sb.kesildiMi
    }).map(name => ({ isim: name }))
  }, [syncedBosses, ekliOyunlar, runningGameId])

  const filteredBosses = availableBosses.filter(b => b.isim.toLowerCase().includes(searchTerm.toLowerCase()))

  // --- HANDLER FONKSİYONLARI ---

  const closeOverlay = useCallback(() => {
    if (typeof window !== "undefined" && (window as any).electron) {
      ;(window as any).electron.send("window-toggle-overlay")
    }
  }, [])

  const handleSelectBoss = useCallback(async (bossName: string) => {
    const hunterId = activeHunterIdRef.current
    const role = activeRoleRef.current
    const bosses = syncedBossesRef.current
    if (!hunterId || role === "observer") return

    let isFound = false
    const yeniDizi = bosses.map(b => {
      if (b.oyun === runningGameId) {
        if (b.isim === bossName) isFound = true
        return { ...b, isTracking: b.isim === bossName }
      }
      return b
    })

    if (!isFound) {
      yeniDizi.push({
        isim: bossName,
        oyun: runningGameId,
        olumler: 0,
        kesildiMi: false,
        isTracking: true,
        kayitlar: [],
        gecenSure: 0
      })
    }

    sessionElapsedRef.current = 0 // Sayacı sıfırla
    await setDoc(doc(db, "hunters", hunterId), { bosslar: yeniDizi }, { merge: true })
  }, [runningGameId])

  const handleCancelTracking = useCallback(async () => {
    const boss = activeBossRef.current
    const hunterId = activeHunterIdRef.current
    const role = activeRoleRef.current
    const bosses = syncedBossesRef.current
    const elapsed = sessionElapsedRef.current
    if (!boss || !hunterId || role === "observer") return

    const yeniDizi = bosses.map(b =>
      b.isim === boss.isim && b.oyun === boss.oyun 
        ? { ...b, isTracking: false, gecenSure: (b.gecenSure || 0) + elapsed } 
        : b
    )
    sessionElapsedRef.current = 0
    await setDoc(doc(db, "hunters", hunterId), { bosslar: yeniDizi }, { merge: true })
  }, [])

  const handleAddDeath = useCallback(async () => {
    const boss = activeBossRef.current
    const hunterId = activeHunterIdRef.current
    const role = activeRoleRef.current
    const bosses = syncedBossesRef.current
    const elapsed = sessionElapsedRef.current
    if (!boss || !hunterId || role === "observer") return

    const yeniDizi = bosses.map(b =>
      b.isim === boss.isim && b.oyun === boss.oyun 
        ? { ...b, olumler: (b.olumler || 0) + 1, gecenSure: (b.gecenSure || 0) + elapsed } 
        : b
    )
    sessionElapsedRef.current = 0
    await setDoc(doc(db, "hunters", hunterId), { bosslar: yeniDizi }, { merge: true })
  }, [])

  const handleDefeat = useCallback(async () => {
    const boss = activeBossRef.current
    const hunterId = activeHunterIdRef.current
    const role = activeRoleRef.current
    const bosses = syncedBossesRef.current
    const elapsed = sessionElapsedRef.current
    if (!boss || !hunterId || role === "observer") return

    const yeniDizi = bosses.map(b =>
      b.isim === boss.isim && b.oyun === boss.oyun 
        ? { 
            ...b, 
            kesildiMi: true, 
            status: "defeated", 
            isTracking: false, 
            gecenSure: (b.gecenSure || 0) + elapsed,
            kesilmeTarihi: Date.now()
          } 
        : b
    )
    sessionElapsedRef.current = 0
    await setDoc(doc(db, "hunters", hunterId), { bosslar: yeniDizi }, { merge: true })
  }, [])

  // --- SÜRÜKLEME HANDLERLARI ---
  const handlePointerDown = (e: React.PointerEvent) => {
    setIsDragging(true)
    dragStartRef.current = { x: e.clientX, y: e.clientY }
    windowStartRef.current = { x: position.x, y: position.y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    setPosition({
      x: windowStartRef.current.x + dx,
      y: windowStartRef.current.y + dy
    })
  }

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false)
    e.currentTarget.releasePointerCapture(e.pointerId)
    localStorage.setItem("overlay_position", JSON.stringify(position))
  }

  // --- IPC LİSTENER ---
  useEffect(() => {
    if (typeof window === "undefined" || !(window as any).electron) return

    const handleOverlayAction = (_e: any, data: any) => {
      const boss = activeBossRef.current
      const role = activeRoleRef.current
      if (!boss || role === "observer") return

      if (data?.action === "add-death") {
        handleAddDeath()
        playNotificationSound("death")
        showToast("+1 Ölüm Eklendi!")
      } else if (data?.action === "defeat-boss") {
        handleDefeat()
        playNotificationSound("victory")
        showToast("Tebrikler, Boss Kesildi!")
      }
    }

    const handleOverlayToggled = (_e: any, isVisible: boolean) => {
      setIsUIVisible(isVisible)
    }

    ;(window as any).electron.on("overlay-action", handleOverlayAction)
    ;(window as any).electron.on("overlay-toggled", handleOverlayToggled)

    return () => {
      ;(window as any).electron.removeListener("overlay-action")
      ;(window as any).electron.removeListener("overlay-toggled")
    }
  }, [handleAddDeath, handleDefeat])

  // --- TOAST BİLDİRİMİ ---
  const renderToast = () => {
    if (!toastMessage) return null
    return (
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100]">
        <div className="bg-[#d4af37]/90 text-black px-5 py-2 rounded-full text-xs font-bold shadow-lg shadow-[#d4af37]/20 flex items-center gap-2 animate-in slide-in-from-top-2 fade-in duration-300">
          <Target className="h-3.5 w-3.5" />
          {toastMessage}
        </div>
      </div>
    )
  }

  // Toplam süre (DB'deki + bu oturumdaki)
  const totalElapsed = (activeBoss?.gecenSure || 0) + sessionElapsed

  // =============================================
  // AŞAMA 1: BOSS SEÇİM EKRANI
  // =============================================
  if (!activeBoss) {
    if (activeRole === "observer") {
      return (
        <div className="fixed inset-0 z-50 pointer-events-none">
          {renderToast()}
          <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-300 ${isUIVisible ? "opacity-100" : "opacity-0"}`}>
            <div className="absolute inset-0 bg-black/60" />
            <div className="relative z-10 w-96 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#d4af37]/30 bg-neutral-950/70 p-6 shadow-2xl backdrop-blur-md text-center pointer-events-auto">
              <p className="text-sm font-medium text-neutral-300">Bekleniyor...</p>
              <p className="text-xs text-[#d4af37]/80 mt-2">Yoldaş şu an bir boss seçiyor...</p>
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className="fixed inset-0 z-50 pointer-events-none">
        {renderToast()}
        <div className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ${isUIVisible ? "bg-black/60 opacity-100 pointer-events-auto" : "bg-transparent opacity-0 pointer-events-none"}`}>
          
          {/* Sürüklenebilir Konteyner */}
          <div 
            style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
            className="w-96 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#d4af37]/30 bg-neutral-950/80 shadow-2xl backdrop-blur-xl flex flex-col max-h-[70vh] relative overflow-hidden"
          >
            {/* Header / Drag Handle */}
            <div className="relative flex items-center shrink-0">
              <div 
                className="flex-1 h-12 flex items-center justify-center cursor-grab active:cursor-grabbing z-20"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
              >
                <GripHorizontal className="h-4 w-4 text-white/20" />
              </div>
              <button
                onClick={closeOverlay}
                className="absolute right-3 top-2.5 p-1.5 rounded-lg border border-white/10 bg-white/5 text-neutral-400 hover:text-white hover:bg-red-500/50 hover:border-red-500/50 transition-colors z-30"
                title="Arayüzü Kapat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="h-px w-full bg-gradient-to-r from-transparent via-[#d4af37]/40 to-transparent shrink-0" />
            <div className="p-4 border-b border-white/5 shrink-0 flex flex-col gap-3">
              <div>
                <h2 className="text-lg font-serif font-semibold text-neutral-100 text-center">Takip Edilecek Boss&apos;u Seçin</h2>
                <p className="text-xs text-[#d4af37]/80 text-center uppercase tracking-widest mt-1">{runningGameId || "Bilinmiyor"}</p>
              </div>
              <div className="relative z-30">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-500" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Boss ara..."
                  className="w-full rounded-lg border border-white/10 bg-black/40 pl-9 pr-3 py-2 text-xs text-neutral-200 placeholder:text-neutral-500 focus:border-[#d4af37]/50 focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div className="overflow-y-auto p-4 flex flex-col gap-2 scrollbar-thin scrollbar-thumb-white/10 z-30">
              {filteredBosses.length === 0 ? (
                <p className="text-sm text-neutral-400 text-center py-4">
                  {searchTerm ? "Eşleşen boss bulunamadı." : "Bu oyunda aktif boss kalmadı."}
                </p>
              ) : (
                filteredBosses.map(b => (
                  <button
                    key={b.isim}
                    onClick={() => handleSelectBoss(b.isim)}
                    className="flex items-center justify-between p-3 rounded-xl border border-white/5 bg-white/5 hover:bg-white/10 hover:border-[#d4af37]/50 transition-all text-left"
                  >
                    <span className="text-sm font-medium text-neutral-200">{b.isim}</span>
                    <Target className="h-4 w-4 text-neutral-500" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // =============================================
  // AŞAMA 2: TAKİP EKRANI
  // =============================================
  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      {renderToast()}
      <div className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ${isUIVisible ? "bg-black/60 opacity-100 pointer-events-auto" : "bg-transparent opacity-0 pointer-events-none"}`}>
        
        <div 
          style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
          className="w-[26rem] max-w-[calc(100vw-2rem)] rounded-2xl border border-[#d4af37]/30 bg-neutral-950/70 shadow-2xl shadow-black/50 backdrop-blur-md flex flex-col relative"
        >
          {/* Drag Handle */}
          <div 
            className="h-8 flex items-center justify-center cursor-grab active:cursor-grabbing shrink-0"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            <GripHorizontal className="h-4 w-4 text-white/20" />
          </div>

          <div className="h-px w-full bg-gradient-to-r from-transparent via-[#d4af37]/40 to-transparent shrink-0" />

          <div className="p-5 flex flex-col">
            {/* Header Row */}
            <div className="flex items-center justify-between mb-5">
              {/* Sol: Geri butonu & Canlı */}
              <div className="flex items-center gap-3">
                {activeRole !== "observer" && (
                  <button
                    onClick={handleCancelTracking}
                    className="p-1.5 rounded-lg border border-white/10 bg-white/5 text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
                    title="Başka Boss Seç"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                )}
                <span className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-neutral-200/90">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/70" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                  </span>
                  Canlı
                </span>
              </div>
              
              {/* Sağ: Süre & Kapat */}
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#d4af37] bg-[#d4af37]/10 px-2.5 py-1 rounded-md border border-[#d4af37]/20">
                  <Timer className="h-3 w-3" />
                  <IsolatedTimer activeBoss={activeBoss} activeRole={activeRole} sessionElapsedRef={sessionElapsedRef} />
                </span>
                
                <button
                  onClick={toggleMute}
                  className="p-1.5 rounded-lg border border-white/10 bg-white/5 text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
                  title={isMuted ? "Sesi Aç" : "Sesi Kapat"}
                >
                  {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>

                <button
                  onClick={closeOverlay}
                  className="p-1.5 rounded-lg border border-white/10 bg-white/5 text-neutral-400 hover:text-white hover:bg-red-500/50 hover:border-red-500/50 transition-colors"
                  title="Arayüzü Kapat"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Boss Info */}
            <div className="mt-1">
              <h1 className="font-serif text-3xl font-semibold leading-tight text-neutral-50 text-balance pr-2">
                {activeBoss.isim}
              </h1>
              <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.25em] text-[#d4af37]/80">
                {activeBoss.oyun || "Bilinmiyor"}
              </p>
            </div>

            <div className="my-5 h-px w-full bg-white/5" />

            <div className="flex items-end justify-between gap-4 relative z-30">
              <div className="flex flex-col">
                <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-neutral-400">
                  Ölüm
                </span>
                <span className="font-serif text-5xl font-bold leading-none text-red-500/90 tabular-nums">
                  {activeBoss.olumler || 0}
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleAddDeath}
                  disabled={activeRole === "observer"}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-red-500/30 bg-neutral-900/60 px-3 py-2 text-xs font-medium text-neutral-100 transition-colors hover:border-red-500/60 hover:bg-red-950/40 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  +1 ÖLÜM EKLE
                </button>
                <button
                  type="button"
                  onClick={handleDefeat}
                  disabled={activeRole === "observer"}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/30 bg-neutral-900/60 px-3 py-2 text-xs font-medium text-neutral-100 transition-colors hover:border-emerald-500/60 hover:bg-emerald-950/40 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                  KESİLDİ
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function IsolatedTimer({ 
  activeBoss, 
  activeRole, 
  sessionElapsedRef 
}: { 
  activeBoss: any, 
  activeRole: string, 
  sessionElapsedRef: React.MutableRefObject<number> 
}) {
  const [, setTick] = useState(0)

  useEffect(() => {
    let interval: NodeJS.Timeout
    if (activeBoss && activeRole !== "observer") {
      interval = setInterval(() => {
        sessionElapsedRef.current += 1
        setTick(t => t + 1)
      }, 1000)
    } else {
      sessionElapsedRef.current = 0
      setTick(t => t + 1)
    }
    return () => clearInterval(interval)
  }, [activeBoss, activeRole, sessionElapsedRef])

  const totalElapsed = (activeBoss?.gecenSure || 0) + sessionElapsedRef.current
  return <>{formatTime(totalElapsed)}</>
}

