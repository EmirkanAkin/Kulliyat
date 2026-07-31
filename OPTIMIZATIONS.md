# 1) Optimizasyon Özeti

Proje genelinde IPC (Inter-Process Communication) yapısı, React component state'leri ve Electron süreçleri arasındaki veri akışı incelendiğinde; özellikle **preload.js** içindeki IPC dinleyicilerinde tüm sistemi çökertebilecek bir yapısal hata (memory leak ve yanlış temizlik) saptandı. Arayüz tarafında (Frontend) ise ağır veri setlerinin memoization eksikliği nedeniyle işlemciye aşırı yüklendiği gözlemlendi. 

*(Not: Firebase veritabanı yapısına şimdilik dokunulmamıştır.)*

**En yüksek etkiye sahip ilk 3 iyileştirme:**
1. **Preload.js IPC Sızıntısının Giderilmesi:** `removeAllListeners` komutunun kaldırılarak dinleyicilerin (listeners) kimliklendirilmesi ve Memory Leak'in (bellek sızıntısı) önlenmesi.
2. **StatsView (İstatistikler) Ağır Hesaplama Darboğazı:** Binlerce döngülük istatistik hesaplamalarının `useMemo` ile sarmalanarak her re-render'da işlemcinin boğulmasının engellenmesi.
3. **ActionPanel Unmounted State Hatası:** Bileşen silindiğinde (unmount) zamanlayıcıların temizlenmeyip bellek sızıntısına yol açan ufak hataların giderilmesi.

**Hiçbir değişiklik yapılmazsa karşılaşılabilecek en büyük risk:**
Özellikle IPC hatası yüzünden; bir gün uygulamaya ikinci bir pencere veya component eklendiğinde, `boss-overlay` kapandığı an diğer pencerelerin tüm IPC bağlantıları kopacak, uygulama tepkisiz hale gelecektir. Aynı zamanda gereksiz re-render'lar, veritabanı büyüdükçe uygulamanın donmasına yol açacaktır.

---

# 2) Bulgular (Önceliklendirilmiş)

### Bulgu 1: IPC Listener Katliamı ve Bellek Sızıntısı (Memory Leak)
* **Kategori:** Bellek / IPC (Eşzamanlılık)
* **Önem Derecesi:** Kritik
* **Etki:** Tüm uygulamanın IPC iletişiminin aniden kopması (Tepkisizlik) ve potansiyel Memory Leak.
* **Kanıt:** `preload.js` içindeki `removeListener` fonksiyonunda `ipcRenderer.removeAllListeners(channel)` çağrılması.
* **Neden Verimsiz:** 
  1. `removeAllListeners`, o kanala abone olan *tüm* bileşenleri sağır eder. Yani `boss-overlay.tsx` unmount (silindiğinde) olduğunda, sadece kendi dinleyicisini değil; tüm sistemdeki `overlay-toggled` dinleyicilerini siler.
  2. `on` metodu içerisinde callback fonksiyonu `(event, ...args) => func({}, ...args)` şeklinde anonim (inline) olarak sarıldığı için, fonksiyon referansı kaybedilmektedir. Eğer `removeAllListeners` kullanılmasaydı bile, orijinal fonksiyonu kullanarak sadece o fonksiyonu silmek imkansız olacak ve her abonelikte RAM'de ölü bir fonksiyon birikecekti (Kritik Memory Leak).
* **Önerilen Çözüm:** `preload.js` içinde abonelik (subscription) esnasında orijinal fonksiyonları ve onların wrapper (sarmalayıcı) fonksiyonlarını bir `Map` veya `WeakMap` içinde eşleştirerek tutmak. `removeListener` çağrıldığında o Map üzerinden doğru wrapper'ı bulup sadece onu `removeListener` ile silmek.
* **Dezavantajlar / Riskler:** IPC mimarisini biraz daha komplike hale getirir, ancak zaruridir.
* **Beklenen Etki Tahmini:** Crash (çökme) ve bağlantı kopma sorunlarının %100 engellenmesi.
* **Silinme Güvenliği:** Güvenli.
* **Yeniden Kullanım Kapsamı:** Tüm Servis (`preload.js`).

### Bulgu 2: `StatsView` Ağır Re-Render ve Hesaplama Darboğazı
* **Kategori:** Frontend / CPU
* **Önem Derecesi:** Yüksek
* **Etki:** Arayüz (UI) donmaları ve yüksek işlemci (CPU) kullanımı.
* **Kanıt:** `stats-view.tsx` dosyasında `maxDeathBoss`, `maxTimeBoss`, `flawlessBosses` ve tüm toplam skor hesaplamalarının doğrudan render yolunda (render path) yapılması.
* **Neden Verimsiz:** Bir oyunun verisi güncellendiğinde veya başka bir önemsiz state değiştiğinde React, `StatsView` bileşenini baştan çizer. Yüzlerce boss ve oyundan oluşan dev bir veritabanı array'inde (dizisinde) bu kadar çok `.reduce()` ve `.filter()` fonksiyonunun her saniye çalıştırılması donanım israfıdır.
* **Önerilen Çözüm:** Bu ağır istatistik hesaplamalarını bir `useMemo` kancası (hook) ile sarmalamak. Böylece bu hesaplamalar sadece `games` state'i veya objesi fiziksel olarak değiştiğinde çalışır.
* **Dezavantajlar / Riskler:** Yok.
* **Beklenen Etki Tahmini:** İstatistik sayfasındaki sekmeler arası geçiş hızında ve state değişimlerindeki hızda belirgin artış.
* **Silinme Güvenliği:** Güvenli.
* **Yeniden Kullanım Kapsamı:** Yerel dosya (`stats-view.tsx`).

### Bulgu 3: State Update on Unmounted Component (Zamanlayıcı Sızıntısı)
* **Kategori:** Bellek / Frontend
* **Önem Derecesi:** Düşük
* **Etki:** React uyarıları ve mikro bellek sızıntıları (Micro Memory Leak).
* **Kanıt:** `action-panel.tsx` içerisindeki `setTimeout(() => setLaunching(false), 800)` satırı.
* **Neden Verimsiz:** Zamanlayıcı (timeout) başlatıldıktan sonra, eğer kullanıcı o 800ms içerisinde başka bir menüye geçerse (örn: Kütüphane'den İstatistikler'e), `ActionPanel` DOM'dan silinir (unmount olur). Ancak arkada çalışan zamanlayıcı 800ms sonunda `setLaunching(false)` çağırarak var olmayan bir bileşeni render etmeye çalışır. Bu bir Memory Leak'tir.
* **Önerilen Çözüm:** `handleLaunch` içine kurulan zamanlayıcının ID'sini (örn: `timeoutId`) bir `useRef` veya `useEffect` cleanup fonksiyonu içerisinde tutarak, bileşen unmount olduğunda `clearTimeout(timeoutId)` ile temizlemek.
* **Dezavantajlar / Riskler:** Yok.
* **Beklenen Etki Tahmini:** Konsol hatalarının ve gizli RAM kullanımlarının önlenmesi.
* **Silinme Güvenliği:** Güvenli.
* **Yeniden Kullanım Kapsamı:** Yerel dosya (`action-panel.tsx`).

---

# 3) Hızlı Kazanımlar (Önce Bunları Yap)

1. **Preload IPC Yaması (Kritik):** `preload.js` içerisindeki `removeListener` ve `on` mantığı `Map` kullanarak yeniden yazılmalı.
2. **StatsView useMemo İzolasyonu:** `stats-view.tsx` dosyasındaki devasa hesaplamalar (`maxDeathBoss` vb.) `useMemo` içerisine alınmalı.
3. **ActionPanel Temizliği:** Timeout için bir unmount cleanup fonksiyonu eklenmeli.

---

# 4) Derin Optimizasyonlar (Daha Sonra Yap)

*Şimdilik mevcut derin optimizasyon planı dışında (Firestore yapısı değişikliği) eklenecek büyük bir mimari kusur gözlemlenmemiştir. Mevcut React Context yapısı (`firebase-provider`) Zustand'a kıyasla re-render yaratıyor olsa da, obje/array bölümlenmesi düzgün yapıldığı için şu aşamada derin bir refactor (Zustand geçişi) gereksiz bir mikro-optimizasyon (premature optimization) olacaktır.*

---

# 5) Doğrulama Planı (Validation)

1. **Memory / IPC Profiling:** İki farklı React componenti IPC üzerinden `overlay-toggled` eventine bağlanacak. Ardından ilk component unmount edildiğinde, ikinci component'in IPC sinyallerini hâlâ sağlıklı bir şekilde alabildiği test edilecek. `removeAllListeners` yüzünden sinyallerin kesilmediği onaylanacak.
2. **React CPU Profiler:** `StatsView` sayfası açıkken arka planda farklı bir Firebase state'i (örn: aktif oyun) güncellenecek. `StatsView`'in Profiler loglarında "Re-rendered" olmak yerine "Bypassed / Memoized" olarak işaretlendiği doğrulanacak.

---

# 6) Optimize Edilmiş Kod / Yama (Pseudo-patch)

**Örnek: `preload.js` Güvenli IPC Abonelik Mimarisi**
```javascript
const _listeners = new WeakMap();

contextBridge.exposeInMainWorld('electron', {
  on: (channel, func) => {
    // ... channel kontrolleri
    const wrapper = (event, ...args) => func({}, ...args);
    _listeners.set(func, wrapper); // Orijinal fonksiyonu, sarmalayıcıyla eşleştir!
    ipcRenderer.on(channel, wrapper);
  },
  removeListener: (channel, func) => {
    const wrapper = _listeners.get(func);
    if (wrapper) {
      ipcRenderer.removeListener(channel, wrapper); // SADECE bu bileşenin dinleyicisini sil.
      _listeners.delete(func);
    }
  }
});
```
