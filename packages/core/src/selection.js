import { ownGames, splitBosses } from "./stats.js";

/** Kullanıcının açtığı oyun ve boss. `tracked`: seçim yapıldığında takip edilen boss. */
export const NO_CHOICE = { game: null, boss: null, tracked: null };

/**
 * Oyun üstü panelde ya da başka cihazda yeni bir boss takibe alınırsa seçim ona geçer. Takip biterse (boss kesilince de
 * biter) seçim yerinde kalır; ekrandaki boss kendiliğinden değişmez. Liste açılana kadar saklanan seçime dokunulmaz.
 */
export function followTracked(choice, { status, tracked, bosses }) {
  if (status !== "ready") return choice;
  if (choice.tracked === tracked) return choice;
  if (!tracked) return { ...choice, tracked: null };
  const game = bosses.find((boss) => boss.id === tracked)?.game;
  return game ? { game, boss: tracked, tracked } : choice;
}

/** Ekrandaki oyun, boss ve oyunun bölünmüş listesi. `next`: ekrandaki bosstan sonra savaşılacak boss. */
export function currentView({ library, ...state }, choice) {
  const game = [choice.game, ...ownGames(state)].map((id) => library.find((item) => item.id === id)).find(Boolean) ?? library[0] ?? null;
  const bosses = game?.bosses ?? [];
  const { met, waiting, first } = splitBosses(bosses, state.tracked);
  const boss = bosses.find(({ id }) => id === choice.boss) ?? bosses.find(({ id }) => id === state.tracked) ?? first;
  return { game, boss, met, waiting, next: [...met, ...waiting].find((item) => !item.slain && item.id !== boss?.id) ?? null };
}
