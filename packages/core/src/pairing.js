// 0/O, 1/I/L gibi karışan karakterler yok.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const CODE_LENGTH = 6;
export const CODE_MINUTES = 15;

const defaultRandom = (length) => globalThis.crypto.getRandomValues(new Uint8Array(length));

/** Tahmin edilemeyen eşleşme kodu. `random(n)` n rastgele bayt döndürür. */
export function createCode(random = defaultRandom) {
  let code = "";
  while (code.length < CODE_LENGTH) {
    for (const byte of random(16)) {
      // Alfabenin tam katını aşan baytlar atılır; yoksa ilk harfler daha sık çıkar.
      if (byte < ALPHABET.length * 8 && code.length < CODE_LENGTH) code += ALPHABET[byte % ALPHABET.length];
    }
  }
  return code;
}

/** Yazılan ya da yapıştırılan kodu düzenler: "abc-d23 " → "ABCD23". */
export function cleanCode(input) {
  return Array.from(String(input ?? "").toUpperCase())
    .filter((char) => ALPHABET.includes(char))
    .join("")
    .slice(0, CODE_LENGTH);
}

export const isCompleteCode = (code) => cleanCode(code).length === CODE_LENGTH;

/** Eski mobil sürüm gözlemciyi "gozlemci" diye yazıyordu. Tanınmayan rol hiçbir zaman düzenleme yetkisi vermez. */
export const normalizeRole = (role) => (role === "owner" || role === "editor" ? role : "observer");
