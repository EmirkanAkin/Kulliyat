import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bossId, fold, gameInfo, isKnownGame, searchBosses, splitName } from '@kulliyat/core';
import { Icon } from '@/components/icon';
import { Body, Field, ScreenHeader } from '@/components/ui';
import { messageOf } from '@/lib/actions';
import { useList, useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { GUTTER } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

const SHOWN = 20;
type Row = { name: string; game: string };

/** Boss arar; başka oyunun bossu seçilirse o oyuna geçer, bulunmayan ad seçili oyuna eklenir. */
export default function AddBossScreen() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { library, game, select } = useList();
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const typed = query.trim();

  const own = !game || typed.length < 2 ? [] : game.bosses.filter((boss) => fold(boss.name).includes(fold(typed)));
  const known = typed.length < 2 ? [] : searchBosses(typed, { prefer: game ? [game.id] : [], limit: SHOWN });
  const rows: Row[] = [...new Map([...known, ...own].map(({ name, game: id }) => [bossId(id, name), { name, game: id }])).values()];
  const canCreate = game && typed.length >= 2 && !rows.some((row) => row.game === game.id && fold(row.name) === fold(typed));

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
        <Field
          autoFocus
          accessibilityLabel={t('Boss adı')}
          maxLength={120}
          value={query}
          onChangeText={(value) => {
            setQuery(value);
            setError('');
          }}
          onSubmitEditing={() => (rows.length ? choose(rows[0]) : canCreate && choose({ name: typed, game: game.id }))}
          returnKeyType="done"
          placeholder={t('Bossun adını yaz')}
        />
        {error !== '' && <Body accessibilityRole="alert" tone="accent">{error}</Body>}
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}>
        {typed.length < 2 && <Body tone="muted">{t('Adın birkaç harfi yeter, yanlış yazsan da bulunur.')}</Body>}
        {rows.map((row) => {
          const { title, epithet } = splitName(row.name);
          const place = row.game === game?.id ? epithet : gameInfo(row.game).title;
          return <Choice key={bossId(row.game, row.name)} title={title} note={place} onPress={() => choose(row)} />;
        })}
        {canCreate && <Choice title={t('“{name}” adıyla ekle', { name: typed })} note={game.title} plus onPress={() => choose({ name: typed, game: game.id })} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Choice({ title, note, plus, onPress }: { title: string; note: string; plus?: boolean; onPress: () => void }) {
  const colors = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, { borderColor: colors.line, backgroundColor: pressed ? colors.panel : 'transparent' }]}>
      <View style={styles.fill}>
        <Body weight="bold">{title}</Body>
        {!!note && <Body size={13} tone="muted">{note}</Body>}
      </View>
      <Icon name={plus ? 'plus' : 'chevron-right'} size={16} color={plus ? colors.accent : colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  search: { paddingHorizontal: GUTTER, gap: 8 },
  list: { paddingHorizontal: GUTTER, paddingTop: 14 },
  row: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, paddingVertical: 5 },
});
