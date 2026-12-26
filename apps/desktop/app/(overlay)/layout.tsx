import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import '../globals.css'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'Overlay',
  description: 'In-game BossTracker overlay.',
}

export const viewport: Viewport = {
  colorScheme: 'dark',
}

export default function OverlayLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="tr" className={`dark bg-transparent ${geistSans.variable} ${geistMono.variable}`}>
      <body className="font-sans antialiased bg-transparent text-foreground overflow-hidden">
        {children}
      </body>
    </html>
  )
}
