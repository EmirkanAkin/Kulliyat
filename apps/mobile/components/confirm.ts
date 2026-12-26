import { Alert, Platform } from 'react-native';
import { isCatalogBoss, type Boss, type LibraryGame } from '@kulliyat/core';
import { tracker } from '@/lib/tracker';

export function confirm(title: string, message: string, action: string, onConfirm: () => void) {
  // React Native'in uyarı penceresi tarayıcıda çalışmaz.
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [{ text: 'Vazgeç', style: 'cancel' }, { text: action, style: 'destructive', onPress: onConfirm }]);
}

export function confirmRemove(boss: Boss, onRemoved?: () => void) {
  const known = isCatalogBoss(boss.game, boss.name);
  confirm(`${boss.name} silinsin mi?`, `${boss.deaths} ölüm ve bütün geçmişi silinir.${known ? ' Bossu istediğin zaman yeniden ekleyebilirsin.' : ''}`, 'Sil', () => {
    onRemoved?.();
    tracker.removeBoss(boss.id);
  });
}

export function confirmGame(game: LibraryGame) {
  const recorded = game.bosses.filter((boss) => boss.recorded).length;
  confirm(`${game.title} kaldırılsın mı?`, recorded ? `Bu oyundaki ${recorded} boss kaydı ve ${game.deaths} ölüm silinir.` : 'Oyunu istediğin zaman yeniden ekleyebilirsin.', 'Kaldır', () => tracker.removeGame(game.id));
}
