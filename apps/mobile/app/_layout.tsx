import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NoticeBar } from '@/components/notice';
import { ThemeProvider, useTheme } from '@/lib/hooks';
import { tracker } from '@/lib/tracker';

function Screens() {
  const { colors } = useTheme();
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="add-boss" options={{ presentation: 'modal' }} />
      </Stack>
      <NoticeBar />
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    tracker.start();
  }, []);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <Screens />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
