import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, ImageBackground, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gameInfo, isActive, summary, type Boss } from '@kulliyat/core';
import { BossCard } from '@/components/boss-card';
import { confirmRemove } from '@/components/confirm';
import { Icon } from '@/components/icon';
import { Body, Button, IconButton, Title } from '@/components/ui';
import { UpdateCard } from '@/components/update-card';
import { useTheme, useTracker } from '@/lib/hooks';
import { TOUCH } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

const ALL = 'hepsi';
const ROLE_TEXT = { owner: '', editor: 'Yoldaşının dünyasındasın', observer: 'Gözlemci olarak izliyorsun' };

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, kindled, toggle } = useTheme();
  const { bosses, tracked, status, error, role, canEdit, connected, offline } = useTracker();
  const [tab, setTab] = useState(ALL);

  const { list, games, stats } = useMemo(() => {
    const shown = [...bosses.filter((boss) => isActive(boss, tracked)), ...bosses.filter((boss) => boss.slain)];
    return {
      list: shown,
      games: [...new Map(shown.map((boss) => [boss.game, gameInfo(boss.game, boss.gameTitle)])).values()],
      stats: summary(shown),
    };
  }, [bosses, tracked]);
  // Son kaydı silinen oyunun sekmesi kaybolunca bütün liste görünür.
  const selected = games.some((game) => game.id === tab) ? tab : ALL;
  const visible = selected === ALL ? list : list.filter((boss) => boss.game === selected);

  const open = useCallback((id: string) => router.push({ pathname: '/boss', params: { id } }), [router]);
  const remove = useCallback((boss: Boss) => confirmRemove(boss), []);
  const add = () => router.push('/add-boss');

  return (
    <ImageBackground source={require('@/assets/images/arkaplan.webp')} style={styles.fill} imageStyle={{ opacity: kindled ? 0.22 : 0.14 }}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Title size={25} style={styles.brand}>KÜLLİYAT</Title>
        <IconButton icon="flame" label="Ateşi harlat (yüksek kontrast)" active={kindled} onPress={toggle} />
        <IconButton icon="users" label="Ruh çağır" active={connected} onPress={() => router.push('/pairing')} />
      </View>

      <UpdateCard />
      {offline && status === 'ready' && (
        <Body accessibilityRole="alert" size={13} tone="muted" style={styles.offline}>İnternet yok. Yazdıkların telefonda duruyor, bağlanınca gönderilecek.</Body>
      )}
      {connected && (
        <View style={[styles.world, { backgroundColor: colors.raised, borderColor: colors.gold }]}>
          <Icon name={role === 'observer' ? 'eye' : 'shield'} color={colors.gold} />
          <Body tone="gold">{ROLE_TEXT[role]}</Body>
        </View>
      )}

      <View style={[styles.stats, { borderColor: colors.border, backgroundColor: colors.panel }]}>
        {([['Kesilen', stats.slain, 'slain'], ['Toplam', stats.total, 'gold'], ['Ölüm', stats.deaths, 'death']] as const).map(([label, value, tone]) => (
          <View key={label} style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
            <Title size={24} style={{ color: colors[tone] }}>{value}</Title>
            <Body size={12} tone="muted">{label}</Body>
          </View>
        ))}
      </View>

      {games.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs} contentContainerStyle={styles.tabsContent}>
          {[{ id: ALL, title: 'Hepsi' }, ...games].map((game) => {
            const active = game.id === selected;
            return (
              <Pressable key={game.id} accessibilityRole="tab" aria-selected={active} onPress={() => setTab(game.id)} style={[styles.tab, { borderColor: active ? colors.gold : 'transparent' }]}>
                <Body tone={active ? 'gold' : 'muted'} bold={active}>{game.title}</Body>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <FlatList
        data={visible}
        keyExtractor={(boss) => boss.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 110 }]}
        renderItem={({ item }) => <BossCard boss={item} canEdit={canEdit} onOpen={open} onRemove={remove} />}
        ListEmptyComponent={
          status === 'loading' ? (
            <View style={styles.empty}>
              <ActivityIndicator color={colors.gold} />
              <Body tone="muted">Kayıtlar açılıyor…</Body>
            </View>
          ) : status === 'error' ? (
            <View style={styles.empty}>
              <Body tone="death" style={styles.center}>{error}</Body>
              <Button label="Şimdi dene" icon="rotate-ccw" onPress={tracker.start} />
            </View>
          ) : (
            <View style={styles.empty}>
              <Icon name="swords" size={40} color={colors.muted} />
              <Title style={styles.center}>Mühürlenmiş düşman yok</Title>
              {canEdit ? <Button label="İlkini mühürle" icon="plus" variant="primary" onPress={add} /> : <Body tone="muted">Yoldaşın ekledikçe burada görünecek.</Body>}
            </View>
          )
        }
      />

      {canEdit && list.length > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Boss ekle"
          onPress={add}
          style={({ pressed }) => [styles.add, { bottom: insets.bottom + 24, backgroundColor: colors.gold, opacity: pressed ? 0.8 : 1 }]}
        >
          <Icon name="plus" size={26} color={colors.onGold} />
        </Pressable>
      )}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { textAlign: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 12 },
  brand: { flex: 1, letterSpacing: 3 },
  offline: { marginHorizontal: 16, marginBottom: 12 },
  world: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginBottom: 12, borderWidth: 1, borderRadius: 6, paddingHorizontal: 14, paddingVertical: 8 },
  stats: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  tabs: { flexGrow: 0 },
  tabsContent: { paddingHorizontal: 8 },
  tab: { minHeight: TOUCH, justifyContent: 'center', paddingHorizontal: 12, borderBottomWidth: 2 },
  list: { padding: 16, gap: 12 },
  empty: { alignItems: 'center', gap: 16, paddingTop: 72 },
  add: { position: 'absolute', right: 20, width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', elevation: 6 },
});
