import { memo, useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { gameInfo, type Boss } from '@kulliyat/core';
import { useTheme } from '@/lib/hooks';
import { TOUCH } from '@/lib/theme';
import { tracker } from '@/lib/tracker';
import { Icon } from './icon';
import { Body, Button, Title } from './ui';

type Props = { boss: Boss; canEdit: boolean; onOpen: (id: string) => void; onRemove: (boss: Boss) => void };

const buzz = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
const die = (boss: Boss) => {
  buzz();
  tracker.addDeath(boss);
};

export const BossCard = memo(function BossCard({ boss, canEdit, onOpen, onRemove }: Props) {
  const { colors } = useTheme();
  const swipe = useRef<Swipeable>(null);
  const scale = useRef(new Animated.Value(1)).current;
  const seen = useRef(boss.deaths);
  const game = gameInfo(boss.game, boss.gameTitle);

  // Sayı başka bir cihazdan artsa da zıplar.
  useEffect(() => {
    if (boss.deaths > seen.current) {
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.35, duration: 80, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, friction: 4, tension: 200, useNativeDriver: true }),
      ]).start();
    }
    seen.current = boss.deaths;
  }, [boss.deaths, scale]);

  return (
    <Swipeable
      ref={swipe}
      enabled={canEdit}
      overshootLeft={false}
      overshootRight={false}
      onSwipeableOpen={(side) => {
        if (side !== 'left') return;
        swipe.current?.close();
        if (!boss.slain) die(boss);
      }}
      renderLeftActions={boss.slain ? undefined : () => (
        <View style={[styles.swipeDeath, { backgroundColor: colors.deathPanel }]}>
          <Icon name="skull" size={24} color={colors.death} />
        </View>
      )}
      renderRightActions={() => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${boss.name}: kaydı sil`}
          onPress={() => {
            swipe.current?.close();
            onRemove(boss);
          }}
          style={[styles.swipeRemove, { backgroundColor: colors.deathPanel }]}
        >
          <Icon name="trash-2" size={20} color={colors.death} />
        </Pressable>
      )}
    >
      <View style={[styles.card, { backgroundColor: colors.panel, borderColor: colors.border, borderLeftColor: game.color }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${boss.name}, ${game.title}, ${boss.deaths} ölüm. Ayrıntılar`} onPress={() => onOpen(boss.id)} style={styles.top}>
          <View style={styles.name}>
            <Title size={boss.slain ? 16 : 19}>{boss.name}</Title>
            <Body size={12} bold style={{ color: game.color }}>{game.title}</Body>
          </View>
          <Icon name="chevron-right" color={colors.muted} />
        </Pressable>
        <View style={styles.bottom}>
          <Animated.View style={[styles.deaths, { transform: [{ scale }] }]}>
            <Icon name="skull" size={17} color={boss.deaths ? colors.death : colors.muted} />
            <Body size={17} bold tone={boss.deaths ? 'death' : 'muted'}>{boss.deaths}</Body>
          </Animated.View>
          {boss.slain ? (
            canEdit ? <Button label="Geri al" icon="rotate-ccw" onPress={() => tracker.restore(boss)} /> : <Body tone="slain" bold>Kesildi</Body>
          ) : (
            canEdit && (
              <View style={styles.actions}>
                <Button label="Öldün" icon="skull" variant="danger" onPress={() => die(boss)} />
                <Button
                  label="Kesildi"
                  icon="swords"
                  onPress={() => {
                    buzz();
                    tracker.slay(boss);
                  }}
                />
              </View>
            )
          )}
        </View>
      </View>
    </Swipeable>
  );
}, (a, b) => a.boss.deaths === b.boss.deaths && a.boss.slain === b.boss.slain && a.boss.id === b.boss.id && a.canEdit === b.canEdit && a.onOpen === b.onOpen && a.onRemove === b.onRemove);

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderLeftWidth: 5, borderRadius: 6, padding: 14, gap: 10 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: TOUCH },
  name: { flex: 1, gap: 2 },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: TOUCH },
  deaths: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  actions: { flexDirection: 'row', gap: 8, flexShrink: 1 },
  swipeDeath: { flex: 1, justifyContent: 'center', paddingLeft: 26, borderRadius: 6 },
  swipeRemove: { width: 80, alignItems: 'center', justifyContent: 'center', borderRadius: 6 },
});
