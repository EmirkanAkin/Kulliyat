import { Alert, Platform } from 'react-native';
import { isCatalogBoss, t, type Boss, type LibraryGame } from '@kulliyat/core';
import { tracker } from '@/lib/tracker';

export function confirm(title: string, message: string, action: string, onConfirm: () => void) {
  // React Native'in uyarı penceresi tarayıcıda çalışmaz.
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [{ text: t('Vazgeç'), style: 'cancel' }, { text: action, style: 'destructive', onPress: onConfirm }]);
}

export function confirmRemove(boss: Boss, onRemoved?: () => void) {
  const known = isCatalogBoss(boss.game, boss.name);
  const message = [t('{n} ölüm ve bütün geçmişi silinir.', { n: boss.deaths }), known && t('Bossu istediğin zaman yeniden ekleyebilirsin.')].filter(Boolean).join(' ');
  confirm(t('{name} silinsin mi?', { name: boss.name }), message, t('Sil'), () => {
    onRemoved?.();
    tracker.removeBoss(boss.id);
  });
}

export function confirmGame(game: LibraryGame) {
  const recorded = [game, ...game.runs].flatMap((run) => run.bosses).filter((boss) => boss.recorded).length;
  confirm(t('{title} kaldırılsın mı?', { title: game.title }), recorded ? t('Bu oyundaki {n} boss kaydı ve {deaths} ölüm silinir.', { n: recorded, deaths: game.allDeaths }) : t('Oyunu istediğin zaman yeniden ekleyebilirsin.'), t('Kaldır'), () => tracker.removeGame(game.id));
}

export function confirmRun(game: LibraryGame) {
  confirm(t('Yeni tur başlasın mı?'), t('Şimdiki sayılar {n}. tur olarak durur. Bosslar sıfırdan başlar, notların kalır.', { n: game.runs.length + 1 }), t('Başlat'), () => tracker.startRun(game.id));
}
