import { initializeApp } from "firebase/app";
import { browserLocalPersistence, connectAuthEmulator, deleteUser, indexedDBLocalPersistence, initializeAuth, signInAnonymously, signOut } from "firebase/auth";
import {
  arrayRemove, arrayUnion, collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, getDoc, getDocFromServer, getDocsFromServer,
  increment, initializeFirestore, onSnapshot, persistentLocalCache, persistentMultipleTabManager, serverTimestamp, setDoc, updateDoc, writeBatch,
} from "firebase/firestore";
import { createEraser, emulatorHost } from "@kulliyat/core";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
const EMULATOR = emulatorHost(process.env.NEXT_PUBLIC_EMULATOR || process.env.NEXT_PUBLIC_USE_EMULATORS);

export const fs = {
  arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, getDoc, getDocFromServer, getDocsFromServer, increment,
  onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch,
};

function connect() {
  const settings = EMULATOR ? { apiKey: "demo", projectId: "demo-kulliyat" } : config;
  const app = initializeApp(settings);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  // Kayıtlar tarayıcıda da durur: bağlantı yokken liste açılır, değişiklikler sonra gönderilir.
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  if (EMULATOR) {
    connectAuthEmulator(auth, `http://${EMULATOR}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, EMULATOR, 8080);
  }
  return { auth, db, eraser: createEraser({ projectId: settings.projectId, emulator: EMULATOR, token: () => auth.currentUser.getIdToken() }) };
}

/** Sunucuda (sayfa hazırlanırken) boştur; yalnız olay işleyicilerinde ve efektlerde kullanılır. */
const { auth, db, eraser } = typeof window === "undefined" ? {} : connect();
export { db, eraser };

export async function signIn() {
  await auth.authStateReady();
  return (auth.currentUser ?? (await signInAnonymously(auth)).user).uid;
}

/** Eski oturumlarda hesap silmek yeniden giriş ister; adsız hesapta giriş yoktur, oturum bırakılır. */
export const removeAccount = () => (auth.currentUser ? deleteUser(auth.currentUser).catch(() => signOut(auth)) : undefined);
