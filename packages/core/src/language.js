import { ENGLISH } from "./data/english.js";

// Metinler kodda Türkçe durur; İngilizceleri data/english.js içindedir. Karşılığı olmayan metin olduğu gibi görünür.
export const LANGUAGES = { tr: "Türkçe", en: "English" };
const LOCALES = { tr: "tr-TR", en: "en-GB" };

const fill = (text, values) => (values ? text.replace(/\{(\w+)\}/g, (whole, key) => values[key] ?? whole) : text);

function english(text, values) {
  const found = ENGLISH[text] ?? text;
  // İki biçimli karşılıklarda ilki tekildir: ["{n} death", "{n} deaths"].
  return fill(Array.isArray(found) ? found[values?.n === 1 ? 0 : 1] : found, values);
}

/** Verilen dilin çeviricisi. Ekranlar bunu kendi dil bağlamından alır, sayfa hazırlanırken diller karışmaz. */
export const translator = (language) => (language === "en" ? english : fill);

let current = "tr";
const listeners = new Set();

export const getLanguage = () => current;
export function setLanguage(language) {
  if (!(language in LANGUAGES) || language === current) return;
  current = language;
  listeners.forEach((listener) => listener());
}
export const onLanguage = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Ekran dışındaki metinler (hatalar, süreler) seçili dille yazılır. */
export const t = (text, values) => translator(current)(text, values);

/**
 * Açılıştaki dil: seçilmişse o, yoksa cihazın dili. İngilizce gelmeden önce kullanmaya başlayanlar (`returning`) Türkçede
 * kalır.
 */
export function pickLanguage(saved, { returning = false, device = "" } = {}) {
  if (saved in LANGUAGES) return saved;
  return returning || /^tr\b/i.test(device ?? "") ? "tr" : "en";
}

const FORMATS = {
  day: { day: "numeric", month: "long" },
  date: { day: "numeric", month: "long", year: "numeric" },
  moment: { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" },
};
const formatters = new Map();
/** Tarihi seçili dilde yazar. `style`: "day" (27 Aralık), "date" (yılıyla) ya da "moment" (saatiyle). */
export function formatDate(at, style = "day") {
  const key = current + style;
  if (!formatters.has(key)) formatters.set(key, new Intl.DateTimeFormat(LOCALES[current], FORMATS[style]));
  return formatters.get(key).format(at);
}

const CLOCK = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" });
/** Saat: Türkçede "19.40", İngilizcede "19:40". */
export const formatTime = (at) => CLOCK.format(at).replace(":", current === "tr" ? "." : ":");
