import { gamePalette, isRoad, sessionTime, t, titleOf, type LibraryGame, type Session } from "../../core/src/index.js"
import { artOf } from "./look"

const [WIDTH, HEIGHT, EDGE] = [1200, 675, 64]
const ROWS = 5

async function loadImage(url: string | null) {
  if (!url) return null
  try {
    const image = Object.assign(new Image(), { crossOrigin: "anonymous", src: url })
    await image.decode()
    return image
  } catch {
    return null
  }
}

/** Oturum özetini paylaşılacak bir resme çizer. Oyunun görseli açılmazsa zemin rengiyle sürer. */
export async function drawSession(session: Session, game: LibraryGame): Promise<Blob> {
  const { ground, text, muted, accent } = gamePalette(game)
  const style = getComputedStyle(document.documentElement)
  const [display, body] = ["--font-condensed", "--font-barlow"].map((name) => `${style.getPropertyValue(name) || "Barlow"}, sans-serif`)
  const canvas = Object.assign(document.createElement("canvas"), { width: WIDTH, height: HEIGHT })
  const context = canvas.getContext("2d")!
  const write = (content: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left") => {
    Object.assign(context, { font, fillStyle: color, textAlign: align })
    context.fillText(content, x, y)
    return context.measureText(content).width
  }
  /** Sığmayan adı üç noktayla keser. */
  const fit = (content: string, font: string, width: number) => {
    context.font = font
    if (context.measureText(content).width <= width) return content
    let cut = content
    while (cut.length > 1 && context.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1)
    return `${cut.trimEnd()}…`
  }

  const fonts = [`600 200px ${display}`, `600 44px ${display}`, `500 26px ${body}`]
  const { hero, focus } = artOf(game)
  const [image] = await Promise.all([loadImage(hero), ...fonts.map((font) => document.fonts.load(font, "ğışĞİŞ0"))])
  context.fillStyle = ground
  context.fillRect(0, 0, WIDTH, HEIGHT)
  if (image) {
    const scale = Math.max(WIDTH / image.width, HEIGHT / image.height)
    const [width, height] = [image.width * scale, image.height * scale]
    const left = Math.min(0, Math.max(WIDTH - width, WIDTH * 0.68 - width * focus))
    context.drawImage(image, left, (HEIGHT - height) * 0.36, width, height)
    const shade = context.createLinearGradient(0, 0, WIDTH, 0)
    for (const [stop, alpha] of [[0, "f5"], [0.5, "d9"], [1, "59"]] as const) shade.addColorStop(stop, ground + alpha)
    context.fillStyle = shade
    context.fillRect(0, 0, WIDTH, HEIGHT)
  }

  write("Külliyat", WIDTH - EDGE, EDGE + 28, `700 40px ${display}`, text, "right")
  write(fit(game.title, `600 56px ${display}`, 800), EDGE, EDGE + 34, `600 56px ${display}`, text)
  write(sessionTime(session), EDGE, EDGE + 78, `500 26px ${body}`, muted)
  const number = write(String(session.deaths), EDGE - 6, 372, `600 260px ${display}`, accent)
  write(t("ölüm", { n: session.deaths }), EDGE + number + 14, 330, `600 56px ${display}`, text)
  if (session.slain) write(t("{n} boss kesildi", { n: session.slain }), EDGE + number + 14, 370, `500 28px ${body}`, muted)

  const names = session.bosses.slice(0, ROWS)
  names.forEach((boss, index) => {
    const y = 440 + index * 42
    write(String(boss.deaths), EDGE, y, `600 38px ${display}`, accent)
    const name = fit(titleOf(boss).title, `500 27px ${body}`, 520)
    const width = write(name, EDGE + 66, y - 2, `500 27px ${body}`, text)
    if (boss.slain) write(t("kesildi"), EDGE + 66 + width + 16, y - 2, `500 22px ${body}`, muted)
  })
  const rest = session.bosses.slice(ROWS).filter((boss) => !isRoad(boss)).length
  if (rest) write(t("ve {n} boss daha", { n: rest }), WIDTH - EDGE, HEIGHT - EDGE + 16, `500 24px ${body}`, muted, "right")

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error(t("Resim oluşturulamadı.")))), "image/png"))
}
