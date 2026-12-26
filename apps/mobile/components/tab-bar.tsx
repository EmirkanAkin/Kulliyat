import { Pressable, StyleSheet, View } from 'react-native';
import type { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/lib/hooks';
import { Icon, type IconName } from './icon';
import { Body } from './ui';

type Props = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];
const ICONS: Record<string, IconName> = { index: 'sword', bosses: 'list', together: 'users' };

/** İçerikten ayrı renkte, ekranın altında duran çubuk. */
export function TabBar({ state, descriptors, navigation }: Props) {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View accessibilityRole="tablist" style={[styles.bar, { bottom: insets.bottom + 12, backgroundColor: colors.line }]}>
      {state.routes.map((route, index) => {
        const active = index === state.index;
        const color = active ? colors.ground : colors.text;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            aria-selected={active}
            onPress={() => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!active && !event.defaultPrevented) navigation.navigate(route.name);
            }}
            style={({ pressed }) => [styles.tab, { backgroundColor: active ? colors.text : 'transparent', opacity: pressed ? 0.75 : 1 }]}
          >
            <Icon name={ICONS[route.name]} size={20} color={color} />
            <Body maxFontSizeMultiplier={1.1} numberOfLines={1} weight="bold" style={{ color }}>{descriptors[route.key].options.title}</Body>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', borderRadius: 24, padding: 6, elevation: 8 },
  tab: { flex: 1, minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 18 },
});
