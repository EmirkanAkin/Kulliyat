import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CODE_LENGTH, CODE_MINUTES, RECOVERY_LENGTH, cleanCode, formatRecovery, type Member } from '@kulliyat/core';
import { confirm } from '@/components/confirm';
import { Body, Button, IconButton, Panel, ScreenHeader, Title } from '@/components/ui';
import { useTheme, useTracker } from '@/lib/hooks';
import { SERIF } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

type Invite = { code: string; role: 'editor' | 'observer' };
const ROLES = { editor: 'Yoldaş', observer: 'Gözlemci' };
const DEVICES: Record<string, string> = { web: 'Web', desktop: 'Masaüstü', mobile: 'Telefon' };
const messageOf = (error: unknown) => (error instanceof Error ? error.message : 'Bir sorun oluştu.');

export default function PairingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { connected, role, members, status, bosses } = useTracker();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
      <ScreenHeader title="Ruh çağırma" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        {connected ? (
          <Panel>
            <Title size={18}>Başka bir dünyaya bağlısın</Title>
            <Body tone="muted">
              {role === 'observer' ? 'Gözlemci olarak ilerlemeyi canlı izliyorsun.' : 'Yoldaş olarak birlikte ekleyip işaretliyorsunuz.'} Kendi kayıtların duruyor.
            </Body>
            <Button
              label="Kendi dünyama dön"
              icon="unlink"
              onPress={async () => {
                await tracker.disconnect();
                router.back();
              }}
            />
          </Panel>
        ) : (
          <>
            <Share ready={status === 'ready'} />
            <Connect ready={status === 'ready'} onConnected={() => router.back()} />
            {members.length > 0 && <Members members={members} />}
            <Recovery ready={status === 'ready'} count={bosses.length} onRecovered={() => router.back()} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Share({ ready }: { ready: boolean }) {
  const { colors } = useTheme();
  const [invite, setInvite] = useState<Invite | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const share = async (role: Invite['role']) => {
    setBusy(true);
    setError('');
    setCopied(false);
    try {
      setInvite(await tracker.share(role));
    } catch (problem) {
      setError(messageOf(problem));
    }
    setBusy(false);
  };

  return (
    <Panel>
      <Title size={18}>Kendi dünyanı paylaş</Title>
      {invite ? (
        <>
          <Body tone="gold">{ROLES[invite.role]} daveti</Body>
          <View accessible accessibilityLabel={`Kod: ${invite.code.split('').join(' ')}`} style={styles.code}>
            {invite.code.split('').map((char, index) => (
              <View key={index} style={[styles.tile, { borderColor: colors.gold, backgroundColor: colors.raised }]}>
                <Title size={26} style={{ color: colors.gold }}>{char}</Title>
              </View>
            ))}
          </View>
          <Button label={copied ? 'Kopyalandı' : 'Kodu kopyala'} icon={copied ? 'check' : 'copy'} onPress={() => Clipboard.setStringAsync(invite.code).then(setCopied, () => setCopied(false))} />
          <Body size={13} tone="muted">
            Diğer cihazda “Mühre bağlan” bölümüne bu kodu gir. Kod {CODE_MINUTES} dakika geçerlidir; kurulan bağlantı sen kaldırana kadar sürer.
          </Body>
          <Button label="Başka bir davet oluştur" onPress={() => setInvite(null)} />
        </>
      ) : (
        <>
          <Button label="Yoldaş daveti" detail="Seninle birlikte ekler ve işaretler" icon="shield" disabled={busy || !ready} onPress={() => share('editor')} style={styles.start} />
          <Button label="Gözlemci daveti" detail="Yalnız izler, değiştiremez" icon="eye" disabled={busy || !ready} onPress={() => share('observer')} style={styles.start} />
        </>
      )}
      {error !== '' && <Body accessibilityRole="alert" tone="death">{error}</Body>}
    </Panel>
  );
}

function Connect({ ready, onConnected }: { ready: boolean; onConnected: () => void }) {
  const { colors } = useTheme();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const connect = async () => {
    setBusy(true);
    setError('');
    try {
      await tracker.connect(code);
      onConnected();
    } catch (problem) {
      setError(messageOf(problem));
      setBusy(false);
    }
  };

  return (
    <Panel>
      <Title size={18}>Mühre bağlan</Title>
      <Body tone="muted">Sana verilen {CODE_LENGTH} karakterli kodu gir.</Body>
      <TextInput
        accessibilityLabel="Mühür kodu"
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect={false}
        value={code}
        onChangeText={(value) => setCode(cleanCode(value))}
        placeholder={'•'.repeat(CODE_LENGTH)}
        placeholderTextColor={colors.muted}
        style={[styles.input, { color: colors.gold, backgroundColor: colors.raised, borderColor: error ? colors.death : colors.border }]}
      />
      {error !== '' && <Body accessibilityRole="alert" tone="death">{error}</Body>}
      <Button label={busy ? 'Bağlanıyor…' : 'Bağlan'} icon="link" variant="primary" disabled={!ready || busy || code.length !== CODE_LENGTH} onPress={connect} />
    </Panel>
  );
}

function Recovery({ ready, count, onRecovered }: { ready: boolean; count: number; onRecovered: () => void }) {
  const { colors } = useTheme();
  const [saved, setSaved] = useState('');
  const [copied, setCopied] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (problem) {
      setError(messageOf(problem));
    }
    setBusy(false);
  };
  const recover = () => run(async () => {
    await tracker.recover(code);
    onRecovered();
  });
  const ask = () => count
    ? confirm('Kayıtlar taşınsın mı?', `Koddaki liste bu telefona taşınır. Buradaki ${count} boss kaydının yerine geçer ve o kayıtlara bir daha dönülemez.`, 'Taşı', recover)
    : recover();

  return (
    <Panel>
      <Title size={18}>Kayıtlarını kaybetme</Title>
      <Body tone="muted">Telefon değiştirirsen ya da uygulamayı silersen listen kurtarma koduyla geri gelir. Kodu bir yere yaz ve kimseyle paylaşma.</Body>
      {saved ? (
        <>
          <Title size={19} selectable style={{ color: colors.gold, textAlign: 'center' }}>{formatRecovery(saved)}</Title>
          <Button label={copied ? 'Kopyalandı' : 'Kodu kopyala'} icon={copied ? 'check' : 'copy'} onPress={() => Clipboard.setStringAsync(formatRecovery(saved)).then(setCopied, () => setCopied(false))} />
        </>
      ) : (
        <Button label="Kurtarma kodumu göster" icon="shield" disabled={busy || !ready} onPress={() => run(async () => setSaved(await tracker.recoveryCode()))} />
      )}
      <TextInput
        accessibilityLabel="Kurtarma kodu"
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect={false}
        value={formatRecovery(code)}
        onChangeText={(value) => setCode(cleanCode(value, RECOVERY_LENGTH))}
        placeholder="Kurtarma kodun varsa yaz"
        placeholderTextColor={colors.muted}
        style={[styles.recovery, { color: colors.gold, backgroundColor: colors.raised, borderColor: colors.border }]}
      />
      {error !== '' && <Body accessibilityRole="alert" tone="death">{error}</Body>}
      <Button label="Kayıtlarımı geri getir" icon="rotate-ccw" disabled={busy || !ready || code.length !== RECOVERY_LENGTH} onPress={ask} />
    </Panel>
  );
}

function Members({ members }: { members: Member[] }) {
  return (
    <Panel>
      <Title size={18}>Dünyana bağlı cihazlar</Title>
      {members.map((member) => (
        <View key={member.uid} style={styles.member}>
          <View style={styles.fill}>
            <Body bold>{DEVICES[member.device] ?? 'Cihaz'} · {ROLES[member.role]}</Body>
            <Body size={13} tone="muted">{new Date(member.joinedAt).toLocaleDateString('tr-TR')}</Body>
          </View>
          <IconButton icon="x" label="Bağlantıyı kaldır" onPress={() => tracker.removeMember(member.uid)} />
        </View>
      ))}
    </Panel>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 16, gap: 16 },
  start: { justifyContent: 'flex-start' },
  code: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  tile: { flex: 1, maxWidth: 52, height: 58, borderWidth: 1, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 60, borderWidth: 1, borderRadius: 6, textAlign: 'center', fontSize: 26, letterSpacing: 8, fontFamily: SERIF },
  recovery: { minHeight: 52, borderWidth: 1, borderRadius: 6, textAlign: 'center', fontSize: 16 },
  member: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
