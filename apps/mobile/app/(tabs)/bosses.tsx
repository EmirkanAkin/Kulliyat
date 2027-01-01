import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KIND_TITLES, byKind, isRoad, splitBosses, type BossRef, type LibraryBoss, type LibraryGame } from '@kulliyat/core';
import { Backdrop } from '@/components/art';
import { BossRow } from '@/components/boss-row';
import { confirmGame, confirmRun } from '@/components/confirm';
import { GameStrip } from '@/components/game-strip';
import { Gate } from '@/components/gate';
import { ProgressBars } from '@/components/progress';
import { Icon } from '@/components/icon';
import { RunPicker } from '@/components/run-picker';
import { Body, Button, Title } from '@/components/ui';
import { slay } from '@/lib/actions';
import { useList, useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { titleSize } from '@/lib/look';
import { GUTTER, HIT, LIST_END } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

const FILTERS = [['all', 'Hepsi'], ['alive', 'Kalan'], ['slain', 'Kesilen']] as const;
type Filter = (typeof FILTERS)[number][0];
const EMPTY = { all: 'Bu oyunda henüz boss yok.', alive: 'Kesilmeyen boss kalmadı.', slain: 'Bu oyunda henüz boss kesmedin.' };

export default function BossesScreen() {
  return <Gate>{(game) => <Bosses game={game} />}</Gate>;
}

function Bosses({ game }: { game: LibraryGame }) {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useTheme();
  const { boss: selected, met, waiting, canEdit, select } = useList();
  const [filter, setFilter] = useState<Filter>('all');
  const [chosen, setChosen] = useState<{ game: string; number: number } | null>(null);
  // Biten tur yalnız gösterilir.
  const run = game.runs.find(({ number }) => chosen?.game === game.id && chosen.number === number) ?? null;
  const editable = canEdit && !run;
  // Henüz denenmeyen bosslar isteyince açılır; hiç oynanmamış oyunda baştan görünür.
  const [opened, setOpened] = useState<string | null>(null);
  const rest = run || filter === 'slain' ? [] : waiting;
  const shown = opened === game.id || !met.length;
  const open = useCallback((boss: LibraryBoss) => {
    select(boss.game, boss.id);
    router.navigate('/');
  }, [router, select]);

  // Boss kesilince listenin sırası değişir; "Şu an" ekranındaki boss yerinde kalsın.
  const onScreen = selected?.id;
  const toggle = useCallback((boss: BossRef, slain: boolean) => {
    if (onScreen) select(game.id, onScreen);
    if (slain) tracker.restore(boss);
    else slay(boss);
  }, [game.id, onScreen, select]);

  const rows = (run ? splitBosses(run.bosses, null).met : met).filter((boss) => filter === 'all' || boss.slain === (filter === 'slain'));
  const waitingRows = byKind(shown ? rest : []).flatMap(({ kind, bosses }, _, groups) => [...(groups.length > 1 ? [KIND_TITLES[kind]] : []), ...bosses]);

  return (
    <View style={styles.fill}>
      <Backdrop game={game} height={insets.top + 180} fade="list" />
      <GameStrip />
      <FlatList
        data={[...rows, ...waitingRows]}
        keyExtractor={(item) => (typeof item === 'string' ? item : item.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (typeof item === 'string'
          ? <Body accessibilityRole="header" size={13} weight="bold" tone="muted" style={styles.kind}>{t(item)}</Body>
          : <BossRow boss={item} game={game} selected={!run && item.id === selected?.id} canEdit={editable} onToggle={toggle} onOpen={run ? undefined : open} />)}
        ListHeaderComponent={
          <>
            <View style={styles.head}>
              <View style={styles.fill}>
                <Title accessibilityRole="header" size={titleSize(game.title, 210, 32)}>{game.title}</Title>
                <Body size={14} tone="muted">{t('{n} ölüm', { n: (run ?? game).deaths })}</Body>
              </View>
              {editable && <Button label={t('Boss ekle')} icon="plus" onPress={() => router.push('/add-boss')} />}
            </View>
            <View style={styles.bars}><ProgressBars tally={run ?? game} /></View>
            <View style={styles.tools}>
              <View style={[styles.filters, { backgroundColor: colors.raised, borderColor: colors.edge }]}>
                {FILTERS.map(([id, label]) => (
                  <Pressable key={`${id}-${id === filter}`} accessibilityRole="button" aria-selected={id === filter} hitSlop={{ top: HIT, bottom: HIT }} onPress={() => setFilter(id)} style={[styles.filter, { backgroundColor: id === filter ? colors.text : colors.raised }]}>
                    <Body size={15} weight="bold" style={{ color: id === filter ? colors.ground : colors.text }}>{t(label)}</Body>
                  </Pressable>
                ))}
              </View>
              {game.runs.length > 0 && <RunPicker value={run?.number ?? game.runs.length + 1} count={game.runs.length + 1} onChange={(number) => setChosen({ game: game.id, number })} />}
            </View>
            {filter === 'all' && <Road boss={(run ?? game).bosses.find(isRoad)!} selected={!run && isRoad(selected)} onOpen={run ? undefined : open} />}
          </>
        }
        ListEmptyComponent={rest.length ? undefined : <Body tone="muted" style={styles.empty}>{t(run && filter === 'all' ? 'Bu turda kayıt yok.' : EMPTY[filter])}</Body>}
        ListFooterComponent={
          <View style={styles.foot}>
            {rest.length > 0 && !shown && <Button label={t('Sırada bekleyen {n} boss', { n: rest.length })} onPress={() => setOpened(game.id)} />}
            {editable && game.bosses.some((boss) => boss.deaths || boss.slain) && (
              <Button label={t(game.progress === 100 ? 'Ana bosslar bitti, yeni tura başla' : 'Yeni tur başlat')} onPress={() => confirmRun(game)} />
            )}
            {editable && <Button label={t('Oyunu listeden kaldır')} onPress={() => confirmGame(game)} />}
          </View>
        }
      />
    </View>
  );
}

/** Boss dışındaki ölümler: listenin en üstünde tek satır. */
function Road({ boss, selected, onOpen }: { boss: LibraryBoss; selected: boolean; onOpen?: (boss: LibraryBoss) => void }) {
  const t = useT();
  const colors = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${t('Yolda')}, ${t('{n} ölüm', { n: boss.deaths })}`} disabled={!onOpen} onPress={() => onOpen?.(boss)} style={[styles.road, { borderColor: selected ? colors.accent : `${colors.edge}99`, backgroundColor: colors.panel }]}>
      <View style={styles.roadIcon}><Icon name="skull" size={24} color={colors.muted} /></View>
      <View style={styles.fill}>
        <Body size={16} weight="bold" style={styles.tight}>{t('Yolda')}</Body>
        <Body size={14} tone="muted" numberOfLines={1} style={styles.tight}>{t('Boss dışındaki ölümler')}</Body>
      </View>
      <Title size={34} style={{ opacity: boss.deaths ? 1 : 0.35 }}>{boss.deaths}</Title>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { gap: 7, paddingHorizontal: GUTTER, paddingTop: 28, paddingBottom: LIST_END },
  head: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  bars: { marginTop: 14, marginBottom: 16 },
  tools: { flexDirection: 'row', gap: 8, marginBottom: 3 },
  kind: { marginTop: 10 },
  filters: { flex: 1, flexDirection: 'row', borderRadius: 12, borderWidth: 1, padding: 4 },
  filter: { flex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  empty: { paddingVertical: 20 },
  road: { minHeight: 60, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 14, paddingRight: 20, marginTop: 7 },
  roadIcon: { width: 53, alignItems: 'center' },
  tight: { lineHeight: 20 },
  foot: { gap: 8, marginTop: 4 },
});
