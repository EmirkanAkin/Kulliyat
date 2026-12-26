import { Geist, Geist_Mono } from "next/font/google"

const sans = Geist({ subsets: ["latin", "latin-ext"], variable: "--font-geist-sans" })
const mono = Geist_Mono({ subsets: ["latin", "latin-ext"], variable: "--font-geist-mono" })

export const fonts = `${sans.variable} ${mono.variable}`
