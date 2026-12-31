import { StyleSheet, View } from 'react-native';
import { progressBars, type ProgressBar, type Tally } from '@kulliyat/core';
import { useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { Body } from './ui';

function Bar({ slain, total }: ProgressBar) {
  const colors = useTheme();
  return (
    <View style={[styles.bar, { backgroundColor: colors.line }]}>
      <View style={[styles.done, { width: `${(slain / total) * 100}%`, backgroundColor: colors.accent }]} />
    </View>
  );
}

/** Ana boss, yan boss ve ek paket ilerlemesi. */
export function ProgressBars({ tally }: { tally: Pick<Tally, 'groups'> }) {
  const t = useT();
  return (
    <View style={styles.bars}>
      {progressBars(tally).map((bar) => (
        <View key={bar.kind} accessible accessibilityLabel={`${t(bar.label)} ${bar.slain} / ${bar.total}`} style={styles.group}>
          <View style={styles.label}>
            <Body size={14} tone="muted" numberOfLines={1} style={styles.name}>{t(bar.label)}</Body>
            <Body size={14} weight="bold">{bar.slain} / {bar.total}</Body>
          </View>
          <Bar {...bar} />
        </View>
      ))}
    </View>
  );
}

/** Yalnız hikâyenin çubuğu; oyun kartlarında durur. */
export function StoryBar({ tally }: { tally: Pick<Tally, 'groups'> }) {
  const t = useT();
  const [bar] = progressBars(tally);
  if (!bar) return null;
  return (
    <View style={styles.story}>
      <Bar {...bar} />
      <Body size={13} tone="muted">{t(bar.label)} {bar.slain} / {bar.total}</Body>
    </View>
  );
}

const styles = StyleSheet.create({
  bars: { flexDirection: 'row', gap: 14 },
  group: { flex: 1, gap: 5 },
  label: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  name: { flexShrink: 1 },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  done: { height: '100%', borderRadius: 3 },
  story: { gap: 5 },
});
