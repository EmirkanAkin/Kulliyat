import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { GUTTER } from '@/lib/theme';
import { Icon } from './icon';
import { Body, Title } from './ui';

/** Süzgecin yanındaki tur düğmesi; basınca turlar açılır, en yenisi üstte. */
export function RunPicker({ value, count, onChange }: { value: number; count: number; onChange: (run: number) => void }) {
  const t = useT();
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Pressable
        accessibilityRole="button" accessibilityLabel={`${t('Tur')}: ${t('{n}. tur', { n: value })}`} aria-expanded={open} onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.button, { backgroundColor: colors.raised, borderColor: colors.edge, opacity: pressed ? 0.75 : 1 }]}
      >
        <Body size={15} weight="bold">{t('{n}. tur', { n: value })}</Body>
        <Icon name="chevron-down" size={15} color={colors.text} />
      </Pressable>
      <Modal visible={open} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={close}>
        <Pressable accessibilityLabel={t('Kapat')} onPress={close} style={styles.shade} />
        <View style={[styles.sheet, { backgroundColor: colors.panel, paddingBottom: insets.bottom + 14 }]}>
          <Title accessibilityRole="header" size={24} style={styles.title}>{t('Tur')}</Title>
          {Array.from({ length: count }, (_, index) => count - index).map((run) => (
            <Pressable
              key={run} accessibilityRole="radio" aria-checked={run === value}
              onPress={() => {
                onChange(run);
                close();
              }}
              style={({ pressed }) => [styles.row, { borderColor: colors.line, opacity: pressed ? 0.7 : 1 }]}
            >
              <Body size={16} weight={run === value ? 'bold' : 'text'}>{t('{n}. tur', { n: run })}</Body>
              {run === value && <Icon name="check" size={18} weight={2.6} color={colors.accent} />}
            </Pressable>
          ))}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12 },
  shade: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)' },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: GUTTER, paddingTop: 18 },
  title: { marginBottom: 8 },
  row: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1 },
});
