import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** Sayfa tarayıcıda canlandı mı? Sunucuda ve ilk çizimde `false`. */
export const useMounted = () => useSyncExternalStore(noop, () => true, () => false);

const onLoad = (listener) => {
  window.addEventListener("load", listener);
  return () => window.removeEventListener("load", listener);
};

/**
 * Açılıştaki her şey indi mi? Tarayıcı `loading="lazy"` görselleri ekrana epey uzakken de indirir; yavaş bağlantıda
 * sayfanın üstündeki büyük görseli geciktirirler. Aşağıdaki görseller bu yüzden bunu bekler.
 */
export const usePageLoaded = () => useSyncExternalStore(onLoad, () => document.readyState === "complete", () => false);
