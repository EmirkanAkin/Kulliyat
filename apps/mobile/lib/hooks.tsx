import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { GAMES, buildLibrary, gamePalette, isActive, type Boss, type BossRef, type LibraryBoss, type LibraryGame, type Palette, type TrackerState } from '@kulliyat/core';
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

/** Önce savaşılanlar (en yenisi başta), sonra bekleyenler, en sonda kesilenler. */
function sortBosses(bosses: LibraryBoss[], tracked: string | null) {
  const rank = (boss: Boss) => (boss.slain ? 2 : isActive(boss, tracked) ? 0 : 1);
  return [...bosses].sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? (b.createdAt ?? 0) - (a.createdAt ?? 0) : rank(a) === 2 ? (b.slainAt ?? 0) - (a.slainAt ?? 0) : 0));
}

type Choice = { game: string | null; boss: string | null; tracked: string | null };
type List = TrackerState & {
  library: LibraryGame[];
  /** Ekrandaki oyun, bossları ve seçili boss. */
  game: LibraryGame | null;
  sorted: LibraryBoss[];
  boss: LibraryBoss | null;
  select: (game: string, boss?: string | null) => void;
  canEdit: boolean;
  connected: boolean;
};

const CHOICE_KEY = 'son_secim';
const NOTHING: Choice = { game: null, boss: null, tracked: null };
const ListContext = createContext<List | null>(null);
export const useList = () => useContext(ListContext)!;

/** Listeyi ve seçimi bütün ekranlara verir; uygulama seçili oyunun renklerine girer. */
export function ListProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(tracker.subscribe, tracker.getState, tracker.getState);
  const { games, bosses, tracked, activeGame, status, role, worldId, ownId } = state;
  const [choice, setChoice] = useState<Choice>(NOTHING);

  // Uygulama yeniden açılınca kaldığı bossla başlar.
  useEffect(() => {
    AsyncStorage.getItem(CHOICE_KEY)
      .then((saved) => saved && setChoice((now) => (now === NOTHING ? { ...NOTHING, ...JSON.parse(saved) } : now)))
      .catch(() => {});
  }, []);
  const select = useCallback((game: string, boss: string | null = null) => {
    const next = { game, boss, tracked: tracker.getState().tracked };
    setChoice(next);
    AsyncStorage.setItem(CHOICE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const library = useMemo(() => buildLibrary(games, bosses), [games, bosses]);
  // Oyun üstü panelde ya da başka cihazda takip edilen boss değişirse ekran onu izler.
  const current = choice.tracked === tracked ? choice : NOTHING;
  const trackedGame = bosses.find((item) => item.id === tracked)?.game;
  const game = [current.game, trackedGame, choice.game, activeGame].map((id) => library.find((item) => item.id === id)).find(Boolean) ?? library[0] ?? null;
  const sorted = useMemo(() => (game ? sortBosses(game.bosses, tracked) : []), [game, tracked]);
  const boss = sorted.find((item) => item.id === current.boss) ?? sorted.find((item) => item.id === tracked) ?? sorted[0] ?? null;

  return (
    <ListContext.Provider
      value={{
        ...state, library, game, sorted, boss, select,
        canEdit: status === 'ready' && role !== 'observer',
        connected: worldId !== null && worldId !== ownId,
      }}
    >
      <GameTheme game={game ?? GAMES[0]}>{children}</GameTheme>
    </ListContext.Provider>
  );
}
