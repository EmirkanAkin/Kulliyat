import { useCallback, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KIND_TITLES, byKind, progressText, splitBosses, type LibraryBoss, type LibraryGame } from '@kulliyat/core';
import { Backdrop } from '@/components/art';
import { BossRow } from '@/components/boss-row';
import { confirmGame, confirmRun } from '@/components/confirm';
import { GameStrip } from '@/components/game-strip';
import { Gate } from '@/components/gate';
import { Body, Button, Title } from '@/components/ui';
import { useList, useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { titleSize } from '@/lib/look';
import { GUTTER, HIT, LIST_END } from '@/lib/theme';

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
          : <BossRow boss={item} game={game} selected={!run && item.id === selected?.id} canEdit={editable} onOpen={run ? undefined : open} />)}
        ListHeaderComponent={
          <>
            <View style={styles.head}>
              <Title accessibilityRole="header" size={titleSize(game.title, 230, 28)} style={styles.fill}>{game.title}</Title>
              {editable && <Button label={t('Boss ekle')} icon="plus" onPress={() => router.push('/add-boss')} />}
            </View>
            <Body size={13} tone="muted" style={styles.sum}>{t('{n} ölüm', { n: (run ?? game).deaths })}, {progressText(run ?? game)}</Body>
            {game.runs.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={t('Tur')} style={styles.runs} contentContainerStyle={styles.chips}>
                {[game.runs.length + 1, ...game.runs.map(({ number }) => number).reverse()].map((number) => {
                  const active = number === (run?.number ?? game.runs.length + 1);
                  return (
                    <Pressable
                      key={number} accessibilityRole="button" aria-selected={active} hitSlop={{ top: HIT, bottom: HIT }} onPress={() => setChosen({ game: game.id, number })}
                      style={[styles.chip, { borderColor: active ? colors.accent : colors.edge, backgroundColor: colors.raised }]}
                    >
                      <Body size={13} weight="medium">{t('{n}. tur', { n: number })}</Body>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
            <View style={[styles.filters, { backgroundColor: colors.raised, borderColor: colors.edge }]}>
              {FILTERS.map(([id, label]) => (
                <Pressable key={`${id}-${id === filter}`} accessibilityRole="button" aria-selected={id === filter} hitSlop={{ top: HIT + 2, bottom: HIT + 2 }} onPress={() => setFilter(id)} style={[styles.filter, { backgroundColor: id === filter ? colors.text : colors.raised }]}>
                  <Body size={13} weight="medium" style={{ color: id === filter ? colors.ground : colors.text }}>{t(label)}</Body>
                </Pressable>
              ))}
            </View>
          </>
        }
        ListEmptyComponent={rest.length ? undefined : <Body tone="muted" style={styles.empty}>{t(run && filter === 'all' ? 'Bu turda kayıt yok.' : EMPTY[filter])}</Body>}
        ListFooterComponent={
          <View style={styles.foot}>
            {rest.length > 0 && !shown && <Button label={t('Sırada bekleyen {n} boss', { n: rest.length })} onPress={() => setOpened(game.id)} />}
            {editable && game.bosses.some((boss) => boss.deaths || boss.slain) && (
              <Button label={t(game.progress === 100 ? 'Ana bosslar bitti, yeni tura başla' : 'Yeni tur başlat')} variant={game.progress === 100 ? 'line' : 'text'} onPress={() => confirmRun(game)} />
            )}
            {editable && <Button label={t('Oyunu listeden kaldır')} variant="text" onPress={() => confirmGame(game)} />}
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { gap: 6, paddingHorizontal: GUTTER, paddingTop: 28, paddingBottom: LIST_END },
  head: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  sum: { marginBottom: 10 },
  runs: { marginHorizontal: -GUTTER, marginBottom: 10 },
  chips: { gap: 6, paddingHorizontal: GUTTER },
  chip: { minHeight: 32, justifyContent: 'center', borderWidth: 1, borderRadius: 10, paddingHorizontal: 14 },
  kind: { marginTop: 10 },
  filters: { flexDirection: 'row', borderRadius: 10, borderWidth: 1, padding: 2, marginBottom: 4 },
  filter: { flex: 1, minHeight: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  empty: { paddingVertical: 20 },
  foot: { gap: 4, marginTop: 4 },
});
