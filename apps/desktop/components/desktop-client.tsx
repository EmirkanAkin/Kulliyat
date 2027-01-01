"use client"

import { useEffect, useState } from "react"
import { GAMES, gameId, gameInfo, isKnownGame, needsRecovery, t as translate, type GameLook, type LibraryGame } from "@kulliyat/core"
import { AddGame, Notice, StatsContent, paletteStyle, refOf, useSelection, useT, type BossActions } from "@kulliyat/ui"
import { CoopView } from "@/components/coop-view"
import { GameView } from "@/components/game-view"
import { SettingsView } from "@/components/settings/settings-view"
import { Toast } from "@/components/toast"
import { TopBar, type NavId } from "@/components/top-bar"
import { Welcome } from "@/components/welcome"
import { bridge, useDesktop } from "@/lib/electron"
import { attempt, useToast, useTracker } from "@/lib/hooks"
import { followLanguage } from "@/lib/language"
import { searchSteam } from "@/lib/steam"
import { tracker } from "@/lib/tracker"

const ROLE_TEXT = { owner: "", editor: "Birlikte sayıyorsunuz", observer: "Canlı izliyorsun" }

export function DesktopClient() {
  const t = useT()
  const state = useTracker()
  const desktop = useDesktop()
  const [toast, showToast] = useToast()
  const [nav, setNav] = useState<NavId>("bosses")
  const [adding, setAdding] = useState(false)
  const [opening, setOpening] = useState(false)
  const [updateOpen, setUpdateOpen] = useState(false)
  const [updateLater, setUpdateLater] = useState(false)
  const { game, boss, next, met, waiting, select } = useSelection(state)
  const { library, canEdit, status, role } = state
  const { updated, overlay, update } = desktop

  useEffect(followLanguage, [])
  useEffect(() => {
    if (updated?.ok) showToast({ type: "info", message: translate("Külliyat {version} sürümüne güncellendi.", { version: updated.version }) })
    else if (updated) showToast({ type: "error", message: translate("Güncelleme kurulamadı, eski sürümle devam ediyorsun.") })
  }, [updated, showToast])

  /** Oyundaki panel açıkken burada seçilen ya da eklenen oyun ve boss panele de geçer. */
  const pick = (id: string, wanted: string | null = null) => {
    select(id, wanted)
    const chosen = library.find((item) => item.id === id)
    const target = chosen?.bosses.find((item) => item.id === wanted)
    if (!overlay.enabled || !canEdit || !chosen) return
    if (state.activeGame !== id) tracker.setActiveGame(id)
    if (target && !target.slain) tracker.track(refOf(target, chosen))
  }
  const addGame = (title: string, look: GameLook | null = null) =>
    attempt(() => {
      tracker.addGame(title, look)
      const id = gameId(title)
      select(id)
      setNav("bosses")
      if (overlay.enabled) tracker.setActiveGame(id)
    }, showToast)
  const addBoss = (name: string, wanted = game?.id) => {
    if (!game || !wanted) return
    attempt(() => {
      const added = tracker.addBoss(name, isKnownGame(wanted) ? wanted : game.title, { exact: true })
      select(added.game, added.id)
      if (added.game !== game.id) showToast({ type: "info", message: t("{boss}, {game} oyununa eklendi.", { boss: name, game: gameInfo(added.game).title }) })
      if (!overlay.enabled) return
      if (state.activeGame !== added.game) tracker.setActiveGame(added.game)
      tracker.track(added)
    }, showToast)
  }
  const startRun = async (target: LibraryGame) => {
    if (await tracker.startRun(target.id)) showToast({ type: "info", message: t("{n}. tur başladı.", { n: target.runs.length + 2 }) })
  }
  /** Boss kesilince listenin sırası değişir; ekrandaki boss yerinde kalsın. */
  const keep = () => game && boss && select(game.id, boss.id)
  const actions: BossActions = {
    die: (target) => tracker.addDeath(target),
    undo: (target) => tracker.undoDeath(target),
    slay: (target) => { keep(); tracker.slay(target) },
    restore: (target) => { keep(); tracker.restore(target) },
    count: (target, deaths) => tracker.setDeaths(target, deaths),
    note: (target, text) => tracker.setNote(target, text),
    remove: (id) => tracker.removeBoss(id),
    startRun,
  }
  const toggleOverlay = async () => {
    const desktopBridge = bridge()
    if (!desktopBridge) return showToast({ type: "error", message: t("Panel yalnız masaüstü uygulamasında açılır.") })
    setOpening(true)
    if (canEdit && !overlay.enabled && game) {
      tracker.setActiveGame(game.id)
      if (boss && !boss.slain) tracker.track(refOf(boss, game))
    }
    const { failed } = await desktopBridge.setOverlay(!overlay.enabled)
    setOpening(false)
    if (failed.length) showToast({ type: "error", message: t("{keys} başka bir programda kullanılıyor. Ayarlar'dan değiştir.", { keys: failed.join(", ") }) })
  }

  return (
    <div style={paletteStyle(game ?? GAMES[0])} className="relative flex h-screen flex-col overflow-hidden bg-ground text-ink transition-colors duration-300">
      <TopBar
        note={status === "ready" ? t(ROLE_TEXT[role]) : ""}
        active={nav} onChange={setNav} update={update} updateOpen={updateOpen} onUpdateOpen={setUpdateOpen}
        overlayOpen={overlay.enabled} overlayDisabled={opening || status !== "ready" || (!game && !overlay.enabled)} onOverlay={toggleOverlay}
      />
      {status === "error" ? (
        <div role="alert" className="relative z-10 mx-8 mt-3 flex items-center justify-between gap-4 rounded-xl border border-edge bg-panel py-2 pr-2 pl-5">
          {state.error} <button type="button" onClick={tracker.start} className="button-raised min-h-11">{t("Şimdi dene")}</button>
        </div>
      ) : null}

      {nav === "stats" ? (
        <main className="min-h-0 flex-1 overflow-y-auto px-16 pt-8 pb-12">
          <StatsContent library={library} onSelect={(id, wanted) => { pick(id, wanted); setNav("bosses") }} notify={(type, message) => showToast({ type, message })} />
        </main>
      ) : nav === "coop" ? (
        <CoopView state={state} showToast={showToast} />
      ) : nav === "settings" ? (
        <SettingsView library={library} count={state.bosses.length + state.past.length} canEdit={canEdit} watching={role === "observer"} desktop={desktop} showToast={showToast} onAddGame={() => setAdding(true)} />
      ) : game ? (
        <GameView state={state} game={game} boss={boss} next={next} met={met} waiting={waiting} actions={actions} onSelect={pick} onAddGame={() => setAdding(true)} onAddBoss={addBoss} />
      ) : status === "ready" ? (
        <Welcome canEdit={canEdit} onPick={addGame} onAdd={() => setAdding(true)} />
      ) : (
        <p role="status" className="px-8 pt-16 text-lg text-muted">{status === "loading" ? t("Listen açılıyor…") : ""}</p>
      )}

      {/* Aynı anda tek haber: önce kurtarma kodu, sonra yeni sürüm. */}
      {nav === "bosses" && needsRecovery(state) ? (
        <Notice text={t("Listen yalnız bu bilgisayarda. Kaybolmasın diye kurtarma kodunu al.")} action={t("Kodu al")} onAction={() => setNav("coop")} onLater={tracker.remindLater} className="relative z-10 mx-8 mt-3 mb-4 shrink-0" />
      ) : nav === "bosses" && update.status === "available" && !updateOpen && !updateLater ? (
        <Notice
          text={t("{version} sürümü hazır.", { version: update.version ?? "" })} action={t("Güncelle")} onLater={() => setUpdateLater(true)}
          onAction={() => { setUpdateOpen(true); bridge()?.installUpdate() }} className="relative z-10 mx-8 mt-3 mb-4 shrink-0"
        />
      ) : null}

      {adding && <AddGame library={library} search={searchSteam} onAdd={addGame} onClose={() => setAdding(false)} />}
      <Toast toast={toast} />
    </div>
  )
}
