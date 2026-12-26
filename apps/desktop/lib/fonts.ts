import { Barlow, Barlow_Condensed } from "next/font/google"

const barlow = Barlow({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"], variable: "--font-barlow" })
const condensed = Barlow_Condensed({ subsets: ["latin", "latin-ext"], weight: ["600", "700"], variable: "--font-condensed" })

export const fonts = `${barlow.variable} ${condensed.variable}`
