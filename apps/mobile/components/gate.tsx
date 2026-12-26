import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GAMES, type LibraryGame } from '@kulliyat/core';
import { GameTheme, useList, useTheme } from '@/lib/hooks';
import { BAR_SPACE, GUTTER } from '@/lib/theme';
import { tracker } from '@/lib/tracker';
import { Backdrop, Cover } from './art';
import { Body, Button, Title } from './ui';
import { UpdateCard } from './update-card';

/** Liste açılana kadar bekletir, boşsa karşılama ekranını gösterir. */
export function Gate({ children }: { children: (game: LibraryGame) => React.ReactNode }) {
  const colors = useTheme();
  const { status, error, game } = useList();
  if (game) return children(game);
  if (status === 'ready') return <Welcome />;
  return (
    <View style={styles.center}>
      {status === 'error' ? (
        <>
          <Body accessibilityRole="alert" style={styles.text}>{error}</Body>
          <Button label="Şimdi dene" variant="accent" onPress={tracker.start} />
        </>
      ) : (
        <>
          <ActivityIndicator color={colors.accent} />
          <Body tone="muted">Listen açılıyor…</Body>
        </>
      )}
    </View>
  );
}

const SHOWN = 8;
const GAP = 10;

function Welcome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { canEdit, select } = useList();
  const cover = (width - 2 * GUTTER - 3 * GAP) / 4;
  return (
    <ScrollView contentContainerStyle={[styles.welcome, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + BAR_SPACE + 12 }]}>
      <Backdrop game={GAMES[0]} height={560} fade="now" />
      <UpdateCard />
      <Title accessibilityRole="header" size={76} style={styles.hello}>Kaç kere{'\n'}öldün?</Title>
      {canEdit ? (
        <>
          <Title size={28}>Hangi oyundasın?</Title>
          <View style={styles.covers}>
            {GAMES.slice(0, SHOWN).map((game) => (
              <GameTheme key={game.id} game={game}>
                <Pressable accessibilityRole="button" accessibilityLabel={game.title} onPress={() => select(tracker.addGame(game.title))} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
                  <Cover game={game} width={cover} height={cover * 1.5} radius={11} />
                </Pressable>
              </GameTheme>
            ))}
          </View>
          <Button label="Başka oyun ekle" size="large" onPress={() => router.push('/add-game')} />
        </>
      ) : (
        <Body tone="muted" size={17}>Yoldaşının listesinde henüz oyun yok.</Body>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  text: { textAlign: 'center' },
  welcome: { flexGrow: 1, justifyContent: 'flex-end', gap: 18, paddingHorizontal: GUTTER },
  hello: { marginTop: 'auto', lineHeight: 72 },
  covers: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
});
