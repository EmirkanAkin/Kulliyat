# Külliyat - Real-Time Boss Tracker (Electron & Next.js)

<div align="center">
  <img src="./public/demo.gif" alt="Külliyat Boss Tracker Demo" />
</div>

Masaüstü oyunları için arka planda çalışan, gerçek zamanlı veri senkronizasyonu sağlayan, donanım dostu şeffaf overlay (arayüz) mimarisi. Oyun performansını (FPS) hiçbir şekilde etkilemeden boss denemelerini, ölümleri ve süreleri takip etmek için tasarlanmıştır.

## 🚀 Teknoloji Yığını (Tech Stack)
- **Masaüstü Çatısı:** Electron.js (Şeffaf Çerçevesiz Arayüz & IPC)
- **Önyüz (Frontend) Çatısı:** Next.js (React 19)
- **Durum Yönetimi (State):** React Context API & Özel Kancalar (Custom Hooks)
- **Veritabanı & Senkronizasyon:** Firebase Firestore (Gerçek zamanlı `onSnapshot` dinleyicileri)
- **Stil & Tasarım:** Tailwind CSS & Lucide React

## 🧠 Temel Teknik Başarılar (Mühendislik Çözümleri)

* **Optimize Edilmiş React Render Döngüleri (CPU & Bellek Dostu):**  
  Electron'un şeffaf pencere performans darboğazlarını aşmak adına, gerçek zamanlı süre sayacı (`setInterval`) tamamen izole edilmiş bir `<IsolatedTimer />` bileşenine aktarıldı. Binlerce veri arasından "en uzun savaş" gibi ağır hesaplamalar `useMemo` ile sarmalandı. Aktif oyun sırasında DOM'un gereksiz yere güncellenmesini önlemek için `React.memo` ve özel karşılaştırma algoritmaları kullanıldı. Bu sayede oyun içi FPS değerlerine "sıfır" etki sağlandı.

* **Güvenli IPC Mimarisi (Memory Leak Önlemi):**  
  Electron'un Ana (Main) ve Render süreçleri (IPC) arasındaki haberleşmeyi yönetmek için `preload.js` içerisinde `WeakMap` tabanlı katı bir Olay Dinleyici (Event Listener) yöneticisi tasarlandı. Bu mimari, bileşenler DOM'dan silindiğinde (unmount) diğer pencerelerin dinleyicilerinin kazara yok olmasını (`removeAllListeners` hatası) ve zamanla ciddi bellek sızıntılarına (Memory Leak) yol açan ölü fonksiyon referanslarını tamamen engelledi.

* **Gerçek Zamanlı Senkronizasyon (Co-op Takibi):**  
  Dinamik eşleşme kodları aracılığıyla "Dünya Paylaşımı" sistemi oluşturmak için Firebase Firestore kullanıldı. Kullanıcılar, "Yoldaş (Editor)" olarak bağlanıp kesilen boss'ları anlık (ms gecikmeyle) ortaklaşa işaretleyebilir veya "Gözlemci (Observer)" olarak arkadaşlarının macerasını canlı izleyebilirler. Firestore'dan gelen array dizilerini yerel oyun veritabanıyla eşleştirmek için İstemci (Client) tarafında O(1) karmaşıklığına sahip sözlük (dictionary) algoritmaları kullanıldı.

## ⚙️ Kurulum ve Çalıştırma

1. **Bağımlılıkların Yüklenmesi:**
   ```bash
   npm install
   ```

2. **Çevre Değişkenleri (Environment Variables):**
   Projenin kök dizininde bir `.env.local` dosyası oluşturun ve Firebase bilgilerinizi girin:
   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
   NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
   NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=your_measurement_id
   ```

3. **Uygulamayı Başlatma:**
   ```bash
   npm run dev
   ```
   *Bu komut; Next.js önyüzünü ve Electron masaüstü uygulamasını eşzamanlı olarak başlatacaktır.*
