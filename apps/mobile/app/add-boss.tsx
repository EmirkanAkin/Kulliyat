import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GAMES, gameInfo, searchBosses, suggestGame } from '@kulliyat/core';
import { Body, Button, ScreenHeader } from '@/components/ui';
import { useTheme } from '@/lib/hooks';
import { TOUCH } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

const CUSTOM = 'baska';

export default function AddBossScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [customGame, setCustomGame] = useState('');
  const [error, setError] = useState('');

  // Oyun elle seçilmediyse yazılan addan bulunur.
  const game = picked ?? suggestGame(name);
  const suggestions = name.trim().length < 2 ? [] : searchBosses(name, { game: picked && picked !== CUSTOM ? picked : undefined, limit: 5 })
    .filter((boss) => boss.name !== name.trim());
  const ready = name.trim() !== '' && game !== null && (game !== CUSTOM || customGame.trim() !== '');

  const submit = (bossName = name, bossGame = game) => {
    try {
      tracker.addBoss(bossName, bossGame === CUSTOM ? customGame : bossGame);
      router.back();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Boss eklenemedi.');
    }
  };

  const input = [styles.input, { color: colors.text, backgroundColor: colors.panel, borderColor: colors.border }];
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
      <ScreenHeader title="Yeni düşman" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <View style={styles.group}>
          <Body tone="muted" nativeID="boss-name">Boss adı</Body>
          <TextInput
            autoFocus
            accessibilityLabelledBy="boss-name"
            accessibilityLabel="Boss adı"
            autoCorrect={false}
            maxLength={120}
            value={name}
            onChangeText={(value) => {
              setName(value);
              setError('');
            }}
            onSubmitEditing={() => ready && submit()}
            placeholder="örn. Malenia"
            placeholderTextColor={colors.muted}
            style={input}
          />
          {suggestions.map((boss) => (
            <Pressable
              key={`${boss.game}-${boss.name}`}
              accessibilityRole="button"
              onPress={() => submit(boss.name, boss.game)}
              style={({ pressed }) => [styles.suggestion, { borderColor: colors.border, backgroundColor: pressed ? colors.raised : 'transparent' }]}
            >
              <Body bold style={styles.fill}>{boss.name}</Body>
              <Body size={12} tone="muted">{gameInfo(boss.game).title}</Body>
            </Pressable>
          ))}
        </View>

        <View style={styles.group}>
          <Body tone="muted">Oyun</Body>
          <View style={styles.games} accessibilityRole="radiogroup">
            {[...GAMES, { id: CUSTOM, title: 'Başka oyun', color: colors.muted }].map((item) => {
              const active = item.id === game;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="radio"
                  aria-checked={active}
                  onPress={() => setPicked(item.id)}
                  style={[styles.game, { borderColor: active ? colors.gold : colors.border, borderLeftColor: item.color, backgroundColor: active ? colors.raised : 'transparent' }]}
                >
                  <Body size={13} tone={active ? 'text' : 'muted'} bold={active}>{item.title}</Body>
                </Pressable>
              );
            })}
          </View>
          {game === CUSTOM && (
            <TextInput
              accessibilityLabel="Oyun adı"
              maxLength={80}
              value={customGame}
              onChangeText={setCustomGame}
              placeholder="Oyun adı"
              placeholderTextColor={colors.muted}
              style={input}
            />
          )}
        </View>

        {error !== '' && <Body accessibilityRole="alert" tone="death">{error}</Body>}
        <Button label="Mühürle" variant="primary" disabled={!ready} onPress={() => submit()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 16, gap: 24 },
  group: { gap: 8 },
  input: { minHeight: TOUCH, borderWidth: 1, borderRadius: 6, paddingHorizontal: 14, fontSize: 16 },
  suggestion: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, paddingHorizontal: 14 },
  games: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  game: { minHeight: TOUCH, justifyContent: 'center', borderWidth: 1, borderLeftWidth: 4, borderRadius: 6, paddingHorizontal: 12 },
});
