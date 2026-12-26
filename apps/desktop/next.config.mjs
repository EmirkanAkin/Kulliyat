import { fileURLToPath } from "node:url";

/** @type {import("next").NextConfig} */
const config = {
  output: "export",
  images: { unoptimized: true },
  transpilePackages: ["@kulliyat/core"],
  // Ortak çekirdek bu klasörün dışında (packages/core) durduğu için kök, deponun köküdür.
  turbopack: { root: fileURLToPath(new URL("../../", import.meta.url)) },
};

export default config;
