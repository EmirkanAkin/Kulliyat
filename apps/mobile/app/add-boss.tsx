import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KIND_TITLES, bossId, byKind, fold, gameInfo, isKnownGame, isRoad, roadId, searchBosses, titleOf } from '@kulliyat/core';
import { Icon } from '@/components/icon';
import { Body, Field, ScreenHeader } from '@/components/ui';
import { messageOf } from '@/lib/actions';
import { useList, useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { GUTTER } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

const SHOWN = 20;
type Row = { name: string; game: string };

/** Oyunun henüz denenmemiş bosslarını sıralar ve boss arar; başka oyunun bossu seçilirse o oyuna geçer, bulunmayan ad seçili oyuna eklenir. */
export default function AddBossScreen() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useTheme();
  const { library, game, waiting, select } = useList();
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const typed = query.trim();
  const searching = typed.length >= 2;

  const own = !game || !searching ? [] : game.bosses.filter((boss) => !isRoad(boss) && fold(boss.name).includes(fold(typed)));
  const known = searching ? searchBosses(typed, { prefer: game ? [game.id] : [], limit: SHOWN }) : [];
  const rows: Row[] = [...new Map([...known, ...own].map(({ name, game: id }) => [bossId(id, name), { name, game: id }])).values()];
  const canCreate = game && searching && bossId(game.id, typed) !== roadId(game.id) && !rows.some((row) => row.game === game.id && fold(row.name) === fold(typed));
  const groups = searching ? [] : byKind(waiting);
  const items: (Row | string)[] = searching ? rows : groups.flatMap(({ kind, bosses }) => [...(groups.length > 1 ? [KIND_TITLES[kind]] : []), ...bosses]);

  const choose = ({ name, game: id }: Row) => {
    try {
      const have = library.find((item) => item.id === id)?.bosses.find((boss) => boss.id === bossId(id, name));
      const boss = have ?? tracker.addBoss(name, isKnownGame(id) ? id : game?.title, { exact: true });
      select(boss.game, boss.id);
      router.dismissTo('/');
    } catch (problem) {
      setError(messageOf(problem));
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <ScreenHeader title={t('Boss ekle')} />
      <View style={styles.search}>
        <View>
          <Field
            // Sıralanacak boss varsa klavye listeyi örtmesin.
            autoFocus={!waiting.length}
            accessibilityLabel={t('Boss adı')}
            maxLength={120}
            value={query}
            onChangeText={(value) => {
              setQuery(value);
              setError('');
            }}
            onSubmitEditing={() => (rows.length ? choose(rows[0]) : canCreate && choose({ name: typed, game: game.id }))}
            returnKeyType="done"
            placeholder={t('Ara ya da yeni boss adı yaz')}
            style={styles.field}
          />
          <View pointerEvents="none" style={styles.glass}><Icon name="search" size={18} color={colors.muted} /></View>
        </View>
        {error !== '' && <Body accessibilityRole="alert" tone="accent">{error}</Body>}
      </View>
      <FlatList
        data={items}
        keyExtractor={(item) => (typeof item === 'string' ? item : bossId(item.game, item.name))}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        renderItem={({ item }) => {
          if (typeof item === 'string') return <Body accessibilityRole="header" size={16} weight="bold" tone="accent" style={styles.kind}>{t(item)}</Body>;
          const { title, epithet } = titleOf(item);
          return <Choice title={title} note={item.game === game?.id ? epithet : gameInfo(item.game).title} plus={!searching} onPress={() => choose(item)} />;
        }}
        ListEmptyComponent={searching ? undefined : <Body tone="muted" style={styles.hint}>{t('Adın birkaç harfi yeter, yanlış yazsan da bulunur.')}</Body>}
        ListFooterComponent={canCreate ? <Choice title={t('“{name}” adıyla ekle', { name: typed })} note={game.title} plus strong onPress={() => choose({ name: typed, game: game.id })} /> : undefined}
      />
    </KeyboardAvoidingView>
  );
}

function Choice({ title, note, plus, strong, onPress }: { title: string; note: string; plus?: boolean; strong?: boolean; onPress: () => void }) {
  const colors = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, { borderColor: colors.line, backgroundColor: pressed ? colors.panel : 'transparent' }]}>
      <View style={styles.fill}>
        <Body size={16} weight="bold">{title}</Body>
        {!!note && <Body size={13} tone="muted">{note}</Body>}
      </View>
      <Icon name={plus ? 'plus' : 'chevron-right'} size={17} color={strong ? colors.accent : colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  search: { paddingHorizontal: GUTTER, gap: 8 },
  field: { minHeight: 46, borderRadius: 12, paddingLeft: 42 },
  glass: { position: 'absolute', left: 14, top: 0, bottom: 0, justifyContent: 'center' },
  list: { paddingHorizontal: GUTTER, paddingTop: 4 },
  hint: { paddingTop: 10 },
  kind: { marginTop: 14, marginBottom: 4 },
  row: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, paddingVertical: 5 },
});
