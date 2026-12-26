import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    // Uygulama dosyaları paketin içinden okunur; görsel küçültme sunucusu yoktur.
    rules: { "@next/next/no-img-element": "off" },
  },
  { files: ["main.js", "preload.js", "shortcuts.js", "updater.js", "test/**"], rules: { "@typescript-eslint/no-require-imports": "off" } },
  globalIgnores([".next/**", "out/**", "dist/**", "next-env.d.ts"]),
]);
