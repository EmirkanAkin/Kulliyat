import { Check, Plus } from "lucide-react"
import { GAMES, bossesOf, type LibraryGame } from "@kulliyat/core"
import { attempt, type ShowToast } from "@/lib/hooks"
import { tracker } from "@/lib/tracker"

export function Packages({ library, showToast }: { library: LibraryGame[]; showToast: ShowToast }) {
  return (
    <section className="panel col-span-2">
      <h2 className="font-semibold">Hazır oyunlar</h2>
      <p className="mb-4 text-sm text-muted-foreground">Boss listesiyle birlikte gelir.</p>
      <ul className="grid grid-cols-4 gap-3">
        {GAMES.map((game) => {
          const added = library.some((item) => item.id === game.id)
          return (
            <li key={game.id}>
              <button
                type="button"
                disabled={added}
                aria-label={added ? `${game.title} kütüphanende` : `${game.title} ekle`}
                onClick={() => attempt(() => tracker.addGame(game.title), showToast)}
                className="flex w-full items-center gap-3 rounded-xl border bg-black/20 p-2 text-left transition-colors not-disabled:hover:border-gold/50 disabled:cursor-default"
              >
                <img src={`/covers/${game.id}.webp`} alt="" className="h-16 w-12 rounded-md object-cover" />
                <span className="min-w-0 flex-1">
                  <span lang="en" className="block text-sm leading-tight font-semibold">{game.title}</span>
                  <span className={`mt-1 flex items-center gap-1 text-xs ${added ? "text-online" : "text-muted-foreground"}`}>
                    {added ? <Check className="h-3 w-3" aria-hidden /> : <Plus className="h-3 w-3" aria-hidden />}
                    {added ? "Ekli" : `${bossesOf(game.id).length} boss`}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
