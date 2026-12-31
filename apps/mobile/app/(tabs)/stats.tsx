import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { deathsTitle, formatDuration, hardestBosses, lastSession, sessionTime, splitName, totals, type LibraryBoss, type LibraryGame, type Session } from '@kulliyat/core';
import { Banner, Cover } from '@/components/art';
import { Gate } from '@/components/gate';
import { StoryBar } from '@/components/progress';
import { Body, Panel, Title } from '@/components/ui';
import { GameTheme, useList, useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { GUTTER, LIST_END } from '@/lib/theme';

const TOP = 8;
const GAP = 10;
const minutes = (seconds: number) => (seconds >= 60 ? formatDuration(Math.floor(seconds / 60) * 60) : '');

export default function StatsScreen() {
  return <Gate>{() => <Stats />}</Gate>;
}

/** Son oturum, oyunlar ve en çok uğraştıranlar. Biten turlar da sayılır. */
function Stats() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { library, select } = useList();
  const all = totals(library);
  const session = lastSession(all.records);
  const sessionGame = session && library.find((game) => game.id === session.bosses[0].game);
  const hardest = hardestBosses(library, TOP);
  const time = minutes(all.seconds);
  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}>
      {all.played.length === 0 ? (
        <View style={styles.head}>
          <Title accessibilityRole="header" size={35} style={styles.title}>{t('Daha hiç ölmedin')}</Title>
          <Body tone="muted">{t('İlk ölümünü saydığında rakamların burada çıkar.')}</Body>
        </View>
      ) : (
        <>
          <View style={styles.head}>
            <Title accessibilityRole="header" size={35} style={styles.title}>{deathsTitle(all, t)}</Title>
            <Body tone="muted">
              {t('{n} boss kestin', { n: all.kills })}{all.flawless > 0 && `, ${t('{n} tanesini hiç ölmeden', { n: all.flawless })}`}{time !== '' && `. ${t('{time} savaştın', { time })}`}.
            </Body>
          </View>
          {session && sessionGame && <GameTheme game={sessionGame}><SessionCard session={session} /></GameTheme>}
          <View style={styles.games}>
            {all.played.map((game) => (
              <GameTheme key={game.id} game={game}>
                <GameCard
                  game={game}
                  onPress={() => {
                    select(game.id);
                    router.navigate('/bosses');
                  }}
                />
              </GameTheme>
            ))}
          </View>
          {hardest.length > 0 && (
            <View>
              <Title accessibilityRole="header" size={24} style={styles.section}>{t('Seni en çok uğraştıranlar')}</Title>
              {hardest.map(({ boss, game, run }) => (
                <GameTheme key={`${boss.id}-${run}`} game={game}>
                  <Hard
                    boss={boss} game={game} run={run} most={hardest[0].boss.deaths}
                    onPress={() => {
                      select(boss.game, boss.id);
                      router.navigate('/');
                    }}
                  />
                </GameTheme>
              ))}
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

function SessionCard({ session }: { session: Session }) {
  const t = useT();
  const colors = useTheme();
  const length = minutes((session.end - session.start) / 1000);
  const rest = session.bosses.length - 1;
  return (
    <Panel style={styles.session}>
      <View style={styles.sessionHead}>
        <Title accessibilityRole="header" size={22}>{t('Son oturum')}</Title>
        <Body size={13} tone="muted" style={styles.when}>{sessionTime(session)}</Body>
      </View>
      <View style={styles.sessionSum}>
        <Title size={62} style={[styles.sessionNumber, { color: colors.accent }]}>{session.deaths}</Title>
        <View style={styles.fill}>
          <Body style={styles.tight}>
            <Body weight="bold">{t('ölüm', { n: session.deaths })}</Body>, {splitName(session.bosses[0].name).title}{rest > 0 && ` ${t('ve {n} boss daha', { n: rest })}`}
          </Body>
          {length !== '' && <Body tone="muted" style={styles.tight}>{t('{time} içinde', { time: length })}</Body>}
        </View>
      </View>
    </Panel>
  );
}

function GameCard({ game, onPress }: { game: LibraryGame; onPress: () => void }) {
  const t = useT();
  const colors = useTheme();
  const { width } = useWindowDimensions();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${game.title}, ${t('{n} ölüm', { n: game.allDeaths })}`} onPress={onPress} style={({ pressed }) => [styles.game, { width: Math.floor((width - 2 * GUTTER - GAP) / 2), backgroundColor: colors.panel, opacity: pressed ? 0.8 : 1 }]}>
      <Banner game={game} height={62} />
      <View style={styles.gameBody}>
        <View style={styles.gameName}>
          <Body weight="bold" numberOfLines={1} style={styles.shrink}>{game.title}</Body>
          {game.runs.length > 0 && <Body size={13} tone="muted">{t('{n}. tur', { n: game.runs.length + 1 })}</Body>}
        </View>
        <Title size={38} style={[styles.gameNumber, { color: colors.accent }]}>{game.allDeaths}</Title>
        <StoryBar tally={game} />
      </View>
    </Pressable>
  );
}

function Hard({ boss, game, run, most, onPress }: { boss: LibraryBoss; game: LibraryGame; run: number | null; most: number; onPress: () => void }) {
  const t = useT();
  const colors = useTheme();
  const { title } = splitName(boss.name);
  const lap = run ? t('{n}. tur', { n: run }) : '';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[title, game.title, lap, t('{n} ölüm', { n: boss.deaths })].filter(Boolean).join(', ')} onPress={onPress} style={({ pressed }) => [styles.hard, { opacity: pressed ? 0.7 : 1 }]}>
      <Cover game={game} width={26} height={38} radius={5} />
      <View style={styles.hardName}>
        <Body weight="bold" numberOfLines={1} style={styles.tight}>{title}</Body>
        {lap !== '' && <Body size={13} tone="muted" style={styles.tight}>{lap}</Body>}
      </View>
      <View style={styles.track}><View style={[styles.fillBar, { width: `${(boss.deaths / most) * 100}%`, backgroundColor: colors.accent }]} /></View>
      <Title size={22} style={styles.hardNumber}>{boss.deaths}</Title>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  shrink: { flexShrink: 1 },
  tight: { lineHeight: 20 },
  content: { gap: 14, paddingHorizontal: GUTTER, paddingBottom: LIST_END },
  head: { gap: 8, marginBottom: 4 },
  title: { lineHeight: 36 },
  session: { borderRadius: 16, paddingHorizontal: 18, paddingVertical: 16 },
  sessionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  when: { flexShrink: 1, textAlign: 'right' },
  sessionSum: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sessionNumber: { lineHeight: 60 },
  games: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  game: { borderRadius: 14, overflow: 'hidden' },
  gameBody: { paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12 },
  gameName: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  gameNumber: { lineHeight: 42, marginTop: 2, marginBottom: 6 },
  section: { marginTop: 8, marginBottom: 4 },
  hard: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 },
  hardName: { width: 116 },
  track: { flex: 1 },
  fillBar: { height: 12, borderRadius: 3 },
  hardNumber: { minWidth: 26, textAlign: 'right' },
});
