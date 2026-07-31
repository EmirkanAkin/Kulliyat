"use client"

import { useState, useEffect } from "react"
import { useFirebase } from "./firebase-provider"
import { doc, setDoc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { getIpcRenderer } from "@/lib/electron"
import { Plus, Trash2, Keyboard, Check, Gamepad2, Image as ImageIcon, Skull, FolderOpen } from "lucide-react"
import { BOSS_DATABASE } from "@/lib/boss-database"

export function ManagementView({ games }: { games: any[] }) {
  const { activeHunterId, activeRole, syncedBosses, ekliOyunlar } = useFirebase()
  
  const [newGameName, setNewGameName] = useState("")
  const [newGameCover, setNewGameCover] = useState("")
  const [newBossName, setNewBossName] = useState("")
  const [selectedGameForBoss, setSelectedGameForBoss] = useState(games[0]?.id || "")

  const [shortcutInput, setShortcutInput] = useState("Shift+Tab")
  const [shortcutSaved, setShortcutSaved] = useState(false)
  const [deathShortcut, setDeathShortcut] = useState("F7")
  const [deathShortcutSaved, setDeathShortcutSaved] = useState(false)
  const [defeatShortcut, setDefeatShortcut] = useState("F8")
  const [defeatShortcutSaved, setDefeatShortcutSaved] = useState(false)

  const [isGameDropdownOpen, setIsGameDropdownOpen] = useState(false)
  const [isBossGameDropdownOpen, setIsBossGameDropdownOpen] = useState(false)

  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean
    title: string
    message: string
    onConfirm: () => void
  }>({ isOpen: false, title: "", message: "", onConfirm: () => {} })

  function openConfirm(title: string, message: string, onConfirm: () => void) {
    setConfirmState({ isOpen: true, title, message, onConfirm })
  }
  
  function closeConfirm() {
    setConfirmState({ ...confirmState, isOpen: false })
  }

  const isAdmin = activeRole === "owner" || activeRole === "editor"

  useEffect(() => {
    if (games.length > 0 && !selectedGameForBoss) {
      setSelectedGameForBoss(games[0].id)
    }
  }, [games])

  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).electron) {
      ;(window as any).electron.invoke('get-shortcut').then((sc: string) => {
        if (sc) setShortcutInput(sc)
      }).catch(console.error)

      ;(window as any).electron.invoke('get-death-shortcut').then((sc: string) => {
        if (sc) setDeathShortcut(sc)
      }).catch(console.error)

      ;(window as any).electron.invoke('get-defeat-shortcut').then((sc: string) => {
        if (sc) setDefeatShortcut(sc)
      }).catch(console.error)
    }
  }, [])

  // Benzersiz oyun listesi (Autocomplete için)
  const uniqueGames = Array.from(new Set(BOSS_DATABASE.map(b => b.oyun)))


  if (!isAdmin) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center text-muted-foreground p-8">
        <div className="flex items-center gap-2 text-destructive">
          <Skull className="h-10 w-10 opacity-50" />
          <div>
            <h2 className="text-lg font-mono uppercase tracking-widest">ERİŞİM REDDEDİLDİ</h2>
            <p className="text-sm text-muted-foreground">Gözlemci (İzleyici) modunda Yönetim paneline erişemezsiniz.</p>
          </div>
        </div>
      </div>
    )
  }

  async function handleAddBoss() {
    if (!newBossName || !selectedGameForBoss) return
    
    // Mükerrer Kontrolü
    const isDuplicate = syncedBosses.some(b => 
      b.oyun === selectedGameForBoss && 
      b.isim.toLowerCase() === newBossName.toLowerCase()
    )
    
    if (isDuplicate) {
      openConfirm("Mükerrer Boss", "Bu boss zaten listende mevcut!", () => closeConfirm())
      return
    }

    const newBoss = {
      isim: newBossName,
      oyun: selectedGameForBoss,
      olumler: 0,
      kesildiMi: false,
      kayitlar: []
    }
    const yeniDizi = [...syncedBosses, newBoss]
    await setDoc(doc(db, "hunters", activeHunterId), { bosslar: yeniDizi }, { merge: true })
    setNewBossName("")
  }

  async function handleAddGame() {
    if (!newGameName) {
       openConfirm("Eksik Bilgi", "Lütfen oyun adı girin!", () => closeConfirm())
       return
    }
    
    const dbBosses = BOSS_DATABASE.filter(b => b.oyun.toLowerCase() === newGameName.toLowerCase())
    const properGameName = dbBosses.length > 0 ? dbBosses[0].oyun : newGameName

    const isGameExisting = ekliOyunlar.some((g: any) => g.id === properGameName)
    if (isGameExisting) {
      openConfirm("Mükerrer Oyun", "Bu oyun zaten listende mevcut.", () => closeConfirm())
      return
    }

    const newGame = {
      id: properGameName,
      cover: newGameCover,
      isCustom: dbBosses.length === 0
    }
    
    await setDoc(doc(db, "hunters", activeHunterId), { ekliOyunlar: [...ekliOyunlar, newGame] }, { merge: true })
    setNewGameName("")
    setNewGameCover("")
  }

  function handleDeleteGame(gameId: string) {
    openConfirm("Oyunu Sil", `${gameId} oyununu ve tüm bosslarını silmek istediğinize emin misiniz?`, async () => {
      const yeniEkliOyunlar = ekliOyunlar.filter((g: any) => g.id !== gameId)
      const yeniBosslar = syncedBosses.filter(b => b.oyun !== gameId)
      await setDoc(doc(db, "hunters", activeHunterId), { ekliOyunlar: yeniEkliOyunlar, bosslar: yeniBosslar }, { merge: true })
      closeConfirm()
    })
  }

  function handleWipeData() {
    openConfirm(
      "Tüm İlerlemeyi Sıfırla", 
      "DİKKAT: Veritabanındaki senin ID'ne ait TÜM oyunlar ve boss kayıtları kalıcı olarak silinecek. Bu işlem geri alınamaz. Emin misin?", 
      async () => {
        await setDoc(doc(db, "hunters", activeHunterId), { bosslar: [], ekliOyunlar: [] }, { merge: true })
        closeConfirm()
      }
    )
  }

  async function handleAddPackage(gameName: string) {
    const isGameExisting = ekliOyunlar.some((g: any) => g.id === gameName)
    if (!isGameExisting) {
      const newGame = {
        id: gameName,
        cover: `/covers/${gameName.toLowerCase().replace(/\s+/g, '-').replace(/'/g, '')}.png`,
        isCustom: false
      }
      await setDoc(doc(db, "hunters", activeHunterId), { ekliOyunlar: [...ekliOyunlar, newGame] }, { merge: true })
    }
  }

  function handleSaveShortcut(type: 'overlay' | 'death' | 'defeat') {
    if (typeof window === 'undefined' || !(window as any).electron) return;

    if (type === 'overlay') {
      let clean = shortcutInput.trim().toUpperCase().replace(/[\s-]+/g, '+').replace(/\++/g, '+')
      if (!clean) clean = "SHIFT+TAB"
      setShortcutInput(clean)
      ;(window as any).electron.send('set-shortcut', clean)
      setShortcutSaved(true)
      setTimeout(() => setShortcutSaved(false), 2000)
    } else if (type === 'death') {
      let clean = deathShortcut.trim().toUpperCase().replace(/[\s-]+/g, '+').replace(/\++/g, '+')
      if (!clean) clean = "F7"
      setDeathShortcut(clean)
      ;(window as any).electron.send('set-death-shortcut', clean)
      setDeathShortcutSaved(true)
      setTimeout(() => setDeathShortcutSaved(false), 2000)
    } else if (type === 'defeat') {
      let clean = defeatShortcut.trim().toUpperCase().replace(/[\s-]+/g, '+').replace(/\++/g, '+')
      if (!clean) clean = "F8"
      setDefeatShortcut(clean)
      ;(window as any).electron.send('set-defeat-shortcut', clean)
      setDefeatShortcutSaved(true)
      setTimeout(() => setDefeatShortcutSaved(false), 2000)
    }
  }

  return (
    <>
      {/* Özel Onay Modalı */}
      {confirmState.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-gold/30 bg-neutral-950 p-6 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-lg font-serif font-semibold text-neutral-100 mb-2">{confirmState.title}</h3>
            <p className="text-sm text-neutral-400 mb-6">{confirmState.message}</p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={closeConfirm}
                className="rounded-lg px-4 py-2 text-xs font-semibold text-neutral-300 hover:bg-neutral-800 transition-colors"
              >
                İptal
              </button>
              <button 
                onClick={confirmState.onConfirm}
                className="rounded-lg px-4 py-2 text-xs font-semibold bg-red-500/20 text-red-500 border border-red-500/30 hover:bg-red-500/30 transition-colors"
              >
                Onayla
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-8 py-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Yönetim Paneli</h1>
          <p className="text-sm text-muted-foreground">Oyunları yönet, boss ekle ve sistem ayarlarını yapılandır.</p>
        </div>
        <button
          onClick={handleWipeData}
          className="flex items-center gap-2 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-2 text-sm font-semibold text-red-500 hover:bg-red-500/20 transition-all"
        >
          <Trash2 className="h-4 w-4" />
          Tüm İlerlemeyi Sıfırla
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Oyun ve Boss Ekleme */}
        <section className="rounded-2xl border border-border bg-card/40 p-6 flex flex-col gap-6">
          <div>
            <div>
              <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-gold mb-1">
                Yeni Oyun Ekle
              </h2>
              <p className="text-[11px] text-muted-foreground mb-4">
                Listede bulunmayan özel oyunlarınızı da adını yazarak ekleyebilirsiniz. Kapak görseli (URL) eklemek zorunlu değildir.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <div className="relative">
                <Gamepad2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input 
                  type="text" 
                  value={newGameName}
                  onChange={(e) => {
                    setNewGameName(e.target.value)
                    setIsGameDropdownOpen(true)
                  }}
                  onFocus={() => setIsGameDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setIsGameDropdownOpen(false), 200)}
                  placeholder="Örn: Sekiro"
                  className="w-full rounded-xl border border-white/10 bg-black/40 pl-10 pr-4 py-2.5 text-sm text-neutral-200 placeholder:text-neutral-500 focus:border-gold/50 focus:bg-black/60 focus:outline-none transition-all"
                />

                {isGameDropdownOpen && uniqueGames.filter(g => g.toLowerCase().includes(newGameName.toLowerCase())).length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-2 rounded-xl border border-white/10 bg-black/90 backdrop-blur-md overflow-hidden z-50 max-h-48 overflow-y-auto">
                    {uniqueGames.filter(g => g.toLowerCase().includes(newGameName.toLowerCase())).map(g => (
                      <button
                        key={g}
                        onClick={() => {
                          setNewGameName(g)
                          setIsGameDropdownOpen(false)
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm text-neutral-300 hover:bg-white/5 hover:text-gold transition-colors"
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input 
                    type="text" 
                    value={newGameCover}
                    onChange={(e) => setNewGameCover(e.target.value)}
                    placeholder="Kapak Görseli URL (İsteğe Bağlı)"
                    className="w-full rounded-xl border border-white/10 bg-black/40 pl-10 pr-4 py-2.5 text-sm text-neutral-200 placeholder:text-neutral-500 focus:border-gold/50 focus:bg-black/60 focus:outline-none transition-all"
                  />
                </div>
                <button 
                  onClick={handleAddGame}
                  disabled={!newGameName}
                  className="flex items-center justify-center rounded-xl bg-gold/10 border border-gold/30 px-4 py-2.5 text-gold disabled:opacity-50 hover:bg-gold/20 hover:text-gold transition-all"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>

          <div className="h-px bg-border w-full" />

          <div>
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-gold mb-4">
              Oyuna Boss Ekle
            </h2>
            <div className="flex flex-col gap-3">
              <div className="relative">
                <FolderOpen className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10 pointer-events-none" />
                <button
                  type="button"
                  onClick={() => setIsBossGameDropdownOpen(!isBossGameDropdownOpen)}
                  onBlur={() => setTimeout(() => setIsBossGameDropdownOpen(false), 200)}
                  className="relative w-full rounded-xl border border-white/10 bg-black/40 pl-10 pr-4 py-2.5 text-sm text-left text-neutral-200 focus:border-gold/50 focus:bg-black/60 focus:outline-none transition-all"
                >
                  {games.find(g => g.id === selectedGameForBoss)?.title || "Oyun Seçin"}
                </button>

                {isBossGameDropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-2 rounded-xl border border-white/10 bg-black/90 backdrop-blur-md overflow-hidden z-50 max-h-48 overflow-y-auto">
                    {games.map(g => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          setSelectedGameForBoss(g.id)
                          setIsBossGameDropdownOpen(false)
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm text-neutral-300 hover:bg-white/5 hover:text-gold transition-colors"
                      >
                        {g.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Skull className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input 
                    type="text" 
                    value={newBossName}
                    onChange={(e) => setNewBossName(e.target.value)}
                    placeholder="Boss İsmi"
                    className="w-full rounded-xl border border-white/10 bg-black/40 pl-10 pr-4 py-2.5 text-sm text-neutral-200 placeholder:text-neutral-500 focus:border-gold/50 focus:bg-black/60 focus:outline-none transition-all"
                  />
                </div>
                <button 
                  onClick={handleAddBoss}
                  disabled={!newBossName || !selectedGameForBoss}
                  className="rounded-xl bg-gold/10 border border-gold/30 px-5 py-2.5 text-sm font-semibold text-gold disabled:opacity-50 hover:bg-gold/20 transition-all"
                >
                  Kaydet
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Oyun Yönetimi */}
        <section className="rounded-2xl border border-border bg-card/40 p-6">
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-gold mb-4">
            Ekli Oyunları Yönet
          </h2>
          <p className="text-xs text-muted-foreground mb-4">
            Aşağıdaki listeden oyunları silebilirsiniz. Silindiğinde içindeki tüm boss kayıtları silinecektir.
          </p>
          
          <div className="flex flex-col gap-2">
            {games.length === 0 && (
              <p className="text-sm font-mono text-muted-foreground py-4 text-center">Henüz oyun yok.</p>
            )}
            {games.map(game => (
              <div key={game.id} className="flex items-center justify-between rounded-xl border border-border bg-background/50 p-3">
                <span className="text-sm font-medium">{game.title}</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDeleteGame(game.id)}
                    className="flex items-center gap-2 rounded-lg bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-500/20"
                    title="Oyunu Sil"
                  >
                    <Trash2 className="h-3 w-3" />
                    Sil
                  </button>
                </div>
              </div>
            ))}
          </div>

        </section>

        {/* Kısayol Ayarları */}
        <section className="rounded-2xl border border-border bg-card/40 p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-gold mb-4">
              Kısayol Ayarları
            </h2>
            <p className="text-xs text-muted-foreground mb-4">
              Arayüzü çağırmak ve oyun içi hızlı eylemler gerçekleştirmek için kısayolları ayarlayın (Örn: Alt+A, F8).
            </p>
            
            <div className="flex flex-col gap-4">
              {/* Overlay Kısayolu */}
              <div>
                <label className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1.5 block font-semibold">Arayüzü Aç/Kapat</label>
                <div className="flex gap-2 items-center">
                  <div className="relative flex-1">
                    <Keyboard className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input 
                      type="text" 
                      value={shortcutInput}
                      onChange={(e) => setShortcutInput(e.target.value)}
                      placeholder="Örn: Shift+Tab"
                      className="w-full rounded-xl border border-border bg-background pl-10 pr-4 py-2 text-sm font-mono focus:border-gold focus:outline-none uppercase"
                    />
                  </div>
                  <button 
                    onClick={() => handleSaveShortcut('overlay')}
                    disabled={!shortcutInput}
                    className="flex items-center gap-2 rounded-xl bg-gold/10 border border-gold/30 px-4 py-2 text-sm font-semibold text-gold disabled:opacity-50 hover:bg-gold/20 transition-all"
                  >
                    {shortcutSaved ? <Check className="h-4 w-4" /> : "Kaydet"}
                  </button>
                </div>
              </div>

              {/* +1 Ölüm Kısayolu */}
              <div>
                <label className="text-[10px] uppercase tracking-wider text-red-500/70 mb-1.5 block font-semibold">+1 Ölüm Ekle (Oyun İçi)</label>
                <div className="flex gap-2 items-center">
                  <div className="relative flex-1">
                    <Keyboard className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input 
                      type="text" 
                      value={deathShortcut}
                      onChange={(e) => setDeathShortcut(e.target.value)}
                      placeholder="Örn: F7"
                      className="w-full rounded-xl border border-border bg-background pl-10 pr-4 py-2 text-sm font-mono focus:border-red-500/50 focus:outline-none uppercase"
                    />
                  </div>
                  <button 
                    onClick={() => handleSaveShortcut('death')}
                    disabled={!deathShortcut}
                    className="flex items-center gap-2 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-2 text-sm font-semibold text-red-500 disabled:opacity-50 hover:bg-red-500/20 transition-all"
                  >
                    {deathShortcutSaved ? <Check className="h-4 w-4" /> : "Kaydet"}
                  </button>
                </div>
              </div>

              {/* Boss Kesildi Kısayolu */}
              <div>
                <label className="text-[10px] uppercase tracking-wider text-green-500/70 mb-1.5 block font-semibold">Boss Kesildi (Oyun İçi)</label>
                <div className="flex gap-2 items-center">
                  <div className="relative flex-1">
                    <Keyboard className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input 
                      type="text" 
                      value={defeatShortcut}
                      onChange={(e) => setDefeatShortcut(e.target.value)}
                      placeholder="Örn: F8"
                      className="w-full rounded-xl border border-border bg-background pl-10 pr-4 py-2 text-sm font-mono focus:border-green-500/50 focus:outline-none uppercase"
                    />
                  </div>
                  <button 
                    onClick={() => handleSaveShortcut('defeat')}
                    disabled={!defeatShortcut}
                    className="flex items-center gap-2 rounded-xl bg-green-500/10 border border-green-500/30 px-4 py-2 text-sm font-semibold text-green-500 disabled:opacity-50 hover:bg-green-500/20 transition-all"
                  >
                    {defeatShortcutSaved ? <Check className="h-4 w-4" /> : "Kaydet"}
                  </button>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* Hazır Paketler */}
        <section className="rounded-2xl border border-border bg-card/40 p-6 lg:col-span-2">
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-gold mb-4">
            Hazır Oyun Paketleri
          </h2>
          <p className="text-xs text-muted-foreground mb-4">
            Aşağıdaki hazır listeleri tek tıkla kütüphanenize çekebilir ve boss takibine başlayabilirsiniz.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {uniqueGames.map(gameName => {
              const isAdded = games.some(g => g.id === gameName)
              return (
                <div key={gameName} className="flex flex-col rounded-xl border border-border bg-background p-3 gap-3">
                  <div className="flex items-center gap-3">
                    <img src={`/covers/${gameName.toLowerCase().replace(/\s+/g, '-').replace(/'/g, '')}.png`} alt={gameName} className="w-10 h-14 object-cover rounded-md border border-border" />
                    <span className="text-sm font-semibold flex-1 leading-tight">{gameName}</span>
                  </div>
                  <button
                    onClick={() => handleAddPackage(gameName)}
                    disabled={isAdded}
                    className={`w-full flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                      isAdded 
                        ? "bg-green-500/10 text-green-500 border border-green-500/20 cursor-default" 
                        : "bg-gold/10 text-gold border border-gold/20 hover:bg-gold/20"
                    }`}
                  >
                    {isAdded ? "Paket Kütüphanede" : "Paketi Yükle"}
                  </button>
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </div>
    </>
  )
}
