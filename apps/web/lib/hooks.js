"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { buildLibrary } from "@kulliyat/core";
import { tracker } from "./tracker";

export { useMounted } from "./client";

const SERVER_STATE = {
  status: "loading", error: null, uid: null, ownId: null, worldId: null, role: "owner", offline: false, remindRecovery: false,
  bosses: [], past: [], games: [], activeGame: null, tracked: null, members: [],
};
const noop = () => () => {};

/** Kalınan oyun ve boss bu tarayıcıda durur. Eskiden yalnız oyun saklanırdı. */
export const SELECTION_KEY = "son_secim";
if (typeof window !== "undefined") {
  const game = localStorage.getItem("selected_game");
  if (game && !localStorage.getItem(SELECTION_KEY)) localStorage.setItem(SELECTION_KEY, JSON.stringify({ game }));
  localStorage.removeItem("selected_game");
  localStorage.removeItem("is_kindled");
}

/** `pending`: yeni seçilen oyun. Kaydı sunucuya yazılana kadar da listede görünür. */
export function useTracker(pending) {
  const state = useSyncExternalStore(tracker?.subscribe ?? noop, tracker?.getState ?? (() => SERVER_STATE), () => SERVER_STATE);
  const library = useMemo(
    () => buildLibrary(pending && !state.games.some((game) => game.id === pending.id) ? [...state.games, pending] : state.games, state.bosses, state.past),
    [state.games, state.bosses, state.past, pending],
  );
  return { ...state, library, canEdit: state.status === "ready" && state.role !== "observer", connected: state.worldId !== null && state.worldId !== state.ownId };
}

const preferenceListeners = new Set();

/** localStorage'da saklanan tercih. Sunucuda ve ilk çizimde varsayılan değer döner. */
export function usePreference(key, fallback) {
  const value = useSyncExternalStore(
    (listener) => {
      preferenceListeners.add(listener);
      return () => preferenceListeners.delete(listener);
    },
    () => localStorage.getItem(key) ?? fallback,
    () => fallback,
  );
  const update = useCallback((next) => {
    localStorage.setItem(key, String(next));
    preferenceListeners.forEach((listener) => listener());
  }, [key]);
  return [value, update];
}

const TOAST_MS = 3500;

export function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const show = useCallback((type, message) => {
    clearTimeout(timer.current);
    setToast({ type, message, key: Date.now() });
    timer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  useEffect(() => {
    const stop = tracker.onNotice(({ type, message }) => show(type, message));
    return () => {
      stop();
      clearTimeout(timer.current);
    };
  }, [show]);
  return [toast, show];
}

const TRACKS = { music: "/sounds/music.mp3", fire: "/sounds/campfire.mp3" };

/** Müzik, ateş ve kılıç sesi. Ses kapalı başlar; dosyalar ancak ilk açıldığında indirilir. */
export function useSound() {
  const [muted, setMuted] = usePreference("sound_muted", "true");
  const [volume, setVolume] = usePreference("sound_volume", "0.5");
  const loops = useRef(null);
  const slash = useRef(null);
  const level = muted === "true" ? 0 : Number(volume);

  useEffect(() => {
    if (level === 0) {
      loops.current?.forEach((audio) => audio.pause());
      return undefined;
    }
    loops.current ??= Object.values(TRACKS).map((source) => Object.assign(new Audio(source), { loop: true }));
    const play = () => Promise.all(loops.current.map((audio) => audio.play()));
    loops.current.forEach((audio) => { audio.volume = level; });
    // Tarayıcı, sayfaya dokunulmadan ses çalmaya izin vermez; o zaman ilk dokunuş beklenir.
    const retry = () => play().catch(() => {});
    play().catch(() => addEventListener("pointerdown", retry, { once: true }));
    return () => removeEventListener("pointerdown", retry);
  }, [level]);

  useEffect(() => () => loops.current?.forEach((audio) => audio.pause()), []);

  return {
    level,
    toggle: () => {
      if (level === 0 && Number(volume) === 0) setVolume(0.5);
      setMuted(level > 0);
    },
    setLevel: (next) => {
      setVolume(next);
      setMuted(next === 0);
    },
    playSlash: () => {
      if (level === 0) return;
      slash.current ??= new Audio("/sounds/slash.mp3");
      slash.current.volume = level;
      slash.current.currentTime = 0;
      slash.current.play().catch(() => {});
    },
  };
}
