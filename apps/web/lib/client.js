import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** Sayfa tarayıcıda canlandı mı? Sunucuda ve ilk çizimde `false`. */
export const useMounted = () => useSyncExternalStore(noop, () => true, () => false);
