import { Tabs } from 'expo-router';
import { TabBar } from '@/components/tab-bar';
import { useTheme } from '@/lib/hooks';

export default function TabsLayout() {
  const { ground } = useTheme();
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: ground } }}>
      <Tabs.Screen name="index" options={{ title: 'Şu an' }} />
      <Tabs.Screen name="bosses" options={{ title: 'Bosslar' }} />
      <Tabs.Screen name="together" options={{ title: 'Birlikte' }} />
      <Tabs.Screen name="settings" options={{ title: 'Ayarlar' }} />
    </Tabs>
  );
}
