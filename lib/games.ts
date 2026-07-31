export type BossStatus = "defeated" | "active"

export type Boss = {
  name: string
  deaths: number
  status: BossStatus
  gecenSure?: number
  kesilmeTarihi?: number
}

export type Game = {
  id: string
  title: string
  studio: string
  cover: string
  hero: string
  playtime: string
  lastPlayed: string
  progress: number
  bosses: Boss[]
}

// Hardcoded oyun meta verileri (kapak/stüdyo eşleştirmesi için)
export const games: Game[] = [
  {
    id: "elden-ring",
    title: "Elden Ring",
    studio: "FromSoftware",
    cover: "/covers/elden-ring.png",
    hero: "/headers/generic-hero.png",
    playtime: "142 sa",
    lastPlayed: "",
    progress: 0,
    bosses: [],
  },
  {
    id: "sekiro",
    title: "Sekiro: Shadows Die Twice",
    studio: "FromSoftware",
    cover: "/covers/sekiro.png",
    hero: "/headers/generic-hero.png",
    playtime: "63 sa",
    lastPlayed: "",
    progress: 0,
    bosses: [],
  },
  {
    id: "lies-of-p",
    title: "Lies of P",
    studio: "Neowiz",
    cover: "/covers/lies-of-p.png",
    hero: "/headers/generic-hero.png",
    playtime: "38 sa",
    lastPlayed: "",
    progress: 0,
    bosses: [],
  },
  {
    id: "dark-souls-3",
    title: "Dark Souls III",
    studio: "FromSoftware",
    cover: "/covers/dark-souls-3.png",
    hero: "/headers/generic-hero.png",
    playtime: "97 sa",
    lastPlayed: "",
    progress: 0,
    bosses: [],
  },
  {
    id: "bloodborne",
    title: "Bloodborne",
    studio: "FromSoftware",
    cover: "/covers/bloodborne.png",
    hero: "/headers/generic-hero.png",
    playtime: "120 sa",
    lastPlayed: "",
    progress: 0,
    bosses: [],
  },
  {
    id: "dark-souls-2",
    title: "Dark Souls II",
    studio: "FromSoftware",
    cover: "/covers/dark-souls-2.png",
    hero: "/headers/generic-hero.png",
    playtime: "85 sa",
    lastPlayed: "",
    progress: 0,
    bosses: [],
  },
  {
    id: "dark-souls",
    title: "Dark Souls",
    studio: "FromSoftware",
    cover: "/covers/dark-souls.png",
    hero: "/headers/generic-hero.png",
    playtime: "200 sa",
    lastPlayed: "",
    progress: 0,
    bosses: [],
  },
  {
    id: "demons-souls",
    title: "Demon's Souls",
    studio: "FromSoftware / Bluepoint",
    cover: "/covers/demons-souls.png",
    hero: "/headers/generic-hero.png",
    playtime: "40 sa",
    lastPlayed: "",
    progress: 0,
    bosses: [],
  },
]

