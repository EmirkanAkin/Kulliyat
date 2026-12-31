"use client";

import { useEffect, useState } from "react";
import { GAMES, gameId, gameInfo, ownGames } from "@kulliyat/core";
import { Backdrop, StatsContent, paletteStyle, useT } from "@kulliyat/ui";
import { useMounted, usePreference, useSound, useToast, useTracker } from "../lib/hooks";
import { followLanguage } from "../lib/language";
import { isReturning, tracker, whenReady } from "../lib/tracker";
import AddGame from "./AddGame";
import FireEmbers from "./FireEmbers";
import GameView from "./GameView";
import Header from "./Header";
import LanguageSwitch from "./LanguageSwitch";
import PairingDialog from "./PairingDialog";
import Toast from "./Toast";
import Welcome from "./Welcome";

const ROLE_TEXT = { editor: "Yoldaşının listesindesin, birlikte ekleyip sayıyorsunuz.", observer: "Yoldaşının listesini canlı izliyorsun." };

/** Kişinin listesi: bosslar, istatistikler ve kodla bağlanma. */
export default function Tracker() {
  const t = useT();
  // Yeni seçilen oyun, kaydı sunucuya yazılana kadar da ekranda durur.
  const [pending, setPending] = useState(null);
  const state = useTracker(pending);
  const mounted = useMounted();
  const sound = useSound();
  const [toast, showToast] = useToast();
  const [kindledValue, setKindled] = usePreference("is_kindled", "false");
  const [savedGame, setSavedGame] = usePreference("selected_game", "");
  const [view, setView] = useState("bosses");
  const [dialog, setDialog] = useState(null); // "pair" | "recover" | "add" | null

  useEffect(followLanguage, []);

  const { library, connected, status } = state;
  const prefer = ownGames(state);
  const byId = (id) => library.find((game) => game.id === id);
  const game = byId(savedGame) ?? prefer.map(byId).find(Boolean) ?? library[0] ?? null;
  const opening = mounted && isReturning() && status !== "ready";
  const empty = !game && !connected && !opening;
  const colors = game ?? GAMES[0];
  const kindled = kindledValue === "true";

  const select = (id) => {
    setSavedGame(id);
    setView("bosses");
  };
  const addGame = (title, look = null) => {
    const id = gameId(title);
    setPending({ id, title, addedAt: 0, ...look });
    select(id);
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
  const addBoss = ({ name, game: target }) => {
    try {
      tracker.addBoss(name, byId(target)?.custom ? byId(target).title : target, { exact: true });
    } catch (error) {
      showToast("error", error.message);
      return false;
    }
    if (target !== game.id) {
      select(target);
      showToast("info", t("{boss}, {game} oyununa eklendi.", { boss: name, game: gameInfo(target).title }));
    }
    return true;
  };
  const actions = {
    slash: sound.playSlash,
    // Satır, çizgi animasyonu bitmeden silindiği için kapandıysa kayıt geri gelmesin.
    slay: (boss) => {
      if (!boss.recorded || tracker.getState().bosses.some((item) => item.id === boss.id)) tracker.slay(boss);
    },
    die: tracker?.addDeath,
    undoDeath: tracker?.undoDeath,
    restore: tracker?.restore,
    retry: tracker?.start,
    remindLater: tracker?.remindLater,
    note: tracker?.setNote,
    remove: (boss) => tracker.removeBoss(boss.id),
    startRun: async (target) => {
      if (await tracker.startRun(target.id)) showToast("info", t("{n}. tur başladı.", { n: target.runs.length + 2 }));
    },
  };

  return (
    <div style={paletteStyle(colors)} className={`relative min-h-dvh overflow-x-clip bg-ground text-ink transition-colors duration-300 ${mounted ? "" : "first-paint"}`}>
      <title>{t("Külliyat: boss ve ölüm sayacı")}</title>
      {!empty && view === "bosses" && <Backdrop game={colors} bright={kindled} className="absolute inset-x-0 top-0 h-[460px]" />}
      {kindled && <FireEmbers deaths={state.bosses.reduce((total, boss) => total + boss.deaths, 0)} />}
      <Header
        view={empty ? null : view}
        onView={setView}
        connected={connected}
        role={status === "ready" ? state.role : null}
        onPair={() => setDialog("pair")}
        onLeave={async () => {
          await tracker.disconnect();
          showToast("info", t("Kendi listene döndün."));
        }}
        sound={sound}
        kindled={kindled}
        onKindle={() => setKindled(!kindled)}
      />
      {connected && status === "ready" && <p role="status" className="relative mx-auto max-w-[1200px] px-5 text-muted md:hidden">{t(ROLE_TEXT[state.role])}</p>}

      {empty ? (
        <Welcome onPick={(title) => addGame(title)} onAdd={() => setDialog("add")} />
      ) : !game ? (
        <main className="relative mx-auto max-w-[1200px] px-5 pt-16 md:px-6">
          {status === "error" ? (
            <div role="alert" className="flex flex-wrap items-center gap-4"><p>{state.error}</p><button type="button" onClick={tracker.start} className="button-raised">{t("Şimdi dene")}</button></div>
          ) : (
            <p role="status" className="text-[19px] text-muted">{status === "loading" ? t("Listen açılıyor…") : t("Bu listede henüz oyun yok.")}</p>
          )}
          {state.canEdit && <button type="button" onClick={() => setDialog("add")} className="button-accent mt-6">{t("Oyun ekle")}</button>}
        </main>
      ) : view === "stats" ? (
        <main className="relative mx-auto max-w-[1200px] px-5 pt-8 pb-14 md:px-6">
          <StatsContent library={library} onSelect={select} notify={showToast} />
          <LanguageSwitch className="mt-12" />
        </main>
      ) : (
        <GameView
          state={state} game={game} prefer={prefer} actions={actions} onSelect={select} onAddGame={() => setDialog("add")} onRecovery={() => setDialog("recover")} onAddBoss={addBoss}
          onRemoveGame={(target) => {
            setPending(null);
            tracker.removeGame(target.id);
          }}
        />
      )}

      {dialog === "add" && <AddGame library={library} onAdd={addGame} onClose={() => setDialog(null)} />}
      {(dialog === "pair" || dialog === "recover") && (
        <PairingDialog
          start={dialog === "recover" ? "recover" : "menu"}
          canDelete={state.ownId !== null}
          members={state.members}
          count={state.bosses.length + state.past.length}
          canEdit={state.canEdit}
          notify={showToast}
          onClose={() => setDialog(null)}
          onRecovered={() => {
            setDialog(null);
            showToast("info", t("Listen bu cihaza taşındı."));
          }}
          onConnected={(role) => {
            setDialog(null);
            setPending(null);
            showToast("info", t(ROLE_TEXT[role]));
          }}
        />
      )}
      <Toast toast={toast} />
    </div>
  );
}
