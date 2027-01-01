import { GAMES } from "@kulliyat/core";
import { Backdrop, Cover, paletteStyle, useT } from "@kulliyat/ui";

/** Listesi boş olan kişinin gördüğü ekran: oyununu seçer ve saymaya başlar. */
export default function Welcome({ onPick, onAdd, onRecover }) {
  const t = useT();
  return (
    <>
      <Backdrop game={GAMES[0]} className="absolute inset-x-0 top-0 h-[520px]" />
      <main className="relative mx-auto max-w-[1288px] px-[18px] pt-12 pb-24 md:px-6 md:pt-20">
        <h1 className="title text-[clamp(48px,7vw,88px)]">{t("Hangi oyundasın?")}</h1>
        <ul className="mt-9 grid grid-cols-4 gap-2.5 md:gap-3.5 lg:grid-cols-8">
          {GAMES.slice(0, 8).map((game) => (
            <li key={game.id} style={paletteStyle(game)}>
              <button type="button" lang="en" aria-label={game.title} title={game.title} onClick={() => onPick(game.title)} className="block w-full rounded-xl transition-transform hover:-translate-y-1.5">
                <Cover game={game} className="block aspect-2/3 w-full rounded-xl" />
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-6 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-muted">
          {t("Oyunun burada yok mu?")} <button type="button" onClick={onAdd} className="button-raised min-h-11 px-4.5">{t("Başka oyun ekle")}</button>
        </p>
        <p className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-muted">
          {t("Listen zaten var mı?")} <button type="button" onClick={onRecover} className="button-raised min-h-11 px-4.5">{t("Kodunla aç")}</button>
        </p>
      </main>
    </>
  );
}
