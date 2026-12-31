// Telefona APK ile kurulan parçaların listesi. Uygulama içi güncelleme bunları değiştiremez.
//   node scripts/apk-signature.mjs          liste değiştiyse hata verir
//   node scripts/apk-signature.mjs --write    yeni APK derlerken listeyi yeniler
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const FILE = "scripts/apk-signature.json";
const { expo } = read("app.json");
// Bunlar değişse de eski APK çalışmayı sürdürür.
const { version: _v, runtimeVersion, extra: _e, web: _w, ios: _i, experiments: _x, ...rest } = expo;
const { versionCode: _c, ...android } = rest.android;

const modules = Object.entries(read("package-lock.json").packages)
  .filter(([path]) => path.startsWith("node_modules/") && (path === "node_modules/react-native"
    || ["android/build.gradle", "android/build.gradle.kts", "expo-module.config.json"].some((name) => existsSync(`${path}/${name}`))))
  // Parçanın hangi klasörde durduğu önemli değil, sürümü önemli.
  .map(([path, { version }]) => `${path.split("node_modules/").at(-1)}@${version}`)
  .sort();
const signature = { runtime: runtimeVersion, settings: createHash("sha256").update(JSON.stringify({ ...rest, android })).digest("hex").slice(0, 16), modules };

if (process.argv.includes("--write")) {
  writeFileSync(FILE, `${JSON.stringify(signature, null, 2)}\n`);
  console.log(`${FILE} yazıldı (${modules.length} parça).`);
} else if (JSON.stringify(read(FILE)) !== JSON.stringify(signature)) {
  const old = read(FILE);
  console.error([
    "Bu değişiklik uygulama içi güncellemeyle gönderilemez, yeni APK gerekir:",
    ...modules.filter((p) => !old.modules.includes(p)).map((p) => `  + ${p}`),
    ...old.modules.filter((p) => !modules.includes(p)).map((p) => `  - ${p}`),
    ...(old.settings === signature.settings ? [] : ["  app.json içindeki uygulama ayarları"]),
    "app.json'daki runtimeVersion'ı bir artır, `node scripts/apk-signature.mjs --write` çalıştır, APK derle.",
  ].join("\n"));
  process.exit(1);
}
