import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NOTE_LIMIT, formatDuration, kindNote, readHistory, splitName, type HistoryEvent, type LibraryBoss } from '@kulliyat/core';
import { confirmRemove } from '@/components/confirm';
import { Icon, type IconName } from '@/components/icon';
import { Body, Button, Field, ScreenHeader, Title, useGoBack } from '@/components/ui';
import { useList, useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { GUTTER } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

const ICONS: Record<HistoryEvent['kind'], IconName> = { died: 'skull', slain: 'sword', restored: 'undo' };

/** Bir bossun notu ve geçmişi. */
export default function BossScreen() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const colors = useTheme();
  const back = useGoBack();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { library, canEdit, status } = useList();
  const game = library.find(({ bosses }) => bosses.some((item) => item.id === id));
  const boss = game?.bosses.find((item) => item.id === id);

  if (!boss) {
    return (
      <View style={styles.fill}>
        <ScreenHeader title={t('Geçmiş')} />
        <Body tone="muted" style={styles.content}>{status === 'loading' ? t('Listen açılıyor…') : t('Bu kayıt silinmiş.')}</Body>
      </View>
    );
  }

  const { events, older } = readHistory(boss);
  const earlier = game?.runs.at(-1);
  const before = earlier?.bosses.find((item) => item.id === id)?.deaths;
  const details = [
    boss.slain ? t('Kesildi') : t('Hâlâ yaşıyor'),
    kindNote(boss),
    boss.seconds > 0 && t('{time} savaştın', { time: formatDuration(boss.seconds) }),
    before && t('{run}. turda {n} ölüm', { run: earlier!.number, n: before }),
  ].filter(Boolean).join(', ');
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <ScreenHeader title={splitName(boss.name).title} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <View style={styles.sum}>
          <Title size={48} style={{ color: colors.accent, lineHeight: 46 }}>{boss.deaths}</Title>
          <View style={styles.fill}>
            <Body weight="bold">{t('ölüm', { n: boss.deaths })}</Body>
            <Body tone="muted">{details}</Body>
          </View>
        </View>

        <Note key={boss.id} boss={boss} canEdit={canEdit} />

        <View>
          {events.length === 0 && <Body tone="muted">{t('Henüz bir şey olmadı.')}</Body>}
          {events.map(({ kind, text, when }, index) => (
            <View key={`${when}-${index}`} style={[styles.event, { borderColor: colors.line }]}>
              <Icon name={ICONS[kind]} size={16} color={kind === 'slain' ? colors.accent : colors.muted} />
              <Body size={14} weight="medium" style={styles.fill}>{t(text)}</Body>
              <Body size={13} tone="muted">{when}</Body>
            </View>
          ))}
          {older > 0 && <Body size={14} tone="muted" style={styles.more}>{t('Daha eski {n} kayıt var.', { n: older })}</Body>}
        </View>

        {canEdit && boss.recorded && <Button label={t('Bu kaydı sil')} icon="trash-2" onPress={() => confirmRemove(boss, back)} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Taktik, zayıf nokta, build. Klavye kapanınca ya da sayfadan çıkınca kaydedilir. */
function Note({ boss, canEdit }: { boss: LibraryBoss; canEdit: boolean }) {
  const t = useT();
  const [text, setText] = useState(boss.note);
  const unsaved = useRef<string | null>(null);
  const save = useRef(() => {});
  useEffect(() => {
    save.current = () => {
      if (unsaved.current !== null) tracker.setNote({ id: boss.id, name: boss.name, game: boss.game, gameTitle: boss.gameTitle }, unsaved.current);
      unsaved.current = null;
    };
  });
  useEffect(() => () => save.current(), []);
  if (!canEdit) return boss.note ? <Body>{boss.note}</Body> : null;
  return (
    <Field
      accessibilityLabel={t('Boss notu')} multiline maxLength={NOTE_LIMIT} autoCorrect placeholder={t('Not: taktik, zayıf nokta, build')} value={text} style={styles.note}
      onChangeText={(value) => {
        setText(value);
        unsaved.current = value;
      }}
      onBlur={() => save.current()}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: GUTTER, gap: 18 },
  sum: { flexDirection: 'row', alignItems: 'flex-end', gap: 14 },
  note: { minHeight: 72, paddingVertical: 10, textAlignVertical: 'top' },
  event: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1 },
  more: { paddingTop: 12 },
});
