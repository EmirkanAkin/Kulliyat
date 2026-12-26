import type { Metadata } from "next"
import { fonts } from "@/lib/fonts"
import "../globals.css"

export const metadata: Metadata = { title: "Külliyat oyun üstü" }

export default function OverlayLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={fonts}>
      <body className="overflow-hidden bg-transparent font-sans text-foreground antialiased">{children}</body>
    </html>
  )
}
