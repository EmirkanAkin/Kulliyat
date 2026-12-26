import { useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet } from 'react-native';
import * as Updates from 'expo-updates';
import { Body, Button, Panel } from './ui';

const RELEASE = 'https://github.com/EmirkanAkin/enhanced-boss-tracker/releases/latest/download';
const EVERY_MS = 30 * 60_000;

async function check() {
  const { isAvailable } = await Updates.checkForUpdateAsync();
  if (isAvailable) await Updates.fetchUpdateAsync();
}

async function needsApk() {
  const response = await fetch(`${RELEASE}/apk.json`, { cache: 'no-store' });
  return response.ok && Number((await response.json()).runtime) > Number(Updates.runtimeVersion);
}

/** Yeni sürüm arka planda iner; basılmazsa sonraki açılışta kendiliğinden geçer. APK yalnız yerel parçalar değişince gerekir. */
export function UpdateCard() {
  const { isUpdatePending } = Updates.useUpdates();
  const [apk, setApk] = useState(false);

  useEffect(() => {
    if (!Updates.isEnabled) return;
    let last = 0;
    const look = () => {
      if (Date.now() - last < EVERY_MS) return;
      // Açılıştaki ilk denetimi expo-updates kendisi yapar. Bağlantı yoksa sonra yeniden bakılır.
      if (last) check().catch(() => {});
      last = Date.now();
      needsApk().then(setApk).catch(() => {});
    };
    look();
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && look());
    return () => subscription.remove();
  }, []);

  if (!isUpdatePending && !apk) return null;
  return (
    <Panel style={styles.card}>
      <Body size={14} style={styles.text}>{apk ? 'Yeni sürüm çıktı. Üstüne kur, kayıtların durur.' : 'Yenilikler indi.'}</Body>
      <Button
        label={apk ? 'İndir' : 'Güncelle'}
        variant="accent"
        onPress={() => (apk ? Linking.openURL(`${RELEASE}/Kulliyat.apk`) : Updates.reloadAsync()).catch(() => {})}
      />
    </Panel>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingLeft: 18 },
  text: { flex: 1 },
});
