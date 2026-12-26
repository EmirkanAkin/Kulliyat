import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatDuration, gameInfo, type HistoryEvent } from '@kulliyat/core';
import { confirmRemove } from '@/components/confirm';
import { Icon, type IconName } from '@/components/icon';
import { Body, Button, IconButton, Panel, ScreenHeader, Title } from '@/components/ui';
import { useTheme, useTracker } from '@/lib/hooks';
import { tracker } from '@/lib/tracker';

const SHOWN_EVENTS = 100;
const EVENTS: Record<HistoryEvent['kind'], { text: string; icon: IconName; tone: 'death' | 'slain' | 'gold' }> = {
  died: { text: 'Öldün', icon: 'skull', tone: 'death' },
  slain: { text: 'Kesildi', icon: 'swords', tone: 'slain' },
  restored: { text: 'Geri alındı', icon: 'rotate-ccw', tone: 'gold' },
};
const when = ({ at, label }: HistoryEvent) =>
  label ?? (at ? new Date(at).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '');

export default function BossScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bosses, canEdit, status } = useTracker();
  const boss = bosses.find((item) => item.id === id);

  if (!boss) {
    return (
      <View style={styles.fill}>
        <ScreenHeader title="Boss" />
        <Body tone="muted" style={styles.missing}>{status === 'loading' ? 'Kayıt açılıyor…' : 'Bu kayıt silinmiş.'}</Body>
      </View>
    );
  }

  const game = gameInfo(boss.game, boss.gameTitle);
  const history = [...boss.history].reverse();
  return (
    <View style={styles.fill}>
      <ScreenHeader title={game.title} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <View style={[styles.name, { borderLeftColor: game.color }]}>
          <Title size={28}>{boss.name}</Title>
          <Body tone={boss.slain ? 'slain' : 'muted'}>
            {boss.slain ? 'Kesildi' : 'Yaşıyor'}{boss.seconds > 0 && ` · ${formatDuration(boss.seconds)} savaşıldı`}
          </Body>
        </View>

        <Panel style={styles.counter}>
          <View style={styles.fill}>
            <Body tone="muted">Ölüm</Body>
            <Title size={40} style={{ color: colors.death }}>{boss.deaths}</Title>
          </View>
          {canEdit && (
            <>
              <IconButton icon="minus" label="Yanlış sayılan ölümü geri al" disabled={boss.deaths === 0} onPress={() => tracker.undoDeath(boss)} />
              <IconButton icon="plus" label="Ölüm ekle" disabled={boss.slain} onPress={() => tracker.addDeath(boss)} />
            </>
          )}
        </Panel>

        {canEdit && (
          boss.slain
            ? <Button label="Geri al: hâlâ yaşıyor" icon="rotate-ccw" onPress={() => tracker.restore(boss)} />
            : <Button label="Kesildi" icon="swords" variant="primary" onPress={() => tracker.slay(boss)} />
        )}

        <Panel>
          <Title size={17}>Geçmiş</Title>
          {history.length === 0 && <Body tone="muted">Henüz bir iz bırakılmadı.</Body>}
          {history.slice(0, SHOWN_EVENTS).map((event, index) => {
            const { text, icon, tone } = EVENTS[event.kind] ?? EVENTS.died;
            return (
              <View key={`${event.at ?? event.label}-${index}`} style={styles.event}>
                <Icon name={icon} size={16} color={colors[tone]} />
                <Body tone={tone} bold style={styles.fill}>{text}</Body>
                <Body size={13} tone="muted">{when(event)}</Body>
              </View>
            );
          })}
          {history.length > SHOWN_EVENTS && <Body size={13} tone="muted">Daha eski {history.length - SHOWN_EVENTS} kayıt var.</Body>}
        </Panel>

        {canEdit && <Button label="Bu kaydı sil" icon="trash-2" variant="danger" onPress={() => confirmRemove(boss, () => router.back())} />}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  missing: { padding: 24, textAlign: 'center' },
  content: { padding: 16, gap: 16 },
  name: { borderLeftWidth: 4, paddingLeft: 14, gap: 4 },
  counter: { flexDirection: 'row', alignItems: 'center' },
  event: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
