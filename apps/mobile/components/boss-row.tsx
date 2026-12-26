import { memo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { formatDuration, splitName, type LibraryBoss, type LibraryGame } from '@kulliyat/core';
import { die, slay } from '@/lib/actions';
import { refOf, useTheme } from '@/lib/hooks';
import { TOUCH } from '@/lib/theme';
import { tracker } from '@/lib/tracker';
import { confirmRemove } from './confirm';
import { Icon } from './icon';
import { Body, Title } from './ui';

type Props = { boss: LibraryBoss; game: LibraryGame; selected: boolean; canEdit: boolean; onOpen: (boss: LibraryBoss) => void };

const day = (at: number) => new Date(at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });

/** Sağa kaydırınca ölüm sayar, sola kaydırınca kaydı siler. */
export const BossRow = memo(function BossRow({ boss, game, selected, canEdit, onOpen }: Props) {
  const colors = useTheme();
  const swipe = useRef<Swipeable>(null);
  const target = refOf(boss, game);
  const { title, epithet } = splitName(boss.name);
  const time = boss.seconds >= 60 ? formatDuration(Math.floor(boss.seconds / 60) * 60) : '';
  const note = boss.slain && boss.slainAt ? [day(boss.slainAt), time].filter(Boolean).join(', ') : epithet || (time && `${time} savaştın`);

  return (
    <Swipeable
      ref={swipe}
      enabled={canEdit}
      overshootLeft={false}
      overshootRight={false}
      onSwipeableOpen={(side) => {
        if (side !== 'left') return;
        swipe.current?.close();
        die(target);
      }}
      renderLeftActions={boss.slain ? undefined : () => (
        <View style={[styles.death, { backgroundColor: colors.accent }]}>
          <Icon name="skull" size={24} color={colors.onAccent} />
        </View>
      )}
      renderRightActions={boss.recorded ? () => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${title}: kaydı sil`}
          onPress={() => {
            swipe.current?.close();
            confirmRemove(boss);
          }}
          style={styles.remove}
        >
          <Icon name="trash-2" size={20} color={colors.text} />
        </Pressable>
      ) : undefined}
    >
      <View style={[styles.row, { borderColor: selected ? colors.accent : colors.line, backgroundColor: selected ? colors.panel : colors.ground }]}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={`${title} kesildi`}
          aria-checked={boss.slain}
          disabled={!canEdit}
          onPress={() => (boss.slain ? tracker.restore(target) : slay(target))}
          style={styles.check}
        >
          <View style={[styles.circle, { borderColor: boss.slain ? colors.accent : colors.muted, backgroundColor: boss.slain ? colors.accent : 'transparent' }]}>
            {boss.slain && <Icon name="check" size={16} weight={3} color={colors.onAccent} />}
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${boss.deaths} ölüm`} onPress={() => onOpen(boss)} style={styles.open}>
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
  check: { width: 54, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  open: { flex: 1, minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: 14, paddingRight: 18, paddingVertical: 8 },
  name: { flex: 1, minWidth: 0 },
  tight: { lineHeight: 20 },
  death: { flex: 1, justifyContent: 'center', paddingLeft: 26, borderRadius: 14 },
  remove: { width: 72, alignItems: 'center', justifyContent: 'center' },
});
