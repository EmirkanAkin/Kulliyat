import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { colors, kindled, type Colors } from './theme';
import { tracker } from './tracker';

export function useTracker() {
  const state = useSyncExternalStore(tracker.subscribe, tracker.getState, tracker.getState);
  return {
    ...state,
    canEdit: state.status === 'ready' && state.role !== 'observer',
    connected: state.worldId !== null && state.worldId !== state.ownId,
  };
}

const KINDLED_KEY = 'is_kindled';
type Theme = { colors: Colors; kindled: boolean; toggle: () => void };
const ThemeContext = createContext<Theme>({ colors, kindled: false, toggle: () => {} });
export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(KINDLED_KEY).then((value) => setOn(value === 'true'));
  }, []);

  const theme = useMemo(() => ({
    colors: on ? kindled : colors,
    kindled: on,
    toggle: () => {
      setOn(!on);
      AsyncStorage.setItem(KINDLED_KEY, String(!on));
    },
  }), [on]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}
