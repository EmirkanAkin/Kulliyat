import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LANGUAGES, RECOVERY_LENGTH, cleanCode, formatRecovery, type Language } from '@kulliyat/core';
import { confirm } from '@/components/confirm';
import { CopyButton, ErrorText, useTask } from '@/components/task';
import { Body, Button, Field, Panel, Title } from '@/components/ui';
import { useList, useTheme } from '@/lib/hooks';
import { chooseLanguage, useLanguage, useT } from '@/lib/language';
import { GUTTER, HIT, LIST_END } from '@/lib/theme';
import { tracker } from '@/lib/tracker';
import { VERSION, updateChecker, useUpdate } from '@/lib/updates';

export default function SettingsScreen() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { connected, status, bosses, past } = useList();
  const ready = status === 'ready';
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}>
        <Title accessibilityRole="header" size={28}>{t('Ayarlar')}</Title>
        <Version />
        <LanguageChoice />
        {connected ? (
          <Body size={14} tone="muted">{t('Kurtarma kodu ve kayıtları silme, yoldaşının listesinden ayrılınca burada çıkar.')}</Body>
        ) : (
          <>
            <Recovery ready={ready} count={bosses.length + past.length} onRecovered={() => router.navigate('/')} />
            <Erase ready={ready} onErased={() => router.navigate('/')} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const VERSION_TEXT = {
  idle: 'Yenisi var mı bak',
  checking: 'Bakılıyor…',
  downloading: 'Yeni sürüm iniyor…',
  current: 'Güncel sürümdesin',
  ready: 'Yeni sürüm hazır',
  apk: 'Yeni sürüm çıktı, üstüne kur',
  failed: 'Bakılamadı, bağlantını denetle',
};

function Version() {
  const t = useT();
  const { status, next, apply } = useUpdate();
  const found = status === 'ready' || status === 'apk';
  return (
    <Panel style={styles.version}>
      <View style={styles.fill}>
        <Body weight="bold">{t('Sürüm {version}', { version: VERSION })}</Body>
        <Body accessibilityLiveRegion="polite" size={13} tone={found ? 'accent' : 'muted'}>{status === 'ready' && next ? t('{version} sürümü hazır', { version: next }) : t(VERSION_TEXT[status])}</Body>
      </View>
      {found
        ? <Button label={status === 'apk' ? t('İndir') : t('Güncelle')} variant="accent" onPress={apply} />
        : <Button label={t('Denetle')} icon="refresh" disabled={status === 'checking' || status === 'downloading'} onPress={() => updateChecker.check()} />}
    </Panel>
  );
}

function LanguageChoice() {
  const t = useT();
  const colors = useTheme();
  const current = useLanguage();
  return (
    <Panel style={styles.version}>
      <Body weight="bold" style={styles.fill}>{t('Dil')}</Body>
      <View style={[styles.languages, { backgroundColor: colors.raised, borderColor: colors.edge }]}>
        {(Object.entries(LANGUAGES) as [Language, string][]).map(([id, name]) => (
          <Pressable key={`${id}-${id === current}`} accessibilityRole="button" accessibilityLanguage={id} aria-selected={id === current} hitSlop={{ top: HIT, bottom: HIT }} onPress={() => chooseLanguage(id)} style={[styles.language, { backgroundColor: id === current ? colors.text : colors.raised }]}>
            <Body size={13} weight="medium" style={{ color: id === current ? colors.ground : colors.text }}>{name}</Body>
          </Pressable>
        ))}
      </View>
    </Panel>
  );
}

function Recovery({ ready, count, onRecovered }: { ready: boolean; count: number; onRecovered: () => void }) {
  const t = useT();
  const colors = useTheme();
  const [saved, setSaved] = useState('');
  const [code, setCode] = useState('');
  const { busy, error, run } = useTask();

  const recover = () => run(async () => {
    await tracker.recover(code);
    setCode('');
    setSaved('');
    onRecovered();
  });
  const renew = () => confirm(t('Kod yenilensin mi?'), t('Eski kod bir daha çalışmaz. Yeni kodu bir yere yaz.'), t('Yenile'), () => run(async () => setSaved(await tracker.recoveryCode({ renew: true }))));
  const ask = () => count
    ? confirm(t('Kayıtlar taşınsın mı?'), t('Koddaki liste bu telefona taşınır. Buradaki {n} boss kaydının yerine geçer ve o kayıtlara bir daha dönülemez.', { n: count }), t('Taşı'), recover)
    : recover();

  return (
    <Panel>
      <View>
        <Body weight="bold">{t('Kurtarma kodu')}</Body>
        <Body size={13} tone="muted">{t('Telefon değiştirirsen ya da uygulamayı silersen listen bu kodla geri gelir. Bir yere yaz, kimseyle paylaşma.')}</Body>
      </View>
      {saved ? (
        <>
          <Title size={20} selectable style={[styles.saved, { backgroundColor: colors.ground }]}>{formatRecovery(saved)}</Title>
          <CopyButton key={saved} text={formatRecovery(saved)} />
          <Button label={t('Kodu yenile')} disabled={busy} onPress={renew} />
        </>
      ) : (
        <Button label={t('Kodumu göster')} variant="light" disabled={busy || !ready} onPress={() => run(async () => setSaved(await tracker.recoveryCode()))} />
      )}
      <Field
        accessibilityLabel={t('Kurtarma kodu')}
        autoCapitalize="characters"
        autoComplete="off"
        value={formatRecovery(code)}
        onChangeText={(value) => setCode(cleanCode(value, RECOVERY_LENGTH))}
        placeholder={t('Kodun varsa buraya yaz')}
      />
      <ErrorText>{error}</ErrorText>
      {code.length > 0 && <Button label={t('Kayıtlarımı geri getir')} disabled={busy || !ready || code.length !== RECOVERY_LENGTH} onPress={ask} />}
    </Panel>
  );
}

function Erase({ ready, onErased }: { ready: boolean; onErased: () => void }) {
  const t = useT();
  const { busy, error, run } = useTask();
  const erase = () => run(async () => {
    await tracker.deleteEverything();
    onErased();
    tracker.start();
  });
  return (
    <>
      <Button
        label={busy ? t('Siliniyor…') : t('Bütün kayıtlarımı sil')}
        disabled={busy || !ready}
        onPress={() => confirm(t('Her şey silinsin mi?'), t('Oyunların, bossların, ölümlerin ve kurtarma kodun sunucudan ve bu telefondan silinir. Listene bağlı cihazlar da ayrılır. Geri alınamaz.'), t('Hepsini sil'), erase)}
      />
      <ErrorText>{error}</ErrorText>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { gap: 12, paddingHorizontal: GUTTER, paddingBottom: LIST_END },
  version: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  languages: { flexDirection: 'row', borderRadius: 10, borderWidth: 1, padding: 2 },
  language: { minHeight: 32, justifyContent: 'center', borderRadius: 8, paddingHorizontal: 14 },
  saved: { textAlign: 'center', borderRadius: 10, paddingVertical: 10, overflow: 'hidden' },
});
