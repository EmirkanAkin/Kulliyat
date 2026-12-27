"use client"

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react"
import { getLanguage, onLanguage, translator, type Language, type Translate } from "../../core/src/index.js"

const Prepared = createContext<Language>("tr")

/** Sayfanın önceden hazırlandığı dil; ilk çizim onunla yapılır, sonra kullanıcının diline geçilir. */
export const PreparedLanguage = ({ language, children }: { language: Language; children: ReactNode }) => <Prepared value={language}>{children}</Prepared>

export function useLanguage(): Language {
  const prepared = useContext(Prepared)
  return useSyncExternalStore(onLanguage, getLanguage, () => prepared)
}

/** Seçili dilin çeviricisi; dil değişince ekranı yeniler. */
export const useT = (): Translate => translator(useLanguage())
