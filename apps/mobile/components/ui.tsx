import { Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/lib/hooks';
import { FONTS, GUTTER, TOUCH } from '@/lib/theme';
import { Icon, type IconName } from './icon';

type Tone = 'text' | 'muted' | 'accent';
type BodyProps = TextProps & { tone?: Tone; size?: number; weight?: 'text' | 'medium' | 'bold' };

export function Body({ tone = 'text', size = 15, weight = 'text', style, ...props }: BodyProps) {
  const colors = useTheme();
  return <Text maxFontSizeMultiplier={1.4} {...props} style={[{ color: colors[tone], fontFamily: FONTS[weight], fontSize: size, lineHeight: size * 1.45 }, style]} />;
}

/** Dar ve kalın başlık yazısı; ölüm sayıları da bununla yazılır. */
export function Title({ size = 28, style, ...props }: TextProps & { size?: number }) {
  const colors = useTheme();
  return <Text maxFontSizeMultiplier={1.15} {...props} style={[styles.title, { color: colors.text, fontSize: size, lineHeight: size * 1.2 }, style]} />;
}

type ButtonProps = {
  label: string; icon?: IconName; variant?: 'accent' | 'light' | 'line'; size?: 'normal' | 'large' | 'huge';
  disabled?: boolean; onPress: () => void; style?: StyleProp<ViewStyle>;
};
const SIZES = {
  normal: { box: { minHeight: TOUCH, borderRadius: 14, paddingHorizontal: 18 }, text: 15 },
  large: { box: { minHeight: 56, borderRadius: 16, paddingHorizontal: 18 }, text: 17 },
  huge: { box: { minHeight: 84, borderRadius: 20, paddingHorizontal: 20 }, text: 24 },
};

export function Button({ label, icon, variant = 'line', size = 'normal', disabled = false, onPress, style }: ButtonProps) {
  const colors = useTheme();
  const look = {
    accent: { fill: colors.accent, border: colors.accent, text: colors.onAccent },
    light: { fill: colors.text, border: colors.text, text: colors.ground },
    line: { fill: colors.raised, border: colors.edge, text: colors.text },
  }[variant];
  const { box, text } = SIZES[size];
  return (
    <Pressable
      accessibilityRole="button"
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, box, { backgroundColor: look.fill, borderColor: look.border, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 }, style]}
    >
      {icon && <Icon name={icon} size={20} color={look.text} />}
      <Text maxFontSizeMultiplier={1.2} numberOfLines={2} style={[styles.buttonText, { color: look.text, fontSize: text }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, label, accent, disabled = false, onPress }: { icon: IconName; label: string; accent?: boolean; disabled?: boolean; onPress: () => void }) {
  const colors = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, { backgroundColor: accent ? colors.accent : colors.raised, borderColor: accent ? colors.accent : colors.edge, opacity: disabled ? 0.35 : pressed ? 0.7 : 1 }]}
    >
      <Icon name={icon} size={22} color={accent ? colors.onAccent : colors.text} />
    </Pressable>
  );
}

export function Panel({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const colors = useTheme();
  return <View style={[styles.panel, { backgroundColor: colors.panel }, style]}>{children}</View>;
}

export function Field({ style, ...props }: TextInputProps) {
  const colors = useTheme();
  return (
    <TextInput
      autoCorrect={false}
      placeholderTextColor={colors.muted}
      selectionColor={colors.accent}
      {...props}
      style={[styles.field, { color: colors.text, backgroundColor: colors.ground, borderColor: colors.muted }, style]}
    />
  );
}

export function useGoBack() {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace('/'));
}

export function ScreenHeader({ title }: { title: string }) {
  const insets = useSafeAreaInsets();
  const back = useGoBack();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
      <Title accessibilityRole="header" size={36} style={styles.shrink}>{title}</Title>
      <IconButton icon="x" label="Kapat" onPress={back} />
    </View>
  );
}

const styles = StyleSheet.create({
  shrink: { flexShrink: 1 },
  title: { fontFamily: FONTS.title, includeFontPadding: false },
  button: { borderWidth: 1, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  buttonText: { fontFamily: FONTS.bold, flexShrink: 1, textAlign: 'center' },
  iconButton: { width: TOUCH, height: TOUCH, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  panel: { borderRadius: 20, padding: 18, gap: 14 },
  field: { minHeight: 54, borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, fontFamily: FONTS.text, fontSize: 17 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, paddingHorizontal: GUTTER, paddingBottom: 16 },
});
