// Uygulamalardaki bütün metinlerin İngilizcesi var mı, sözlükte kullanılmayan metin kalmış mı?
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { ENGLISH } from "../src/data/english.js";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const FOLDERS = ["packages/core/src", "packages/ui/src", "apps/web/app", "apps/web/components", "apps/web/lib", "apps/desktop/app", "apps/desktop/components", "apps/desktop/lib", "apps/desktop/electron", "apps/mobile/app", "apps/mobile/components", "apps/mobile/lib"];
const TURKISH = /[çğışöüÇĞİŞÖÜ]/;
// Ekranda görünmeyenler: sözlüğün kendisi, veri listeleri ve yazı tipi denemesi.
const SKIPPED = /[\\/]data[\\/]|index\.d\.ts$/;
const NOT_SHOWN = [/^ğışĞİŞ/, /^Türkçe$/, /Ragnarök$/, /^hayır$/, /^(ekran bulunamadı|görüntü kesildi)$/, /^Deneme sunucusu ayarı/, /^Yayın bilgisi alınamadı/, /^Külliyat (yayın ekranı|oyun üstü)$/];

// Türkçe'ye özgü harf taşımayan cümleler ("Oyunun burada yok mu?") yalnız böyle fark edilir.
const SENTENCES = Object.keys(ENGLISH).filter((text) => !TURKISH.test(text) && text.trim().includes(" "));

function* sources(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) yield* sources(path);
    else if ([".js", ".jsx", ".ts", ".tsx"].includes(extname(path)) && !SKIPPED.test(path)) yield path;
  }
}

/** Yorumlar ve yalnız konsola yazılanlar atılır. */
const readCode = (path) => readFileSync(path, "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/(^|\s)\/\/.*$/gm, "")
  .replace(/^.*(console\.\w+\(|new Error\([`'](?:Yay|İnd|Dos|Gün)|new Response\('|\.replace\(\/).*$/gm, "");
const unescape = (text) => text.replace(/\\n/g, "\n").replace(/\\(.)/g, "$1");
const STRINGS = /"((?:\\.|[^"\\\n])*)"|'((?:\\.|[^'\\\n])*)'|`((?:\\.|[^`\\])*)`/g;

/** `${…}` içindeki kod ayrı satıra alınır; geriye şablonun kendi metni kalır. */
function openTemplates(code) {
  let previous;
  do {
    previous = code;
    code = code.replace(/`((?:[^`$\\]|\\.|\$(?!\{))*)\$\{((?:[^{}`]|\{[^{}`]*\})*)\}/g, "`$1") + "\n" + [...code.matchAll(/`(?:[^`$\\]|\\.|\$(?!\{))*\$\{((?:[^{}`]|\{[^{}`]*\})*)\}/g)].map(([, inner]) => inner).join("\n");
    code = code.trimEnd();
  } while (code !== previous);
  return code;
}

test("ekrandaki her metnin İngilizcesi var, sözlükte fazlalık yok", () => {
  const [seen, missing] = [new Set(), []];
  for (const folder of FOLDERS) {
    for (const path of sources(join(ROOT, folder))) {
      const report = (text) => missing.push(`${path.slice(ROOT.length)}: ${text.trim().slice(0, 120)}`);
      if (folder.endsWith("electron")) {
        // Ana süreçteki mesajlar tek tırnaklı düz metindir; oradaki düzenli ifadeler ve betik öteki okumayı şaşırtır.
        for (const [, text] of readCode(path).matchAll(/'((?:\\.|[^'\\\n])*)'/g)) {
          if (text in ENGLISH) seen.add(text);
          else if (TURKISH.test(text)) report(text);
        }
        continue;
      }
      const code = openTemplates(readCode(path));
      const rest = code.replace(STRINGS, (_, double, single, template) => {
        const text = unescape(double ?? single ?? template);
        if (text in ENGLISH) seen.add(text);
        else if (TURKISH.test(text) && !NOT_SHOWN.some((pattern) => pattern.test(text))) report(text);
        return '""';
      });
      // Tırnaksız kalan Türkçe, JSX içine çevrilmeden yazılmış metindir.
      for (const line of rest.split("\n")) if (TURKISH.test(line) || SENTENCES.some((text) => line.includes(text))) report(line);
      for (const [, , text] of code.matchAll(/\b(?:t|translate)\((["'])(.+?)\1[,)]/g)) if (!(unescape(text) in ENGLISH)) report(`t(${text})`);
    }
  }
  assert.deepEqual([...new Set(missing)], [], "İngilizcesi olmayan metin");
  assert.deepEqual(Object.keys(ENGLISH).filter((text) => !seen.has(text)), [], "Kullanılmayan karşılık");
});
