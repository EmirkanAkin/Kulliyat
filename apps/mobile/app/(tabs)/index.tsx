import { useEffect, useRef } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatDuration, splitName, type LibraryBoss, type LibraryGame } from '@kulliyat/core';
import { Backdrop } from '@/components/art';
import { GameStrip } from '@/components/game-strip';
import { Gate } from '@/components/gate';
import { Icon } from '@/components/icon';
import { Notes } from '@/components/notes';
import { Body, Button, Title } from '@/components/ui';
import { die, slay } from '@/lib/actions';
import { refOf, useList, useTheme } from '@/lib/hooks';
import { titleSize } from '@/lib/look';
import { BAR_SPACE, GUTTER } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

const TALL = 780;

export default function NowScreen() {
  return <Gate>{(game) => <Now game={game} />}</Gate>;
}

function Now({ game }: { game: LibraryGame }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { boss, met, waiting, canEdit, select } = useList();
  const others = [...met, ...waiting].filter((item) => !item.slain && item.id !== boss?.id).slice(0, height < TALL ? 1 : 2);
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + BAR_SPACE }}>
      <Backdrop game={game} height={Math.round(Math.min(620, height * 0.66))} fade="now" />
      <GameStrip />
      <Notes />
      <View style={styles.main}>
        {boss ? <Fight key={boss.id} boss={boss} game={game} next={others[0]} canEdit={canEdit} /> : (
          <>
            <Title accessibilityRole="header" size={56}>{game.title}</Title>
            <Body tone="muted" size={17} style={styles.empty}>Bu oyunda henüz boss yok.</Body>
            {canEdit && <Button label="İlk bossu ekle" variant="accent" size="huge" onPress={() => router.push('/add-boss')} />}
          </>
        )}
        {others.length > 0 && (
          <View style={styles.others}>
            <Body weight="bold">Hâlâ yaşıyor</Body>
            {others.map((item) => <Waiting key={item.id} boss={item} onPress={() => select(game.id, item.id)} />)}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

/** Şu an savaşılan boss: ad, ölüm sayısı ve büyük düğmeler. */
function Fight({ boss, game, next, canEdit }: { boss: LibraryBoss; game: LibraryGame; next?: LibraryBoss; canEdit: boolean }) {
  const router = useRouter();
  const colors = useTheme();
  const { width } = useWindowDimensions();
  const { select } = useList();
  const scale = useRef(new Animated.Value(1)).current;
  const seen = useRef(boss.deaths);
  const target = refOf(boss, game);
  const { title, epithet } = splitName(boss.name);
  const digits = String(boss.deaths).length;
  const time = boss.seconds >= 60 ? `${formatDuration(Math.floor(boss.seconds / 60) * 60)} ${boss.slain ? 'sürdü' : 'savaştın'}` : '';

  // Sayı başka bir cihazdan artsa da zıplar.
  useEffect(() => {
    if (boss.deaths > seen.current) {
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.18, duration: 80, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, friction: 4, tension: 200, useNativeDriver: true }),
      ]).start();
    }
    seen.current = boss.deaths;
  }, [boss.deaths, scale]);

  return (
    <>
      <View style={styles.names}>
        <View style={styles.name}>
          <Title accessibilityRole="header" size={titleSize(title, width - 2 * GUTTER - 24 - digits * 42, 56)}>{title}</Title>
          <Title size={19} style={styles.epithet}>{epithet || time || game.title}</Title>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`${boss.deaths} ölüm. Geçmişi aç`} onPress={() => router.push({ pathname: '/boss', params: { id: boss.id } })} style={styles.deaths}>
          <Animated.View style={{ transform: [{ scale }] }}>
            <Title size={96} style={[styles.number, { color: colors.accent }]}>{boss.deaths}</Title>
          </Animated.View>
          <View style={styles.label}>
            <Body weight="bold">ölüm</Body>
            <Icon name="chevron-right" size={16} color={colors.text} />
          </View>
        </Pressable>
      </View>
      {!canEdit ? boss.slain && <Body weight="bold" size={17} style={styles.killed}>Kesildi</Body> : boss.slain ? (
        <>
          {next
            ? <Button label={`Sıradaki: ${splitName(next.name).title}`} variant="accent" size="huge" onPress={() => select(game.id, next.id)} style={styles.big} />
            : <Body size={17} style={styles.killed}>Bu oyunda kesilmeyen boss kalmadı.</Body>}
          <Button label="Kesilmedi yap" icon="undo" size="large" onPress={() => tracker.restore(target)} style={styles.under} />
        </>
      ) : (
        <>
          <Button label="Öldüm" variant="accent" size="huge" onPress={() => die(target)} style={styles.big} />
          <View style={[styles.pair, styles.under]}>
            <Button
              label="Kestim"
              variant="light"
              size="large"
              style={styles.half}
              onPress={() => {
                select(game.id, boss.id);
                slay(target);
              }}
            />
            <Button label="Geri al" icon="undo" size="large" disabled={!boss.deaths} onPress={() => tracker.undoDeath(target)} style={styles.half} />
          </View>
        </>
      )}
    </>
  );
}

function Waiting({ boss, onPress }: { boss: LibraryBoss; onPress: () => void }) {
  const colors = useTheme();
  const { title } = splitName(boss.name);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${boss.deaths} ölüm`} onPress={onPress} style={({ pressed }) => [styles.waiting, { borderColor: colors.line, opacity: pressed ? 0.7 : 1 }]}>
      <Body size={16} numberOfLines={1} style={styles.name}>{title}</Body>
      <Title size={24}>{boss.deaths}</Title>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  main: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: GUTTER, paddingTop: 120 },
  empty: { marginTop: 2, marginBottom: 24 },
  names: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 },
  name: { flex: 1, minWidth: 0 },
  epithet: { marginTop: -4, lineHeight: 24 },
  deaths: { alignItems: 'flex-end', minWidth: 60 },
  number: { lineHeight: 84 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 2, marginRight: -5 },
  big: { marginTop: 22 },
  under: { marginTop: 12 },
  killed: { marginTop: 22 },
  pair: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  others: { marginTop: 22 },
  waiting: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, marginTop: 4 },
});
