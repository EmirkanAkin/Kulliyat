import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GameTheme, useList, useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { Cover } from './art';
import { Icon } from './icon';

const STEP = 50;

/** Üstteki oyun kapakları; seçilen oyun uygulamanın rengini de değiştirir. */
export function GameStrip() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useTheme();
  const { library, game, select, canEdit } = useList();
  const strip = useRef<ScrollViewInstance>(null);
  const index = library.findIndex((item) => item.id === game?.id);
  useEffect(() => strip.current?.scrollTo({ x: Math.max(0, index * STEP - STEP * 1.5), animated: true }), [index]);

  return (
    <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={t('Oyunlar')} style={[styles.strip, { marginTop: insets.top + 6 }]} contentContainerStyle={styles.content}>
      {library.map((item) => {
        const active = item.id === game?.id;
        return (
          <GameTheme key={item.id} game={item}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.title}
              aria-selected={active}
              onPress={() => select(item.id)}
              style={[styles.game, { borderColor: active ? colors.accent : 'transparent' }]}
            >
              <Cover game={item} width={38} height={55} radius={7} />
              {!active && <View style={[styles.shade, { backgroundColor: colors.ground }]} />}
            </Pressable>
          </GameTheme>
        );
      })}
      {canEdit && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Oyun ekle')}
          onPress={() => router.push('/add-game')}
          style={({ pressed }) => [styles.add, { borderColor: colors.edge, backgroundColor: colors.raised, opacity: pressed ? 0.7 : 1 }]}
        >
          <Icon name="plus" size={16} color={colors.text} />
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: { flexGrow: 0, flexShrink: 0 },
  content: { gap: 4, paddingHorizontal: 12 },
  game: { borderWidth: 1.5, borderRadius: 10, padding: 2.5 },
  shade: { position: 'absolute', top: 2.5, left: 2.5, width: 38, height: 55, borderRadius: 7, opacity: 0.4 },
  add: { width: 38, height: 55, margin: 4, borderWidth: 1, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
});
