import { Barlow, Barlow_Condensed } from "next/font/google";
import { GAMES, gameArt } from "@kulliyat/core";
import { SITE } from "@/lib/site";
import "./globals.css";

const barlow = Barlow({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"], variable: "--font-barlow" });
const condensed = Barlow_Condensed({ subsets: ["latin", "latin-ext"], weight: ["600", "700"], variable: "--font-condensed" });

export const metadata = {
  metadataBase: new URL(SITE),
  title: "Külliyat: boss ve ölüm sayacı",
  description: `${GAMES.length} oyunun bossları hazır. Kaç kere öldüğünü say; telefonun, bilgisayarın ve arkadaşınla aynı listeyi kullan.`,
  alternates: { canonical: "/" },
  openGraph: { title: "Kaç kere öldün?", description: "Boss ve ölüm sayacı. Hesap açman gerekmez.", locale: "tr_TR", type: "website", images: [gameArt({ id: "elden-ring" }).hero] },
};

export const viewport = { themeColor: "#081619", colorScheme: "dark" };

// Listesi olan biri açılışta tanıtım sayfasını görmesin diye sayfa çizilmeden önce işaretlenir.
const RETURNING = 'try{if(localStorage.getItem("hunter_id"))document.documentElement.dataset.returning=""}catch{}';

export default function RootLayout({ children }) {
  return (
    <html lang="tr" className={`${barlow.variable} ${condensed.variable}`} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://shared.akamai.steamstatic.com" />
        <script dangerouslySetInnerHTML={{ __html: RETURNING }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
