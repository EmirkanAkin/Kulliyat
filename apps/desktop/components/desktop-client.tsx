"use client"

import { useEffect, useState } from "react"
import { GAMES, gameId, isKnownGame, needsRecovery, type GameLook } from "@kulliyat/core"
import { StatsContent, paletteStyle } from "@kulliyat/ui"
import { AddGame } from "@/components/add-game"
import { CoopView } from "@/components/coop-view"
import { GameView } from "@/components/game-view"
import { SettingsView } from "@/components/settings-view"
import { Toast } from "@/components/toast"
import { TopBar, type NavId } from "@/components/top-bar"
import { refOf, useSelection } from "@/components/use-game"
import { Welcome } from "@/components/welcome"
import { bridge, useDesktop } from "@/lib/electron"
import { attempt, useToast, useTracker } from "@/lib/hooks"
import { tracker } from "@/lib/tracker"

const ROLE_TEXT = { owner: "", editor: "Birlikte sayıyorsunuz", observer: "Canlı izliyorsun" }

export function DesktopClient() {
  const state = useTracker()
  const desktop = useDesktop()
  const [toast, showToast] = useToast()
  const [nav, setNav] = useState<NavId>("bosses")
  const [adding, setAdding] = useState(false)
  const [opening, setOpening] = useState(false)
  const { game, boss, met, waiting, select } = useSelection(state)
  const { library, canEdit, status, role } = state
  const { updated, overlay } = desktop

  useEffect(() => {
    if (updated?.ok) showToast({ type: "info", message: `Külliyat ${updated.version} sürümüne güncellendi.` })
    else if (updated) showToast({ type: "error", message: "Güncelleme kurulamadı, eski sürümle devam ediyorsun." })
  }, [updated, showToast])

  /** Oyundaki panel açıkken burada seçilen boss panele de geçer. */
  const pick = (id: string, wanted: string | null = null) => {
    select(id, wanted)
    const next = library.find((item) => item.id === id)
    const target = next?.bosses.find((item) => item.id === wanted)
    if (!overlay.enabled || !canEdit || !next) return
    if (state.activeGame !== id) tracker.setActiveGame(id)
    if (target && !target.slain) tracker.track(refOf(target, next))
  }
  const addGame = (title: string, look: GameLook | null = null) =>
    attempt(() => {
      tracker.addGame(title, look)
      select(gameId(title))
      setNav("bosses")
    }, showToast)
  const addBoss = (name: string) => {
    if (!game) return
    attempt(() => {
      const added = tracker.addBoss(name, isKnownGame(game.id) ? game.id : game.title, { exact: true })
      select(game.id, added.id)
      if (overlay.enabled) tracker.track(added)
    }, showToast)
  }
  const toggleOverlay = async () => {
    const desktopBridge = bridge()
    if (!desktopBridge) return showToast({ type: "error", message: "Panel yalnız masaüstü uygulamasında açılır." })
    setOpening(true)
    if (canEdit && !overlay.enabled && game) {
      tracker.setActiveGame(game.id)
      if (boss && !boss.slain) tracker.track(refOf(boss, game))
    }
    const { failed } = await desktopBridge.setOverlay(!overlay.enabled)
    setOpening(false)
    if (failed.length) showToast({ type: "error", message: `${failed.join(", ")} başka bir programda kullanılıyor. Ayarlar'dan değiştir.` })
  }

  return (
    <div style={paletteStyle(game ?? GAMES[0])} className="relative flex h-screen flex-col overflow-hidden bg-ground text-ink transition-colors duration-300">
      <TopBar
        note={status === "ready" ? ROLE_TEXT[role] : ""}
        active={nav} onChange={setNav} update={desktop.update}
        overlayOpen={overlay.enabled} overlayDisabled={opening || status !== "ready" || (!game && !overlay.enabled)} onOverlay={toggleOverlay}
      />
      {status === "error" ? (
        <div role="alert" className="relative z-10 mx-8 mt-3 flex items-center justify-between gap-4 rounded-xl border border-edge bg-panel py-2 pr-2 pl-5">
          {state.error} <button type="button" onClick={tracker.start} className="button-raised min-h-11">Şimdi dene</button>
        </div>
      ) : nav === "bosses" && needsRecovery(state) ? (
        <div role="status" className="relative z-10 mx-8 mt-3 flex items-center gap-3 rounded-xl border border-edge bg-panel py-2 pr-2 pl-5">
          <p className="flex-1">Listen yalnız bu bilgisayarda. Uygulamanın verisi silinirse kaybolmasın diye kurtarma kodunu al.</p>
          <button type="button" onClick={tracker.remindLater} className="min-h-11 px-3 font-semibold text-muted hover:text-ink">Sonra</button>
          <button type="button" onClick={() => setNav("coop")} className="button-raised min-h-11 px-4">Kodu al</button>
        </div>
      ) : null}

      {nav === "stats" ? (
        <main className="min-h-0 flex-1 overflow-y-auto px-16 pt-8 pb-12">
          <StatsContent library={library} bosses={state.bosses} onSelect={(id, wanted) => { pick(id, wanted); setNav("bosses") }} notify={(type, message) => showToast({ type, message })} />
        </main>
      ) : nav === "coop" ? (
        <CoopView state={state} showToast={showToast} />
      ) : nav === "settings" ? (
        <SettingsView library={library} count={state.bosses.length} canEdit={canEdit} desktop={desktop} showToast={showToast} onAddGame={() => setAdding(true)} />
      ) : game ? (
        <GameView library={library} game={game} boss={boss} met={met} waiting={waiting} canEdit={canEdit} onSelect={pick} onAddGame={() => setAdding(true)} onAddBoss={addBoss} />
      ) : status === "ready" ? (
        <Welcome canEdit={canEdit} onPick={addGame} onAdd={() => setAdding(true)} />
      ) : (
        <p role="status" className="px-8 pt-16 text-lg text-muted">{status === "loading" ? "Listen açılıyor…" : ""}</p>
      )}

      {adding && <AddGame library={library} onAdd={addGame} onClose={() => setAdding(false)} />}
      <Toast toast={toast} />
    </div>
  )
}
