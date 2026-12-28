import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { needsRecovery } from '@kulliyat/core';
import { useList } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { GUTTER } from '@/lib/theme';
import { tracker } from '@/lib/tracker';
import { Body, Button, Panel } from './ui';
import { UpdateCard } from './update-card';

/** Oyuncunun bilmesi gerekenler: güncelleme, bağlantı, kimin listesinde olduğu ve alınmamış kurtarma kodu. */
export function Notes() {
  const t = useT();
  const router = useRouter();
  const list = useList();
  const { offline, status, connected, role } = list;
  const lines = [
    offline && status === 'ready' && t('İnternet yok. Yazdıkların telefonda duruyor, bağlanınca gönderilecek.'),
    connected && (role === 'observer' ? t('Yoldaşının listesini canlı izliyorsun.') : t('Yoldaşının listesindesin, birlikte sayıyorsunuz.')),
  ].filter((line) => typeof line === 'string');
  return (
    <View style={styles.notes}>
      <UpdateCard />
      {lines.map((line) => (
        <Panel key={line} style={styles.line}>
          <Body accessibilityRole="alert" size={13}>{line}</Body>
        </Panel>
      ))}
      {!offline && needsRecovery(list) && (
        <Panel style={[styles.line, styles.row]}>
          <Body size={13} style={styles.fill}>{t('Listen kaybolmasın, kurtarma kodunu al.')}</Body>
          <Button label={t('Sonra')} variant="text" onPress={tracker.remindLater} style={styles.later} />
          <Button label={t('Kodu al')} onPress={() => router.navigate('/settings')} />
        </Panel>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  notes: { gap: 8, marginHorizontal: GUTTER, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center' },
  fill: { flex: 1 },
  later: { paddingHorizontal: 8 },
  line: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, gap: 4 },
});
