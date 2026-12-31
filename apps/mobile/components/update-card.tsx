import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as Updates from 'expo-updates';
import { useT } from '@/lib/language';
import { updateChecker, useUpdate } from '@/lib/updates';
import { Strip } from './strip';

const EVERY_MS = 30 * 60_000;

/** Uygulama açılınca ve öne gelince yeni sürüme bakar. */
export function useAutoUpdate() {
  useEffect(() => {
    if (!Updates.isEnabled) return;
    let last = 0;
    const look = () => {
      if (Date.now() - last < EVERY_MS) return;
      last = Date.now();
      updateChecker.check(true);
    };
    look();
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && look());
    return () => subscription.remove();
  }, []);
}

/** Yeni sürüm arka planda iner; basılmazsa sonraki açılışta kendiliğinden geçer. APK yalnız yerel parçalar değişince gerekir. */
export function UpdateCard() {
  const t = useT();
  const { status, next, apply } = useUpdate();
  const [later, setLater] = useState(false);
  if (later || (status !== 'ready' && status !== 'apk')) return null;
  return (
    <Strip
      text={status === 'apk' ? t('Yeni sürüm çıktı. Üstüne kur, kayıtların durur.') : next ? t('{version} sürümü hazır.', { version: next }) : t('Yeni sürüm hazır.')}
      action={status === 'apk' ? t('İndir') : t('Güncelle')} onAction={apply} onLater={() => setLater(true)}
    />
  );
}
