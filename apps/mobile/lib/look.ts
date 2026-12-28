import { gameArt, type GameLook } from '@kulliyat/core';

export type Look = { id: string; title: string } & GameLook;

export function artOf(game: Look) {
  const { hero, cover, focus } = gameArt(game);
  return { hero, focus, cover: cover ? { uri: cover } : null };
}

/** Uzun adlar satıra sığana kadar küçülür: en uzun sözcük `width` içine girer. */
export function titleSize(title: string, width: number, max: number) {
  const longest = Math.max(...title.split(/\s+/).map((word) => word.length));
  const limit = title.length > 22 ? max * 0.75 : max;
  return Math.round(Math.max(28, Math.min(limit, width / (longest * 0.48))));
}
