import { getLanguage, onLanguage, pickLanguage, setLanguage } from "@kulliyat/core";
import { useLanguage } from "@kulliyat/ui";

const KEY = "language";
const HOME = { tr: "/", en: "/en" };
const LIST = { tr: "/liste", en: "/en/list" };

/** Adres ve sayfanın dili seçili dile uyar; sayfa yeniden açılmaz. */
function apply() {
  document.documentElement.lang = getLanguage();
  const page = [HOME, LIST].find((pages) => Object.values(pages).includes(location.pathname))?.[getLanguage()];
  if (page && location.pathname !== page) history.replaceState(history.state, "", page + location.search + location.hash);
}

/** Tanıtım ve liste sayfasının seçili dildeki adresi. */
export const useHomePage = () => HOME[useLanguage()];
export const useListPage = () => LIST[useLanguage()];

export function chooseLanguage(language) {
  localStorage.setItem(KEY, language);
  setLanguage(language);
}

// Sayfa canlanmadan seçilir ki yanlış dil bir an görünmesin. `/en` adresini açan İngilizce ister; öteki adreslerde, daha önce
// seçilmediyse cihazın diline bakılır.
if (typeof window !== "undefined") {
  const asked = /^\/en(\/|$)/.test(location.pathname) ? "en" : null;
  chooseLanguage(pickLanguage(localStorage.getItem(KEY) ?? asked, { returning: localStorage.getItem("hunter_id") !== null, device: navigator.language }));
}

/** Sayfayı seçili dile uydurur ve değiştikçe izler. */
export function followLanguage() {
  apply();
  return onLanguage(apply);
}
