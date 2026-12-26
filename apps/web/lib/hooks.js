"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { tracker } from "./tracker";

const SERVER_STATE = {
  status: "loading", error: null, uid: null, ownId: null, worldId: null, role: "owner", offline: false,
  bosses: [], games: [], activeGame: null, tracked: null, members: [],
};
const noop = () => () => {};

export function useTracker() {
  return useSyncExternalStore(tracker?.subscribe ?? noop, tracker?.getState ?? (() => SERVER_STATE), () => SERVER_STATE);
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

export const useMounted = () => useSyncExternalStore(noop, () => true, () => false);

const TOAST_MS = 3500;
const LEAVE_MS = 300;

export function useToast() {
  const [toast, setToast] = useState(null);
  const timers = useRef([]);
  const clear = () => timers.current.forEach(clearTimeout);

  const show = useCallback((next) => {
    clear();
    setToast({ ...next, leaving: false, key: Date.now() });
    timers.current = [
      setTimeout(() => setToast((current) => current && { ...current, leaving: true }), TOAST_MS),
      setTimeout(() => setToast(null), TOAST_MS + LEAVE_MS),
    ];
  }, []);

  useEffect(() => clear, []);
  return [toast, show];
}

const TRACKS = { music: "/muzik.mp3", fire: "/campfire.mp3" };

/** Müzik, ateş ve kılıç sesi. Dosyalar ancak ses ilk açıldığında indirilir. */
export function useSound() {
  const [muted, setMuted] = usePreference("sound_muted", "false");
  const [volume, setVolume] = usePreference("sound_volume", "0.5");
  const loops = useRef(null);
  const slash = useRef(null);
  const level = muted === "true" ? 0 : Number(volume);

  const play = useCallback(() => {
    loops.current ??= Object.values(TRACKS).map((source) => Object.assign(new Audio(source), { loop: true }));
    loops.current.forEach((audio) => audio.play().catch(() => {}));
  }, []);

  useEffect(() => {
    loops.current?.forEach((audio) => {
      audio.volume = level;
      if (level === 0) audio.pause();
    });
  }, [level]);

  useEffect(() => () => loops.current?.forEach((audio) => audio.pause()), []);

  return {
    level,
    start: () => {
      setMuted(false);
      if (Number(volume) === 0) setVolume(0.5);
      play();
      loops.current.forEach((audio) => { audio.volume = Number(volume) || 0.5; });
    },
    mute: () => setMuted(true),
    setLevel: (next) => {
      setVolume(next);
      setMuted(next === 0);
      if (next > 0) play();
    },
    playSlash: () => {
      if (level === 0) return;
      slash.current ??= new Audio("/slashsound.mp3");
      slash.current.volume = level;
      slash.current.currentTime = 0;
      slash.current.play().catch(() => {});
    },
  };
}
