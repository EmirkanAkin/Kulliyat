import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, Share as Sheet, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CODE_LENGTH, cleanCode, formatDate, streamUrl, type Invite, type Member } from '@kulliyat/core';
import { confirm } from '@/components/confirm';
import { Icon, type IconName } from '@/components/icon';
import { CopyButton, ErrorText, useTask } from '@/components/task';
import { Body, Button, Field, Panel, Title } from '@/components/ui';
import { useList, useTheme } from '@/lib/hooks';
import { useT } from '@/lib/language';
import { FONTS, GUTTER, LIST_END } from '@/lib/theme';
import { tracker } from '@/lib/tracker';

const ROLES = { editor: 'Yoldaş', observer: 'Gözlemci' };
const CODES = { editor: 'Yoldaş kodu', observer: 'Gözlemci kodu' };
const DEVICES: Record<string, string> = { web: 'Web', desktop: 'Masaüstü', mobile: 'Telefon' };

export default function TogetherScreen() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { connected, role, members, status, invite } = useList();
  const ready = status === 'ready';
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}>
        <Title accessibilityRole="header" size={28}>{t('Birlikte oyna')}</Title>
        {connected ? (
          <>
            <Body size={14} tone="muted" style={styles.lead}>
              {role === 'observer' ? t('Yoldaşının listesini canlı izliyorsun, değiştiremezsin.') : t('Yoldaşının listesindesin; ikiniz de ekleyip sayabilirsiniz.')} {t('Kendi listen duruyor.')}
            </Body>
            <Button label={t('Bağlantıyı kes')} icon="unlink" onPress={() => tracker.disconnect()} />
          </>
        ) : (
          <>
            <Body size={14} tone="muted" style={styles.lead}>{t('Bilgisayarını ya da arkadaşını listene bağla; sayılar iki tarafta da aynı anda değişir.')}</Body>
            <Share ready={ready} members={members} invite={invite} />
            <Connect ready={ready} onConnected={() => router.navigate('/')} />
            <Stream ready={ready} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Share({ ready, members, invite }: { ready: boolean; members: Member[]; invite: Invite | null }) {
  const t = useT();
  const colors = useTheme();
  const { busy, error, run } = useTask();
  const share = (role: Invite['role']) => run(() => tracker.openInvite(role));
  // Başka sekmeye geçilince kod silinir. Kodu göndermek için başka uygulamaya geçmek kapatmaz.
  useFocusEffect(useCallback(() => () => tracker.closeInvite(), []));

  return (
    <Panel>
      <Body weight="bold">{t('Listeni paylaş')}</Body>
      {invite ? (
        <>
          <View>
            <Body size={14} weight="medium">{t(CODES[invite.role])}</Body>
            <Body size={13} tone="muted">{t('Öteki cihazda “Kodla bağlan”a bu kodu yaz. Kod bu ekran açıkken çalışır; kapatınca silinir, bağlananlar kalır.')}</Body>
          </View>
          <View accessible accessibilityLabel={t('Kod: {code}', { code: invite.code.split('').join(' ') })} style={[styles.code, { backgroundColor: colors.ground }]}>
            {invite.code.split('').map((char, index) => <Title key={index} size={30}>{char}</Title>)}
          </View>
          <CopyButton key={invite.code} text={invite.code} variant="accent" />
          <Button label={t('Kapat')} onPress={() => tracker.closeInvite()} />
        </>
      ) : (
        <>
          <InviteButton icon="users" title={t('Birlikte sayalım')} detail={t('Karşı taraf da ekler ve sayar')} disabled={busy || !ready} onPress={() => share('editor')} />
          <InviteButton icon="eye" title={t('Yalnız izlesin')} detail={t('Canlı görür, değiştiremez')} disabled={busy || !ready} onPress={() => share('observer')} />
        </>
      )}
      <ErrorText>{error}</ErrorText>

      {members.length > 0 && (
        <View>
          <Body size={14} weight="bold" style={styles.membersTitle}>{t('Listene bağlı cihazlar')}</Body>
          {members.map((member) => (
            <View key={member.uid} style={[styles.member, { borderColor: colors.line }]}>
              <View style={styles.fill}>
                <Body>{t(DEVICES[member.device] ?? 'Cihaz')}, {t(ROLES[member.role])}</Body>
                <Body size={13} tone="muted">{formatDate(member.joinedAt)}</Body>
              </View>
              <Button label={t('Kaldır')} onPress={() => tracker.removeMember(member.uid)} />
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
      style={({ pressed }) => [styles.invite, { backgroundColor: colors.raised, borderColor: colors.edge, opacity: disabled ? 0.5 : pressed ? 0.7 : 1 }]}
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
  const t = useT();
  const [code, setCode] = useState('');
  const { busy, error, run } = useTask();
  const connect = () => run(async () => {
    await tracker.connect(code);
    onConnected();
  });

  return (
    <Panel>
      <Body weight="bold">{t('Kodla bağlan')}</Body>
      <Field
        accessibilityLabel={t('{n} karakterli kod', { n: CODE_LENGTH })}
        autoCapitalize="characters"
        autoComplete="off"
        value={code}
        onChangeText={(value) => setCode(cleanCode(value))}
        placeholder={'•'.repeat(CODE_LENGTH)}
        style={styles.input}
      />
      <ErrorText>{error}</ErrorText>
      <Button label={busy ? t('Bağlanıyor…') : t('Bağlan')} variant="accent" disabled={!ready || busy || code.length !== CODE_LENGTH} onPress={connect} />
    </Panel>
  );
}

/** Yayın ekranının adresi bilgisayara gönderilir; konsolda oynayan da ölümünü telefondan sayıp yayında gösterir. */
function Stream({ ready }: { ready: boolean }) {
  const t = useT();
  const { busy, error, run } = useTask();
  const send = (renew: boolean) => run(async () => {
    await Sheet.share({ message: streamUrl(await tracker.streamKey({ renew })) });
  });
  return (
    <Panel>
      <View>
        <Body weight="bold">{t('Yayın ekranı')}</Body>
        <Body size={13} tone="muted">{t("Ölüm sayın yayında kendiliğinden değişir. Adresi bilgisayarına gönder, OBS'te “Tarayıcı” kaynağına yapıştır. Adresi bilen listeni izleyebilir ama değiştiremez.")}</Body>
      </View>
      <Button label={t('Adresi gönder')} disabled={busy || !ready} onPress={() => send(false)} />
      <Button label={t('Adresi değiştir')} disabled={busy || !ready} onPress={() => confirm(t('Adres değişsin mi?'), t("Eski yayın adresi çalışmaz olur, OBS'e yenisini yapıştırman gerekir."), t('Değiştir'), () => send(true))} />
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
