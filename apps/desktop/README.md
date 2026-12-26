# Külliyat · Masaüstü

Electron 43 penceresi içinde Next.js arayüzü. Veri katmanı [`packages/core`](../../packages/core) içindedir.

| Dosya | Görevi |
| --- | --- |
| `main.js` | Pencereler, oyun üstü panel, kısayollar, dosya sunumu |
| `shortcuts.js` | Kısayol metinlerini denetler |
| `preload.js` | Arayüze açılan tek köprü (`window.kulliyat`) |
| `app/`, `components/` | Arayüz; `overlay` oyun üstü pencerenin sayfasıdır |

```bash
cp .env.example .env.local   # Firebase değerlerini doldur
npm install
npm run dev                  # geliştirme
npm run build:portable       # dist/Kulliyat-Portable.exe
```

`KULLIYAT_HIDDEN=1` pencereleri ekranın dışında, odağı almadan açar; otomatik testler için kullanılır.
