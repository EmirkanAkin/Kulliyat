# Külliyat · Mobil

Expo 58 ve React Native. Veri katmanı [`packages/core`](../../packages/core) içindedir.

```bash
cp .env.example .env.local   # Firebase değerlerini doldur
npm install
npm start                    # Expo Go ile aç
npm run guncelle -- "Not"    # Uygulama içi güncelleme yayınlar
npm run build:apk            # Yalnız yerel parçalar değişince: EAS'ta APK derler
```

`release.json`, son APK'nın adresini ve SHA-256 özetini tutar; yayın iş akışı paketi oradan alır ve özetini denetler.
