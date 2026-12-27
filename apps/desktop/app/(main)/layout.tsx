import type { Metadata } from "next"
import { fonts } from "@/lib/fonts"
import { HIDE_FIRST_PAINT } from "@/lib/language"
import "../globals.css"

export const metadata: Metadata = { title: "Külliyat", icons: "/icon.png" }

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={fonts} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: HIDE_FIRST_PAINT }} /></head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  )
}
