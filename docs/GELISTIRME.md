# Geliştirme

## Emülatörle çalıştırma
Node.js 24+ (npm 11+), Java 25+ ve [Firebase CLI](https://firebase.google.com/docs/cli) kur.

```bash
npm install
npm run emulators                  # 1. terminal

cd apps/web                        # 2. terminal (ya da apps/desktop)
npm install
cp .env.example .env.local         # NEXT_PUBLIC_EMULATOR=1 yap
npm run dev
```

Mobil için `apps/mobile` içinde `EXPO_PUBLIC_EMULATOR` değerine bilgisayarının ağ adresini yaz, `npm start` çalıştır.

| Komut (kökte) | İşi |
| --- | --- |
| `npm test` | Çekirdek testleri |
| `npm run test:emulator` | Güvenlik kuralları ve üç cihazlı eşleşme testleri |

## Kodun haritası
| Klasör | İçeriği |
| --- | --- |
| [`packages/core`](../packages/core) | Ortak çekirdek: veri düzeni, eşleşme, istatistik. Oyun ve boss listeleri [`src/data`](../packages/core/src/data) içinde. Bağımlılığı yoktur |
| [`apps/web`](../apps/web) | Next.js 16, React 19, Tailwind CSS 4 |
| [`apps/desktop`](../apps/desktop) | Electron 43 ([`electron`](../apps/desktop/electron)) ve Next.js |
| [`apps/mobile`](../apps/mobile) | Expo 58, React Native 0.88 |
| [`firebase`](../firebase) | Kimin neyi okuyup yazabileceği |

Her boss ayrı bir kayıttır ve ölümler toplama işlemiyle yazılır; iki cihaz aynı anda ölüm eklediğinde ikisi de sayılır.

## Yeni sürüm
- **Mobil:** `package.json` ve `app.json` sürümünü artır (Ayarlar'da bu yazar), commit et, `apps/mobile` içinde `npm run guncelle -- "Ne değişti"` çalıştır. Telefonlar uygulama içinden alır.
- **Masaüstü:** `apps/desktop/package.json` sürümünü artır, `CHANGELOG.md` başına yeni bölümü yaz, `v2.3.0` gibi bir etiket
  gönder. GitHub Actions paketi derler; açık uygulamalar yeni sürümü kendisi bulur.
- **Mobilde yerel bir parça değiştiyse** (`npm run lint` bunu söyler): `app.json` içindeki `runtimeVersion` ve `versionCode` değerlerini birer artır,
  `node scripts/apk-imza.mjs --yaz` ve `npm run build:apk` çalıştır, APK adresini ve aynı `runtime` değerini
  `release.json` dosyasına yaz, sonra etiketi gönder.
