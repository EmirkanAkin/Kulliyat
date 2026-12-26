import { isKnownGame, type LibraryGame } from "@kulliyat/core"

const HEROES: Record<string, string> = {
  bloodborne: "bloodborne-hero", "dark-souls": "dark-souls-hero", "dark-souls-ii": "dark-souls-2-hero",
  "dark-souls-iii": "dark-souls-3-hero", "elden-ring": "elden-ring-hero", "lies-of-p": "lies-of-p-hero", sekiro: "sekiro-hero",
}

export const heroOf = (gameId: string) => `/headers/${HEROES[gameId] ?? "generic-hero"}.webp`

/** Kendi eklenen oyunun kapağı yoksa boş döner; kart o zaman oyunun adını yazar. */
export const coverOf = (game: Pick<LibraryGame, "id" | "cover">) => game.cover || (isKnownGame(game.id) ? `/covers/${game.id}.webp` : null)
