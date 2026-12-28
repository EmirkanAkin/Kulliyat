import AsyncStorage from '@react-native-async-storage/async-storage';
import { getRandomBytes } from 'expo-crypto';
import { initializeApp } from 'firebase/app';
import * as authModule from 'firebase/auth';
import {
  arrayRemove, arrayUnion, collection, connectFirestoreEmulator, deleteDoc, deleteField, disableNetwork, doc, enableNetwork, getDoc, getDocFromServer, getDocsFromServer,
  increment, initializeFirestore, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch,
} from 'firebase/firestore';
import { Platform } from 'react-native';
import { TrackerStore, emulatorHost } from '@kulliyat/core';

const { browserLocalPersistence, connectAuthEmulator, deleteUser, initializeAuth, signInAnonymously, signOut } = authModule;
// Firebase bu işlevi yalnız React Native derlemesinde verir; ortak tip dosyasında yoktur.
const { getReactNativePersistence } = authModule as unknown as {
  getReactNativePersistence?: (storage: typeof AsyncStorage) => authModule.Persistence;
};

const EMULATOR = emulatorHost(process.env.EXPO_PUBLIC_EMULATOR || process.env.EXPO_PUBLIC_EMULATOR_HOST);
if (__DEV__) console.info(EMULATOR ? `Veritabanı: deneme sunucusu (${EMULATOR})` : 'Veritabanı: GERÇEK. Denemek için .env.local içinde EXPO_PUBLIC_EMULATOR ayarını yap.');
const app = initializeApp(
  EMULATOR
    ? { apiKey: 'demo', projectId: 'demo-kulliyat' }
    : {
        apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
        authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
        appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
      },
);
// Oturum telefonda saklanmazsa uygulama her açılışta yeni bir kullanıcı olur ve kendi kayıtlarına erişemez.
const auth = initializeAuth(app, { persistence: getReactNativePersistence?.(AsyncStorage) ?? browserLocalPersistence });
// React Native'in ağ katmanı Firestore'un varsayılan akışını taşıyamaz.
const db = initializeFirestore(app, Platform.OS === 'web' ? {} : { experimentalForceLongPolling: true });
if (EMULATOR) {
  connectAuthEmulator(auth, `http://${EMULATOR}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, EMULATOR, 8080);
}

const SERVER = EMULATOR ? `http://${EMULATOR}:8080/` : 'https://firestore.googleapis.com/';
/** Sunucudan herhangi bir yanıt geliyor mu? React Native isteği kendiliğinden bırakmaz, süreyi biz koyarız. */
async function reachable() {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 5000);
  try {
    await fetch(SERVER, { method: 'HEAD', mode: 'no-cors', cache: 'no-store', signal: abort.signal });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export const tracker = new TrackerStore({
  fs: {
    arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, getDoc, getDocFromServer, getDocsFromServer, increment,
    onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch,
  },
  db,
  device: 'mobile',
  offline: true,
  network: {
    reachable,
    reset: async () => {
      await disableNetwork(db);
      await enableNetwork(db);
    },
  },
  storage: {
    get: (key) => AsyncStorage.getItem(key),
    set: (key, value) => AsyncStorage.setItem(key, value),
    remove: (key) => AsyncStorage.removeItem(key),
  },
  random: getRandomBytes,
  signIn: async () => {
    await auth.authStateReady();
    return (auth.currentUser ?? (await signInAnonymously(auth)).user).uid;
  },
  // Eski oturumlarda hesap silmek yeniden giriş ister; adsız hesapta giriş yoktur, oturum bırakılır.
  signOut: async () => {
    if (auth.currentUser) await deleteUser(auth.currentUser).catch(() => signOut(auth));
  },
});
