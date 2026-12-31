import { StyleSheet } from 'react-native';
import { useT } from '@/lib/language';
import { Body, Button, Panel } from './ui';

type Props = { text: string; action: string; onAction: () => void; onLater: () => void };

/** Tek satırlık haber: kurtarma kodu ya da yeni sürüm. Ekranda aynı anda yalnız biri durur. */
export function Strip({ text, action, onAction, onLater }: Props) {
  const t = useT();
  return (
    <Panel style={styles.strip}>
      <Body accessibilityRole="alert" size={15} style={styles.text}>{text}</Body>
      <Button label={t('Sonra')} variant="text" onPress={onLater} style={styles.later} />
      <Button label={action} onPress={onAction} />
    </Panel>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, paddingLeft: 16 },
  text: { flex: 1, lineHeight: 21 },
  later: { paddingHorizontal: 10 },
});
