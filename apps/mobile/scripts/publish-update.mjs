// Uygulama içi güncelleme yayınlar: telefonlar bir sonraki açılışta APK indirmeden alır.
//   npm run guncelle -- "Kısa açıklama"
import { execFileSync, execSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const message = process.argv[2];
if (!message) throw new Error('Açıklama yaz: npm run guncelle -- "Ne değişti"');
// Deneme sunucusu ayarı .env içinde açık kalsa bile pakete girmez.
const env = { ...process.env, EXPO_PUBLIC_EMULATOR: "", EXPO_PUBLIC_EMULATOR_HOST: "" };
const run = (command) => execSync(command, { stdio: "inherit", env });
if (execSync("git status --porcelain -- .", { encoding: "utf8" }).trim()) throw new Error("Önce değişiklikleri commit et.");
run("node scripts/apk-signature.mjs");
run("npx expo export --platform android --output-dir dist --clear");

// Yanlış ayarla (deneme sunucusu, eksik adres) çıkan paket telefonlara gitmesin.
const folder = "dist/_expo/static/js/android";
const bundle = readFileSync(join(folder, readdirSync(folder).find((name) => name.endsWith(".hbc"))), "latin1");
for (const text of ["enhancedbosstracker"]) if (!bundle.includes(text)) throw new Error(`Pakette "${text}" yok; .env dosyasını denetle.`);
for (const text of ["10.0.2.2"]) if (bundle.includes(text)) throw new Error(`Pakette "${text}" var; deneme ayarı açık kalmış.`);

// eas doğrudan çalıştırılır; açıklama kabuktan geçmez.
execFileSync(process.execPath, [
  execSync("npm root -g", { encoding: "utf8" }).trim() + "/eas-cli/bin/run",
  "update", "--channel", "main", "--platform", "android", "--environment", "preview", "--skip-bundler", "--input-dir", "dist", "--message", message, "--non-interactive",
], { stdio: "inherit" });
