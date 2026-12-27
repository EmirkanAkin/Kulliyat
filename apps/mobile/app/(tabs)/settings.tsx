import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RECOVERY_LENGTH, cleanCode, formatRecovery } from '@kulliyat/core';
import { confirm } from '@/components/confirm';
import { CopyButton, ErrorText, useTask } from '@/components/task';
import { Body, Button, Field, Panel, Title } from '@/components/ui';
import { useList, useTheme } from '@/lib/hooks';
import { GUTTER, LIST_END } from '@/lib/theme';
import { tracker } from '@/lib/tracker';
import { VERSION, updateChecker, useUpdate } from '@/lib/updates';

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { connected, status, bosses } = useList();
  const ready = status === 'ready';
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}>
        <Title accessibilityRole="header" size={28}>Ayarlar</Title>
        <Version />
        {connected ? (
          <Body size={14} tone="muted">Kurtarma kodu ve kayıtları silme, yoldaşının listesinden ayrılınca burada çıkar.</Body>
        ) : (
          <>
            <Recovery ready={ready} count={bosses.length} onRecovered={() => router.navigate('/')} />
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
  current: 'Güncel sürümdesin',
  ready: 'Yeni sürüm hazır',
  apk: 'Yeni sürüm çıktı, üstüne kur',
  failed: 'Bakılamadı, bağlantını denetle',
};

function Version() {
  const { status, next, apply } = useUpdate();
  const found = status === 'ready' || status === 'apk';
  return (
    <Panel style={styles.version}>
      <View style={styles.fill}>
        <Body weight="bold">Sürüm {VERSION}</Body>
        <Body accessibilityLiveRegion="polite" size={13} tone={found ? 'accent' : 'muted'}>{status === 'ready' && next ? `${next} sürümü hazır` : VERSION_TEXT[status]}</Body>
      </View>
      {found
        ? <Button label={status === 'apk' ? 'İndir' : 'Güncelle'} variant="accent" onPress={apply} />
        : <Button label="Denetle" icon="refresh" disabled={status === 'checking'} onPress={() => updateChecker.check()} />}
    </Panel>
  );
}

function Recovery({ ready, count, onRecovered }: { ready: boolean; count: number; onRecovered: () => void }) {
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
  const ask = () => count
    ? confirm('Kayıtlar taşınsın mı?', `Koddaki liste bu telefona taşınır. Buradaki ${count} boss kaydının yerine geçer ve o kayıtlara bir daha dönülemez.`, 'Taşı', recover)
    : recover();

  return (
    <Panel>
      <View>
        <Body weight="bold">Kurtarma kodu</Body>
        <Body size={13} tone="muted">Telefon değiştirirsen ya da uygulamayı silersen listen bu kodla geri gelir. Bir yere yaz, kimseyle paylaşma.</Body>
      </View>
      {saved ? (
        <>
          <Title size={20} selectable style={[styles.saved, { backgroundColor: colors.ground }]}>{formatRecovery(saved)}</Title>
          <CopyButton text={formatRecovery(saved)} />
        </>
      ) : (
        <Button label="Kodumu göster" variant="light" disabled={busy || !ready} onPress={() => run(async () => setSaved(await tracker.recoveryCode()))} />
      )}
      <Field
        accessibilityLabel="Kurtarma kodu"
        autoCapitalize="characters"
        autoComplete="off"
        value={formatRecovery(code)}
        onChangeText={(value) => setCode(cleanCode(value, RECOVERY_LENGTH))}
        placeholder="Kodun varsa buraya yaz"
      />
      <ErrorText>{error}</ErrorText>
      {code.length > 0 && <Button label="Kayıtlarımı geri getir" disabled={busy || !ready || code.length !== RECOVERY_LENGTH} onPress={ask} />}
    </Panel>
  );
}

function Erase({ ready, onErased }: { ready: boolean; onErased: () => void }) {
  const { busy, error, run } = useTask();
  const erase = () => run(async () => {
    await tracker.deleteEverything();
    onErased();
    tracker.start();
  });
  return (
    <>
      <Button
        label={busy ? 'Siliniyor…' : 'Bütün kayıtlarımı sil'}
        variant="text"
        disabled={busy || !ready}
        onPress={() => confirm('Her şey silinsin mi?', 'Oyunların, bossların, ölümlerin ve kurtarma kodun sunucudan ve bu telefondan silinir. Listene bağlı cihazlar da ayrılır. Geri alınamaz.', 'Hepsini sil', erase)}
      />
      <ErrorText>{error}</ErrorText>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { gap: 12, paddingHorizontal: GUTTER, paddingBottom: LIST_END },
  version: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  saved: { textAlign: 'center', borderRadius: 10, paddingVertical: 10, overflow: 'hidden' },
});
