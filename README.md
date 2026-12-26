<div align="center">

<img src="apps/desktop/public/icon.png" width="96" alt="Külliyat simgesi">

# Düşenlerin Külliyatı

**Soulslike oyunlarda boss ve ölüm takibi: tarayıcıda, oyunun üstünde ve cebinde.**

[![İndir](https://img.shields.io/github/v/release/EmirkanAkin/enhanced-boss-tracker?label=indir&color=b8962e)](https://github.com/EmirkanAkin/enhanced-boss-tracker/releases/latest)
[![Canlı site](https://img.shields.io/badge/site-enhanced--boss--tracker-b8962e?logo=vercel&logoColor=white)](https://enhanced-boss-tracker.vercel.app)
[![Testler](https://github.com/EmirkanAkin/enhanced-boss-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/EmirkanAkin/enhanced-boss-tracker/actions/workflows/ci.yml)

<img src="docs/media/web.webp" width="860" alt="Web sürümünde boss listesi, ölüm sayıları ve oyun sekmeleri">

</div>

## Neler yapar?
- **Ölümünü sayar:** Bir düğme ya da kısayolla. Sekiz oyunun 228 bossu hazır gelir, başka oyun ve boss eklenebilir.
- **Oyunun üstünde çalışır:** Masaüstü sürümü küçük bir panel açar; oyundan çıkmadan ölüm eklersin, savaş süresi de
  ölçülür.
- **Üç cihaz, tek liste:** Bir kodla telefonunu, bilgisayarını ya da arkadaşını bağlarsın. Değişiklik ötekilerde anında
  görünür.
- **Yoldaş ve gözlemci:** Yoldaş seninle birlikte işaretler, gözlemci yalnız izler. Bağlantıyı istediğin an kaldırırsın.
- **İnternetsiz de sayar:** Telefonda bağlantı yokken eklenen ölüm kaybolmaz, internet gelince gönderilir.
- **Hesap istemez:** E-posta ya da parola yok; açar açmaz kullanırsın.

Hazır oyunlar: Elden Ring, Sekiro, Bloodborne, Dark Souls I–II–III, Demon's Souls, Lies of P.

## Kurulum
| Sürüm | Nasıl başlanır? |
| --- | --- |
| **Web** | [enhanced-boss-tracker.vercel.app](https://enhanced-boss-tracker.vercel.app) |
| **Windows** | [Kulliyat-Portable.exe](https://github.com/EmirkanAkin/enhanced-boss-tracker/releases/latest/download/Kulliyat-Portable.exe): kurulum gerekmez |
| **Android** | [Kulliyat.apk](https://github.com/EmirkanAkin/enhanced-boss-tracker/releases/latest/download/Kulliyat.apk): "bilinmeyen kaynak" izni ister |

Bir kez kurman yeter: sonraki sürümler uygulamanın içinden, **Güncelle** düğmesiyle gelir.

Windows paketi imzalı değildir; ilk açılışta SmartScreen uyarısı çıkabilir. Dosyayı
[SHA256SUMS.txt](https://github.com/EmirkanAkin/enhanced-boss-tracker/releases/latest/download/SHA256SUMS.txt) ile
doğrulayabilirsin.

## Görünüm
| Masaüstü kütüphanesi | İstatistikler |
| --- | --- |
| <img src="docs/media/desktop.webp" alt="Masaüstünde oyun kapakları ve boss tablosu"> | <img src="docs/media/stats.webp" alt="Toplamlar ve oyun başına ölüm"> |
| **Oyun üstü panel** | **Davet kodu** |
| <img src="docs/media/overlay.webp" alt="Oyun üstünde ölüm sayacı ve süre"> | <img src="docs/media/pairing.webp" alt="Yoldaş davet kodu"> |

<div align="center"><img src="docs/media/mobile.webp" width="760" alt="Android: liste, boss ayrıntısı ve boss ekleme"></div>

## Cihazları bağlama
1. Kayıtların durduğu cihazda **Ruh çağır → Yoldaş daveti** (ya da **Gözlemci daveti**) seç.
2. Çıkan 6 karakterli kodu öteki cihazda **Mühre bağlan** bölümüne gir. Kod 15 dakika geçerlidir.
3. Bağlantı sen kaldırana kadar sürer. Bağlanan cihazın kendi kayıtları silinmez; ayrılınca geri gelir.

## Kayıtları geri getirme
Aynı bölümdeki **Kurtarma kodu** 16 karakterlidir ve süresi dolmaz. Bir yere not al: uygulamayı silsen ya da cihaz
değiştirsen de bu kodu girince kayıtların yeni cihaza geçer.

## Oyun içi kısayollar
| Kısayol | İşi |
| --- | --- |
| `F9` | Paneli göster / gizle |
| `F7` | +1 ölüm |
| `F8` | Boss kesildi |
| `F6` | Son işlemi geri al |

Kısayollar **Yönetim** bölümünden değişir ve yalnız takip açıkken çalışır. Panel tam ekran oyunda görünmüyorsa oyunu
kenarlıksız pencereye al.

## Nasıl çalışır?
| Klasör | İçeriği |
| --- | --- |
| [`packages/core`](packages/core) | Ortak çekirdek: oyunlar, bosslar, veri düzeni, eşleşme. Bağımlılığı yoktur |
| [`apps/web`](apps/web) | Next.js 16, React 19, Tailwind CSS 4 |
| [`apps/desktop`](apps/desktop) | Electron 43 ve Next.js |
| [`apps/mobile`](apps/mobile) | Expo 54, React Native 0.81 |
| [`firestore.rules`](firestore.rules) | Kimin neyi okuyup yazabileceği |

Her boss ayrı bir kayıttır ve ölümler toplama işlemiyle yazılır; iki cihaz aynı anda ölüm eklediğinde ikisi de sayılır.

## Güvenlik ve gizlilik
- Kayıtlarını yalnız sen ve davet ettiğin cihazlar görür. Rolü arayüz değil, sunucu denetler.
- Uygulama; boss adlarını, sayıları, tarihleri ve cihaz türünü saklar. Ad, e-posta ya da konum istemez.
- Kimliğin cihazda durur. Tarayıcı verisini ya da uygulamayı silersen kayıtlarına yalnız **kurtarma koduyla** dönebilirsin.
- Kurtarma kodunu kimseyle paylaşma; kodu giren kişi kayıtların sahibi olur.

## Geliştirme
Firebase hesabı gerekmez, emülatörle çalışır. Node.js 24+ (npm 11+), Java 25+ ve
[Firebase CLI](https://firebase.google.com/docs/cli) kur.

```bash
git clone https://github.com/EmirkanAkin/enhanced-boss-tracker.git
cd enhanced-boss-tracker
npm install
npm run emulators                  # 1. terminal

cd apps/web                        # 2. terminal (ya da apps/desktop)
npm install
cp .env.example .env.local         # NEXT_PUBLIC_USE_EMULATORS=1 yap
npm run dev
```

Mobil için `apps/mobile` içinde `EXPO_PUBLIC_EMULATOR_HOST` değerine bilgisayarının ağ adresini yaz, `npm start` çalıştır.

| Komut (kökte) | İşi |
| --- | --- |
| `npm test` | Çekirdek testleri |
| `npm run test:emulator` | Güvenlik kuralları ve üç cihazlı eşleşme testleri |

<details>
<summary>Yeni sürüm yayınlama</summary>

- **Mobil:** commit et, `apps/mobile` içinde `npm run guncelle -- "Ne değişti"` çalıştır. Telefonlar uygulama içinden alır.
- **Masaüstü:** `apps/desktop/package.json` sürümünü artır, `CHANGELOG.md` başına yeni bölümü yaz, `v2.2.0` gibi bir etiket
  gönder. GitHub Actions paketi derler; açık uygulamalar yeni sürümü kendisi bulur.
- **Mobilde yerel bir parça değiştiyse** (`npm run lint` bunu söyler): `app.json` içindeki `runtimeVersion` değerini bir artır,
  `node scripts/apk-imza.mjs --yaz` ve `npm run build:apk` çalıştır, APK adresini ve aynı `runtime` değerini
  `release.json` dosyasına yaz, sonra etiketi gönder.

</details>

## Lisans
[MIT](LICENSE) · Yazar: [EmirkanAkin](https://github.com/EmirkanAkin). Oyun adları ve kapak görselleri sahiplerine aittir;
bu proje onlarla bağlantılı değildir.
