import { formatDuration, isCatalogBoss, splitName, summary } from "@kulliyat/core";
import { artOf, paletteStyle } from "../lib/look";
import { Cover } from "./Art";

const NUMBERS = ["Sıfır", "Bir", "İki", "Üç", "Dört", "Beş", "Altı", "Yedi", "Sekiz", "Dokuz", "On"];
const TOP = 8;

export default function Stats({ library, bosses, onSelect }) {
  const played = library.filter((game) => game.deaths || game.slain).sort((a, b) => b.deaths - a.deaths);
  const { deaths, slain, seconds } = summary(bosses);
  const games = new Map(library.map((game) => [game.id, game]));
  const hardest = bosses.filter((boss) => boss.deaths > 0).sort((a, b) => b.deaths - a.deaths).slice(0, TOP);

  if (!played.length) {
    return (
      <main className="relative mx-auto max-w-[1200px] px-5 pt-8 pb-14 md:px-6">
        <h1 className="title text-[clamp(44px,5.5vw,64px)]">Daha hiç ölmedin</h1>
        <p className="mt-4 text-[19px] text-muted">İlk ölümünü saydığında rakamların burada çıkar.</p>
      </main>
    );
  }
  return (
    <main className="relative mx-auto max-w-[1200px] px-5 pt-8 pb-14 md:px-6">
      <h1 className="title text-[clamp(44px,5.5vw,64px)] text-balance">{NUMBERS[played.length] ?? played.length} oyunda {deaths} kere öldün</h1>
      <p className="mt-3 mb-7 text-[19px] text-muted">{slain} boss kestin{seconds >= 60 && `, ${formatDuration(Math.floor(seconds / 60) * 60)} savaştın`}</p>

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fill,minmax(210px,1fr))] md:gap-5">
        {played.map((game) => (
          <li key={game.id} style={paletteStyle(game)}>
            <button type="button" onClick={() => onSelect(game.id)} className="block size-full overflow-hidden rounded-[20px] bg-panel text-left text-ink transition-transform hover:-translate-y-1">
              <Cover game={{ ...game, cover: artOf(game).hero ?? artOf(game).cover }} className="block h-28 w-full md:h-[150px]" />
              <span className="block p-4 md:px-4.5">
                <span className="block truncate font-semibold">{game.title}</span>
                <span className="title my-3 block text-[58px] leading-[0.85] text-accent">{game.deaths}</span>
                <span className="text-[15px] text-muted">{game.slain} / {game.bosses.length} boss kesildi</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {hardest.length > 0 && (
        <section className="mt-10">
          <h2 className="title mb-3 text-[30px]">Seni en çok uğraştıranlar</h2>
          <ol className="flex flex-col gap-2">
            {hardest.map((boss) => {
              const game = games.get(boss.game);
              return (
                <li key={boss.id} style={paletteStyle(game)} title={`${boss.name}, ${game.title}: ${boss.deaths} ölüm`} className="grid grid-cols-[32px_1fr] items-center gap-x-4 gap-y-1 text-ink md:grid-cols-[32px_190px_1fr]">
                  <Cover game={game} className="row-span-2 block h-[46px] w-8 rounded-md md:row-span-1" />
                  <span lang={isCatalogBoss(boss.game, boss.name) ? "en" : "tr"} className="truncate font-medium">{splitName(boss.name).title}</span>
                  <span className="col-start-2 flex items-center gap-3 md:col-start-3">
                    <span aria-hidden="true" className="h-3.5 rounded-r bg-accent" style={{ width: `${(boss.deaths / hardest[0].deaths) * 88}%` }} />
                    <span className="title text-2xl">{boss.deaths}<span className="sr-only"> ölüm</span></span>
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </main>
  );
}
