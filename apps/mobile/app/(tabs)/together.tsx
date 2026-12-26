import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CODE_LENGTH, CODE_MINUTES, RECOVERY_LENGTH, cleanCode, formatRecovery, type Member } from '@kulliyat/core';
import { confirm } from '@/components/confirm';
import { Icon, type IconName } from '@/components/icon';
import { Body, Button, Field, Panel, Title } from '@/components/ui';
import { messageOf } from '@/lib/actions';
import { useList, useTheme } from '@/lib/hooks';
import { BAR_SPACE, FONTS, GUTTER } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

type Invite = { code: string; role: 'editor' | 'observer' };
const ROLES = { editor: 'Yoldaş', observer: 'Gözlemci' };
const DEVICES: Record<string, string> = { web: 'Web', desktop: 'Masaüstü', mobile: 'Telefon' };

/** Düğmenin arkasındaki iş: sürerken kilitler, hata olursa mesajını verir. */
function useTask() {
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
  return { busy, error, run };
}

export default function TogetherScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { connected, role, members, status, bosses } = useList();
  const ready = status === 'ready';
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + BAR_SPACE + 12 }]}>
        <Title accessibilityRole="header" size={48}>Birlikte oyna</Title>
        {connected ? (
          <>
            <Body tone="muted" size={16} style={styles.lead}>
              {role === 'observer' ? 'Yoldaşının listesini canlı izliyorsun, değiştiremezsin.' : 'Yoldaşının listesindesin; ikiniz de ekleyip sayabilirsiniz.'} Kendi listen duruyor.
            </Body>
            <Button label="Bağlantıyı kes" icon="unlink" size="large" onPress={() => tracker.disconnect()} />
          </>
        ) : (
          <>
            <Body tone="muted" size={16} style={styles.lead}>Bilgisayarını ya da arkadaşını listene bağla; sayılar iki tarafta da aynı anda değişir.</Body>
            <Share ready={ready} members={members} />
            <Connect ready={ready} onConnected={() => router.navigate('/')} />
            <Recovery ready={ready} count={bosses.length} onRecovered={() => router.navigate('/')} />
            <Erase ready={ready} onErased={() => router.navigate('/')} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const ErrorText = ({ children }: { children: string }) => (children ? <Body accessibilityRole="alert" tone="accent">{children}</Body> : null);

function CopyButton({ text, variant }: { text: string; variant?: 'accent' }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      label={copied ? 'Kopyalandı' : 'Kodu kopyala'}
      icon={copied ? 'check' : 'copy'}
      variant={variant}
      onPress={() => Clipboard.setStringAsync(text).then(() => setCopied(true), () => setCopied(false))}
    />
  );
}

function Share({ ready, members }: { ready: boolean; members: Member[] }) {
  const colors = useTheme();
  const [invite, setInvite] = useState<Invite | null>(null);
  const { busy, error, run } = useTask();
  const share = (role: Invite['role']) => run(async () => setInvite(await tracker.share(role)));

  return (
    <Panel>
      <Title size={28}>Listeni paylaş</Title>
      {invite ? (
        <>
          <Body tone="muted">{ROLES[invite.role]} kodu. Öteki cihazda “Kodla bağlan”a yaz. {CODE_MINUTES} dakika geçerli; kurulan bağlantı sen kaldırana kadar sürer.</Body>
          <View accessible accessibilityLabel={`Kod: ${invite.code.split('').join(' ')}`} style={[styles.code, { backgroundColor: colors.ground }]}>
            {invite.code.split('').map((char, index) => <Title key={index} size={42}>{char}</Title>)}
          </View>
          <CopyButton text={invite.code} variant="accent" />
          <Button label="Yeni kod" onPress={() => setInvite(null)} />
        </>
      ) : (
        <>
          <InviteButton icon="users" title="Birlikte sayalım" detail="Karşı taraf da ekler ve sayar" disabled={busy || !ready} onPress={() => share('editor')} />
          <InviteButton icon="eye" title="Yalnız izlesin" detail="Canlı görür, değiştiremez" disabled={busy || !ready} onPress={() => share('observer')} />
        </>
      )}
      <ErrorText>{error}</ErrorText>

      {members.length > 0 && (
        <View>
          <Body weight="bold" style={styles.membersTitle}>Listene bağlı cihazlar</Body>
          {members.map((member) => (
            <View key={member.uid} style={[styles.member, { borderColor: colors.line }]}>
              <View style={styles.fill}>
                <Body>{DEVICES[member.device] ?? 'Cihaz'}, {ROLES[member.role]}</Body>
                <Body size={13} tone="muted">{new Date(member.joinedAt).toLocaleDateString('tr-TR')}</Body>
              </View>
              <Button label="Kaldır" onPress={() => tracker.removeMember(member.uid)} />
            </View>
          ))}
        </View>
      )}
    </Panel>
  );
}

function InviteButton({ icon, title, detail, disabled, onPress }: { icon: IconName; title: string; detail: string; disabled: boolean; onPress: () => void }) {
  const colors = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.invite, { borderColor: colors.muted, opacity: disabled ? 0.5 : pressed ? 0.7 : 1 }]}
    >
      <Icon name={icon} size={22} color={colors.accent} />
      <View style={styles.fill}>
        <Body size={16} weight="bold">{title}</Body>
        <Body size={14} tone="muted">{detail}</Body>
      </View>
    </Pressable>
  );
}

function Connect({ ready, onConnected }: { ready: boolean; onConnected: () => void }) {
  const [code, setCode] = useState('');
  const { busy, error, run } = useTask();
  const connect = () => run(async () => {
    await tracker.connect(code);
    onConnected();
  });

  return (
    <Panel>
      <Title size={28}>Kodla bağlan</Title>
      <Field
        accessibilityLabel={`${CODE_LENGTH} karakterli kod`}
        autoCapitalize="characters"
        autoComplete="off"
        value={code}
        onChangeText={(value) => setCode(cleanCode(value))}
        placeholder={'•'.repeat(CODE_LENGTH)}
        style={styles.input}
      />
      <ErrorText>{error}</ErrorText>
      <Button label={busy ? 'Bağlanıyor…' : 'Bağlan'} variant="accent" disabled={!ready || busy || code.length !== CODE_LENGTH} onPress={connect} />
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
      <Title size={28}>Kayıtların kaybolmasın</Title>
      <Body tone="muted">Telefon değiştirirsen ya da uygulamayı silersen listen kurtarma koduyla geri gelir. Kodu bir yere yaz ve kimseyle paylaşma.</Body>
      {saved ? (
        <>
          <Title size={24} selectable style={[styles.saved, { backgroundColor: colors.ground }]}>{formatRecovery(saved)}</Title>
          <CopyButton text={formatRecovery(saved)} />
        </>
      ) : (
        <Button label="Kurtarma kodumu göster" variant="accent" disabled={busy || !ready} onPress={() => run(async () => setSaved(await tracker.recoveryCode()))} />
      )}
      <Field
        accessibilityLabel="Kurtarma kodu"
        autoCapitalize="characters"
        autoComplete="off"
        value={formatRecovery(code)}
        onChangeText={(value) => setCode(cleanCode(value, RECOVERY_LENGTH))}
        placeholder="Kurtarma kodun varsa yaz"
        style={styles.recovery}
      />
      <ErrorText>{error}</ErrorText>
      <Button label="Kayıtlarımı geri getir" disabled={busy || !ready || code.length !== RECOVERY_LENGTH} onPress={ask} />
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
        disabled={busy || !ready}
        onPress={() => confirm('Her şey silinsin mi?', 'Oyunların, bossların, ölümlerin ve kurtarma kodun sunucudan ve bu telefondan silinir. Listene bağlı cihazlar da ayrılır. Geri alınamaz.', 'Hepsini sil', erase)}
      />
      <ErrorText>{error}</ErrorText>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { gap: 14, paddingHorizontal: GUTTER },
  lead: { marginTop: -14, marginBottom: 8 },
  code: { flexDirection: 'row', justifyContent: 'center', gap: 16, borderRadius: 14, paddingVertical: 14 },
  invite: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 16, borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 10 },
  input: { minHeight: 62, textAlign: 'center', fontFamily: FONTS.title, fontSize: 30, letterSpacing: 8 },
  recovery: { textAlign: 'center' },
  saved: { textAlign: 'center', borderRadius: 14, paddingVertical: 14, overflow: 'hidden' },
  membersTitle: { marginTop: 8, marginBottom: 6 },
  member: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, paddingVertical: 8 },
});
