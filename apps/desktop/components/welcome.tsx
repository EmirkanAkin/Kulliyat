import { GAMES } from "@kulliyat/core"
import { Backdrop, Cover, paletteStyle, useT } from "@kulliyat/ui"

/** Listesi boş olan kişinin gördüğü ekran. */
export function Welcome({ canEdit, onPick, onAdd }: { canEdit: boolean; onPick: (title: string) => void; onAdd: () => void }) {
  const t = useT()
  return (
    <>
      <Backdrop game={GAMES[0]} className="absolute inset-x-0 top-0 h-[620px]" />
      <main className="relative flex min-h-0 flex-1 flex-col justify-end overflow-y-auto px-8 pb-10">
        <h1 className="title text-[clamp(72px,9vw,120px)] font-bold whitespace-pre-line">{t("Kaç kere\nöldün?")}</h1>
        {canEdit ? (
          <>
            <h2 className="title mt-10 mb-4 text-[32px]">{t("Hangi oyundasın?")}</h2>
            <ul className="grid grid-cols-8 gap-3.5">
              {GAMES.slice(0, 8).map((game) => (
                <li key={game.id} style={paletteStyle(game)}>
                  <button type="button" lang="en" aria-label={game.title} title={game.title} onClick={() => onPick(game.title)} className="block w-full rounded-xl transition-transform hover:-translate-y-1.5">
                    <Cover game={game} className="block aspect-2/3 w-full rounded-xl" />
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-5 flex items-center gap-3.5 text-muted">{t("Oyunun burada yok mu?")} <button type="button" onClick={onAdd} className="button-raised min-h-11">{t("Başka oyun ekle")}</button></p>
          </>
        ) : (
          <p className="mt-6 text-lg text-muted">{t("Yoldaşının listesinde henüz oyun yok.")}</p>
        )}
      </main>
    </>
  )
}
