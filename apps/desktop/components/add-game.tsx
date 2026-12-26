"use client"

import { useEffect, useRef, useState } from "react"
import { ImageIcon, Search, X } from "lucide-react"
import { ACCENTS, accentFor, bossesOf, gameId, isKnownGame, searchGames, searchSteam, type GameLook, type LibraryGame, type Palette, type SteamGame } from "@kulliyat/core"
import { Backdrop, Cover } from "@/components/art"
import { bridge } from "@/lib/electron"
import { artOf, paletteStyle, readPalette, type Look } from "@/lib/look"

type Candidate = Look & { fullTitle?: string }

const SHOWN = 8
const WAIT_MS = 350
const ask = (async (url: string) => {
  const body = await bridge()?.steam(url)
  return { ok: Boolean(body), status: body ? 200 : 502, json: async () => body }
}) as unknown as typeof fetch

/** Listede olmayan oyunları Steam'de arar; yazma bitince bir kez sorar. */
function useSteam(query: string) {
  const [result, setResult] = useState<{ query: string; games: SteamGame[] }>({ query: "", games: [] })
  useEffect(() => {
    if (query.length < 2) return
    let current = true
    const timer = setTimeout(async () => {
      const games = await searchSteam(query, { request: ask }).catch(() => [])
      if (current) setResult({ query, games })
    }, WAIT_MS)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [query])
  return { games: result.query === query ? result.games : [], searching: query.length >= 2 && result.query !== query }
}

/** Görselin renkleri; okunana kadar ve okunamazsa `null`. */
function useImageColors(url: string | null) {
  const [read, setRead] = useState<{ url: string | null; palette: Palette | null }>({ url: null, palette: null })
  useEffect(() => {
    if (!url) return
    let current = true
    readPalette(url).then((palette) => current && setRead({ url, palette }))
    return () => {
      current = false
    }
  }, [url])
  return read.url === url ? read.palette : null
}

function noteFor(game: Candidate, added: boolean) {
  if (added) return "Listende var"
  if (isKnownGame(game.id)) return `${bossesOf(game.id).length} boss hazır`
  return game.hero || game.cover ? "Görseli hazır, bossları sen eklersin" : "Adıyla eklenir"
}

type Props = { library: LibraryGame[]; onAdd: (title: string, look: GameLook | null) => boolean; onClose: () => void }

export function AddGame({ library, onAdd, onClose }: Props) {
  const [query, setQuery] = useState("")
  const [chosenId, setChosenId] = useState<string | null>(null)
  const [accent, setAccent] = useState<string | null>(null)
  const [image, setImage] = useState<string | null>(null) // null: kapalı, "": açık ama boş
  const dialog = useRef<HTMLDialogElement>(null)
  const typed = query.trim()
  const { games: steam, searching } = useSteam(typed)

  useEffect(() => dialog.current?.showModal(), [])

  const added = (id: string) => library.some((game) => game.id === id)
  const known: Candidate[] = searchGames(typed).filter((game) => typed || !added(game.id)).slice(0, SHOWN)
  const found: Candidate[] = steam.map((game) => ({ ...game, id: gameId(game.title) })).filter((game) => !isKnownGame(game.id))
  const results = [...known, ...found]
  if (typed && !results.some((game) => game.id === gameId(typed))) results.push({ id: gameId(typed), title: typed })
  const chosen = results.find((game) => game.id === chosenId) ?? results.find((game) => !added(game.id)) ?? results[0]

  const ownImage = /^https:\/\/\S+$/.test(image ?? "") ? image : null
  const custom = Boolean(chosen) && !isKnownGame(chosen.id)
  const draft = custom && ownImage ? { ...chosen, hero: ownImage, cover: chosen.cover ?? ownImage } : chosen
  const colors = useImageColors(custom ? (draft.hero ?? draft.cover ?? null) : null)
  const suggested = colors?.accent ?? (chosen ? accentFor(chosen.title) : ACCENTS[0])
  const picked = accent ?? suggested
  const look = custom ? { ...draft, accent: picked, ground: colors?.ground } : draft

  const choose = (id: string | null) => {
    setChosenId(id)
    setAccent(null)
    setImage(null)
  }
  const submit = () => {
    if (onAdd(look.title, custom ? { cover: artOf(look).cover, hero: look.hero, accent: look.accent, ground: look.ground } : null)) dialog.current?.close()
  }

  return (
    <dialog
      ref={dialog} onClose={onClose} aria-labelledby="add-title" style={look && paletteStyle(look)}
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
      className="m-auto h-[min(780px,92vh)] max-h-none w-[min(1160px,94vw)] max-w-none overflow-hidden rounded-[24px] bg-ground text-ink backdrop:bg-black/75"
    >
      <div className="grid h-full grid-cols-[400px_1fr]">
        <section className="flex min-h-0 flex-col bg-panel px-7 pt-7">
          <h2 id="add-title" className="title mb-4 text-5xl">Oyun ekle</h2>
          <label className="flex h-14 shrink-0 items-center gap-3 rounded-[14px] border border-muted/70 bg-ground px-4 text-muted focus-within:border-accent">
            <Search className="size-5" aria-hidden />
            <input
              autoFocus type="text" aria-label="Oyun adı" placeholder="Oyunun adını yaz" maxLength={80} value={query}
              onChange={(event) => { setQuery(event.target.value); choose(null) }}
              className="min-w-0 flex-1 bg-transparent text-lg text-ink outline-none placeholder:text-muted"
            />
          </label>
          <ul className="-mx-2 mt-4 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2 pb-5">
            {results.map((game) => (
              <li key={game.id}>
                <button type="button" aria-pressed={game.id === chosen?.id} onClick={() => choose(game.id)} className={`flex w-full items-center gap-4 rounded-[14px] border-2 p-2 text-left ${game.id === chosen?.id ? "border-accent" : "border-transparent hover:border-line"}`}>
                  <span style={paletteStyle(game)} className="shrink-0"><Cover game={game} className="block h-[76px] w-[52px] rounded-lg" /></span>
                  <span className="min-w-0">
                    <span lang={isKnownGame(game.id) ? "en" : "tr"} className="block text-lg leading-tight font-semibold">{game.fullTitle ?? game.title}</span>
                    <span className="text-[15px] text-muted">{noteFor(game, added(game.id))}</span>
                  </span>
                </button>
              </li>
            ))}
            {searching && <li role="status" className="px-2 py-3 text-muted">Steam&apos;de aranıyor…</li>}
          </ul>
        </section>

        {look && (
          <section aria-label="Önizleme" className="flex min-h-0 min-w-0 flex-col gap-6 p-8">
            <div className="relative min-h-0 flex-1 overflow-hidden rounded-[22px] border">
              <Backdrop game={look} crop="square" className="absolute inset-0" />
              <button type="button" onClick={() => dialog.current?.close()} aria-label="Kapat" className="icon-button absolute top-4 right-4 bg-ground/85"><X className="size-5" /></button>
              <div className="absolute inset-x-7 bottom-7 flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="title text-[clamp(44px,5vw,62px)] break-words">{look.title}</h3>
                  <p className="mt-2 text-[17px] text-muted">Böyle görünecek</p>
                </div>
                <span aria-hidden className="button-accent min-h-14 px-9 text-[19px]">Öldüm</span>
              </div>
            </div>
            {custom && (
              <div className="flex items-center justify-between gap-6">
                <p>
                  <span className="block font-semibold">Vurgu rengi</span>
                  <span className="text-[15px] text-muted">{colors ? "İlki oyunun görselinden bulundu" : "İlki oyunun adına göre seçildi"}</span>
                </p>
                <div role="group" aria-label="Vurgu rengi" className="flex gap-2">
                  {[suggested, ...ACCENTS.filter((color) => color !== suggested).slice(0, 3)].map((color, index) => (
                    <button key={color} type="button" aria-label={index ? `Renk ${index + 1}` : "Önerilen renk"} aria-pressed={color === picked} onClick={() => setAccent(color)} className={`size-12 rounded-2xl border-2 p-1 ${color === picked ? "border-ink" : "border-transparent"}`}>
                      <span className="block size-full rounded-[10px]" style={{ background: color }} />
                    </button>
                  ))}
                </div>
              </div>
            )}
            {custom && image !== null && (
              <label className="block">
                <span className="mb-1.5 block text-[15px] text-muted">Görselin internet adresi. Bir resme sağ tıklayıp “resim adresini kopyala” diyebilirsin.</span>
                <input autoFocus type="url" placeholder="https://" maxLength={500} value={image} onChange={(event) => { setImage(event.target.value.trim()); setAccent(null) }} className="field" />
              </label>
            )}
            <div className="flex gap-3">
              <button type="button" disabled={added(chosen.id) || Boolean(image && !ownImage)} onClick={submit} className="button-ink min-h-14 px-10 text-lg">{added(chosen.id) ? "Listende var" : "Oyunu ekle"}</button>
              {custom && image === null && <button type="button" onClick={() => setImage("")} className="button-line min-h-14"><ImageIcon className="size-5" aria-hidden /> Kendi görselini koy</button>}
            </div>
          </section>
        )}
      </div>
    </dialog>
  )
}
