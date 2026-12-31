import { initializeApp } from "firebase/app"
import { browserLocalPersistence, connectAuthEmulator, deleteUser, indexedDBLocalPersistence, initializeAuth, signInAnonymously, signOut } from "firebase/auth"
import {
  arrayRemove, arrayUnion, collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, getDoc, getDocFromServer, getDocsFromServer,
  increment, initializeFirestore, onSnapshot, persistentLocalCache, persistentMultipleTabManager, serverTimestamp, setDoc, updateDoc, writeBatch,
} from "firebase/firestore"
import { TrackerStore, createEraser, emulatorHost } from "@kulliyat/core"

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}
const EMULATOR = emulatorHost(process.env.NEXT_PUBLIC_EMULATOR || process.env.NEXT_PUBLIC_USE_EMULATORS)

function createTracker() {
  const settings = EMULATOR ? { apiKey: "demo", projectId: "demo-kulliyat" } : config
  const app = initializeApp(settings)
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })
  // Kayıtlar diskte de durur: bağlantı yokken açılır, değişiklikler sonra gönderilir. İki pencere aynı kaydı paylaşır.
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
  if (EMULATOR) {
    connectAuthEmulator(auth, `http://${EMULATOR}:9099`, { disableWarnings: true })
    connectFirestoreEmulator(db, EMULATOR, 8080)
  }

  const store = new TrackerStore({
    fs: {
      arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, getDoc, getDocFromServer, getDocsFromServer, increment,
      onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch,
    },
    db,
    device: "desktop",
    eraser: createEraser({ projectId: settings.projectId!, emulator: EMULATOR, token: () => auth.currentUser!.getIdToken() }),
    storage: {
      get: (key) => localStorage.getItem(key),
      set: (key, value) => localStorage.setItem(key, value),
      remove: (key) => localStorage.removeItem(key),
    },
    signIn: async () => {
      await auth.authStateReady()
      return (auth.currentUser ?? (await signInAnonymously(auth)).user).uid
    },
    // Eski oturumlarda hesap silmek yeniden giriş ister; adsız hesapta giriş yoktur, oturum bırakılır.
    signOut: async () => {
      if (auth.currentUser) await deleteUser(auth.currentUser).catch(() => signOut(auth))
    },
  })

  // Ana pencerede başka bir dünyaya geçilince oyun üstü pencere de geçer.
  window.addEventListener("storage", (event) => {
    if (event.key === "paired_hunter_id") store.syncWorld()
    if (event.key !== "hunter_id") return
    // Her şey silindiyse yeni oturumu ana pencere açar; bu pencere onu bekler ki iki ayrı hesap oluşmasın.
    if (!event.newValue) store.stop()
    else if (event.newValue !== store.getState().ownId) location.reload()
  })
  // İnternet geri gelince sıradaki deneme beklenmez.
  window.addEventListener("online", () => {
    if (store.getState().status === "error") store.start()
  })
  // Program kapanırken ekrandaki davet kodu da silinir.
  window.addEventListener("pagehide", () => store.closeInvite({ leaving: true }))
  store.start()
  return store
}

/** Derleme sırasında (pencere yokken) boştur; bileşenler yalnız olay işleyicilerinde ve efektlerde kullanır. */
export const tracker = (typeof window === "undefined" ? null : createTracker()) as TrackerStore
