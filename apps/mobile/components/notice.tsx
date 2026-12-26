import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Notice } from '@kulliyat/core';
import { useTheme } from '@/lib/hooks';
import { tracker } from '@/lib/tracker';
import { Body } from './ui';

const SHOWN_MS = 3500;

/** Çekirdekten gelen hata ve bilgileri ekranın altında gösterir. */
export function NoticeBar() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [notice, setNotice] = useState<Notice | null>(null);
  useEffect(() => tracker.onNotice(setNotice), []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <View pointerEvents="none" accessibilityLiveRegion="polite" style={[styles.place, { bottom: insets.bottom + 24 }]}>
      {notice && (
        <View style={[styles.bar, { backgroundColor: colors.raised, borderColor: notice.type === 'error' ? colors.death : colors.gold }]}>
          <Body tone={notice.type === 'error' ? 'death' : 'gold'}>{notice.message}</Body>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  bar: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12 },
});
