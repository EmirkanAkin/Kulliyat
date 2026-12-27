import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { getLanguage, onLanguage, pickLanguage, setLanguage, translator, type Language } from '@kulliyat/core';

const KEY = 'language';

export const useLanguage = () => useSyncExternalStore(onLanguage, getLanguage, getLanguage);
/** Seçili dilin çeviricisi; dil değişince ekranı yeniler. */
export const useT = () => translator(useLanguage());

export function chooseLanguage(language: Language) {
  setLanguage(language);
  AsyncStorage.setItem(KEY, language).catch(() => {});
}

/** Açılışta bir kez, ekran çizilmeden ve oturum açılmadan önce çalışır: `hunter_id` varsa uygulama daha önce kullanılmıştır. */
export async function loadLanguage() {
  const [saved, hunter] = await Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem('hunter_id')]).catch(() => [null, null]);
  chooseLanguage(pickLanguage(saved, { returning: hunter !== null, device: Intl.DateTimeFormat().resolvedOptions().locale }));
}
