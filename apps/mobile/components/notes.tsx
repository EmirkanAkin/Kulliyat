import { StyleSheet, View } from 'react-native';
import { useList } from '@/lib/hooks';
import { GUTTER } from '@/lib/theme';
import { Body, Panel } from './ui';
import { UpdateCard } from './update-card';

/** Oyuncunun bilmesi gerekenler: güncelleme, bağlantı ve kimin listesinde olduğu. */
export function Notes() {
  const { offline, status, connected, role } = useList();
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
    </View>
  );
}

const styles = StyleSheet.create({
  notes: { gap: 8, marginHorizontal: GUTTER, marginTop: 10 },
  line: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 9 },
});
