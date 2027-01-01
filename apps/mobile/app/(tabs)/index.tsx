import { useEffect, useRef } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { formatDate, formatDuration, isRoad, titleOf, type LibraryBoss, type LibraryGame } from '@kulliyat/core';
import { Backdrop } from '@/components/art';
import { confirmRun } from '@/components/confirm';
import { GameStrip } from '@/components/game-strip';
import { Gate } from '@/components/gate';
import { Icon } from '@/components/icon';
import { Notes } from '@/components/notes';
import { StayAwake } from '@/components/stay-awake';
import { Body, Button, IconButton, Title } from '@/components/ui';
import { die, slay } from '@/lib/actions';
import { refOf, useList, useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { titleSize } from '@/lib/look';
import { GUTTER, LIST_END } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

const TALL = 780;

export default function NowScreen() {
  return <Gate>{(game) => <Now game={game} />}</Gate>;
}

function Now({ game }: { game: LibraryGame }) {
  const t = useT();
  const router = useRouter();
  const { height } = useWindowDimensions();
  const { boss, next, met, waiting, canEdit, select } = useList();
  const others = [...met, ...waiting].filter((item) => !item.slain && item.id !== boss?.id).slice(0, height < TALL ? 2 : 3);
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <StayAwake activity={`${boss?.id}-${game.allDeaths}-${game.allSlain}`} />
      <Backdrop game={game} height={Math.round(Math.min(620, height * 0.66))} fade="now" />
      <GameStrip />
      <Notes />
      <View style={styles.main}>
        {boss ? <Fight key={boss.id} boss={boss} game={game} next={next} canEdit={canEdit} /> : (
          <>
            <Title accessibilityRole="header" size={36}>{game.title}</Title>
            <Body tone="muted" style={styles.empty}>{t('Bu oyunda henüz boss yok.')}</Body>
            {canEdit && <Button label={t('İlk bossu ekle')} variant="accent" size="large" onPress={() => router.push('/add-boss')} />}
          </>
        )}
        {others.length > 0 && (
          <View style={styles.others}>
            <Body size={13} weight="bold" tone="muted">{t('Hâlâ yaşıyor')}</Body>
            {others.map((item) => <Waiting key={item.id} boss={item} onPress={() => select(game.id, item.id)} />)}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

/** Şu an savaşılan boss: ad, ölüm sayısı ve büyük düğmeler. */
function Fight({ boss, game, next, canEdit }: { boss: LibraryBoss; game: LibraryGame; next: LibraryBoss | null; canEdit: boolean }) {
  const t = useT();
  const router = useRouter();
  const colors = useTheme();
  const { width } = useWindowDimensions();
  const { select } = useList();
  const scale = useRef(new Animated.Value(1)).current;
  const seen = useRef(boss.deaths);
  const target = refOf(boss, game);
  const road = isRoad(boss);
  const { title, epithet } = road ? { title: t('Yolda'), epithet: t('Boss dışındaki ölümler') } : titleOf(boss);
  const openBoss = () => router.push({ pathname: '/boss', params: { id: boss.id } });
  const digits = String(boss.deaths).length;
  const time = boss.seconds >= 60 ? t(boss.slain ? '{time} sürdü' : '{time} savaştın', { time: formatDuration(Math.floor(boss.seconds / 60) * 60) }) : '';
  const result = [time, boss.slainAt && formatDate(boss.slainAt)].filter(Boolean).join(', ');
  /** Boss kesilince listenin sırası değişir; ekrandaki boss yerinde kalsın. */
  const keep = () => select(game.id, boss.id);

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
          <Title accessibilityRole="header" size={titleSize(title, width - 2 * GUTTER - 24 - digits * (boss.slain ? 38 : 28), 36)}>{title}</Title>
          {boss.slain ? (
            <>
              {epithet !== '' && <Body size={14} tone="muted">{epithet}</Body>}
              <View accessibilityLiveRegion="polite" style={styles.killed}>
                <View style={[styles.tick, { backgroundColor: colors.accent }]}><Icon name="check" size={14} weight={3} color={colors.onAccent} /></View>
                <Title size={26} style={{ color: colors.accent }}>{t('Kesildi')}</Title>
              </View>
              {result !== '' && <Body size={14} tone="muted">{result}</Body>}
            </>
          ) : <Body size={14} tone="muted">{epithet || time || game.title}</Body>}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('{n} ölüm. Geçmişi aç', { n: boss.deaths })} onPress={openBoss} style={styles.deaths}>
          <Animated.View style={{ transform: [{ scale }] }}>
            <Title size={boss.slain ? 84 : 60} style={[boss.slain ? styles.result : styles.number, { color: colors.accent }]}>{boss.deaths}</Title>
          </Animated.View>
          <View style={styles.label}>
            <Body size={13} tone="muted">{t('ölüm', { n: boss.deaths })}</Body>
            <Icon name="chevron-right" size={13} color={colors.muted} />
          </View>
        </Pressable>
      </View>
      {!canEdit ? null : boss.slain ? (
        <>
          {next
            ? <Button label={t('Sıradaki: {name}', { name: titleOf(next).title })} variant="accent" size="large" onPress={() => select(game.id, next.id)} style={styles.big} />
            : (
              <>
                <Body style={styles.big}>{t('Bu oyunda kesilmeyen boss kalmadı.')}</Body>
                <Button label={t('Yeni tur başlat')} variant="accent" size="large" onPress={() => confirmRun(game)} style={styles.under} />
              </>
            )}
          <Button
            label={t('Kesilmedi yap')} icon="undo"
            onPress={() => {
              keep();
              tracker.restore(target);
            }}
            style={styles.under}
          />
        </>
      ) : (
        <View style={[styles.actions, styles.big]}>
          <Button label={t('Öldüm')} variant="accent" size="large" onPress={() => die(target)} style={styles.died} />
          {!road && <Button
            label={t('Kestim')}
            variant="light"
            size="large"
            style={styles.slain}
            onPress={() => {
              keep();
              slay(target);
            }}
          />}
          <IconButton icon="undo" label={t('Son ölümü geri al')} large disabled={!boss.deaths} onPress={() => tracker.undoDeath(target)} />
        </View>
      )}
      {boss.note !== '' && (
        <Pressable accessibilityRole="button" accessibilityHint={t('Boss notu')} onPress={openBoss} style={styles.note}>
          <Body size={16} numberOfLines={4}>{boss.note}</Body>
        </Pressable>
      )}
    </>
  );
}

function Waiting({ boss, onPress }: { boss: LibraryBoss; onPress: () => void }) {
  const t = useT();
  const colors = useTheme();
  const { title } = titleOf(boss);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${t('{n} ölüm', { n: boss.deaths })}`} onPress={onPress} style={({ pressed }) => [styles.waiting, { borderColor: colors.line, opacity: pressed ? 0.7 : 1 }]}>
      <Body numberOfLines={1} style={styles.name}>{title}</Body>
      <Title size={18}>{boss.deaths}</Title>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, paddingBottom: LIST_END },
  main: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: GUTTER, paddingTop: 120 },
  empty: { marginTop: 2, marginBottom: 24 },
  names: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 },
  name: { flex: 1, minWidth: 0 },
  deaths: { alignItems: 'flex-end', minWidth: 48 },
  number: { lineHeight: 56 },
  result: { lineHeight: 78 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 2, marginRight: -3 },
  big: { marginTop: 16 },
  under: { marginTop: 8 },
  killed: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  tick: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  note: { marginTop: 14 },
  actions: { flexDirection: 'row', gap: 8 },
  died: { flex: 3 },
  slain: { flex: 2 },
  others: { marginTop: 20 },
  waiting: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, marginTop: 4 },
});
