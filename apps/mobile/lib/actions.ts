import * as Haptics from 'expo-haptics';
import { t, type BossRef } from '@kulliyat/core';
import { tracker } from './tracker';

// Telefon titreşimi kapalıysa ya da tarayıcıdaysa sessizce geçilir.
export const die = (boss: BossRef) => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  tracker.addDeath(boss);
};
export const slay = (boss: BossRef) => {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  tracker.slay(boss);
};
export const messageOf = (error: unknown) => (error instanceof Error ? error.message : t('Bir sorun oluştu.'));
