import type { Metadata } from "next"
import { fonts } from "@/lib/fonts"
import { HIDE_FIRST_PAINT } from "@/lib/language"
import "../globals.css"

export const metadata: Metadata = { title: "Külliyat oyun üstü" }

export default function OverlayLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={fonts} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: HIDE_FIRST_PAINT }} /></head>
      <body className="overflow-hidden bg-transparent! font-sans antialiased">{children}</body>
    </html>
  )
}
