"use client"

import { useState } from "react"
import { heroPosition, initials } from "@kulliyat/core"
import { artOf, type Look } from "@/lib/look"

/** Açılamayan görselin (bağlantı yokken) yerine baş harfler geçer. */
function useWorking(url: string | null): [string | null, () => void] {
  const [failed, setFailed] = useState<string | null>(null)
  return [url && failed !== url ? url : null, () => setFailed(url)]
}

export function Cover({ game, className = "" }: { game: Look; className?: string }) {
  const [cover, onError] = useWorking(artOf(game).cover)
  if (cover) return <img src={cover} alt="" onError={onError} className={`object-cover ${className}`} />
  return (
    <span aria-hidden className={`title @container grid place-items-center bg-panel text-accent ${className}`}>
      <span className="text-[42cqw]">{initials(game.title)}</span>
    </span>
  )
}

/** Sayfanın üstündeki geniş oyun görseli: yoksa kapağın bulanık hâli, o da yoksa büyük baş harfler. */
export function Backdrop({ game, crop = "wide", className = "" }: { game: Look; crop?: "wide" | "square"; className?: string }) {
  const art = artOf(game)
  const [hero, onHeroError] = useWorking(art.hero)
  const [cover, onCoverError] = useWorking(art.cover)
  return (
    <div aria-hidden className={`backdrop pointer-events-none overflow-hidden ${className}`}>
      {hero ? (
        <img key={hero} src={hero} alt="" onError={onHeroError} style={{ objectPosition: `${heroPosition(art.focus, crop)}% 40%` }} className="size-full object-cover" />
      ) : cover ? (
        <img key={cover} src={cover} alt="" onError={onCoverError} className="absolute inset-y-0 right-0 h-full w-2/3 scale-110 object-cover object-[50%_25%] opacity-55 blur-xl" />
      ) : (
        <span className="title absolute top-16 right-[2%] text-[clamp(300px,36vw,520px)] leading-[0.82] text-line/70">{initials(game.title)}</span>
      )}
    </div>
  )
}
