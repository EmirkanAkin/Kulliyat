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
| [`packages/ui`](../packages/ui) | Web ve masaüstünün ortak ekran parçaları: boss ekranı ve listesi, oyun şeridi, oyun ekleme, istatistik, eşleşme, not, yedek. Buradaki bir değişiklik ikisine de gider; telefon bunu kullanmaz. Ortak renk ve düğmeler [`base.css`](../packages/ui/src/base.css) içindedir |
| [`apps/web`](../apps/web) | Next.js 16, React 19, Tailwind CSS 4 |
| [`apps/desktop`](../apps/desktop) | Electron 43 ([`electron`](../apps/desktop/electron)) ve Next.js |
| [`apps/mobile`](../apps/mobile) | Expo 58, React Native 0.88 |
| [`firebase`](../firebase) | Güvenlik kuralları (kimin neyi okuyup yazabileceği) ve testleri |

Hangi bossun ekranda duracağını üç uygulamada da [`selection.js`](../packages/core/src/selection.js) belirler.

Her boss ayrı bir kayıttır ve ölümler toplama işlemiyle yazılır; iki cihaz aynı anda ölüm eklediğinde ikisi de sayılır.

Yayın ekranı `apps/web/app/(tr)/yayin` sayfasıdır. Adresteki anahtar `#` işaretinden sonra durur, bu yüzden site sunucusuna gitmez.
Anahtar yalnız okuma izni verir; kuralı `firestore.rules` içindeki `isWatcher()` işlevidir.

## Diller
Türkçe metin aynı zamanda anahtardır: ekranda `t("Kestim")` yazılır, İngilizcesi
[`english.js`](../packages/core/src/data/english.js) içindedir. Karşılığı olmayan ya da artık kullanılmayan metni `npm test` söyler.
Web'de `/` tanıtım sayfası, `/liste` listedir; İngilizceleri `/en` ve `/en/list`; yayın ekranı dilini adresten alır.

## Turlar
Yeni tur başlayınca eski turun bossları listenin `past` bölümüne geçer ve bir daha değişmez. Bunun izni güvenlik kurallarındadır;
kurallar uygulamalardan önce gönderilmezse yeni tur başlatılamaz.

## Oturum resmi
Web ve masaüstünde [`session-image.ts`](../packages/ui/src/session-image.ts), telefonda [`session-image.tsx`](../apps/mobile/components/session-image.tsx) çizer.
Görünüm değişirse ikisini birlikte değiştir.

## Ana ekrana eklenen site
iPhone ana ekrandaki siteye Safari'den ayrı bir depo verir; liste orada boş başlar ve kurtarma koduyla taşınır.
Adı, simgesi ve açılış sayfası `apps/web/app/manifest.js` içindedir.

## Kendiliğinden sayma
Ölüm yazısını [`death-screen.ts`](../apps/desktop/lib/death-screen.ts) tanır. Ekran nerede ölündüğünü söylemez:
boss seçiliyse ölüm o bossa, değilse "Yolda" sayacına yazılır. Şimdilik kapalıdır (`AVAILABLE = false`), ayarlarda görünmez. Açmadan
önce gerçek oyunda en az 50 ölümlük bir kayıtta elle sayılanla karşılaştırılmalı; boss ve yolda ölümleri ayrı ayrı tutmalı.

## Yeni sürüm
- **Güvenlik kuralları değiştiyse** önce onlar gönderilir (`npx firebase-tools@16 deploy --only firestore:rules`), uygulamalar sonra.
- **Mobil:** `package.json` ve `app.json` sürümünü artır (Ayarlar'da bu yazar), commit et, `apps/mobile` içinde `npm run guncelle -- "Ne değişti"` çalıştır. Telefonlar uygulama içinden alır.
- **Masaüstü:** `apps/desktop/package.json` sürümünü artır, `CHANGELOG.md` başına yeni bölümü yaz, `v2.3.0` gibi bir etiket
  gönder. GitHub Actions paketi derler; açık uygulamalar yeni sürümü kendisi bulur.
- **Mobilde yerel bir parça değiştiyse** (`npm run lint` bunu söyler): `app.json` içindeki `runtimeVersion` ve `versionCode` değerlerini birer artır,
  `node scripts/apk-signature.mjs --write` ve `npm run build:apk` çalıştır, APK adresini, SHA-256 özetini
  (`sha256sum Kulliyat.apk`) ve aynı `runtime` değerini `release.json` dosyasına yaz, sonra etiketi gönder.
