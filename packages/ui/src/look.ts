import type { CSSProperties } from "react"
import { SAMPLE, gameArt, gamePalette, isCatalogBoss, isKnownGame, paletteFromPixels, type Boss, type GameLook, type Palette } from "../../core/src/index.js"

export type Look = { id: string; title: string } & GameLook

// Steam'de olmayan oyunların kapakları uygulamaların kendi `public` klasöründedir.
const COVERS: Record<string, string> = { bloodborne: "/covers/bloodborne.webp", "demons-souls": "/covers/demons-souls.webp" }

export function artOf(game: Look) {
  const art = gameArt(game)
  return { ...art, cover: art.cover ?? COVERS[game.id] ?? null }
}

/** Bilinen oyun ve boss adları İngilizcedir; ekran okuyucu doğru okusun. Kullanıcının yazdığı adın dili bilinmez. */
export const nameLang = (game: { id: string }, boss?: Pick<Boss, "game" | "name"> | null) => ((boss ? isCatalogBoss(boss.game, boss.name) : isKnownGame(game.id)) ? "en" : undefined)

/** Oyunun renklerini CSS değişkeni olarak verir; altındaki bütün bileşenler bu renklere geçer. */
export function paletteStyle(game: Look) {
  const { ground, panel, line, text, muted, accent, onAccent, raised, edge } = gamePalette(game)
  return { "--ground": ground, "--panel": panel, "--line": line, "--ink": text, "--muted": muted, "--accent": accent, "--on-accent": onAccent, "--raised": raised, "--edge": edge } as CSSProperties
}

/** Görselin renklerini okur. Görsel açılmazsa ya da sitesi okumaya izin vermezse `null` döner. */
export async function readPalette(url: string): Promise<Palette | null> {
  try {
    const image = Object.assign(new Image(), { crossOrigin: "anonymous", src: url })
    await image.decode()
    const canvas = Object.assign(document.createElement("canvas"), SAMPLE)
    const context = canvas.getContext("2d", { willReadFrequently: true })!
    context.drawImage(image, 0, 0, SAMPLE.width, SAMPLE.height)
    return paletteFromPixels(context.getImageData(0, 0, SAMPLE.width, SAMPLE.height).data)
  } catch {
    return null
  }
}
