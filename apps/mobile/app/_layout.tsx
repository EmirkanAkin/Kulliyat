import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NoticeBar } from '@/components/notice';
import { Button, Title } from '@/components/ui';
import { useAutoUpdate } from '@/components/update-card';
import { ListProvider, useTheme } from '@/lib/hooks';
import { loadLanguage, useT } from '@/lib/language';
import { FONTS } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

export const unstable_settings = { anchor: '(tabs)' };

function Screens() {
  const { ground } = useTheme();
  return (
    <View style={[styles.fill, { backgroundColor: ground }]}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: ground } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="add-boss" options={{ presentation: 'modal' }} />
        <Stack.Screen name="add-game" options={{ presentation: 'modal' }} />
      </Stack>
      <NoticeBar />
    </View>
  );
}

export default function RootLayout() {
  const [loaded, failed] = useFonts({
    [FONTS.text]: require('@/assets/fonts/Barlow-Regular.ttf'),
    [FONTS.medium]: require('@/assets/fonts/Barlow-Medium.ttf'),
    [FONTS.bold]: require('@/assets/fonts/Barlow-SemiBold.ttf'),
    [FONTS.title]: require('@/assets/fonts/BarlowCondensed-SemiBold.ttf'),
  });
  useAutoUpdate();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    loadLanguage().then(() => {
      setReady(true);
      tracker.start();
    });
  }, []);
  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <ListProvider>{ready && (loaded || failed) ? <Screens /> : null}</ListProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Beklenmedik bir hata uygulamayı kapatmasın: kayıtlar telefonda ve sunucuda durur, ekran yeniden çizilir. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const t = useT();
  const { ground } = useTheme();
  useEffect(() => console.error(error), [error]);
  return (
    <View accessibilityRole="alert" style={[styles.fill, styles.error, { backgroundColor: ground }]}>
      <StatusBar style="light" />
      <Title size={30}>{t('Bir sorun oluştu.')}</Title>
      <Button label={t('Yeniden dene')} variant="accent" size="large" onPress={retry} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  error: { alignItems: 'center', justifyContent: 'center', gap: 20, padding: 32 },
});
