import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { needsRecovery } from '@kulliyat/core';
import { useList } from '@/lib/hooks';
import { GUTTER } from '@/lib/theme';
import { tracker } from '@/lib/tracker';
import { Body, Button, Panel } from './ui';
import { UpdateCard } from './update-card';

/** Oyuncunun bilmesi gerekenler: güncelleme, bağlantı, kimin listesinde olduğu ve alınmamış kurtarma kodu. */
export function Notes() {
  const router = useRouter();
  const list = useList();
  const { offline, status, connected, role } = list;
  const lines = [
    offline && status === 'ready' && 'İnternet yok. Yazdıkların telefonda duruyor, bağlanınca gönderilecek.',
    connected && (role === 'observer' ? 'Yoldaşının listesini canlı izliyorsun.' : 'Yoldaşının listesindesin, birlikte sayıyorsunuz.'),
  ].filter((line) => typeof line === 'string');
  return (
    <View style={styles.notes}>
      <UpdateCard />
      {lines.map((line) => (
        <Panel key={line} style={styles.line}>
          <Body accessibilityRole="alert" size={14}>{line}</Body>
        </Panel>
      ))}
      {!offline && needsRecovery(list) && (
        <Panel style={styles.line}>
          <Body size={14}>Listen yalnız bu telefonda. Uygulama silinirse kaybolmasın diye kurtarma kodunu al.</Body>
          <View style={styles.actions}>
            <Button label="Sonra" onPress={tracker.remindLater} style={styles.fill} />
            <Button label="Kodu al" onPress={() => router.navigate('/together')} style={styles.fill} />
          </View>
        </Panel>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  notes: { gap: 8, marginHorizontal: GUTTER, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 10 },
  fill: { flex: 1 },
  line: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 9 },
});
