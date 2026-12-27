import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { LibraryBoss, LibraryGame } from '@kulliyat/core';
import { Backdrop } from '@/components/art';
import { BossRow } from '@/components/boss-row';
import { confirmGame } from '@/components/confirm';
import { GameStrip } from '@/components/game-strip';
import { Gate } from '@/components/gate';
import { Body, Button, Title } from '@/components/ui';
import { useList, useTheme } from '@/lib/hooks';
import { titleSize } from '@/lib/look';
import { GUTTER, HIT, LIST_END } from '@/lib/theme';

const FILTERS = [['all', 'Hepsi'], ['alive', 'Kalan'], ['slain', 'Kesilen']] as const;
type Filter = (typeof FILTERS)[number][0];
const EMPTY = { all: 'Bu oyunda henüz boss yok.', alive: 'Kesilmeyen boss kalmadı.', slain: 'Bu oyunda henüz boss kesmedin.' };

export default function BossesScreen() {
  return <Gate>{(game) => <Bosses game={game} />}</Gate>;
}

function Bosses({ game }: { game: LibraryGame }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useTheme();
  const { boss: selected, met, waiting, canEdit, select } = useList();
  const [filter, setFilter] = useState<Filter>('all');
  // Henüz denenmeyen bosslar isteyince açılır; hiç oynanmamış oyunda baştan görünür.
  const [opened, setOpened] = useState<string | null>(null);
  const rest = filter === 'slain' ? [] : waiting;
  const shown = opened === game.id || !met.length;
  const open = useCallback((boss: LibraryBoss) => {
    select(boss.game, boss.id);
    router.navigate('/');
  }, [router, select]);

  return (
    <View style={styles.fill}>
      <Backdrop game={game} height={insets.top + 180} fade="list" />
      <GameStrip />
      <FlatList
        data={[...met.filter((boss) => filter === 'all' || boss.slain === (filter === 'slain')), ...(shown ? rest : [])]}
        keyExtractor={(boss) => boss.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <BossRow boss={item} game={game} selected={item.id === selected?.id} canEdit={canEdit} onOpen={open} />}
        ListHeaderComponent={
          <>
            <View style={styles.head}>
              <Title accessibilityRole="header" size={titleSize(game.title, 230, 28)} style={styles.fill}>{game.title}</Title>
              {canEdit && <Button label="Boss ekle" icon="plus" onPress={() => router.push('/add-boss')} />}
            </View>
            <Body size={13} tone="muted" style={styles.sum}>{game.slain} / {game.bosses.length} kesildi, {game.deaths} ölüm</Body>
            <View style={[styles.filters, { backgroundColor: colors.raised, borderColor: colors.edge }]}>
              {FILTERS.map(([id, label]) => (
                <Pressable key={id} accessibilityRole="button" aria-selected={id === filter} hitSlop={{ top: HIT + 2, bottom: HIT + 2 }} onPress={() => setFilter(id)} style={[styles.filter, id === filter && { backgroundColor: colors.text }]}>
                  <Body size={13} weight="medium" style={{ color: id === filter ? colors.ground : colors.text }}>{label}</Body>
                </Pressable>
              ))}
            </View>
          </>
        }
        ListEmptyComponent={rest.length ? undefined : <Body tone="muted" style={styles.empty}>{EMPTY[filter]}</Body>}
        ListFooterComponent={
          <View style={styles.foot}>
            {rest.length > 0 && !shown && <Button label={`Sırada bekleyen ${rest.length} boss`} onPress={() => setOpened(game.id)} />}
            {canEdit && <Button label="Oyunu listeden kaldır" variant="text" onPress={() => confirmGame(game)} />}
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
  filters: { flexDirection: 'row', borderRadius: 10, borderWidth: 1, padding: 2, marginBottom: 4 },
  filter: { flex: 1, minHeight: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  empty: { paddingVertical: 20 },
  foot: { gap: 4, marginTop: 4 },
});
