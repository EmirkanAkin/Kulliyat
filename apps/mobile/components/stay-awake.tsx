import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';

/** Bu süre boyunca hiçbir şey sayılmazsa ekran yine kararabilir; unutulan telefonun pili bitmesin. */
const LIMIT_MS = 60 * 60_000;

/** Bulunduğu sekme açıkken ekranı açık tutar. `activity` değişince (ölüm, kesme, boss seçimi) süre baştan başlar. */
export function StayAwake({ activity }: { activity: string }) {
  return useIsFocused() ? <Timer key={activity} /> : null;
}

function Timer() {
  const [awake, setAwake] = useState(true);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const start = () => {
      clearTimeout(timer);
      setAwake(true);
      timer = setTimeout(() => setAwake(false), LIMIT_MS);
    };
    start();
    const watch = AppState.addEventListener('change', (state) => state === 'active' && start());
    return () => {
      clearTimeout(timer);
      watch.remove();
    };
  }, []);
  return awake ? <Lock /> : null;
}

function Lock() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  return null;
}
