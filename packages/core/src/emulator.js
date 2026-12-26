const OFF = ["", "0", "false", "off", "no", "hayır"];
const ON = ["1", "true", "on", "yes", "evet"];

/**
 * Deneme sunucusu ayarı: boşsa gerçek veritabanı (`null`), "1" ya da "true" ise bu bilgisayar, değilse yazılan adres.
 * Anlaşılmayan değer hata verir; yazım yanlışı yüzünden deneme kayıtları gerçek veritabanına gitmesin.
 */
export function emulatorHost(value) {
  const text = String(value ?? "").trim().toLowerCase();
  if (OFF.includes(text)) return null;
  if (ON.includes(text)) return "127.0.0.1";
  if (text === "localhost" || /^\d{1,3}(\.\d{1,3}){3}$/.test(text)) return text;
  throw new Error(`Deneme sunucusu ayarı anlaşılamadı: "${value}". 1 ya da bilgisayarın ağ adresini yaz, gerçek veritabanı için boş bırak.`);
}
