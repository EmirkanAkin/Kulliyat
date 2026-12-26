import { initializeApp } from "firebase/app";
import {
  browserLocalPersistence, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth, signInAnonymously,
} from "firebase/auth";
import {
  arrayRemove, arrayUnion, collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, getDoc, increment, initializeFirestore,
  onSnapshot, persistentLocalCache, persistentMultipleTabManager, serverTimestamp, setDoc, updateDoc, writeBatch,
} from "firebase/firestore";
import { TrackerStore } from "@kulliyat/core";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
const EMULATORS = process.env.NEXT_PUBLIC_USE_EMULATORS === "1";

function createTracker() {
  const app = initializeApp(EMULATORS ? { apiKey: "demo", projectId: "demo-kulliyat" } : config);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  // Kayıtlar tarayıcıda da durur: bağlantı yokken liste açılır, değişiklikler sonra gönderilir.
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  if (EMULATORS) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }

  const store = new TrackerStore({
    fs: { arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, getDoc, increment, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch },
    db,
    device: "web",
    storage: {
      get: (key) => localStorage.getItem(key),
      set: (key, value) => localStorage.setItem(key, value),
      remove: (key) => localStorage.removeItem(key),
    },
    signIn: async () => {
      await auth.authStateReady();
      return (auth.currentUser ?? (await signInAnonymously(auth)).user).uid;
    },
  });

  // Başka sekmede dünya değişirse bu sekme de onu izler.
  window.addEventListener("storage", (event) => {
    if (event.key === "paired_hunter_id") store.syncWorld();
  });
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
