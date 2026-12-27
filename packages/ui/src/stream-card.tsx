import { isCatalogBoss, splitName, type Boss, type LibraryGame } from "../../core/src/index.js"
import { paletteStyle } from "./look"

/**
 * Yayındaki sayaç. Bütün ölçüler pencerenin genişliğine göredir: OBS'te kaynak hangi boyutta açılırsa açılsın yazı net
 * kalır. `boss` yoksa oyunun toplamı görünür.
 */
export function StreamCard({ game, boss, plain }: { game: LibraryGame; boss: Boss | null; plain: boolean }) {
  const { title, epithet } = boss ? splitName(boss.name) : { title: game.title, epithet: "" }
  const deaths = boss ? boss.deaths : game.deaths
  const total = `${game.slain} / ${game.bosses.length} boss kesildi`
  const note = boss ? [game.title, `toplam ${game.deaths} ölüm`].join(", ") : total
  const english = boss ? isCatalogBoss(boss.game, boss.name) : !game.custom
  return (
    <main style={{ ...paletteStyle(game), fontSize: "3.125vw" }} className={`p-[0.4em] text-ink ${plain ? "text-shadow-[0_0_0.35em_rgb(0_0_0/0.95),0_0.06em_0.12em_rgb(0_0_0/0.9)]" : ""}`}>
      <div className={`flex items-center justify-between gap-[1.2em] rounded-[1em] px-[1.3em] py-[1em] ${plain ? "" : "border border-line bg-ground/92"}`}>
        <div className="min-w-0">
          <h1 lang={english ? "en" : "tr"} className={`title -mb-[0.12em] line-clamp-2 pb-[0.12em] ${title.length > 14 ? "text-[2em]" : "text-[2.8em]"}`}>{title}</h1>
          {epithet && <p lang="en" className="mt-[0.15em] truncate text-[1.05em] text-muted">{epithet}</p>}
          {boss?.slain
            ? <p className="mt-[0.55em] inline-block animate-rise rounded-[0.35em] bg-accent px-[0.55em] py-[0.15em] font-semibold text-on-accent text-shadow-none">Kesildi</p>
            : <p className="mt-[0.55em] truncate text-[0.95em] text-muted">{note}</p>}
        </div>
        <p aria-label={`${deaths} ölüm`} className="title text-[5.6em] leading-[0.8] text-accent"><span key={`${boss?.id}-${deaths}`} className="inline-block animate-pop">{deaths}</span></p>
      </div>
    </main>
  )
}
