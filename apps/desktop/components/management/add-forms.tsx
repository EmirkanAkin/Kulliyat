"use client"

import { useState } from "react"
import { isKnownGame, type LibraryGame } from "@kulliyat/core"
import { attempt, type ShowToast } from "@/lib/hooks"
import { tracker } from "@/lib/tracker"

export function GameForm({ showToast }: { showToast: ShowToast }) {
  const [title, setTitle] = useState("")
  const [cover, setCover] = useState("")

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!attempt(() => tracker.addGame(title, cover.trim() || null), showToast)) return
    showToast({ type: "info", message: `${title.trim()} eklendi.` })
    setTitle("")
    setCover("")
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <h2 className="font-semibold">Başka bir oyun ekle</h2>
      <input aria-label="Oyun adı" placeholder="Oyun adı" maxLength={80} value={title} onChange={(event) => setTitle(event.target.value)} className="field" />
      <div className="flex gap-2">
        <input
          aria-label="Kapak adresi (isteğe bağlı)" placeholder="Kapak adresi, https:// (isteğe bağlı)"
          maxLength={500} value={cover} onChange={(event) => setCover(event.target.value)} className="field"
        />
        <button type="submit" disabled={!title.trim()} className="button-gold">Ekle</button>
      </div>
    </form>
  )
}

export function BossForm({ library, showToast }: { library: LibraryGame[]; showToast: ShowToast }) {
  const [name, setName] = useState("")
  const [gameId, setGameId] = useState(library[0].id)
  // Seçili oyun o sırada silinirse ilk oyuna döner.
  const game = library.find((item) => item.id === gameId) ?? library[0]

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!attempt(() => tracker.addBoss(name, isKnownGame(game.id) ? game.id : game.title, { exact: true }), showToast)) return
    showToast({ type: "info", message: `${name.trim()} eklendi.` })
    setName("")
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <h2 className="font-semibold">Oyuna boss ekle</h2>
      <select aria-label="Oyun" value={game.id} onChange={(event) => setGameId(event.target.value)} className="field">
        {library.map((item) => <option key={item.id} value={item.id} className="bg-neutral-900">{item.title}</option>)}
      </select>
      <div className="flex gap-2">
        <input aria-label="Boss adı" placeholder="Boss adı" maxLength={120} value={name} onChange={(event) => setName(event.target.value)} className="field" />
        <button type="submit" disabled={!name.trim()} className="button-gold">Ekle</button>
      </div>
    </form>
  )
}
