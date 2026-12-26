import { Cinzel, Inter } from "next/font/google";
import "./globals.css";

const cinzel = Cinzel({ subsets: ["latin", "latin-ext"], weight: ["400", "600"], variable: "--font-cinzel" });
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter" });

export const metadata = {
  metadataBase: new URL("https://enhanced-boss-tracker.vercel.app"),
  title: "Düşenlerin Külliyatı — Boss takipçisi",
  description: "Soulslike oyunlarda boss ve ölümlerini takip et; telefonun, bilgisayarın ve arkadaşınla aynı listeyi paylaş.",
  openGraph: { title: "Düşenlerin Külliyatı", description: "Soulslike boss ve ölüm takipçisi", locale: "tr_TR", type: "website", images: ["/arkaplan.webp"] },
};

export const viewport = { themeColor: "#0a0a0a", colorScheme: "dark" };

export default function RootLayout({ children }) {
  return (
    <html lang="tr" className={`${cinzel.variable} ${inter.variable}`}>
      <body className="font-sans text-gray-300 antialiased selection:bg-[#d4af37] selection:text-black">{children}</body>
    </html>
  );
}
