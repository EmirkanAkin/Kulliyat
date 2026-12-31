import { memo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Swipeable, { SwipeDirection, type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { formatDate, formatDuration, kindNote, splitName, type BossRef, type LibraryBoss, type LibraryGame } from '@kulliyat/core';
import { die } from '@/lib/actions';
import { refOf, useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { TOUCH } from '@/lib/theme';
import { confirmRemove } from './confirm';
import { Icon } from './icon';
import { Body, Title } from './ui';

type Props = { boss: LibraryBoss; game: LibraryGame; selected: boolean; canEdit: boolean; onToggle: (boss: BossRef, slain: boolean) => void; onOpen?: (boss: LibraryBoss) => void };

/** Kafatası, satır sağa açıkken görünür; yoksa silme düğmesinin arkasından rengi taşar. */
function DeathAction({ shift }: { shift: SharedValue<number> }) {
  const colors = useTheme();
  const visible = useAnimatedStyle(() => ({ opacity: shift.value > 0 ? 1 : 0 }));
  return (
    <Animated.View style={[styles.death, { backgroundColor: colors.accent }, visible]}>
      <Icon name="skull" size={20} color={colors.onAccent} />
    </Animated.View>
  );
}

/** Sağa kaydırınca ölüm sayar, sola kaydırınca kaydı siler. */
export const BossRow = memo(function BossRow({ boss, game, selected, canEdit, onToggle, onOpen }: Props) {
  const t = useT();
  const colors = useTheme();
  const swipe = useRef<SwipeableMethods>(null);
  // Kaydırıp bırakmak satıra dokunmak sayılmasın.
  const dragged = useRef(false);
  const drag = () => { dragged.current = true; };
  const release = () => { setTimeout(() => { dragged.current = false; }, 100); };
  const target = refOf(boss, game);
  const { title, epithet } = splitName(boss.name);
  const time = boss.seconds >= 60 ? formatDuration(Math.floor(boss.seconds / 60) * 60) : '';
  const known = boss.slain || boss.deaths || boss.added;
  const detail = !epithet && (time ? t('{time} savaştın', { time }) : boss.slainAt && formatDate(boss.slainAt));
  const note = [epithet, known && kindNote(boss), detail].filter(Boolean).join(', ');

  return (
    <Swipeable
      ref={swipe}
      enabled={canEdit}
      overshootLeft={false}
      overshootRight={false}
      onSwipeableOpenStartDrag={drag}
      onSwipeableCloseStartDrag={drag}
      onSwipeableWillOpen={release}
      onSwipeableWillClose={release}
      onSwipeableOpen={(direction) => {
        // Yön, parmağın gittiği taraftır: sağa kaydırınca soldaki kafatası açılır.
        if (direction !== SwipeDirection.RIGHT) return;
        swipe.current?.close();
        die(target);
      }}
      renderLeftActions={boss.slain ? undefined : (_, shift) => <DeathAction shift={shift} />}
      renderRightActions={boss.recorded ? () => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('{title}: kaydı sil', { title })}
          onPress={() => {
            swipe.current?.close();
            confirmRemove(boss);
          }}
          style={styles.remove}
        >
          <Icon name="trash-2" size={18} color={colors.text} />
        </Pressable>
      ) : undefined}
    >
      <View style={[styles.row, { borderColor: selected ? colors.accent : `${colors.edge}99`, backgroundColor: colors.panel }]}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={t('{title} kesildi', { title })}
          aria-checked={boss.slain}
          disabled={!canEdit}
          onPress={() => onToggle(target, boss.slain)}
          style={styles.check}
        >
          <View style={[styles.circle, { borderColor: boss.slain ? colors.accent : colors.muted, backgroundColor: boss.slain ? colors.accent : 'transparent' }]}>
            {boss.slain && <Icon name="check" size={15} weight={3} color={colors.onAccent} />}
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${t('{n} ölüm', { n: boss.deaths })}`} disabled={!onOpen} onPress={() => { if (!dragged.current) onOpen?.(boss); }} style={styles.open}>
          <View style={styles.name}>
            <Body size={16} weight="bold" numberOfLines={1} style={styles.tight}>{title}</Body>
            {!!note && <Body size={14} tone="muted" numberOfLines={1} style={styles.tight}>{note}</Body>}
          </View>
          <Title size={34} style={{ opacity: boss.deaths ? 1 : 0.35 }}>{boss.deaths}</Title>
        </Pressable>
      </View>
    </Swipeable>
  );
});

const styles = StyleSheet.create({
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'stretch', borderWidth: 1, borderRadius: 14 },
  check: { width: 53, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  open: { flex: 1, minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: 12, paddingRight: 20, paddingVertical: 5 },
  name: { flex: 1, minWidth: 0 },
  tight: { lineHeight: 20 },
  death: { flex: 1, justifyContent: 'center', paddingLeft: 22, borderRadius: 14 },
  remove: { width: 60, alignItems: 'center', justifyContent: 'center' },
});
