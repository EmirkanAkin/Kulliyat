# Külliyat · Masaüstü

Electron 43 penceresi içinde Next.js arayüzü. Veri katmanı [`packages/core`](../../packages/core) içindedir.

| Dosya | Görevi |
| --- | --- |
| `electron/main.js` | Pencereler, oyun üstü panel, kısayollar, dosya sunumu |
| `electron/shortcuts.js` | Kısayol metinlerini denetler |
| `electron/preload.js` | Arayüze açılan tek köprü (`window.kulliyat`) |
| `electron/updater.js` | Yeni sürümü bulur, indirir, exe dosyasını değiştirir |
| `app/`, `components/` | Arayüz; `overlay` oyun üstü pencerenin sayfasıdır |

```bash
cp .env.example .env.local   # Firebase değerlerini doldur
npm install
npm run dev                  # geliştirme
npm run build:portable       # dist/Kulliyat-Portable.exe
```

`KULLIYAT_HIDDEN=1` pencereleri ekranın dışında, odağı almadan açar; otomatik testler için kullanılır.
