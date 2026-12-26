import { initializeApp } from "firebase/app"
import { browserLocalPersistence, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth, signInAnonymously } from "firebase/auth"
import {
  arrayRemove, arrayUnion, collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, getDoc, increment, initializeFirestore,
  onSnapshot, persistentLocalCache, persistentMultipleTabManager, serverTimestamp, setDoc, updateDoc, writeBatch,
} from "firebase/firestore"
import { TrackerStore } from "@kulliyat/core"

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}
const EMULATORS = process.env.NEXT_PUBLIC_USE_EMULATORS === "1"

function createTracker() {
  const app = initializeApp(EMULATORS ? { apiKey: "demo", projectId: "demo-kulliyat" } : config)
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })
  // Kayıtlar diskte de durur: bağlantı yokken açılır, değişiklikler sonra gönderilir. İki pencere aynı kaydı paylaşır.
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
  if (EMULATORS) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true })
    connectFirestoreEmulator(db, "127.0.0.1", 8080)
  }

  const store = new TrackerStore({
    fs: { arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, getDoc, increment, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch },
    db,
    device: "desktop",
    storage: {
      get: (key) => localStorage.getItem(key),
      set: (key, value) => localStorage.setItem(key, value),
      remove: (key) => localStorage.removeItem(key),
    },
    signIn: async () => {
      await auth.authStateReady()
      return (auth.currentUser ?? (await signInAnonymously(auth)).user).uid
    },
  })

  // Ana pencerede başka bir dünyaya geçilince oyun üstü pencere de geçer.
  window.addEventListener("storage", (event) => {
    if (event.key === "paired_hunter_id") store.syncWorld()
  })
  store.start()
  return store
}

/** Derleme sırasında (pencere yokken) boştur; bileşenler yalnız olay işleyicilerinde ve efektlerde kullanır. */
export const tracker = (typeof window === "undefined" ? null : createTracker()) as TrackerStore
