import type { ImageSourcePropType } from 'react-native';
import { gameArt, type GameLook } from '@kulliyat/core';

export type Look = { id: string; title: string } & GameLook;

// Steam'de olmayan oyunların kapakları uygulamanın içindedir.
const COVERS: Record<string, ImageSourcePropType> = {
  bloodborne: require('@/assets/images/bloodborne.webp'),
  'demons-souls': require('@/assets/images/demons-souls.webp'),
};

export function artOf(game: Look) {
  const { hero, cover, focus } = gameArt(game);
  return { hero, focus, cover: cover ? { uri: cover } : (COVERS[game.id] ?? null) };
}

/** Uzun adlar satıra sığana kadar küçülür: en uzun sözcük `width` içine girer. */
export function titleSize(title: string, width: number, max: number) {
  const longest = Math.max(...title.split(/\s+/).map((word) => word.length));
  const limit = title.length > 22 ? max * 0.75 : max;
  return Math.round(Math.max(28, Math.min(limit, width / (longest * 0.48))));
}
