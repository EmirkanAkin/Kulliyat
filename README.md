<div align="center">

<img src="apps/desktop/public/icon.png" width="96" alt="Külliyat simgesi">

# Düşenlerin Külliyatı

**Soulslike oyunlarda boss ve ölüm takibi: tarayıcıda, oyunun üstünde ve cebinde.**

[![İndir](https://img.shields.io/github/v/release/EmirkanAkin/enhanced-boss-tracker?label=indir&color=b8962e)](https://github.com/EmirkanAkin/enhanced-boss-tracker/releases/latest)
[![Canlı site](https://img.shields.io/badge/site-enhanced--boss--tracker-b8962e?logo=vercel&logoColor=white)](https://enhanced-boss-tracker.vercel.app)
[![Testler](https://github.com/EmirkanAkin/enhanced-boss-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/EmirkanAkin/enhanced-boss-tracker/actions/workflows/ci.yml)

<img src="docs/media/web.webp" width="860" alt="Web sürümünde Elden Ring bossları ve ölüm sayıları">

</div>

## Neler yapar?
- **Ölümünü sayar:** Bir düğme ya da kısayolla. 50 oyunun 1000'den fazla bossu hazır gelir; listede olmayanı sen eklersin.
- **Yanlış yazsan da bulur:** "malenya" yazınca Malenia'yı, "sword saint" yazınca Isshin'i önerir.
- **Oyununun rengine girer:** Her oyunun kendi görseli ve renkleri vardır. Eklediğin oyunun görseli Steam'den gelir.
- **Oyunun üstünde çalışır:** Masaüstü sürümü küçük bir panel açar; oyundan çıkmadan ölüm eklersin, savaş süresi de
  ölçülür.
- **Üç cihaz, tek liste:** Bir kodla telefonunu, bilgisayarını ya da arkadaşını bağlarsın. Değişiklik ötekilerde anında
  görünür.
- **Yoldaş ve gözlemci:** Yoldaş seninle birlikte işaretler, gözlemci yalnız izler. Bağlantıyı istediğin an kaldırırsın.
- **İnternetsiz de sayar:** Telefonda bağlantı yokken eklenen oyun, boss ve ölüm kaybolmaz, internet gelince gönderilir.
- **Hesap istemez:** E-posta ya da parola yok; açar açmaz kullanırsın.

<details>
<summary>Hazır gelen 50 oyun</summary>

Elden Ring, Sekiro: Shadows Die Twice, Bloodborne, Dark Souls III, Dark Souls II, Dark Souls, Demon's Souls, Lies of
P, Elden Ring Nightreign, Black Myth: Wukong, Hollow Knight, Hollow Knight: Silksong, Nioh, Nioh 2, Nioh 3, Wo Long:
Fallen Dynasty, The First Berserker: Khazan, Wuchang: Fallen Feathers, Lords of the Fallen, Phantom Blade Zero, Mortal
Shell, Mortal Shell II, Beast of Reincarnation, Stellar Blade, Clair Obscur: Expedition 33, Code Vein, Code Vein II,
Remnant: From the Ashes, Remnant II, The Surge, The Surge 2, Steelrising, AI Limit, Thymesia, Blasphemous, Blasphemous
2, Salt and Sanctuary, Nine Sols, Ender Lilies: Quietus of the Knights, Another Crab's Treasure, Dead Cells, Hades,
Hades II, Cuphead, Furi, Star Wars Jedi: Fallen Order, Star Wars Jedi: Survivor, God of War, God of War Ragnarök,
Shadow of the Colossus.

</details>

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
| Masaüstü | İstatistikler |
| --- | --- |
| <img src="docs/media/desktop.webp" alt="Masaüstünde Malenia, 87 ölüm ve boss listesi"> | <img src="docs/media/stats.webp" alt="Toplamlar ve oyun başına ölüm"> |
| **Oyun üstü panel** | **Davet kodu** |
| <img src="docs/media/overlay.webp" alt="Oyun üstünde ölüm sayacı ve süre"> | <img src="docs/media/pairing.webp" alt="Yoldaş davet kodu"> |

<div align="center"><img src="docs/media/mobile.webp" width="760" alt="Android: savaşılan boss, boss listesi ve başka bir oyunun renkleri"></div>

## Cihazları bağlama
1. Kayıtların durduğu cihazda **Birlikte oyna** (telefonda **Birlikte**, webde **Kodla bağlan**) bölümünü aç, **Birlikte
   sayalım** ya da **Yalnız izlesin** seç.
2. Çıkan 6 karakterli kodu öteki cihazda **Kodla bağlan** kutusuna yaz. Kod 15 dakika geçerlidir.
3. Bağlantı sen kaldırana kadar sürer. Bağlanan cihazın kendi kayıtları silinmez; ayrılınca geri gelir.

## Kayıtları geri getirme
Aynı bölümdeki **Kurtarma kodu** 16 karakterlidir ve süresi dolmaz. Bir yere not al: uygulamayı silsen ya da cihaz
değiştirsen de bu kodu girince kayıtların yeni cihaza geçer. Kodu almadıysan uygulama birkaç bosstan sonra hatırlatır.

## Oyun içi kısayollar
| Kısayol | İşi |
| --- | --- |
| `F9` | Paneli göster / gizle |
| `F7` | +1 ölüm |
| `F8` | Boss kesildi |
| `F6` | Son işlemi geri al |

Kısayollar **Ayarlar** bölümünden değişir ve yalnız takip açıkken çalışır. Panel tam ekran oyunda görünmüyorsa oyunu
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
- **Bütün kayıtlarımı sil** (webde **Kodla bağlan**, telefonda **Birlikte**, masaüstünde **Ayarlar** içinde) listeni,
  kurtarma kodunu ve bağlı cihazları sunucudan siler.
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
cp .env.example .env.local         # NEXT_PUBLIC_EMULATOR=1 yap
npm run dev
```

Mobil için `apps/mobile` içinde `EXPO_PUBLIC_EMULATOR` değerine bilgisayarının ağ adresini yaz, `npm start` çalıştır.

| Komut (kökte) | İşi |
| --- | --- |
| `npm test` | Çekirdek testleri |
| `npm run test:emulator` | Güvenlik kuralları ve üç cihazlı eşleşme testleri |

<details>
<summary>Yeni sürüm yayınlama</summary>

- **Mobil:** commit et, `apps/mobile` içinde `npm run guncelle -- "Ne değişti"` çalıştır. Telefonlar uygulama içinden alır.
- **Masaüstü:** `apps/desktop/package.json` sürümünü artır, `CHANGELOG.md` başına yeni bölümü yaz, `v2.3.0` gibi bir etiket
  gönder. GitHub Actions paketi derler; açık uygulamalar yeni sürümü kendisi bulur.
- **Mobilde yerel bir parça değiştiyse** (`npm run lint` bunu söyler): `app.json` içindeki `runtimeVersion` değerini bir artır,
  `node scripts/apk-imza.mjs --yaz` ve `npm run build:apk` çalıştır, APK adresini ve aynı `runtime` değerini
  `release.json` dosyasına yaz, sonra etiketi gönder.

</details>

## Lisans
[MIT](LICENSE) · Yazar: [EmirkanAkin](https://github.com/EmirkanAkin). Oyun adları ve kapak görselleri sahiplerine aittir;
bu proje onlarla bağlantılı değildir.

Web sürümündeki sesler [CC0](https://creativecommons.org/publicdomain/zero/1.0/) ile paylaşılmıştır:
[Lament for a Warrior's Soul](https://opengameart.org/content/fantasy-lament-for-a-warriors-soul) (RandomMind),
[Fireplace Sound loop](https://opengameart.org/content/fireplace-sound-loop) (PagDev),
[Sword Sound Effects](https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes) (StarNinjas).
