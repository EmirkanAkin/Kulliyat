import { TrackerStore } from "@kulliyat/core";
import { db, eraser, fs, removeAccount, signIn } from "./firebase";

function createTracker() {
  const store = new TrackerStore({
    fs, db, eraser, signIn, signOut: removeAccount,
    device: "web",
    storage: {
      get: (key) => localStorage.getItem(key),
      set: (key, value) => localStorage.setItem(key, value),
      remove: (key) => localStorage.removeItem(key),
    },
  });

  // Başka sekmede dünya değişirse bu sekme de onu izler; liste silinir ya da kodla başka liste gelirse baştan açılır.
  window.addEventListener("storage", (event) => {
    if (event.key === "paired_hunter_id") store.syncWorld();
    const { ownId } = store.getState();
    if (event.key === "hunter_id" && ownId && event.newValue !== ownId) location.reload();
  });
  // İnternet geri gelince sıradaki deneme beklenmez.
  window.addEventListener("online", () => store.getState().status === "error" && store.start());
  // Sekme kapanırsa ekrandaki davet kodu da silinir.
  window.addEventListener("pagehide", () => store.closeInvite({ leaving: true }));
  return store;
}

/** Sunucuda yoktur; bileşenler yalnız olay işleyicilerinde ve efektlerde kullanır. */
export const tracker = typeof window === "undefined" ? null : createTracker();

let started = false;

/** Oturum, ziyaretçi bir oyun seçince ya da kod girince açılır: sayfaya yalnız bakan botlar boş hesap oluşturmasın. */
export function startTracker() {
  if (started) return;
  started = true;
  tracker.start();
}

/** Oturumu açar ve liste gelince biter; bağlantı yoksa gelene kadar bekler. */
export function whenReady() {
  startTracker();
  return new Promise((resolve) => {
    if (tracker.getState().status === "ready") return resolve();
    const stop = tracker.subscribe(() => {
      if (tracker.getState().status !== "ready") return;
      stop();
      resolve();
    });
  });
}

/** Bu tarayıcıda daha önce liste açılmış mı? */
export const isReturning = () => localStorage.getItem("hunter_id") !== null;

if (tracker && isReturning()) startTracker();
