"use client"

import { useEffect, useRef, useState } from "react"
import { ACCENTS, accentFor, bossesOf, gameId, isKnownGame, searchGames, type GameLook, type LibraryGame, type Palette, type SteamGame, type Translate } from "../../core/src/index.js"
import { Backdrop, Cover } from "./art"
import { Icon } from "./icon"
import { useT } from "./language"
import { artOf, nameLang, paletteStyle, readPalette, type Look } from "./look"

type Candidate = Look & { fullTitle?: string }
/** Steam'de arar. Tarayıcı Steam'e doğrudan soramadığı için her uygulama kendi yolunu verir. */
export type SearchSteam = (query: string, signal: AbortSignal) => Promise<SteamGame[]>

const SHOWN = 8
const WAIT_MS = 350

/** Listede olmayan oyunları Steam'de arar; yazma bitince bir kez sorar. */
function useSteam(query: string, search: SearchSteam) {
  const [result, setResult] = useState<{ query: string; games: SteamGame[] }>({ query: "", games: [] })
  useEffect(() => {
    if (query.length < 2) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      const games = await search(query, controller.signal).catch(() => [])
      if (!controller.signal.aborted) setResult({ query, games })
    }, WAIT_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, search])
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

function noteFor(game: Candidate, added: boolean, t: Translate) {
  if (added) return t("Listende var")
  if (isKnownGame(game.id)) return t("{n} boss hazır", { n: bossesOf(game.id).length })
  return game.hero || game.cover ? t("Görseli hazır, bossları sen eklersin") : t("Adıyla eklenir")
}

function Result({ game, active, added, onClick }: { game: Candidate; active: boolean; added: boolean; onClick: () => void }) {
  const t = useT()
  return (
    <li>
      <button type="button" aria-pressed={active} onClick={onClick} className={`flex w-full items-center gap-4 rounded-[14px] border-2 p-2 text-left ${active ? "border-accent" : "border-transparent hover:border-line"}`}>
        <span style={paletteStyle(game)} className="shrink-0"><Cover game={game} className="block h-[76px] w-[52px] rounded-lg" /></span>
        <span className="min-w-0">
          <span lang={nameLang(game)} className="block text-lg leading-tight font-semibold">{game.fullTitle ?? game.title}</span>
          <span className="text-[15px] text-muted">{noteFor(game, added, t)}</span>
        </span>
      </button>
    </li>
  )
}

function Swatches({ colors, value, onChange }: { colors: string[]; value: string; onChange: (color: string) => void }) {
  const t = useT()
  return (
    <div role="group" aria-label={t("Vurgu rengi")} className="flex gap-2">
      {colors.map((color, index) => (
        <button key={color} type="button" aria-label={index ? t("Renk {n}", { n: index + 1 }) : t("Önerilen renk")} aria-pressed={color === value} onClick={() => onChange(color)} className={`size-12 rounded-2xl border-2 p-1 ${color === value ? "border-ink" : "border-transparent"}`}>
          <span className="block size-full rounded-[10px]" style={{ background: color }} />
        </button>
      ))}
    </div>
  )
}

type Props = { library: LibraryGame[]; search: SearchSteam; onAdd: (title: string, look: GameLook | null) => boolean; onClose: () => void }

/** "Oyun ekle" penceresi: solda arama, sağda oyunun nasıl görüneceği. Telefon tarayıcısında ekranı kaplar. */
export function AddGame({ library, search, onAdd, onClose }: Props) {
  const t = useT()
  const [query, setQuery] = useState("")
  const [chosenId, setChosenId] = useState<string | null>(null)
  const [accent, setAccent] = useState<string | null>(null)
  const [image, setImage] = useState<string | null>(null) // null: kapalı, "": açık ama boş
  const dialog = useRef<HTMLDialogElement>(null)
  const typed = query.trim()
  const { games: steam, searching } = useSteam(typed, search)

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
  const close = () => dialog.current?.close()
  const submit = () => {
    if (onAdd(look.title, custom ? { cover: artOf(look).cover, hero: look.hero, accent: look.accent, ground: look.ground } : null)) close()
  }

  return (
    <dialog
      ref={dialog} onClose={onClose} aria-labelledby="add-title" style={look && paletteStyle(look)}
      onClick={(event) => event.target === dialog.current && close()}
      className="m-auto h-dvh max-h-dvh w-full max-w-none overflow-hidden bg-ground text-ink backdrop:bg-black/75 md:h-[min(820px,94dvh)] md:w-[min(1160px,94vw)] md:rounded-[24px]"
    >
      <div className="flex h-full flex-col md:grid md:grid-cols-[400px_1fr]">
        <section className="flex min-h-0 flex-1 flex-col bg-panel px-5 pt-5 md:px-7 md:pt-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="add-title" className="title text-5xl">{t("Oyun ekle")}</h2>
            <button type="button" onClick={close} aria-label={t("Kapat")} className="icon-button hover:bg-ground md:hidden"><Icon name="x" /></button>
          </div>
          <label className="flex h-14 shrink-0 items-center gap-3 rounded-[14px] border border-muted/70 bg-ground px-4 text-muted focus-within:border-accent">
            <Icon name="search" />
            <input
              autoFocus type="text" aria-label={t("Oyun adı")} placeholder={t("Oyunun adını yaz")} maxLength={80} autoComplete="off" value={query}
              onChange={(event) => { setQuery(event.target.value); choose(null) }}
              className="min-w-0 flex-1 bg-transparent text-lg text-ink outline-none placeholder:text-muted"
            />
          </label>
          <ul className="-mx-2 mt-4 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2 pb-5">
            {results.map((game) => <Result key={game.id} game={game} added={added(game.id)} active={game.id === chosen?.id} onClick={() => choose(game.id)} />)}
            {searching && <li role="status" className="px-2 py-3 text-muted">{t("Steam'de aranıyor…")}</li>}
          </ul>
        </section>

        {look && (
          <section aria-label={t("Önizleme")} className="flex min-h-0 min-w-0 shrink-0 flex-col gap-4 border-t p-5 md:gap-6 md:border-0 md:p-8">
            <div className="relative hidden min-h-0 flex-1 overflow-hidden rounded-[22px] border md:block">
              <Backdrop game={look} crop="square" className="absolute inset-0" />
              <button type="button" onClick={close} aria-label={t("Kapat")} className="icon-raised absolute top-4 right-4 size-11"><Icon name="x" /></button>
              <div className="absolute inset-x-7 bottom-7 flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="title text-[clamp(44px,5vw,62px)] break-words">{look.title}</h3>
                  <p className="mt-2 text-[17px] text-muted">{t("Böyle görünecek")}</p>
                </div>
                <span aria-hidden className="button-accent min-h-14 px-9 text-[19px]">{t("Öldüm")}</span>
              </div>
            </div>
            {custom && (
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                <p>
                  <span className="block font-semibold">{t("Vurgu rengi")}</span>
                  <span className="hidden text-[15px] text-muted md:block">{colors ? t("İlki oyunun görselinden bulundu") : t("İlki oyunun adına göre seçildi")}</span>
                </p>
                <Swatches colors={[suggested, ...ACCENTS.filter((color) => color !== suggested).slice(0, 3)]} value={picked} onChange={setAccent} />
              </div>
            )}
            {custom && image !== null && (
              <label className="block">
                <span className="mb-1.5 block text-[15px] text-muted">{t("Görselin internet adresi. Bir resme sağ tıklayıp “resim adresini kopyala” diyebilirsin.")}</span>
                <input autoFocus type="url" placeholder="https://" maxLength={500} value={image} onChange={(event) => { setImage(event.target.value.trim()); setAccent(null) }} className="field" />
              </label>
            )}
            <div className="flex flex-wrap gap-3">
              <button type="button" disabled={added(chosen.id) || Boolean(image && !ownImage)} onClick={submit} className="button-ink min-h-14 flex-1 px-10 text-lg md:flex-none">
                {added(chosen.id) ? t("Listende var") : t("Oyunu ekle")}
              </button>
              {custom && image === null && <button type="button" onClick={() => setImage("")} className="button-raised min-h-14"><Icon name="image" /> {t("Kendi görselini koy")}</button>}
            </div>
          </section>
        )}
      </div>
    </dialog>
  )
}
