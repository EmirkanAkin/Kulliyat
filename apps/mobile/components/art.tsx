import { useId, useState } from 'react';
import { Image, StyleSheet, View, useWindowDimensions, type ImageStyle, type StyleProp } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { heroPosition, initials } from '@kulliyat/core';
import { useTheme } from '@/lib/hooks';
import { artOf, type Look } from '@/lib/look';
import { Title } from './ui';

/** Açılamayan görselin (bağlantı yokken) yerine baş harfler geçer. */
function useFailed(key: string | null): [boolean, () => void] {
  const [failed, setFailed] = useState<string | null>(null);
  return [key !== null && failed === key, () => setFailed(key)];
}

export function Cover({ game, width, height, radius = 9 }: { game: Look; width: number | '100%'; height: number; radius?: number }) {
  const colors = useTheme();
  const { cover } = artOf(game);
  const [failed, onError] = useFailed(typeof cover === 'object' && cover && 'uri' in cover ? (cover.uri ?? null) : null);
  const box = { width, height, borderRadius: radius };
  if (cover && !failed) return <Image source={cover} onError={onError} resizeMode="cover" style={box} />;
  return (
    <View style={[box, styles.letters, { backgroundColor: colors.panel }]}>
      <Title size={(typeof width === 'number' ? width : height) * 0.46} style={{ color: colors.accent }}>{initials(game.title)}</Title>
    </View>
  );
}

/** Oyun kartının üstündeki şerit; geniş görsel yoksa kapağı gösterir. */
export function Banner({ game, height }: { game: Look; height: number }) {
  const { hero } = artOf(game);
  const [failed, onError] = useFailed(hero);
  if (!hero || failed) return <Cover game={game} width="100%" height={height} radius={0} />;
  return <Image source={{ uri: hero }} onError={onError} resizeMode="cover" style={{ width: '100%', height }} />;
}

/** Mağazaların geniş görselleri hep aynı orandadır; oyuncunun kendi görselinin oranı bilinmez, ortadan kırpılır. */
export const heroRatio = (url: string) => (/\/library_hero[^/]*$/.test(url) ? 1920 / 620 : url.startsWith('https://image.api.playstation.com/') ? 16 / 9 : null);

/** `now`: ekranı dolduran görsel, `list`: başlığın arkasındaki şerit. Her durak: yer, zeminin yoğunluğu. */
const FADES = {
  now: [[0, 0.9], [0.12, 0.62], [0.26, 0], [0.36, 0], [0.66, 0.84], [0.92, 1], [1, 1]],
  list: [[0, 0.84], [0.4, 0.1], [0.7, 0.62], [0.98, 1], [1, 1]],
};

/** Android'de çizim yüzeyi yarım piksel eksik kalabilir; görsel o aralıktan çizgi gibi görünmesin diye örtü taşırılır. */
export const SPILL = 2;

/** Ekranın üstündeki oyun görseli: yoksa kapağın bulanık hâli, o da yoksa büyük baş harfler. */
export function Backdrop({ game, height, fade }: { game: Look; height: number; fade: keyof typeof FADES }) {
  const colors = useTheme();
  const { width } = useWindowDimensions();
  const { hero, cover, focus } = artOf(game);
  const [failed, onError] = useFailed(hero);
  const id = useId().replace(/\W/g, '');

  let place: StyleProp<ImageStyle> = { width, height };
  const ratio = hero && heroRatio(hero);
  if (ratio) {
    const wide = Math.max(width, height * ratio);
    place = { width: wide, height, left: ((width - wide) * heroPosition(focus, 'tall')) / 100 };
  }
  return (
    <View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" style={[styles.backdrop, { height }]}>
      {hero && !failed ? (
        <Image key={hero} source={{ uri: hero }} onError={onError} resizeMode="cover" style={place} />
      ) : cover ? (
        <Image source={cover} resizeMode="cover" blurRadius={18} style={[{ width, height }, styles.blurred]} />
      ) : (
        <Title size={250} style={[styles.big, { color: colors.line }]}>{initials(game.title)}</Title>
      )}
      <Svg width={width + SPILL * 2} height={height + SPILL * 2} style={styles.veil}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            {FADES[fade].map(([offset, opacity]) => <Stop key={offset} offset={offset} stopColor={colors.ground} stopOpacity={opacity} />)}
          </LinearGradient>
        </Defs>
        <Rect width={width + SPILL * 2} height={height + SPILL * 2} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  letters: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  veil: { position: 'absolute', top: -SPILL, left: -SPILL },
  blurred: { opacity: 0.6 },
  big: { position: 'absolute', top: 120, right: 6, opacity: 0.8 },
});
