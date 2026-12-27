import { useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { messageOf } from '@/lib/actions';
import { useT } from '@/lib/language';
import { Body, Button } from './ui';

/** Düğmenin arkasındaki iş: sürerken kilitler, hata olursa mesajını verir. */
export function useTask() {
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

export const ErrorText = ({ children }: { children: string }) => (children ? <Body accessibilityRole="alert" size={14} tone="accent">{children}</Body> : null);

export function CopyButton({ text, variant }: { text: string; variant?: 'accent' }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  return (
    <Button
      label={copied ? t('Kopyalandı') : t('Kodu kopyala')}
      icon={copied ? 'check' : 'copy'}
      variant={variant}
      onPress={() => Clipboard.setStringAsync(text).then(() => setCopied(true), () => setCopied(false))}
    />
  );
}
