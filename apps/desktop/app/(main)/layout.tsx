import type { Metadata } from "next"
import { fonts } from "@/lib/fonts"
import "../globals.css"

export const metadata: Metadata = { title: "Külliyat", icons: "/icon.png" }

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={fonts}>
      <body className="bg-background font-sans text-foreground antialiased">{children}</body>
    </html>
  )
}
