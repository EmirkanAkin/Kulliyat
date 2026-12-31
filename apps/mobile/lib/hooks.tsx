import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { GAMES, NO_CHOICE, buildLibrary, currentView, followTracked, gamePalette, type BossRef, type Choice, type LibraryBoss, type LibraryGame, type Palette, type TrackerState } from '@kulliyat/core';
import type { Look } from './look';
import { tracker } from './tracker';

const ThemeContext = createContext<Palette>(gamePalette(GAMES[0]));
/** Üstteki en yakın oyunun renkleri. */
export const useTheme = () => useContext(ThemeContext);
/** İçindeki her şeyi verilen oyunun renklerine geçirir. */
export const GameTheme = ({ game, children }: { game: Look; children: React.ReactNode }) => (
  <ThemeContext.Provider value={gamePalette(game)}>{children}</ThemeContext.Provider>
);

export const refOf = (boss: BossRef, game: LibraryGame): BossRef => ({ id: boss.id, name: boss.name, game: boss.game, gameTitle: game.custom ? game.title : null });

type List = TrackerState & {
  library: LibraryGame[];
  /** Ekrandaki oyun, bossları ve seçili boss. */
  game: LibraryGame | null;
  met: LibraryBoss[];
  waiting: LibraryBoss[];
  boss: LibraryBoss | null;
  /** Seçili bosstan sonra savaşılacak boss. */
  next: LibraryBoss | null;
  select: (game: string, boss?: string | null) => void;
  canEdit: boolean;
  connected: boolean;
};

const CHOICE_KEY = 'son_secim';
const ListContext = createContext<List | null>(null);
export const useList = () => useContext(ListContext)!;

/** Listeyi ve seçimi bütün ekranlara verir; uygulama seçili oyunun renklerine girer. */
export function ListProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(tracker.subscribe, tracker.getState, tracker.getState);
  const { games, bosses, past, status, role, worldId, ownId } = state;
  const [saved, setChoice] = useState<Choice>(NO_CHOICE);
  const [loaded, setLoaded] = useState(false);

  // Uygulama yeniden açılınca kaldığı bossla başlar.
  useEffect(() => {
    AsyncStorage.getItem(CHOICE_KEY)
      .then((text) => text && setChoice((now) => (now === NO_CHOICE ? { ...NO_CHOICE, ...JSON.parse(text) } : now)))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);
  const choice = loaded ? followTracked(saved, state) : saved;
  if (choice !== saved) setChoice(choice);
  useEffect(() => {
    if (loaded && choice !== NO_CHOICE) AsyncStorage.setItem(CHOICE_KEY, JSON.stringify(choice)).catch(() => {});
  }, [loaded, choice]);
  const select = useCallback((game: string, boss: string | null = null) => setChoice({ game, boss, tracked: tracker.getState().tracked }), []);

  const library = useMemo(() => buildLibrary(games, bosses, past), [games, bosses, past]);
  const view = useMemo(() => currentView({ ...state, library }, choice), [state, library, choice]);

  return (
    <ListContext.Provider
      value={{
        ...state, library, ...view, select,
        canEdit: status === 'ready' && role !== 'observer',
        connected: worldId !== null && worldId !== ownId,
      }}
    >
      <GameTheme game={view.game ?? GAMES[0]}>{children}</GameTheme>
    </ListContext.Provider>
  );
}
