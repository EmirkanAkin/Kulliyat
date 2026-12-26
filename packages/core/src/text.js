/**
 * Karşılaştırma için metni sadeleştirir: büyük/küçük harf, aksan ve Türkçe I/İ/ı farkı kalmaz.
 * Mobil sürümün "MARGİT, THE FELL OMEN" diye kaydettiği boss, listedeki "Margit, the Fell Omen" ile eşleşir.
 */
export function fold(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/[’`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Veritabanı kimliği üretir; Latin harfi olmayan adlar da çakışmayan bir kimlik alır. */
export function slug(value) {
  const folded = fold(value);
  const clean = folded.replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  if (clean && !/[^\u0000-\u024f'’–—…]/.test(folded)) return clean;
  const code = Array.from(folded, (char) => char.codePointAt(0).toString(36)).join("-").slice(0, 80);
  return code ? `x-${code}` : "";
}
