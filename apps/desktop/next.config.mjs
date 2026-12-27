import { fileURLToPath } from "node:url";
import { emulatorHost } from "../../packages/core/src/emulator.js";

if (process.env.NODE_ENV === "development") {
  const host = emulatorHost(process.env.NEXT_PUBLIC_EMULATOR || process.env.NEXT_PUBLIC_USE_EMULATORS);
  console.info(host ? `Veritabanı: deneme sunucusu (${host})` : "Veritabanı: GERÇEK. Denemek için .env.local içinde NEXT_PUBLIC_EMULATOR=1 yap.");
}

/** @type {import("next").NextConfig} */
const config = {
  output: "export",
  images: { unoptimized: true },
  transpilePackages: ["@kulliyat/core", "@kulliyat/ui"],
  // Ortak çekirdek bu klasörün dışında (packages/core) durduğu için kök, deponun köküdür.
  turbopack: { root: fileURLToPath(new URL("../../", import.meta.url)) },
};

export default config;
