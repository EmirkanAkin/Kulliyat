import { getLanguage, onLanguage, pickLanguage, setLanguage, type Language } from "@kulliyat/core"

const KEY = "language"

export function chooseLanguage(language: Language) {
  localStorage.setItem(KEY, language)
  setLanguage(language)
}

// Sayfa canlanmadan seçilir. İki pencere aynı ayarı paylaşır; ana pencerede değişince oyundaki panel de değişir.
if (typeof window !== "undefined") {
  chooseLanguage(pickLanguage(localStorage.getItem(KEY), { returning: localStorage.getItem("hunter_id") !== null, device: navigator.language }))
  window.addEventListener("storage", ({ key, newValue }) => {
    if (key === KEY && newValue) setLanguage(newValue as Language)
  })
}

/** Sayfanın dilini seçili dile uydurur, değiştikçe izler ve ilk çizimi görünür yapar. */
export function followLanguage() {
  const apply = () => {
    document.documentElement.lang = getLanguage()
  }
  apply()
  delete document.documentElement.dataset.waiting
  return onLanguage(apply)
}

/** Sayfa çizilmeden önce çalışır: hazır gelen Türkçe metin, dili başka olana bir an bile görünmesin. */
export const HIDE_FIRST_PAINT = 'document.documentElement.dataset.waiting=""'
