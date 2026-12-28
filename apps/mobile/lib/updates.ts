import { useSyncExternalStore } from 'react';
import { Linking } from 'react-native';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { createUpdateChecker, firstJson } from './update-check';

const RELEASE = 'https://github.com/EmirkanAkin/enhanced-boss-tracker/releases/latest/download';
/** Yayın sayfasına ulaşılamazsa aynı bilgi depodan okunur. */
const APK_INFO = [`${RELEASE}/apk.json`, 'https://raw.githubusercontent.com/EmirkanAkin/enhanced-boss-tracker/HEAD/apps/mobile/release.json'];
export const VERSION = Constants.expoConfig?.version ?? '';

export const updateChecker = createUpdateChecker({
  needsApk: async () => Number((await firstJson(APK_INFO)).runtime) > Number(Updates.runtimeVersion),
  hasUpdate: async () => (await Updates.checkForUpdateAsync()).isAvailable,
  download: Updates.fetchUpdateAsync,
});

/** Güncellemenin durumu ve hazırsa uygulayan işlev. Açılışta expo-updates'in kendi indirdiği paket de "hazır" sayılır. */
export function useUpdate() {
  const { isUpdatePending, downloadedUpdate } = Updates.useUpdates();
  const found = useSyncExternalStore(updateChecker.subscribe, updateChecker.getStatus, updateChecker.getStatus);
  const status = isUpdatePending && found !== 'apk' ? 'ready' : found;
  const manifest = downloadedUpdate?.manifest as { extra?: { expoClient?: { version?: string } } } | undefined;
  return {
    status,
    next: manifest?.extra?.expoClient?.version ?? '',
    apply: () => void (status === 'apk' ? Linking.openURL(`${RELEASE}/Kulliyat.apk`) : Updates.reloadAsync()).catch(() => {}),
  };
}
