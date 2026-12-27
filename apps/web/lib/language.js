import { getLanguage, onLanguage, pickLanguage, setLanguage } from "@kulliyat/core";

const KEY = "language";
const PAGES = { tr: "/", en: "/en" };

/** Adres ve sayfanın dili seçili dile uyar; sayfa yeniden açılmaz. */
function apply() {
  document.documentElement.lang = getLanguage();
  const page = PAGES[getLanguage()];
  if (location.pathname !== page) history.replaceState(history.state, "", page + location.search + location.hash);
}

export function chooseLanguage(language) {
  localStorage.setItem(KEY, language);
  setLanguage(language);
}

// Sayfa canlanmadan seçilir ki yanlış dil bir an görünmesin. `/en` adresini açan İngilizce ister; kök adreste, daha önce
// seçilmediyse cihazın diline bakılır.
if (typeof window !== "undefined") {
  const asked = location.pathname.startsWith(PAGES.en) ? "en" : null;
  chooseLanguage(pickLanguage(localStorage.getItem(KEY) ?? asked, { returning: localStorage.getItem("hunter_id") !== null, device: navigator.language }));
}

/** Sayfayı seçili dile uydurur ve değiştikçe izler. */
export function followLanguage() {
  apply();
  return onLanguage(apply);
}
