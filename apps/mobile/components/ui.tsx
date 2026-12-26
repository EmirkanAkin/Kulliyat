import { Pressable, StyleSheet, Text, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/lib/hooks';
import { SERIF, TOUCH } from '@/lib/theme';
import { Icon, type IconName } from './icon';

type Tone = 'text' | 'muted' | 'gold' | 'slain' | 'death';

export function Body({ tone = 'text', size = 14, bold, style, ...props }: TextProps & { tone?: Tone; size?: number; bold?: boolean }) {
  const { colors } = useTheme();
  return <Text {...props} style={[{ color: colors[tone], fontSize: size, lineHeight: size * 1.45, fontWeight: bold ? '700' : '400' }, style]} />;
}

export function Title({ size = 20, style, ...props }: TextProps & { size?: number }) {
  const { colors } = useTheme();
  return <Text accessibilityRole="header" {...props} style={[{ color: colors.text, fontFamily: SERIF, fontSize: size, lineHeight: size * 1.25, fontWeight: '700' }, style]} />;
}

type ButtonProps = {
  label: string; icon?: IconName; detail?: string; variant?: 'primary' | 'plain' | 'danger';
  disabled?: boolean; onPress: () => void; style?: StyleProp<ViewStyle>;
};

export function Button({ label, icon, detail, variant = 'plain', disabled = false, onPress, style }: ButtonProps) {
  const { colors } = useTheme();
  const look = {
    primary: { background: colors.gold, border: colors.gold, text: colors.onGold },
    plain: { background: colors.raised, border: colors.border, text: colors.text },
    danger: { background: colors.deathPanel, border: colors.death, text: colors.death },
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: look.background, borderColor: look.border, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 }, style]}
    >
      {icon && <Icon name={icon} color={look.text} />}
      <View style={styles.shrink}>
        <Text style={[styles.buttonText, { color: look.text }]}>{label}</Text>
        {detail && <Body size={12} tone="muted">{detail}</Body>}
      </View>
    </Pressable>
  );
}

export function IconButton({ icon, label, active, disabled = false, onPress }: { icon: IconName; label: string; active?: boolean; disabled?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-disabled={disabled}
      aria-selected={active}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, { backgroundColor: colors.raised, borderColor: active ? colors.gold : colors.border, opacity: disabled ? 0.35 : pressed ? 0.7 : 1 }]}
    >
      <Icon name={icon} color={active ? colors.gold : colors.text} />
    </Pressable>
  );
}

export function Panel({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return <View style={[styles.panel, { backgroundColor: colors.panel, borderColor: colors.border }, style]}>{children}</View>;
}

export function ScreenHeader({ title }: { title: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <IconButton icon="chevron-left" label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Title style={styles.shrink}>{title}</Title>
    </View>
  );
}

const styles = StyleSheet.create({
  shrink: { flexShrink: 1 },
  button: { minHeight: TOUCH, borderWidth: 1, borderRadius: 6, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  buttonText: { fontSize: 14, fontWeight: '700', letterSpacing: 0.4 },
  iconButton: { width: TOUCH, height: TOUCH, borderWidth: 1, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  panel: { borderWidth: 1, borderRadius: 6, padding: 16, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingBottom: 12 },
});
