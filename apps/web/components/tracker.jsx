"use client";

import { useEffect, useState } from "react";
import { GAMES, gameId, gameInfo } from "@kulliyat/core";
import { AddGame, Backdrop, Coop, StatsContent, paletteStyle, useSelection, useT } from "@kulliyat/ui";
import { SELECTION_KEY, useMounted, useSound, useToast, useTracker } from "@/lib/hooks";
import { followLanguage } from "@/lib/language";
import { isReturning, tracker, whenReady } from "@/lib/tracker";
import GameView from "@/components/game-view";
import Header, { BottomBar } from "@/components/header";
import SettingsView from "@/components/settings-view";
import Toast from "@/components/toast";
import Welcome from "@/components/welcome";

const ROLE_TEXT = { owner: "", editor: "Birlikte sayıyorsunuz", observer: "Canlı izliyorsun" };

/** Tarayıcı Steam'e doğrudan soramaz; arama sitenin kendi sunucusundan geçer. */
const searchSteam = async (query, signal) => {
  const response = await fetch(`/api/games?q=${encodeURIComponent(query)}`, { signal });
  return response.ok ? response.json() : [];
};

/** Kişinin listesi: bosslar, istatistikler, birlikte oynama ve ayarlar. */
export default function Tracker() {
  const t = useT();
  // Yeni seçilen oyun, kaydı sunucuya yazılana kadar da ekranda durur.
  const [pending, setPending] = useState(null);
  const state = useTracker(pending);
  const mounted = useMounted();
  const sound = useSound();
  const [toast, showToast] = useToast();
  const { select, ...view } = useSelection(state, SELECTION_KEY);
  const [page, setPage] = useState("bosses"); // "bosses" | "stats" | "coop" | "settings" | "recover": kod yeri açık ayarlar
  const [adding, setAdding] = useState(false);

  useEffect(followLanguage, []);

  const { library, connected, status } = state;
  const { game, boss } = view;
  const opening = mounted && isReturning() && status !== "ready";
  const empty = !game && !connected && !opening;
  const tab = page === "recover" ? "settings" : page;

  const show = (next) => {
    setPage(next);
    scrollTo({ top: 0 });
  };
  const open = (id, bossId = null) => {
    select(id, bossId);
    show("bosses");
  };
  const addGame = (title, look = null) => {
    const id = gameId(title);
    setPending({ id, title, addedAt: 0, ...look });
    open(id);
    whenReady().then(() => {
      if (tracker.getState().games.some((item) => item.id === id)) return;
      try {
        tracker.addGame(title, look);
      } catch (error) {
        setPending(null);
        showToast("error", error.message);
      }
    });
    return true;
  };
  const addBoss = (name, target = game.id) => {
    try {
      const added = tracker.addBoss(name, target === game.id && game.custom ? game.title : target, { exact: true });
      select(added.game, added.id);
      if (added.game !== game.id) showToast("info", t("{boss}, {game} oyununa eklendi.", { boss: name, game: gameInfo(added.game).title }));
    } catch (error) {
      showToast("error", error.message);
    }
  };
  /** Boss kesilince listenin sırası değişir; ekrandaki boss yerinde kalsın. */
  const keep = () => game && boss && select(game.id, boss.id);
  const actions = {
    die: (target) => tracker.addDeath(target),
    undo: (target) => tracker.undoDeath(target),
    slay: (target) => {
      keep();
      sound.playSlash();
      tracker.slay(target);
    },
    restore: (target) => {
      keep();
      tracker.restore(target);
    },
    count: (target, deaths) => tracker.setDeaths(target, deaths),
    note: (target, text) => tracker.setNote(target, text),
    remove: (id) => tracker.removeBoss(id),
    startRun: async (target) => {
      if (await tracker.startRun(target.id)) showToast("info", t("{n}. tur başladı.", { n: target.runs.length + 2 }));
    },
    retry: () => tracker.start(),
    remindLater: () => tracker.remindLater(),
  };

  return (
    <div style={paletteStyle(game ?? GAMES[0])} className={`relative min-h-dvh overflow-x-clip bg-ground text-ink transition-colors duration-300 ${mounted ? "" : "first-paint"}`}>
      <title>{t("Külliyat: boss ve ölüm sayacı")}</title>
      {game && page === "bosses" && <Backdrop game={game} className="absolute inset-x-0 top-0 h-[470px] md:top-[73px] md:h-[480px]" />}
      <Header view={tab} onView={show} note={connected && status === "ready" ? t(ROLE_TEXT[state.role]) : ""} sound={sound} />

      {page !== "bosses" ? (
        <main className="relative mx-auto max-w-[1288px] px-[18px] pt-6 pb-24 md:px-6 md:pt-10 md:pb-14">
          {page === "stats" ? <StatsContent library={library} onSelect={open} notify={showToast} />
            : page === "coop" ? <Coop tracker={tracker} state={state} ready={mounted} prepare={whenReady} site={mounted ? location.origin : undefined} notify={showToast} onConnected={() => { setPending(null); show("bosses"); }} />
              : (
                <SettingsView
                  state={state} sound={sound} notify={showToast} recovering={page === "recover"}
                  onRecovered={() => {
                    showToast("info", t("Listen bu cihaza taşındı."));
                    show("bosses");
                  }}
                />
              )}
        </main>
      ) : empty ? (
        <Welcome onPick={(title) => addGame(title)} onAdd={() => setAdding(true)} onRecover={() => show("recover")} />
      ) : !game ? (
        <main className="relative mx-auto max-w-[1288px] px-[18px] pt-16 md:px-6">
          {status === "error" ? (
            <div role="alert" className="flex flex-wrap items-center gap-4"><p>{state.error}</p><button type="button" onClick={() => tracker.start()} className="button-raised">{t("Şimdi dene")}</button></div>
          ) : (
            <p role="status" className="text-[19px] text-muted">{status === "loading" ? t("Listen açılıyor…") : t("Bu listede henüz oyun yok.")}</p>
          )}
          {state.canEdit && <button type="button" onClick={() => setAdding(true)} className="button-accent mt-6">{t("Oyun ekle")}</button>}
        </main>
      ) : (
        <GameView
          state={state} view={view} actions={actions} onSelect={select} onAddGame={() => setAdding(true)} onAddBoss={addBoss} onRecovery={() => show("settings")}
          onRemoveGame={(target) => {
            setPending(null);
            tracker.removeGame(target.id);
          }}
        />
      )}
      <BottomBar view={tab} onView={show} />

      {adding && <AddGame library={library} search={searchSteam} onAdd={addGame} onClose={() => setAdding(false)} />}
      <Toast toast={toast} />
    </div>
  );
}
