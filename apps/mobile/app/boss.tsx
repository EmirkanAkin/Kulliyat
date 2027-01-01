import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEATH_LIMIT, NOTE_LIMIT, formatDuration, historyDays, isRoad, kindNote, titleOf, type HistoryDay, type LibraryBoss, type LibraryGame } from '@kulliyat/core';
import { confirmRemove } from '@/components/confirm';
import { Icon } from '@/components/icon';
import { Body, Button, Field, IconButton, ScreenHeader, Title, useGoBack } from '@/components/ui';
import { refOf, useList, useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { GUTTER } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

/** Bir bossun notu ve geçmişi. */
export default function BossScreen() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const colors = useTheme();
  const back = useGoBack();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { library, canEdit, status } = useList();
  const [counting, setCounting] = useState(false);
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

  const road = isRoad(boss);
  const days = historyDays(boss);
  const earlier = game?.runs.at(-1);
  const before = earlier?.bosses.find((item) => item.id === id)?.deaths;
  const details = [
    road ? t('Boss dışındaki ölümler') : boss.slain ? t('Kesildi') : t('Hâlâ yaşıyor'),
    kindNote(boss),
    boss.seconds > 0 && t('{time} savaştın', { time: formatDuration(boss.seconds) }),
    before && t('{run}. turda {n} ölüm', { run: earlier!.number, n: before }),
  ].filter(Boolean).join(', ');
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <ScreenHeader title={titleOf(boss).title} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        {counting ? <Count boss={boss} game={game!} onDone={() => setCounting(false)} /> : (
          <View style={styles.sum}>
            <Title size={48} style={{ color: colors.accent, lineHeight: 46 }}>{boss.deaths}</Title>
            <View style={styles.fill}>
              <Body weight="bold">{t('ölüm', { n: boss.deaths })}</Body>
              <Body tone="muted">{details}</Body>
            </View>
            {canEdit && !boss.slain && <IconButton icon="pencil" label={t('Ölüm sayısını yaz')} onPress={() => setCounting(true)} />}
          </View>
        )}

        {!road && <Note key={boss.id} boss={boss} canEdit={canEdit} />}

        <View>
          {days.length === 0 && <Body tone="muted">{t('Henüz bir şey olmadı.')}</Body>}
          {days.map((day, index) => <Day key={day.at} day={day} first={index === 0} />)}
        </View>

        {canEdit && boss.recorded && !road && <Button label={t('Bu kaydı sil')} icon="trash-2" onPress={() => confirmRemove(boss, back)} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Ölüm sayısını elle yazma. */
function Count({ boss, game, onDone }: { boss: LibraryBoss; game: LibraryGame; onDone: () => void }) {
  const t = useT();
  const colors = useTheme();
  const [value, setValue] = useState(String(boss.deaths));
  return (
    <View style={{ gap: 10 }}>
      <Body tone="muted">{t("Külliyat'tan önceki ölümlerini de buraya yazabilirsin.")}</Body>
      <Field accessibilityLabel={t('Ölüm sayısı')} autoFocus selectTextOnFocus keyboardType="number-pad" maxLength={String(DEATH_LIMIT).length} value={value} onChangeText={(text) => setValue(text.replace(/\D/g, ''))} style={{ height: 76, fontSize: 48, fontFamily: 'BarlowCondensed', textAlign: 'center', color: colors.accent, borderColor: colors.accent, backgroundColor: colors.panel }} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button label={t('Vazgeç')} size="large" onPress={onDone} style={{ flex: 1 }} />
        <Button label={t('Kaydet')} size="large" variant="accent" disabled={!value} onPress={() => { tracker.setDeaths(refOf(boss, game), Number(value)); onDone(); }} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

/** Geçmişin bir günü; en yenisi açık gelir. */
function Day({ day, first }: { day: HistoryDay; first: boolean }) {
  const t = useT();
  const colors = useTheme();
  const [open, setOpen] = useState(first);
  const cell = { backgroundColor: colors.panel };
  return (
    <View style={[styles.day, { borderColor: colors.line }]}>
      <Pressable accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={styles.dayHead}>
        <View style={styles.fill}>
          <Body size={16} weight="bold" style={styles.tight}>{day.title || t('Tarihi bilinmeyen')}</Body>
          {!!day.range && <Body size={14} tone="muted" style={styles.tight}>{day.range}</Body>}
        </View>
        {day.deaths > 0 && <View style={styles.count}><Title size={24} style={{ color: colors.accent }}>{day.deaths}</Title><Body size={16} weight="bold">{t('ölüm', { n: day.deaths })}</Body></View>}
        <View style={open && styles.turned}><Icon name="chevron-down" size={18} color={colors.muted} /></View>
      </Pressable>
      {open && (
        <View style={styles.times}>
          {day.events.map(({ kind, text, time }, place) => (kind === 'died' ? (
            <View key={place} accessible accessibilityLabel={`${t(text)}: ${time}`} style={[styles.time, day.at === 0 && styles.wide, cell]}><Body size={14}>{time}</Body></View>
          ) : (
            <View key={place} style={[styles.turn, cell]}>
              <Body size={14} weight="bold" tone={kind === 'slain' ? 'accent' : 'text'}>{t(text)}</Body>
              <Body size={14} weight="bold" tone={kind === 'slain' ? 'accent' : 'text'}>{time}</Body>
            </View>
          )))}
        </View>
      )}
    </View>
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
  tight: { lineHeight: 21 },
  day: { borderTopWidth: 1 },
  dayHead: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  turned: { transform: [{ rotate: '180deg' }] },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 16 },
  // Satırda dört saat: aralarda üç boşluk kalır.
  time: { flexBasis: '22%', flexGrow: 1, maxWidth: '24%', alignItems: 'center', borderRadius: 8, paddingVertical: 6 },
  wide: { flexBasis: '46%', maxWidth: '49%' },
  turn: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
});
