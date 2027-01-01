"use client";
/* eslint-disable @next/next/no-img-element -- Görseller Steam'in kendi sunucusundan gelir. */

import Link from "next/link";
import { useEffect } from "react";
import { GAMES, gameArt } from "@kulliyat/core";
import { Backdrop, Cover, paletteStyle, useT } from "@kulliyat/ui";
import { useMounted, usePageLoaded } from "@/lib/client";
import { followLanguage, useListPage } from "@/lib/language";
import { DownloadIcon } from "@/components/icons";
import LanguageSwitch from "@/components/language-switch";

const REPO = "https://github.com/EmirkanAkin/enhanced-boss-tracker";
const DOWNLOAD = `${REPO}/releases/latest/download`;
const WINDOWS = `${DOWNLOAD}/Kulliyat-Portable.exe`;
const ANDROID = `${DOWNLOAD}/Kulliyat.apk`;
const [SEKIRO, LIES_OF_P, BLOODBORNE] = ["sekiro", "lies-of-p", "bloodborne"].map((id) => GAMES.find((game) => game.id === id));

const Key = ({ name, children }) => (
  <span className="flex items-center gap-1.5"><kbd className="rounded-md bg-line px-1.5 py-0.5 font-sans font-semibold text-ink">{name}</kbd>{children}</span>
);

/** Sitenin ana sayfası: masaüstü ve telefon uygulamasını tanıtır. Liste ayrı sayfadadır; burada oturum açılmaz. */
export default function Landing() {
  const t = useT();
  const mounted = useMounted();
  const loaded = usePageLoaded();
  const list = useListPage();
  useEffect(followLanguage, []);
  return (
    <div style={paletteStyle(GAMES[0])} className={`relative min-h-dvh overflow-x-clip bg-ground text-ink ${mounted ? "" : "first-paint"}`}>
      <title>{t("Külliyat: boss ve ölüm sayacı")}</title>
      <Backdrop game={GAMES[0]} className="absolute inset-x-0 top-0 h-[700px]" />
      <header className="relative z-10 mx-auto flex max-w-[1200px] items-center gap-1 px-5 py-3.5 md:px-6">
        <span className="title mr-auto text-[30px] font-bold">{t("Külliyat")}</span>
        <a href="#masaustu" className="hidden min-h-11 items-center px-3.5 font-semibold hover:underline md:flex">{t("Masaüstü")}</a>
        <a href="#telefon" className="hidden min-h-11 items-center px-3.5 font-semibold hover:underline md:flex">{t("Telefon")}</a>
        <a href="#yayin" className="mr-2 hidden min-h-11 items-center px-3.5 font-semibold hover:underline md:flex">{t("Yayın")}</a>
        <Link href={list} className="button-ink min-h-11 px-4.5">{t("Webde kullan")}</Link>
      </header>

      <main className="relative">
        <section className="mx-auto flex min-h-[560px] max-w-[1200px] flex-col justify-center px-5 pt-8 pb-16 md:min-h-[620px] md:px-6">
          <h1 className="title text-[clamp(64px,10vw,132px)] font-bold whitespace-pre-line">{t("Kaç kere\nöldün?")}</h1>
          <p className="mt-6 max-w-[430px] text-xl leading-snug">{t("Bosslarını ve ölümlerini sayan uygulama. Hesap açman gerekmez.")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={WINDOWS} className="button-accent min-h-14 text-[17px] max-sm:w-full"><DownloadIcon /> {t("Windows'a indir")}</a>
            <a href={ANDROID} className="button-raised min-h-14 text-[17px] max-sm:w-full"><DownloadIcon /> {t("Android'e indir")}</a>
          </div>
        </section>

        <section id="masaustu" style={paletteStyle(SEKIRO)} className="grid bg-panel text-ink md:grid-cols-[1fr_1.35fr]">
          <div className="flex flex-col justify-center px-5 py-14 md:pr-10 md:pl-[max(1.5rem,calc((100vw-1200px)/2+1.5rem))]">
            <h2 className="title text-[clamp(44px,4.4vw,54px)]">{t("Oyundan çıkmadan say")}</h2>
            <p className="mt-4 text-[17px] text-muted">{t("Masaüstü sürümü oyunun üstünde küçük bir panel açar. Öldüğünde klavyeden F7'ye ya da kolundan seçtiğin iki tuşa bas.")}</p>
            <a href={WINDOWS} className="button-accent mt-7 min-h-13 self-start text-[17px]"><DownloadIcon /> {t("Windows'a indir")}</a>
          </div>
          <div className="relative min-h-[360px] overflow-hidden md:min-h-[480px]">
            {loaded && <img loading="lazy" src={gameArt(SEKIRO).hero} alt="" className="absolute inset-0 size-full object-cover" />}
            <div role="img" aria-label={t("Oyunun üstünde duran sayaç paneli")} className="absolute top-6 right-5 w-[290px] rounded-[18px] border bg-ground/92 px-5 pt-4.5 pb-4 shadow-2xl md:top-8 md:right-8">
              <p className="title flex items-end justify-between text-[38px]">Isshin <span className="text-[66px] leading-[0.78] text-accent">34</span></p>
              <p className="mt-4 flex justify-between text-sm text-muted"><Key name="F7">{t("Öldüm")}</Key><Key name="F8">{t("Kestim")}</Key><Key name="F6">{t("Geri al")}</Key></p>
            </div>
          </div>
        </section>

        <section id="telefon" style={paletteStyle(LIES_OF_P)} className="grid bg-panel text-ink md:grid-cols-[1.35fr_1fr]">
          <div className="relative order-last min-h-[500px] overflow-hidden md:order-none md:min-h-[520px]">
            {loaded && <img loading="lazy" src={gameArt(LIES_OF_P).hero} alt="" className="absolute inset-0 size-full object-cover object-[30%_50%]" />}
            <div role="img" aria-label={t("Telefonda ölüm sayacı")} className="absolute top-11 left-1/2 flex h-[540px] w-[270px] -translate-x-1/2 flex-col rounded-[40px] border-7 border-black bg-ground px-5 pt-9 shadow-2xl md:right-[9%] md:left-auto md:translate-x-0">
              <span lang="en" className="title text-[46px]">Laxasia</span>
              <span lang="en" className="mt-1.5 text-muted">the Complete</span>
              <span className="mt-8 flex items-end gap-3"><span className="title text-[128px] leading-[0.8] text-accent">31</span> <span className="font-semibold">{t("ölüm", { n: 31 })}</span></span>
              <span className="mt-9 grid h-18 shrink-0 place-items-center rounded-2xl bg-accent text-[22px] font-semibold text-on-accent">{t("Öldüm")}</span>
              <span className="mt-2.5 grid h-13 shrink-0 place-items-center rounded-2xl bg-ink text-[17px] font-semibold text-ground">{t("Kestim")}</span>
            </div>
          </div>
          <div className="flex max-w-[600px] flex-col justify-center px-5 py-14 md:px-13">
            <h2 className="title text-[clamp(44px,4.4vw,54px)]">{t("Telefonun sayaç olsun")}</h2>
            <p className="mt-4 text-[17px] text-muted">{t("Bir kodla bağla, konsolda oynarken telefondan bas. İki cihazda da aynı sayı görünür. Kodu arkadaşına verirsen birlikte sayarsınız.")}</p>
            <a href={ANDROID} className="button-accent mt-7 min-h-13 self-start text-[17px]"><DownloadIcon /> {t("Android'e indir")}</a>
            <p className="mt-5 text-[17px] text-muted">{t("iPhone'da siteyi ana ekrana ekle, uygulama gibi açılır.")}</p>
          </div>
        </section>

        <section id="yayin" style={paletteStyle(BLOODBORNE)} className="grid bg-panel text-ink md:grid-cols-[1fr_1.35fr]">
          <div className="flex flex-col justify-center px-5 py-14 md:pr-10 md:pl-[max(1.5rem,calc((100vw-1200px)/2+1.5rem))]">
            <h2 className="title text-[clamp(44px,4.4vw,54px)]">{t("Yayında da say")}</h2>
            <p className="mt-4 text-[17px] text-muted">{t("Listendeki adresi OBS'e yapıştır, sayaç yayınına gelsin. Hangi cihazdan sayarsan say, izleyenler birkaç saniye içinde görür.")}</p>
            <Link href={list} className="button-accent mt-7 min-h-13 self-start text-[17px]">{t("Webde kullan")}</Link>
          </div>
          <div className="relative min-h-[300px] overflow-hidden md:min-h-[480px]">
            {loaded && <img loading="lazy" src={gameArt(BLOODBORNE).hero} alt="" className="absolute inset-0 size-full object-cover object-[62%_50%]" />}
            <div role="img" aria-label={t("Yayının üstünde duran ölüm sayacı")} className="absolute bottom-6 left-5 flex w-[min(400px,calc(100%-2.5rem))] items-center justify-between gap-5 rounded-[18px] border bg-ground/92 px-5 py-4 shadow-2xl md:bottom-8 md:left-8">
              <span className="min-w-0">
                <span lang="en" className="title block text-[34px]">Ludwig</span>
                <span lang="en" className="mt-1 block text-muted">the Accursed</span>
                <span className="mt-2 block text-sm text-muted">Bloodborne, {t("toplam {n} ölüm", { n: 168 })}</span>
              </span>
              <span className="title text-[84px] leading-[0.8] text-accent">57</span>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-6 md:py-20">
          <h2 className="title text-[clamp(40px,4.4vw,54px)]">{t("{n} oyunun bossları hazır", { n: GAMES.length })}</h2>
          <p className="mt-3 text-[17px] text-muted">{t("Oyunun listede yoksa adını yazıp eklersin.")}</p>
          <ul className="mt-8 grid grid-cols-4 gap-2.5 md:gap-3.5 lg:grid-cols-8">
            {GAMES.slice(0, 8).map((game) => (
              <li key={game.id} lang="en" title={game.title} style={paletteStyle(game)}>{loaded ? <Cover game={game} className="block aspect-2/3 w-full rounded-xl" /> : <span className="block aspect-2/3 w-full rounded-xl bg-panel" />}<span className="sr-only">{game.title}</span></li>
            ))}
          </ul>
          <p className="mt-9 flex flex-wrap items-center gap-x-4 gap-y-3">
            {t("İndirmeden denemek istersen listeni tarayıcıda da tutabilirsin.")} <Link href={list} className="button-raised min-h-11 px-4.5">{t("Webde kullan")}</Link>
          </p>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 pt-5 pb-6 text-muted md:px-6">
          <span>{t("Külliyat, ücretsiz ve açık kaynak")}</span>
          <a href={REPO} className="text-ink underline underline-offset-4">{t("GitHub'da kaynak kodu")}</a>
          <LanguageSwitch />
        </div>
      </footer>
    </div>
  );
}
