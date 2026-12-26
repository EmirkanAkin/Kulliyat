import AsyncStorage from '@react-native-async-storage/async-storage';
import { getRandomBytes } from 'expo-crypto';
import { initializeApp } from 'firebase/app';
import * as authModule from 'firebase/auth';
import {
  arrayRemove, arrayUnion, collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, getDoc, increment, initializeFirestore,
  onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch,
} from 'firebase/firestore';
import { Platform } from 'react-native';
import { TrackerStore } from '@kulliyat/core';

const { browserLocalPersistence, connectAuthEmulator, initializeAuth, signInAnonymously } = authModule;
// Firebase bu işlevi yalnız React Native derlemesinde verir; ortak tip dosyasında yoktur.
const { getReactNativePersistence } = authModule as unknown as {
  getReactNativePersistence?: (storage: typeof AsyncStorage) => authModule.Persistence;
};

const EMULATOR = process.env.EXPO_PUBLIC_EMULATOR_HOST;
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

export const tracker = new TrackerStore({
  fs: { arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, getDoc, increment, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch },
  db,
  device: 'mobile',
  offline: true,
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
});
