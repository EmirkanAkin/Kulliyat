import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Notice } from '@kulliyat/core';
import { useTheme } from '@/lib/hooks';
import { BAR_HEIGHT, GUTTER } from '@/lib/theme';
import { tracker } from '@/lib/tracker';
import { Body } from './ui';

const SHOWN_MS = 3500;

/** Çekirdekten gelen hata ve bilgileri alt çubuğun üstünde gösterir. */
export function NoticeBar() {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const [notice, setNotice] = useState<Notice | null>(null);
  useEffect(() => tracker.onNotice(setNotice), []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const bad = notice?.type === 'error';
  return (
    <View pointerEvents="none" accessibilityLiveRegion="polite" style={[styles.place, { bottom: insets.bottom + BAR_HEIGHT + 12 }]}>
      {notice && (
        <View style={[styles.bar, { backgroundColor: bad ? colors.panel : colors.text, borderColor: bad ? colors.accent : colors.text }]}>
          <Body size={14} weight="medium" style={{ color: bad ? colors.text : colors.ground }}>{notice.message}</Body>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: GUTTER, right: GUTTER, alignItems: 'center' },
  bar: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9 },
});
