# Külliyat · Web

Next.js 16 ile yazılmış tarayıcı sürümü. Veri katmanı [`packages/core`](../../packages/core) içindedir; burada yalnız arayüz ve Firebase bağlantısı bulunur.

```bash
cp .env.example .env.local   # Firebase değerlerini doldur
npm install
npm run dev                  # http://localhost:3000
```

Firebase hesabı olmadan denemek için depo kökünde `npm run emulators` çalıştır ve `.env.local` içinde `NEXT_PUBLIC_USE_EMULATORS=1` yap.

Vercel ayarı: **Root Directory** `apps/web`, "Include files outside the root directory" açık.
