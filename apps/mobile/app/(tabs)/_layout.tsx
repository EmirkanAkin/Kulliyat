import { Tabs } from 'expo-router';
import { TabBar } from '@/components/tab-bar';
import { useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';

export default function TabsLayout() {
  const t = useT();
  const { ground } = useTheme();
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: ground } }}>
      <Tabs.Screen name="index" options={{ title: t('Şu an') }} />
      <Tabs.Screen name="bosses" options={{ title: t('Bosslar') }} />
      <Tabs.Screen name="stats" options={{ title: t('İstatistik') }} />
      <Tabs.Screen name="together" options={{ title: t('Birlikte') }} />
      <Tabs.Screen name="settings" options={{ title: t('Ayarlar') }} />
    </Tabs>
  );
}
