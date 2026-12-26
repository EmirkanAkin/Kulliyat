"use client";

import { useEffect, useState } from "react";
import { gameInfo, isActive, isKnownGame, summary } from "@kulliyat/core";
import BossForm from "../components/BossForm";
import BossList from "../components/BossList";
import FireEmbers from "../components/FireEmbers";
import Header from "../components/Header";
import { RuneIcon } from "../components/icons";
import PairingDialog from "../components/PairingDialog";
import SplashScreen from "../components/SplashScreen";
import Toast from "../components/Toast";
import { useMounted, usePreference, useSound, useToast, useTracker } from "../lib/hooks";
import { startTracker, tracker } from "../lib/tracker";

const ALL = "hepsi";
const ROLE_TEXT = { editor: "Yoldaş olarak birlikte düzenliyorsun.", observer: "Gözlemci olarak yalnız izliyorsun." };

function GameTabs({ games, selected, onSelect }) {
  return (
    <nav aria-label="Oyuna göre süz" className="custom-scrollbar mt-4 flex w-full max-w-5xl gap-1 overflow-x-auto border-b border-[#2a2214]">
      {[{ id: ALL, title: "Hepsi" }, ...games].map((game) => (
        <button
          key={game.id}
          type="button"
          aria-pressed={selected === game.id}
          lang={isKnownGame(game.id) ? "en" : "tr"}
          onClick={() => onSelect(game.id)}
          className={`shrink-0 cursor-pointer border-b-2 px-4 py-3 font-serif text-[11px] tracking-[0.15em] whitespace-nowrap uppercase transition-colors ${
            selected === game.id ? "border-[#d4af37] bg-[#d4af37]/10 text-[#E6DFC8]" : "border-transparent text-[#b3a26c] hover:bg-[#d4af37]/5 hover:text-[#d8c684]"
          }`}
        >
          {game.title}
        </button>
      ))}
    </nav>
  );
}

function Empty({ children }) {
  return (
    <div className="mt-6 flex w-full max-w-5xl flex-col items-center justify-center gap-4 border border-[#332b1f] bg-[#050505]/90 px-6 py-14 text-center">
      <RuneIcon size={32} className="text-[#8f8360]" />
      {children}
    </div>
  );
}

export default function Home() {
  const state = useTracker();
  const mounted = useMounted();
  const sound = useSound();
  const [toast, showToast] = useToast();
  const [kindledValue, setKindled] = usePreference("is_kindled", "false");
  const [muted] = usePreference("sound_muted", "false");
  const [entered, setEntered] = useState(false);
  const [pairing, setPairing] = useState(false);
  const [tab, setTab] = useState(ALL);
  const [newId, setNewId] = useState(null);

  useEffect(() => tracker.onNotice(({ type, message }) => showToast({ type, title: type === "error" ? "Bir sorun var" : "Bilgi", message })), [showToast]);

  // Sesi kapatmış kullanıcı giriş ekranında bekletilmez.
  const inside = entered || (mounted && muted === "true");
  useEffect(() => {
    if (inside) startTracker();
  }, [inside]);

  const kindled = kindledValue === "true";
  const connected = state.worldId !== null && state.worldId !== state.ownId;
  const canEdit = state.status === "ready" && state.role !== "observer";
  const active = state.bosses.filter((boss) => isActive(boss, state.tracked));
  const slain = state.bosses.filter((boss) => boss.slain);
  const visible = [...active, ...slain];
  const games = [...new Map(visible.map((boss) => [boss.game, gameInfo(boss.game, boss.gameTitle)])).values()];
  // Son kaydı silinen oyunun sekmesi kaybolunca bütün liste görünür.
  const selected = games.some((game) => game.id === tab) ? tab : ALL;
  const inTab = (boss) => selected === ALL || boss.game === selected;
  const stats = summary(visible);

  const enter = (withSound, wait) => {
    if (withSound) sound.start();
    else sound.mute();
    setTimeout(() => setEntered(true), wait);
  };
  const add = (name, game) => {
    if (!canEdit) return false;
    try {
      const boss = tracker.addBoss(name, game);
      setNewId(boss.id);
      setTab(ALL);
      return true;
    } catch (error) {
      showToast({ type: "error", title: "Eklenmedi", message: error.message });
      return false;
    }
  };
  const actions = {
    slash: sound.playSlash,
    slay: tracker?.slay,
    die: tracker?.addDeath,
    undoDeath: tracker?.undoDeath,
    restore: tracker?.restore,
    remove: async (boss) => {
      if (await tracker.removeBoss(boss.id)) showToast({ type: "success", title: "Mühür kırıldı", message: `${boss.name} silindi.` });
    },
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center overflow-hidden px-4 pt-10 md:px-8 md:pt-20 lg:min-h-[80vh]">
      <div aria-hidden="true" className={`pointer-events-none fixed inset-0 z-0 transition-colors duration-500 ${kindled ? "bg-[#1a1917]/85" : ""}`} />
      <FireEmbers deaths={stats.deaths} />
      {!inside && <SplashScreen onEnter={enter} />}

      <div className="relative z-10 flex w-full flex-1 flex-col items-center">
        <Header
          stats={stats}
          connected={connected}
          onPair={() => setPairing(true)}
          onLeave={async () => {
            await tracker.disconnect();
            showToast({ type: "success", title: "Geri dönüldü", message: "Kendi dünyandasın." });
          }}
          sound={sound}
          kindled={kindled}
          onKindle={() => setKindled(!kindled)}
        />

        {connected && <p role="status" className="mb-4 w-full max-w-5xl border border-[#3d5a6b] bg-[#0b1920]/90 px-4 py-3 text-[13px] text-[#a9d0e4]">Başka bir avcının dünyasındasın. {ROLE_TEXT[state.role]}</p>}
        {state.role !== "observer" && <BossForm kindled={kindled} onAdd={add} />}

        {state.status === "loading" ? (
          <Empty><p role="status" className="text-[13px] text-[#cdbb80]">Kayıtların yükleniyor…</p></Empty>
        ) : state.status === "error" ? (
          <Empty>
            <p role="alert" className="text-[13px] text-[#f0a99f]">{state.error}</p>
            <button type="button" onClick={tracker.start} className="cursor-pointer border border-[#8a7440] px-5 py-3 text-[13px] text-[#d8c684] hover:bg-[#241b0c]">Şimdi dene</button>
          </Empty>
        ) : visible.length === 0 ? (
          <Empty>
            <p className="font-serif text-[14px] tracking-[0.15em] text-[#d8c684] uppercase">Mühürlenmiş düşman yok</p>
            <p className="text-[13px] text-[#a99c74]">{canEdit ? "Yukarıya bir boss adı yazarak başla." : "Bu dünyada henüz kayıt yok."}</p>
          </Empty>
        ) : (
          <>
            {games.length > 1 && <GameTabs games={games} selected={selected} onSelect={setTab} />}
            <BossList active={active.filter(inTab)} slain={slain.filter(inTab)} canEdit={canEdit} kindled={kindled} newId={newId} actions={actions} />
          </>
        )}

        <footer className="mt-auto flex w-full max-w-5xl flex-col items-center gap-3 pt-14 pb-8 text-center text-[11px] tracking-[0.15em] text-[#a09060]">
          <span aria-hidden="true" className="h-px w-full bg-gradient-to-r from-transparent via-[#b4943c]/40 to-transparent" />
          <p className="uppercase">Lütfun rehberliği yolunu aydınlatsın</p>
          <a href="https://github.com/EmirkanAkin/enhanced-boss-tracker" className="underline-offset-4 hover:text-[#E6DFC8] hover:underline">Masaüstü ve mobil sürüm · Kaynak kodu</a>
        </footer>
      </div>

      {pairing && (
        <PairingDialog
          members={state.members}
          count={state.bosses.length}
          onClose={() => setPairing(false)}
          onRecovered={() => {
            setPairing(false);
            showToast({ type: "success", title: "Kayıtların geldi", message: "Listen bu cihaza taşındı." });
          }}
          onConnected={(role) => {
            setPairing(false);
            showToast({ type: "success", title: "Ruh çağrıldı", message: ROLE_TEXT[role] });
          }}
        />
      )}
      <Toast toast={toast} />
    </main>
  );
}
