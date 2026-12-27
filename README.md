<div align="center">

<img src="apps/desktop/public/icon.png" width="96" alt="Külliyat simgesi">

# Düşenlerin Külliyatı

**Soulslike oyunlarda boss ve ölüm takibi: tarayıcıda, oyunun üstünde ve cebinde.**

![Web, Windows ve Android](https://img.shields.io/badge/Web-Windows%20%7C%20Android-f2bb62)
[![Son sürüm](https://img.shields.io/github/v/release/EmirkanAkin/enhanced-boss-tracker?label=son%20s%C3%BCr%C3%BCm&color=f2bb62)](https://github.com/EmirkanAkin/enhanced-boss-tracker/releases/latest)
[![Testler](https://github.com/EmirkanAkin/enhanced-boss-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/EmirkanAkin/enhanced-boss-tracker/actions/workflows/ci.yml)

<img src="docs/media/web.webp" width="860" alt="Web sürümünde Elden Ring bossları ve ölüm sayıları">

**[Siteyi aç](https://enhanced-boss-tracker.vercel.app)**

</div>

## Neler yapar?
- **Ölümünü sayar:** Bir düğme ya da kısayolla. 52 oyunun 1000'den fazla bossu hazır gelir; listede olmayanı sen
  eklersin.
- **Yanlış yazsan da bulur:** "malenya" yazınca Malenia'yı, "sword saint" yazınca Isshin'i önerir.
- **Oyununun rengine girer:** Her oyunun kendi görseli ve renkleri vardır. Eklediğin oyunun görseli Steam'den gelir.
- **Oyunun üstünde çalışır:** Masaüstü sürümü küçük bir panel açar; oyundan çıkmadan ölüm eklersin, savaş süresi de
  ölçülür.
- **Koldan da sayar:** Kolundan iki tuş seçersin; birlikte basılı tutunca ölüm eklenir, klavyeye uzanman gerekmez.
- **Yayında gösterir:** Bir adresi OBS'e yapıştırırsın; bossun adı ve ölüm sayın yayında kendiliğinden değişir.
- **Yeni turu ayrı tutar:** Oyunu baştan oynarken yeni tur açarsın; eski turun sayıları olduğu gibi durur.
- **Ana ve yan bossu ayırır:** İlerleme ana bosslara göre hesaplanır; yan ve ek paket bossları ayrı gösterilir.
- **Taktiğini unutmaz:** Her bossa not yazarsın; not oyundaki panelde de görünür.
- **Üç cihaz, tek liste:** Bir kodla telefonunu, bilgisayarını ya da arkadaşını bağlarsın; sayılar hepsinde aynı anda
  değişir. Yoldaş seninle birlikte sayar, gözlemci yalnız izler.
- **İnternetsiz de sayar:** Telefonda bağlantı yokken eklediğin oyun, boss ve ölüm kaybolmaz, internet gelince gönderilir.
- **İngilizce de konuşur:** Dili cihazından alır, istediğin zaman değiştirirsin.
- **Hesap istemez:** E-posta ya da parola yok; açar açmaz kullanırsın. Kurtarma koduyla listen yeni cihaza taşınır.

## İndir
| Sürüm | Nasıl başlanır? |
| --- | --- |
| **Web** | [enhanced-boss-tracker.vercel.app](https://enhanced-boss-tracker.vercel.app) adresini aç |
| **Windows** | [Kulliyat-Portable.exe](https://github.com/EmirkanAkin/enhanced-boss-tracker/releases/latest/download/Kulliyat-Portable.exe) dosyasını indir ve çalıştır, kurulum gerekmez |
| **Android** | [Kulliyat.apk](https://github.com/EmirkanAkin/enhanced-boss-tracker/releases/latest/download/Kulliyat.apk) dosyasını indir ve aç; "bilinmeyen kaynak" izni ister |

Güncellemeler uygulamanın içinden gelir; **Ayarlar** bölümünden elle de denetlenir. Windows paketi henüz kod imzalı değil; SmartScreen uyarısında
**Ek bilgi → Yine de çalıştır** de.

## Görünüm
| Masaüstü | Oyun üstü panel |
| --- | --- |
| <img src="docs/media/desktop.webp" alt="Masaüstünde Malenia, 87 ölüm ve boss listesi"> | <img src="docs/media/overlay.webp" alt="Oyunun üstünde ölüm sayacı, süre ve kısayollar"> |
| **İstatistikler** | **Telefon** |
| <img src="docs/media/stats.webp" alt="Toplamlar ve oyun başına ölüm"> | <img src="docs/media/mobile.webp" alt="Savaşılan boss, boss listesi, başka bir oyunun renkleri ve davet kodu"> |

<details>
<summary>Hazır gelen 52 oyun</summary>

Elden Ring, Sekiro: Shadows Die Twice, Bloodborne, Dark Souls III, Dark Souls II, Dark Souls, Demon's Souls, Lies of P,
Elden Ring Nightreign, Black Myth: Wukong, Hollow Knight, Hollow Knight: Silksong, Nioh, Nioh 2, Nioh 3, Wo Long: Fallen
Dynasty, The First Berserker: Khazan, Wuchang: Fallen Feathers, Lords of the Fallen, Phantom Blade Zero, Mortal Shell,
Mortal Shell II, Beast of Reincarnation, Valor Mortis, Stellar Blade, Clair Obscur: Expedition 33, Code Vein, Code Vein
II, Remnant: From the Ashes, Remnant II, The Surge, The Surge 2, Steelrising, AI Limit, Thymesia, Blasphemous,
Blasphemous 2, Salt and Sanctuary, Nine Sols, Ender Lilies: Quietus of the Knights, Another Crab's Treasure, Dead Cells,
Hades, Hades II, Cuphead, Furi, Star Wars Jedi: Fallen Order, Star Wars Jedi: Survivor, God of War, God of War Ragnarök,
Mina the Hollower, Shadow of the Colossus.

</details>

## Cihazları bağlama
1. Kayıtların durduğu cihazda **Birlikte oyna** (telefonda **Birlikte**, webde **Kodla bağlan**) bölümünü aç, **Birlikte
   sayalım** ya da **Yalnız izlesin** seç.
2. Çıkan 6 karakterli kodu öteki cihazda **Kodla bağlan** kutusuna yaz. Kod 15 dakika geçerlidir.
3. Bağlantı sen kaldırana kadar sürer. Bağlanan cihazın kendi kayıtları silinmez; ayrılınca geri gelir.

Aynı bölümdeki (telefonda **Ayarlar**) **kurtarma kodu** 16 karakterlidir ve süresi dolmaz. Bir yere not al: uygulamayı silsen ya da cihaz
değiştirsen de listen bu kodla geri gelir.

## Oyun içi kısayollar
| `F9` | `F7` | `F8` | `F6` | `F10` |
| --- | --- | --- | --- | --- |
| Paneli göster / gizle | +1 ölüm | Boss kesildi | Son işlemi geri al | Süreyi durdur / sürdür |

Kısayollar **Ayarlar** bölümünden değişir ve yalnız takip açıkken çalışır. Panel tam ekran oyunda görünmüyorsa oyunu
kenarlıksız pencereye al.

**Oyun kolu:** **Ayarlar → Oyun kolu** bölümünden iki tuş seç, oyunda ikisini birlikte yarım saniye basılı tut. Xbox kolları
ve Windows'un tanıdığı öteki kollar okunur; tuşlar oyuna da gider, bu yüzden oyunun kullanmadığı bir ikili seç.

**Kendiliğinden sayma (deneysel):** **Ayarlar → Kendiliğinden say** açıkken panel, ekranda "YOU DIED" yazısını görünce ölümü
ekler. Elden Ring, Dark Souls, Demon's Souls ve Bloodborne içindir. Kapalı gelir; yanlış sayarsa `F6` ile geri al. Oyuna
dokunmaz, yalnız ekrana bakar.

## Yayın ekranı
1. **Birlikte oyna** (webde **Kodla bağlan**, telefonda **Birlikte**) bölümünden yayın adresini al.
2. OBS'te kaynak olarak **Tarayıcı** ekle, adresi yapıştır, boyutu 640 × 220 yap.
3. Hangi cihazdan sayarsan say, yayındaki sayı birkaç saniye içinde değişir.

Adresi bilen listeni izleyebilir ama değiştiremez. Adres yayında göründüyse **Adresi değiştir** de; eskisi çalışmaz olur.

## Güvenlik ve gizlilik
- Kayıtlarını yalnız sen ve davet ettiğin cihazlar görür. Rolü arayüz değil, sunucu denetler.
- Boss adları, sayılar, tarihler ve cihaz türü saklanır. Ad, e-posta ya da konum istenmez.
- Kurtarma kodunu kimseyle paylaşma; kodu giren kişi listenin sahibi olur.
- Kendiliğinden sayma açıkken ekran görüntüsü yalnız bilgisayarında incelenir; saklanmaz, gönderilmez.
- İstatistikler'deki resim ve yedek dosyası cihazında hazırlanır, bir yere gönderilmez.
- **Bütün kayıtlarımı sil** (webde **Kodla bağlan**, telefonda ve masaüstünde **Ayarlar** içinde) listeni,
  kurtarma kodunu ve bağlı cihazları sunucudan siler.

## Geliştirme
Next.js 16, Electron ve Expo; üçü de [`packages/core`](packages/core) çekirdeğini kullanır. Firebase hesabı gerekmez,
emülatörle çalışır (Node.js 24+, Java 25+).

```bash
git clone https://github.com/EmirkanAkin/enhanced-boss-tracker.git
cd enhanced-boss-tracker
npm install
npm test                            # çekirdek testleri
npm run emulators                   # yerel Firebase
```

Uygulamaları açma, kodun haritası ve yeni sürüm: [docs/GELISTIRME.md](docs/GELISTIRME.md)

## Lisans
[MIT](LICENSE) · [Değişiklikler](CHANGELOG.md) · Yazar: [EmirkanAkin](https://github.com/EmirkanAkin)

Oyun adları ve kapak görselleri sahiplerine aittir; bu proje onlarla bağlantılı değildir. Web sürümündeki sesler [CC0](https://creativecommons.org/publicdomain/zero/1.0/) ile paylaşılmıştır:
[Lament for a Warrior's Soul](https://opengameart.org/content/fantasy-lament-for-a-warriors-soul) (RandomMind),
[Fireplace Sound loop](https://opengameart.org/content/fireplace-sound-loop) (PagDev),
[Sword Sound Effects](https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes) (StarNinjas).
