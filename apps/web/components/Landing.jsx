/* eslint-disable @next/next/no-img-element -- Görseller Steam'in kendi sunucusundan gelir. */
import { GAMES, gameArt } from "@kulliyat/core";
import { Backdrop, Cover, paletteStyle, useT } from "@kulliyat/ui";
import { DownloadIcon } from "./icons";
import LanguageSwitch from "./LanguageSwitch";

const REPO = "https://github.com/EmirkanAkin/enhanced-boss-tracker";
const DOWNLOAD = `${REPO}/releases/latest/download`;
const [SEKIRO, LIES_OF_P] = ["sekiro", "lies-of-p"].map((id) => GAMES.find((game) => game.id === id));

const Download = ({ file, children }) => (
  <a href={`${DOWNLOAD}/${file}`} className="button-accent mt-6 min-h-13 self-start text-[17px]"><DownloadIcon /> {children}</a>
);

const Key = ({ name, children }) => (
  <span className="flex items-center gap-1.5"><kbd className="rounded-md bg-line px-1.5 py-0.5 font-sans font-semibold text-ink">{name}</kbd>{children}</span>
);

/** İlk kez gelen kişinin gördüğü sayfa: oyununu seçer ve saymaya başlar. */
export default function Landing({ onPick, onAdd }) {
  const t = useT();
  return (
    <>
      <Backdrop game={GAMES[0]} className="absolute inset-x-0 top-0 h-[700px]" />
      <main className="relative mx-auto max-w-[1200px] px-5 pt-10 pb-18 md:px-6 md:pt-19">
        <h1 className="title text-[clamp(64px,10vw,132px)] font-bold whitespace-pre-line">{t("Kaç kere\nöldün?")}</h1>
        <p className="mt-6 max-w-[400px] text-xl leading-snug">{t("Bosslarını ve ölümlerini burada say. Hesap açman gerekmez.")}</p>
        <h2 className="title mt-16 mb-4.5 text-[32px]">{t("Hangi oyundasın?")}</h2>
        <ul className="grid grid-cols-4 gap-2.5 md:gap-3.5 lg:grid-cols-8">
          {GAMES.slice(0, 8).map((game) => (
            <li key={game.id} style={paletteStyle(game)}>
              <button type="button" lang="en" aria-label={game.title} title={game.title} onClick={() => onPick(game)} className="block w-full rounded-xl transition-transform hover:-translate-y-1.5">
                <Cover game={game} className="block aspect-2/3 w-full rounded-xl" />
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-5 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-muted">
          {t("Oyunun burada yok mu?")} <button type="button" onClick={onAdd} className="button-raised min-h-11 px-4.5">{t("Başka oyun ekle")}</button>
        </p>
      </main>

      <section style={paletteStyle(SEKIRO)} className="grid bg-panel text-ink md:grid-cols-[1fr_1.35fr]">
        <div className="flex flex-col justify-center px-5 py-14 md:pr-5 md:pl-[max(1.5rem,calc((100vw-1200px)/2+1.5rem))]">
          <h2 className="title text-[clamp(44px,4.4vw,54px)]">{t("Oyundan çıkmadan say")}</h2>
          <p className="mt-4 text-[17px] text-muted">{t("Windows sürümü oyunun üstünde küçük bir panel açar. Öldüğünde F7'ye bas, gerisi kendiliğinden sayılır.")}</p>
          <Download file="Kulliyat-Portable.exe">{t("Windows'a indir")}</Download>
        </div>
        <div className="relative min-h-[380px] overflow-hidden md:min-h-[420px]">
          <img src={gameArt(SEKIRO).hero} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
          <div role="img" aria-label={t("Oyunun üstünde duran sayaç paneli")} className="absolute top-6 right-5 w-[290px] rounded-[18px] bg-ground/90 px-5 pt-4.5 pb-4 md:right-6">
            <p className="title flex items-end justify-between text-[38px]">Isshin <span className="text-[66px] leading-[0.78] text-accent">34</span></p>
            <p className="mt-4 flex justify-between text-sm text-muted"><Key name="F7">{t("Öldüm")}</Key><Key name="F8">{t("Kestim")}</Key><Key name="F6">{t("Geri al")}</Key></p>
          </div>
        </div>
      </section>

      <section style={paletteStyle(LIES_OF_P)} className="grid bg-panel text-ink md:grid-cols-[1.35fr_1fr]">
        <div className="relative order-last min-h-[440px] overflow-hidden md:order-none">
          <img src={gameArt(LIES_OF_P).hero} alt="" loading="lazy" className="absolute inset-0 size-full object-cover object-[30%_50%]" />
          <div role="img" aria-label={t("Telefonda ölüm sayacı")} className="absolute top-11 left-1/2 flex h-[480px] w-[260px] -translate-x-1/2 flex-col rounded-[38px] border-7 border-black bg-ground px-4.5 py-6 md:right-[9%] md:left-auto md:translate-x-0">
            <span lang="en" className="title text-[44px]">Laxasia</span>
            <span lang="en" className="mt-2 text-muted">the Complete</span>
            <span className="title mt-7 mb-7 text-[128px] leading-[0.8] text-accent">31</span>
            <span className="grid h-20 place-items-center rounded-[18px] bg-accent text-[23px] font-semibold text-on-accent">{t("Öldüm")}</span>
          </div>
        </div>
        <div className="flex max-w-[600px] flex-col justify-center px-5 py-14 md:px-13">
          <h2 className="title text-[clamp(44px,4.4vw,54px)]">{t("Telefonun sayaç olsun")}</h2>
          <p className="mt-4 text-[17px] text-muted">{t("Bir kodla bağla, konsolda oynarken telefondan bas. İki cihazda da aynı sayı görünür. Kodu arkadaşına verirsen birlikte sayarsınız.")}</p>
          <Download file="Kulliyat.apk">{t("Android'e indir")}</Download>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 pt-7 pb-8 text-muted md:px-6">
        <span>{t("Külliyat, ücretsiz ve açık kaynak")}</span>
        <a href={REPO} className="text-ink underline underline-offset-4">{t("GitHub'da kaynak kodu")}</a>
        <LanguageSwitch />
      </footer>
    </>
  );
}
