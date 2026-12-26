# Külliyat · Mobil

Expo 54 ve React Native. Veri katmanı [`packages/core`](../../packages/core) içindedir.

```bash
cp .env.example .env.local   # Firebase değerlerini doldur
npm install
npm start                    # Expo Go ile aç
npm run build:apk            # EAS'ta APK derler
```

`release.json`, son APK'nın adresini tutar; yayın iş akışı paketi oradan alır.
