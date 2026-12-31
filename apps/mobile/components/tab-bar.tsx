import { Pressable, StyleSheet, View } from 'react-native';
import type { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/lib/hooks';
import { BAR_HEIGHT } from '@/lib/theme';
import { Icon, type IconName } from './icon';
import { Body } from './ui';

type Props = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];
const ICONS: Record<string, IconName> = { index: 'sword', bosses: 'list', stats: 'bar-chart', together: 'users', settings: 'settings' };

/** Ekranın altına oturan, içerikten çizgiyle ayrılan çubuk. */
export function TabBar({ state, descriptors, emitter, navigateToTab }: Props) {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View accessibilityRole="tablist" style={[styles.bar, { paddingBottom: insets.bottom, backgroundColor: colors.panel, borderColor: colors.edge }]}>
      {state.routes.map((route, index) => {
        const active = index === state.index;
        const color = active ? colors.text : colors.muted;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            aria-selected={active}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!active && !event.defaultPrevented) navigateToTab(route.key);
            }}
            style={({ pressed }) => [styles.tab, { opacity: pressed ? 0.7 : 1 }]}
          >
            <View key={String(active)} style={[styles.mark, { backgroundColor: active ? colors.accent : colors.panel }]}>
              <Icon name={ICONS[route.name]} size={18} color={active ? colors.onAccent : color} />
            </View>
            <Body size={11} maxFontSizeMultiplier={1.1} numberOfLines={1} weight={active ? 'bold' : 'medium'} style={{ color }}>{descriptors[route.key].options.title}</Body>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1 },
  tab: { flex: 1, height: BAR_HEIGHT, alignItems: 'center', justifyContent: 'center', gap: 2 },
  mark: { width: 46, height: 26, borderRadius: 13, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
