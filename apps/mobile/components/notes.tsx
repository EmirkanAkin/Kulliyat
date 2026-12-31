import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { needsRecovery } from '@kulliyat/core';
import { useList } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { GUTTER } from '@/lib/theme';
import { tracker } from '@/lib/tracker';
import { Strip } from './strip';
import { Body, Panel } from './ui';
import { UpdateCard } from './update-card';

/** Bağlantı ve kimin listesinde olduğu. Altında aynı anda tek haber durur: önce kurtarma kodu, sonra yeni sürüm. */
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
      {lines.map((line) => (
        <Panel key={line} style={styles.line}>
          <Body accessibilityRole="alert" size={13}>{line}</Body>
        </Panel>
      ))}
      {!offline && needsRecovery(list)
        ? <Strip text={t('Listen kaybolmasın, kurtarma kodunu al.')} action={t('Kodu al')} onAction={() => router.navigate('/settings')} onLater={tracker.remindLater} />
        : <UpdateCard />}
    </View>
  );
}

const styles = StyleSheet.create({
  notes: { gap: 8, marginHorizontal: GUTTER, marginTop: 8 },
  line: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, gap: 4 },
});
