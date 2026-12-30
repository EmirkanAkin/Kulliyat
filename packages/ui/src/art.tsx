"use client"

import { useState, type CSSProperties } from "react"
import { heroPosition, initials } from "../../core/src/index.js"
import { artOf, type Look } from "./look"

/** Açılamayan görselin (bağlantı yokken) yerine baş harfler geçer. */
function useWorking(url: string | null): [string | null, () => void] {
  const [failed, setFailed] = useState<string | null>(null)
  return [url && failed !== url ? url : null, () => setFailed(url)]
}

export function Cover({ game, className = "" }: { game: Look; className?: string }) {
  const [cover, onError] = useWorking(artOf(game).cover)
  if (cover) return <img loading="lazy" decoding="async" src={cover} alt="" onError={onError} className={`object-cover ${className}`} />
  return (
    <span aria-hidden className={`title @container grid place-items-center bg-panel text-accent ${className}`}>
      <span className="text-[42cqw]">{initials(game.title)}</span>
    </span>
  )
}

/** Sayfanın üstündeki geniş oyun görseli: yoksa kapağın bulanık hâli, o da yoksa büyük baş harfler. */
export function Backdrop({ game, crop = "wide", bright = false, className = "" }: { game: Look; crop?: "wide" | "square"; bright?: boolean; className?: string }) {
  const art = artOf(game)
  const [hero, onHeroError] = useWorking(art.hero)
  const [cover, onCoverError] = useWorking(art.cover)
  return (
    <div aria-hidden className={`backdrop pointer-events-none overflow-hidden transition-[filter] duration-500 ${bright ? "brightness-125" : ""} ${className}`}>
      {hero ? (
        <img
          key={hero} src={hero} alt="" onError={onHeroError} fetchPriority="high"
          style={{ "--wide": `${heroPosition(art.focus, crop)}%`, "--tall": `${heroPosition(art.focus, "tall")}%` } as CSSProperties}
          className="size-full object-cover object-[var(--tall)_36%] md:object-[var(--wide)_36%]"
        />
      ) : cover ? (
        <img key={cover} src={cover} alt="" onError={onCoverError} className="absolute inset-y-0 right-0 h-full w-full scale-110 object-cover object-[50%_25%] opacity-55 blur-xl md:w-2/3" />
      ) : (
        <span className="title absolute top-6 right-[2%] text-[clamp(220px,34vw,440px)] leading-[0.82] text-line/70">{initials(game.title)}</span>
      )}
    </div>
  )
}
