import { fileURLToPath } from "node:url";
import { emulatorHost } from "../../packages/core/src/emulator.js";

const isDev = process.env.NODE_ENV === "development";
const host = emulatorHost(process.env.NEXT_PUBLIC_EMULATOR || process.env.NEXT_PUBLIC_USE_EMULATORS);
const emulators = host ? ` http://${host}:* ws://${host}:*` : "";
if (isDev) console.info(host ? `Veritabanı: deneme sunucusu (${host})` : "Veritabanı: GERÇEK. Denemek için .env.local içinde NEXT_PUBLIC_EMULATOR=1 yap.");

const csp = [
  "default-src 'self'",
  // Next.js sayfanın başlangıç verisini satır içi betikle gönderir.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Kapaklar Steam'den gelir; kullanıcı kendi oyununa başka bir adresten görsel de verebilir.
  "img-src 'self' data: https:",
  "font-src 'self'",
  `connect-src 'self' https://*.googleapis.com${emulators}${isDev ? " ws:" : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

/** @type {import("next").NextConfig} */
const config = {
  poweredByHeader: false,
  transpilePackages: ["@kulliyat/core", "@kulliyat/ui"],
  // Ortak çekirdek bu klasörün dışında (packages/core) durduğu için kök, deponun köküdür.
  turbopack: { root: fileURLToPath(new URL("../../", import.meta.url)) },
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
    { source: "/:file(.*\\.(?:mp3|webp|svg))", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
  ],
};

export default config;
