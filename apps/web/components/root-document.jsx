import { Barlow, Barlow_Condensed } from "next/font/google";
import { GAMES, SITE, translator } from "@kulliyat/core";
import { PreparedLanguage } from "@kulliyat/ui";
import "@/app/globals.css";

const barlow = Barlow({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"], variable: "--font-barlow" });
const condensed = Barlow_Condensed({ subsets: ["latin", "latin-ext"], weight: ["600", "700"], variable: "--font-condensed" });

/** Bağlantı paylaşılınca çıkan resim her dilin kendi klasöründeki `opengraph-image.jpg` dosyasıdır. */
export function metadataFor(language) {
  const t = translator(language);
  return {
    metadataBase: new URL(SITE),
    description: t("{n} oyunun bossları hazır. Kaç kere öldüğünü say; telefonun, bilgisayarın ve arkadaşınla aynı listeyi kullan.", { n: GAMES.length }),
    alternates: { canonical: language === "en" ? "/en" : "/", languages: { tr: "/", en: "/en", "x-default": "/en" } },
    openGraph: {
      title: t("Kaç kere öldün?"), description: t("Boss ve ölüm sayacı. Hesap açman gerekmez."),
      locale: language === "en" ? "en_GB" : "tr_TR", type: "website",
    },
    twitter: { card: "summary_large_image" },
    appleWebApp: { capable: true, title: "Külliyat", statusBarStyle: "black" },
  };
}

/** Liste kişiye özeldir; aramalarda tanıtım sayfası çıkar. */
export const listMetadata = { alternates: null, robots: { index: false } };

export const viewport = { themeColor: "#081619", colorScheme: "dark", viewportFit: "cover" };

// Sayfa çizilmeden önce çalışır: listesi olan boş liste ekranını, dili başka olan da öteki dildeki metni bir an görmesin.
const hideFirstPaint = (language) =>
  `try{var s=localStorage,r=/list/.test(location.pathname)&&s.getItem("hunter_id"),l=s.getItem("language")||${language === "en" ? '"en"' : '(/^tr\\b/i.test(navigator.language)?"tr":"en")'};if(r||l!=="${language}")document.documentElement.dataset.waiting=""}catch{}`;

export default function RootDocument({ language, children }) {
  return (
    <html lang={language} className={`${barlow.variable} ${condensed.variable}`} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://shared.akamai.steamstatic.com" />
        <script dangerouslySetInnerHTML={{ __html: hideFirstPaint(language) }} />
      </head>
      <body><PreparedLanguage language={language}>{children}</PreparedLanguage></body>
    </html>
  );
}
