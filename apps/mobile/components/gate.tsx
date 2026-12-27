import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GAMES, type LibraryGame } from '@kulliyat/core';
import { GameTheme, useList, useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { GUTTER, LIST_END } from '@/lib/theme';
import { tracker } from '@/lib/tracker';
import { Backdrop, Cover } from './art';
import { Body, Button, Title } from './ui';
import { UpdateCard } from './update-card';

/** Liste açılana kadar bekletir, boşsa karşılama ekranını gösterir. */
export function Gate({ children }: { children: (game: LibraryGame) => React.ReactNode }) {
  const t = useT();
  const colors = useTheme();
  const { status, error, game } = useList();
  if (game) return children(game);
  if (status === 'ready') return <Welcome />;
  return (
    <View style={styles.center}>
      {status === 'error' ? (
        <>
          <Body accessibilityRole="alert" style={styles.text}>{error}</Body>
          <Button label={t('Şimdi dene')} variant="accent" onPress={tracker.start} />
        </>
      ) : (
        <>
          <ActivityIndicator color={colors.accent} />
          <Body tone="muted">{t('Listen açılıyor…')}</Body>
        </>
      )}
    </View>
  );
}

const SHOWN = 8;
const GAP = 10;

function Welcome() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { canEdit, select } = useList();
  const cover = (width - 2 * GUTTER - 3 * GAP) / 4;
  return (
    <ScrollView contentContainerStyle={[styles.welcome, { paddingTop: insets.top + 16 }]}>
      <Backdrop game={GAMES[0]} height={520} fade="now" />
      <UpdateCard />
      <Title accessibilityRole="header" size={48} style={styles.hello}>{t('Kaç kere\nöldün?')}</Title>
      {canEdit ? (
        <>
          <Title size={20}>{t('Hangi oyundasın?')}</Title>
          <View style={styles.covers}>
            {GAMES.slice(0, SHOWN).map((game) => (
              <GameTheme key={game.id} game={game}>
                <Pressable accessibilityRole="button" accessibilityLabel={game.title} onPress={() => select(tracker.addGame(game.title))} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
                  <Cover game={game} width={cover} height={cover * 1.5} radius={9} />
                </Pressable>
              </GameTheme>
            ))}
          </View>
          <Button label={t('Başka oyun ekle')} size="large" onPress={() => router.push('/add-game')} />
        </>
      ) : (
        <Body tone="muted">{t('Yoldaşının listesinde henüz oyun yok.')}</Body>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  text: { textAlign: 'center' },
  welcome: { flexGrow: 1, justifyContent: 'flex-end', gap: 14, paddingHorizontal: GUTTER, paddingBottom: LIST_END },
  hello: { marginTop: 'auto', lineHeight: 48 },
  covers: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
});
