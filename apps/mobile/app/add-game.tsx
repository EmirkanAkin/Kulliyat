import { useEffect, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACCENTS, accentFor, bossesOf, gameId, isKnownGame, searchGames, searchSteam, type SteamGame, type Translate } from '@kulliyat/core';
import { Backdrop, Cover } from '@/components/art';
import { Body, Button, Field, ScreenHeader, Title } from '@/components/ui';
import { messageOf } from '@/lib/actions';
import { GameTheme, useList, useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { titleSize, type Look } from '@/lib/look';
import { GUTTER } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

type Candidate = Look & { fullTitle?: string };
const WAIT_MS = 350;

/** Listede olmayan oyunları Steam'de arar; yazma bitince bir kez sorar. */
function useSteam(query: string) {
  const [result, setResult] = useState<{ query: string; games: SteamGame[] }>({ query: '', games: [] });
  useEffect(() => {
    // Tarayıcıdaki deneme sürümü Steam'e soramaz.
    if (query.length < 2 || Platform.OS === 'web') return;
    let current = true;
    const timer = setTimeout(async () => {
      const games = await searchSteam(query).catch(() => []);
      if (current) setResult({ query, games });
    }, WAIT_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query]);
  return { games: result.query === query ? result.games : [], searching: Platform.OS !== 'web' && query.length >= 2 && result.query !== query };
}

const noteFor = (game: Candidate, added: boolean, t: Translate) =>
  added ? t('Listende var') : isKnownGame(game.id) ? t('{n} boss hazır', { n: bossesOf(game.id).length }) : game.hero || game.cover ? t('Görseli hazır, bossları sen eklersin') : t('Adıyla eklenir');

export default function AddGameScreen() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { library, select } = useList();
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<Candidate | null>(null);
  const [error, setError] = useState('');
  const typed = query.trim();
  const { games: steam, searching } = useSteam(typed);

  const added = (id: string) => library.some((game) => game.id === id);
  const known: Candidate[] = searchGames(typed).filter((game) => typed || !added(game.id));
  const found: Candidate[] = steam.map((game) => ({ ...game, id: gameId(game.title) })).filter((game) => !isKnownGame(game.id));
  const results = [...known, ...found];
  if (typed && !results.some((game) => game.id === gameId(typed))) results.push({ id: gameId(typed), title: typed });

  const add = (game: Candidate, accent?: string) => {
    try {
      select(tracker.addGame(game.title, isKnownGame(game.id) ? null : { hero: game.hero, cover: game.cover, accent }));
      router.dismissTo('/');
    } catch (problem) {
      setError(messageOf(problem));
    }
  };
  // Bilinen oyunun rengi ve görseli bellidir; diğerlerinde önce nasıl görüneceği gösterilir.
  const choose = (game: Candidate) => {
    if (added(game.id)) {
      select(game.id);
      router.dismissTo('/');
    } else if (isKnownGame(game.id)) add(game);
    else setChosen(game);
  };

  if (chosen) return <Preview game={chosen} error={error} onAdd={(accent) => add(chosen, accent)} onBack={() => setChosen(null)} />;
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <ScreenHeader title={t('Oyun ekle')} />
      <View style={styles.search}>
        <Field autoFocus accessibilityLabel={t('Oyun adı')} maxLength={80} value={query} onChangeText={setQuery} placeholder={t('Oyunun adını yaz')} returnKeyType="search" />
        {error !== '' && <Body accessibilityRole="alert" tone="accent">{error}</Body>}
      </View>
      <FlatList
        data={results}
        keyExtractor={(game) => game.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        renderItem={({ item }) => (
          <GameTheme game={item}>
            <Pressable accessibilityRole="button" onPress={() => choose(item)} style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}>
              <Cover game={item} width={36} height={52} radius={7} />
              <View style={styles.fill}>
                <Body weight="bold">{item.fullTitle ?? item.title}</Body>
                <Body size={13} tone="muted">{noteFor(item, added(item.id), t)}</Body>
              </View>
            </Pressable>
          </GameTheme>
        )}
        ListFooterComponent={searching ? <Body tone="muted" style={styles.wait}>{t("Steam'de aranıyor…")}</Body> : undefined}
      />
    </KeyboardAvoidingView>
  );
}

/** Listede olmayan oyunun uygulamada nasıl görüneceği ve rengi. */
function Preview({ game, error, onAdd, onBack }: { game: Candidate; error: string; onAdd: (accent: string) => void; onBack: () => void }) {
  const suggested = accentFor(game.title);
  const [accent, setAccent] = useState(suggested);
  const look = { ...game, accent };
  return <GameTheme game={look}><PreviewBody look={look} accents={[suggested, ...ACCENTS.filter((color) => color !== suggested)]} error={error} onAccent={setAccent} onAdd={() => onAdd(accent)} onBack={onBack} /></GameTheme>;
}

type BodyProps = { look: Candidate & { accent: string }; accents: string[]; error: string; onAccent: (accent: string) => void; onAdd: () => void; onBack: () => void };

function PreviewBody({ look, accents, error, onAccent, onAdd, onBack }: BodyProps) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const colors = useTheme();
  return (
    <View style={[styles.preview, { backgroundColor: colors.ground, paddingBottom: insets.bottom + 20 }]}>
      <Backdrop game={look} height={520} fade="now" />
      <View>
        <Title accessibilityRole="header" size={titleSize(look.title, 340, 36)}>{look.title}</Title>
        <Body size={14} tone="muted">{t('Böyle görünecek')}</Body>
      </View>
      <View style={styles.swatches}>
        <Body weight="bold">{t('Rengi')}</Body>
        <View accessibilityRole="radiogroup" style={styles.colors}>
          {accents.map((color, index) => (
            <Pressable
              key={color}
              accessibilityRole="radio"
              accessibilityLabel={index ? t('Renk {n}', { n: index + 1 }) : t('Önerilen renk')}
              aria-checked={color === look.accent}
              onPress={() => onAccent(color)}
              style={[styles.swatch, { borderColor: color === look.accent ? colors.text : 'transparent' }]}
            >
              <View style={[styles.fill, styles.color, { backgroundColor: color }]} />
            </Pressable>
          ))}
        </View>
      </View>
      {error !== '' && <Body accessibilityRole="alert" tone="accent">{error}</Body>}
      <Button label={t('Oyunu ekle')} variant="accent" size="large" onPress={onAdd} />
      <Button label={t('Geri dön')} variant="text" onPress={onBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  search: { paddingHorizontal: GUTTER, gap: 8 },
  list: { paddingHorizontal: GUTTER, paddingTop: 12, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  wait: { paddingVertical: 8 },
  preview: { flex: 1, justifyContent: 'flex-end', gap: 10, paddingHorizontal: GUTTER },
  swatches: { gap: 8, marginTop: 8, marginBottom: 8 },
  colors: { flexDirection: 'row', marginHorizontal: -4 },
  swatch: { flex: 1, height: 40, borderWidth: 2, borderRadius: 11, padding: 3 },
  color: { borderRadius: 8 },
});
