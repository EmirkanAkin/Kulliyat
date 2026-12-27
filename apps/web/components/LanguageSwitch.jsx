import { LANGUAGES } from "@kulliyat/core";
import { useLanguage } from "@kulliyat/ui";
import { chooseLanguage } from "../lib/language";

/** Öteki dile geçer; düğmede o dilin kendi adı yazar. */
export default function LanguageSwitch({ className = "" }) {
  const other = useLanguage() === "tr" ? "en" : "tr";
  return (
    <button type="button" lang={other} onClick={() => chooseLanguage(other)} className={`min-h-11 text-[15px] text-muted underline-offset-4 hover:text-ink hover:underline ${className}`}>
      {LANGUAGES[other]}
    </button>
  );
}
