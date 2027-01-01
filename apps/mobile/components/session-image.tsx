import { useEffect, useId, useRef, useState } from 'react';
import { Image, PixelRatio, Platform, StyleSheet, Text, View, type TextProps, type ViewInstance } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Asset } from 'expo-media-library';
import { shareAsync } from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { isRoad, sessionTime, titleOf, type LibraryGame, type Session } from '@kulliyat/core';
import { useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { artOf } from '@/lib/look';
import { FONTS } from '@/lib/theme';
import { heroRatio, SPILL } from './art';
import { ErrorText, useTask } from './task';
import { Button } from './ui';

/** Resmin ölçüsü; web ve masaüstündeki `packages/ui/src/session-image.ts` ile aynı görünür. */
const [WIDTH, HEIGHT, EDGE] = [1200, 675, 64];
const ROWS = 5;
/** Oyunun görseli bu sürede inmezse resim onsuz çizilir. */
const ART_MS = 8000;
/** Ekranda değil resimde bir piksel. */
const px = (size: number) => size / PixelRatio.get();

/** Android 11'den önce galeriye yazmak bütün dosyalara izin isterdi; orada yalnız paylaşılır. */
const CAN_SAVE = Platform.OS === 'android' && Number(Platform.Version) >= 30;

const Line = ({ size, title = false, color, style, ...props }: TextProps & { size: number; title?: boolean; color: string }) => (
  <Text allowFontScaling={false} numberOfLines={1} {...props} style={[{ color, fontFamily: title ? FONTS.title : FONTS.medium, fontSize: px(size), lineHeight: px(size * 1.2) }, style]} />
);

/** Oturumun resmi. Ekranda görünmez; görseli inince `onReady` çağrılır. */
function Picture({ session, game, onReady }: { session: Session; game: LibraryGame; onReady: (view: ViewInstance) => void }) {
  const t = useT();
  const colors = useTheme();
  const id = useId().replace(/\W/g, '');
  const view = useRef<ViewInstance>(null);
  const { hero, focus } = artOf(game);
  const [ready, setReady] = useState(!hero);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), ART_MS);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!ready) return;
    // Son çizimin ekrana geçmesi için bir kare beklenir.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => onReady(view.current!));
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, onReady]);

  const ratio = (hero && heroRatio(hero)) || WIDTH / HEIGHT;
  const wide = Math.max(WIDTH, HEIGHT * ratio);
  const tall = wide / ratio;
  const rest = session.bosses.slice(ROWS).filter((boss) => !isRoad(boss)).length;
  return (
    <View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" style={styles.hidden}>
      <View ref={view} collapsable={false} style={[styles.picture, { backgroundColor: colors.ground }]}>
        {hero && (
          <Image
            source={{ uri: hero }} fadeDuration={0} resizeMode="cover" onLoadEnd={() => setReady(true)}
            style={{ position: 'absolute', width: px(wide), height: px(tall), top: px((HEIGHT - tall) * 0.36), left: px(Math.min(0, Math.max(WIDTH - wide, WIDTH * 0.68 - wide * focus))) }}
          />
        )}
        <Svg width={px(WIDTH) + SPILL * 2} height={px(HEIGHT) + SPILL * 2} style={styles.shade}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
              {[[0, 0.96], [0.5, 0.85], [1, 0.35]].map(([offset, opacity]) => <Stop key={offset} offset={offset} stopColor={colors.ground} stopOpacity={opacity} />)}
            </LinearGradient>
          </Defs>
          <Rect width={px(WIDTH) + SPILL * 2} height={px(HEIGHT) + SPILL * 2} fill={`url(#${id})`} />
        </Svg>
        <View style={styles.head}>
          <Line title size={56} color={colors.text} style={styles.fill}>{game.title}</Line>
          <Line title size={40} color={colors.text}>{t('Külliyat')}</Line>
        </View>
        <Line size={26} color={colors.muted}>{sessionTime(session)}</Line>
        <View style={styles.sum}>
          <Line title size={260} color={colors.accent} style={styles.number}>{session.deaths}</Line>
          <View style={styles.beside}>
            <Line title size={56} color={colors.text}>{t('ölüm', { n: session.deaths })}</Line>
            {session.slain > 0 && <Line size={28} color={colors.muted}>{t('{n} boss kesildi', { n: session.slain })}</Line>}
          </View>
        </View>
        {session.bosses.slice(0, ROWS).map((boss) => (
          <View key={boss.id} style={styles.row}>
            <Line title size={38} color={colors.accent} style={styles.count}>{boss.deaths}</Line>
            <Line size={27} color={colors.text} style={styles.name}>{titleOf(boss).title}</Line>
            {boss.slain && <Line size={22} color={colors.muted}>{t('kesildi')}</Line>}
          </View>
        ))}
        {rest > 0 && <Line size={24} color={colors.muted} style={styles.rest}>{t('ve {n} boss daha', { n: rest })}</Line>}
      </View>
    </View>
  );
}

/** Oturumun resmini paylaşan ve galeriye koyan düğmeler. Resim basınca çizilir. */
export function SessionImage({ session, game }: { session: Session; game: LibraryGame }) {
  const t = useT();
  const { busy, error, run } = useTask();
  // Oturum sürerken sayı değişirse yeni hali yeniden kaydedilebilir.
  const current = `${session.end} ${session.deaths} ${session.slain}`;
  const [savedOne, setSavedOne] = useState('');
  const saved = savedOne === current;
  const [onReady, setOnReady] = useState<((view: ViewInstance) => void) | null>(null);

  const withImage = (use: (file: string) => Promise<unknown>) =>
    run(async () => {
      try {
        const view = await new Promise<ViewInstance>((resolve) => setOnReady(() => resolve));
        await use(await captureRef(view, { fileName: 'Kulliyat-', format: 'png', width: WIDTH, height: HEIGHT }));
      } catch (problem) {
        console.error(problem);
        throw new Error(t('Resim oluşturulamadı.'));
      } finally {
        setOnReady(null);
      }
    });
  return (
    <>
      <View style={styles.buttons}>
        <Button label={t('Resmi paylaş')} icon="share" disabled={busy} onPress={() => withImage((file) => shareAsync(file, { mimeType: 'image/png', dialogTitle: t('Resmi paylaş') }))} style={styles.button} />
        {CAN_SAVE && (
          <Button label={t(saved ? 'Kaydedildi' : 'Resmi kaydet')} icon={saved ? 'check' : 'download'} disabled={busy || saved} onPress={() => withImage((file) => Asset.create(file).then(() => setSavedOne(current)))} style={styles.button} />
        )}
      </View>
      <ErrorText>{error}</ErrorText>
      {onReady && <Picture session={session} game={game} onReady={onReady} />}
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  button: { flex: 1, paddingHorizontal: 8 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 14 },
  hidden: { position: 'absolute', top: 0, left: 0, opacity: 0 },
  picture: { width: px(WIDTH), height: px(HEIGHT), padding: px(EDGE), paddingTop: px(46), overflow: 'hidden' },
  shade: { position: 'absolute', top: -SPILL, left: -SPILL },
  head: { flexDirection: 'row', alignItems: 'center', gap: px(40) },
  sum: { flexDirection: 'row', alignItems: 'flex-end', gap: px(14), marginTop: px(30), marginBottom: px(24), marginLeft: px(-6) },
  number: { lineHeight: px(240) },
  beside: { paddingBottom: px(20) },
  row: { flexDirection: 'row', alignItems: 'center', height: px(42) },
  count: { width: px(66) },
  name: { maxWidth: px(520), marginRight: px(16) },
  rest: { position: 'absolute', right: px(EDGE), bottom: px(EDGE - 20) },
});
