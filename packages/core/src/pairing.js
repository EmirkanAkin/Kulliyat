// 0/O, 1/I/L gibi karışan karakterler yok.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const CODE_LENGTH = 6;
export const CODE_MINUTES = 15;
/** Kurtarma kodunun süresi yoktur; bu yüzden denenerek bulunamayacak kadar uzundur. */
export const RECOVERY_LENGTH = 16;

const defaultRandom = (length) => globalThis.crypto.getRandomValues(new Uint8Array(length));

/** Tahmin edilemeyen eşleşme kodu. `random(n)` n rastgele bayt döndürür. */
export function createCode(random = defaultRandom, length = CODE_LENGTH) {
  let code = "";
  while (code.length < length) {
    for (const byte of random(16)) {
      // Alfabenin tam katını aşan baytlar atılır; yoksa ilk harfler daha sık çıkar.
      if (byte < ALPHABET.length * 8 && code.length < length) code += ALPHABET[byte % ALPHABET.length];
    }
  }
  return code;
}

/** Yazılan ya da yapıştırılan kodu düzenler: "abc-d23 " → "ABCD23". */
export function cleanCode(input, length = CODE_LENGTH) {
  return Array.from(String(input ?? "").toUpperCase())
    .filter((char) => ALPHABET.includes(char))
    .join("")
    .slice(0, length);
}

/** "ABCDEFGH23456789" → "ABCD-EFGH-2345-6789" */
export const formatRecovery = (code) => cleanCode(code, RECOVERY_LENGTH).replace(/(.{4})(?=.)/g, "$1-");

export const isCompleteCode = (code) => cleanCode(code).length === CODE_LENGTH;

/** Eski mobil sürüm gözlemciyi "gozlemci" diye yazıyordu. Tanınmayan rol hiçbir zaman düzenleme yetkisi vermez. */
export const normalizeRole = (role) => (role === "owner" || role === "editor" ? role : "observer");
