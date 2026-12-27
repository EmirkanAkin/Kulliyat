import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NoticeBar } from '@/components/notice';
import { useAutoUpdate } from '@/components/update-card';
import { ListProvider, useTheme } from '@/lib/hooks';
import { FONTS } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

export const unstable_settings = { initialRouteName: '(tabs)' };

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
  useEffect(() => {
    tracker.start();
  }, []);
  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <ListProvider>{loaded || failed ? <Screens /> : null}</ListProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
