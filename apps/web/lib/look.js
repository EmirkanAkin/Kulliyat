import { SAMPLE, gameArt, gamePalette, paletteFromPixels } from "@kulliyat/core";

// Steam'de olmayan oyunların kapakları sitede durur.
const COVERS = { bloodborne: "/covers/bloodborne.webp", "demons-souls": "/covers/demons-souls.webp" };

export function artOf(game) {
  const art = gameArt(game);
  return { ...art, cover: art.cover ?? COVERS[game.id] ?? null };
}

/** Oyunun renklerini CSS değişkeni olarak verir; altındaki bütün bileşenler bu renklere geçer. */
export function paletteStyle(game) {
  const { ground, panel, line, text, muted, accent, onAccent, raised, edge } = gamePalette(game);
  return { "--ground": ground, "--panel": panel, "--line": line, "--ink": text, "--muted": muted, "--accent": accent, "--on-accent": onAccent, "--raised": raised, "--edge": edge };
}

/** Görselin renklerini okur. Görsel açılmazsa ya da sitesi okumaya izin vermezse `null` döner. */
export async function readPalette(url) {
  try {
    const image = Object.assign(new Image(), { crossOrigin: "anonymous", src: url });
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), SAMPLE);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(image, 0, 0, SAMPLE.width, SAMPLE.height);
    return paletteFromPixels(context.getImageData(0, 0, SAMPLE.width, SAMPLE.height).data);
  } catch {
    return null;
  }
}
