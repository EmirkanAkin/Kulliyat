import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, Share as Sheet, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CODE_LENGTH, CODE_MINUTES, cleanCode, streamUrl, type Member } from '@kulliyat/core';
import { confirm } from '@/components/confirm';
import { Icon, type IconName } from '@/components/icon';
import { CopyButton, ErrorText, useTask } from '@/components/task';
import { Body, Button, Field, Panel, Title } from '@/components/ui';
import { useList, useTheme } from '@/lib/hooks';
import { FONTS, GUTTER, LIST_END } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

type Invite = { code: string; role: 'editor' | 'observer' };
const ROLES = { editor: 'Yoldaş', observer: 'Gözlemci' };
const DEVICES: Record<string, string> = { web: 'Web', desktop: 'Masaüstü', mobile: 'Telefon' };

export default function TogetherScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { connected, role, members, status } = useList();
  const ready = status === 'ready';
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}>
        <Title accessibilityRole="header" size={28}>Birlikte oyna</Title>
        {connected ? (
          <>
            <Body size={14} tone="muted" style={styles.lead}>
              {role === 'observer' ? 'Yoldaşının listesini canlı izliyorsun, değiştiremezsin.' : 'Yoldaşının listesindesin; ikiniz de ekleyip sayabilirsiniz.'} Kendi listen duruyor.
            </Body>
            <Button label="Bağlantıyı kes" icon="unlink" onPress={() => tracker.disconnect()} />
          </>
        ) : (
          <>
            <Body size={14} tone="muted" style={styles.lead}>Bilgisayarını ya da arkadaşını listene bağla; sayılar iki tarafta da aynı anda değişir.</Body>
            <Share ready={ready} members={members} />
            <Connect ready={ready} onConnected={() => router.navigate('/')} />
            <Stream ready={ready} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Share({ ready, members }: { ready: boolean; members: Member[] }) {
  const colors = useTheme();
  const [invite, setInvite] = useState<Invite | null>(null);
  const { busy, error, run } = useTask();
  const share = (role: Invite['role']) => run(async () => setInvite(await tracker.share(role)));

  return (
    <Panel>
      <Body weight="bold">Listeni paylaş</Body>
      {invite ? (
        <>
          <Body size={13} tone="muted">{ROLES[invite.role]} kodu. Öteki cihazda “Kodla bağlan”a yaz. {CODE_MINUTES} dakika geçerli; kurulan bağlantı sen kaldırana kadar sürer.</Body>
          <View accessible accessibilityLabel={`Kod: ${invite.code.split('').join(' ')}`} style={[styles.code, { backgroundColor: colors.ground }]}>
            {invite.code.split('').map((char, index) => <Title key={index} size={30}>{char}</Title>)}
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
          <Body size={14} weight="bold" style={styles.membersTitle}>Listene bağlı cihazlar</Body>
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
      style={({ pressed }) => [styles.invite, { borderColor: colors.edge, opacity: disabled ? 0.5 : pressed ? 0.7 : 1 }]}
    >
      <Icon name={icon} size={18} color={colors.accent} />
      <View style={styles.fill}>
        <Body size={14} weight="bold">{title}</Body>
        <Body size={13} tone="muted">{detail}</Body>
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
      <Body weight="bold">Kodla bağlan</Body>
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

/** Yayın ekranının adresi bilgisayara gönderilir; konsolda oynayan da ölümünü telefondan sayıp yayında gösterir. */
function Stream({ ready }: { ready: boolean }) {
  const { busy, error, run } = useTask();
  const send = (renew: boolean) => run(async () => {
    await Sheet.share({ message: streamUrl(await tracker.streamKey({ renew })) });
  });
  return (
    <Panel>
      <View>
        <Body weight="bold">Yayın ekranı</Body>
        <Body size={13} tone="muted">Ölüm sayın yayında kendiliğinden değişir. Adresi bilgisayarına gönder, OBS&apos;te “Tarayıcı” kaynağına yapıştır. Adresi bilen listeni izleyebilir ama değiştiremez.</Body>
      </View>
      <Button label="Adresi gönder" disabled={busy || !ready} onPress={() => send(false)} />
      <Button label="Adresi değiştir" variant="text" disabled={busy || !ready} onPress={() => confirm('Adres değişsin mi?', 'Eski yayın adresi çalışmaz olur, OBS\'e yenisini yapıştırman gerekir.', 'Değiştir', () => send(true))} />
      <ErrorText>{error}</ErrorText>
    </Panel>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { gap: 12, paddingHorizontal: GUTTER, paddingBottom: LIST_END },
  lead: { marginTop: -10, marginBottom: 4 },
  code: { flexDirection: 'row', justifyContent: 'center', gap: 12, borderRadius: 10, paddingVertical: 10 },
  invite: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 },
  input: { textAlign: 'center', fontFamily: FONTS.title, fontSize: 20, letterSpacing: 6 },
  membersTitle: { marginTop: 8, marginBottom: 6 },
  member: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, paddingVertical: 8 },
});
