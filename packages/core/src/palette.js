import { ART } from "./data/art.js";
import { isKnownGame } from "./games.js";
import { PALETTES } from "./data/palettes.js";
import { fold } from "./text.js";

/** Renk çıkarmak için görsel bu ölçüye küçültülür. */
export const SAMPLE = { width: 96, height: 54 };

/** Görseli olmayan ya da rengi beğenilmeyen oyun için seçilebilecek hazır tonlar. */
export const ACCENTS = ["#f2bb62", "#ff9a52", "#f08a80", "#e59ac4", "#b9a5f2", "#86c5ee", "#6fd0c0", "#a9cf7a"];

const clamp = (value) => Math.min(1, Math.max(0, value));

function fromHsl(h, l, s) {
  const high = l <= 0.5 ? l * (1 + s) : l + s - l * s;
  const low = 2 * l - high;
  const channel = (shift) => {
    const t = (((h + shift) % 1) + 1) % 1;
    if (t < 1 / 6) return low + (high - low) * 6 * t;
    if (t < 1 / 2) return high;
    return t < 2 / 3 ? low + (high - low) * (2 / 3 - t) * 6 : low;
  };
  return [channel(1 / 3), channel(0), channel(-1 / 3)];
}

function toHsl(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, l, 0];
  const range = max - min;
  const s = l <= 0.5 ? range / (max + min) : range / (2 - max - min);
  const h = max === r ? (g - b) / range : max === g ? 2 + (b - r) / range : 4 + (r - g) / range;
  return [(((h / 6) % 1) + 1) % 1, l, s];
}

const hex = (color) => `#${color.map((value) => Math.round(clamp(value) * 255).toString(16).padStart(2, "0")).join("")}`;
const rgb = (value) => [1, 3, 5].map((start) => parseInt(value.slice(start, start + 2), 16) / 255);

function luminance(color) {
  const [r, g, b] = color.map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** İki renk arasındaki okunabilirlik oranı (WCAG). */
export function contrast(a, b) {
  const [high, low] = [luminance(rgb(a)), luminance(rgb(b))].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

const mix = (from, to, share) => hex(rgb(from).map((value, i) => value + (rgb(to)[i] - value) * share));

/** Düğmelerin dolgusu ve kenarı: hangi oyun açık olursa olsun zeminden ve panelden ayrılır. */
const withButtons = (palette) => ({ ...palette, raised: mix(palette.panel, palette.text, 0.18), edge: mix(palette.panel, palette.text, 0.42) });

/** Zemin ve vurgu tonundan bütün arayüz renklerini kurar; vurgu zeminde okunana kadar açılır. */
function build(groundHue, groundStrength, accentHue, accentStrength) {
  const ground = fromHsl(groundHue, 0.055, groundStrength);
  let light = 0.62;
  while (light < 0.85 && contrast(hex(fromHsl(accentHue, light, accentStrength)), hex(ground)) < 8.5) light += 0.01;
  return withButtons({
    ground: hex(ground),
    panel: hex(fromHsl(groundHue, 0.115, groundStrength * 0.9)),
    line: hex(fromHsl(groundHue, 0.21, groundStrength * 0.75)),
    text: hex(fromHsl(groundHue, 0.93, 0.35)),
    muted: hex(fromHsl(groundHue, 0.7, 0.2)),
    accent: hex(fromHsl(accentHue, light, accentStrength)),
    onAccent: hex(fromHsl(accentHue, 0.06, 0.6)),
  });
}

/** Oyunun görselindeki koyu ve canlı tonlardan renk takımı çıkarır. `pixels`: RGBA dizisi (canvas verisi). */
export function paletteFromPixels(pixels) {
  const dark = Array(36).fill(0);
  const vivid = Array.from({ length: 36 }, () => ({ weight: 0, hue: 0, strength: 0, count: 0 }));
  let total = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const [h, l, s] = toHsl(pixels[i] / 255, pixels[i + 1] / 255, pixels[i + 2] / 255);
    const slot = Math.floor(h * 36) % 36;
    total++;
    if (l > 0.02 && l < 0.35) dark[slot] += s * (0.4 - l);
    if (l > 0.3 && s > 0.25) {
      const weight = s * (1 - Math.abs(l - 0.6));
      const bucket = vivid[slot];
      bucket.weight += weight;
      bucket.hue += h * weight;
      bucket.strength += s;
      bucket.count++;
    }
  }
  const around = dark.map((value, i) => value + 0.5 * dark[(i + 35) % 36] + 0.5 * dark[(i + 1) % 36]);
  const groundHue = around.indexOf(Math.max(...around)) / 36 + 1 / 72;
  const groundStrength = Math.max(...dark) > total * 0.00386 ? 0.32 : 0.1;
  const best = vivid.reduce((top, bucket) => (bucket.weight > top.weight ? bucket : top));
  const colorful = vivid.reduce((sum, bucket) => sum + bucket.weight, 0) >= total * 0.004;
  if (!best.count) return build(groundHue, groundStrength, groundHue, 0.35);
  const strength = Math.min(0.85, Math.max(0.45, best.strength / best.count + 0.15));
  return build(groundHue, groundStrength, best.hue / best.weight, colorful ? strength : 0.35);
}

/** Tek bir vurgu renginden renk takımı kurar. */
export function paletteFromAccent(accent) {
  const [h, , s] = toHsl(...rgb(accent));
  return build(h, 0.22, h, Math.min(0.85, Math.max(0.35, s)));
}

/** Rengi bilinmeyen oyuna adından hep aynı çıkan bir ton verir. */
export function accentFor(title) {
  let sum = 0;
  for (const char of fold(title)) sum = (sum * 31 + char.codePointAt(0)) >>> 0;
  return ACCENTS[sum % ACCENTS.length];
}

const isHex = (value) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
const cache = new Map();

/** Oyunun renk takımı: bilinen oyunda hazır, eklenen oyunda seçilen vurgudan ya da addan. */
const KNOWN = Object.fromEntries(Object.entries(PALETTES).map(([id, palette]) => [id, withButtons(palette)]));

export function gamePalette({ id, title, accent, ground }) {
  if (isKnownGame(id) && KNOWN[id]) return KNOWN[id];
  const chosen = isHex(accent) ? accent : accentFor(title || id);
  const key = `${chosen}|${isHex(ground) ? ground : ""}`;
  if (!cache.has(key)) {
    const [h, , s] = toHsl(...rgb(chosen));
    const [groundHue, , groundStrength] = isHex(ground) ? toHsl(...rgb(ground)) : [h, 0, 0.22];
    cache.set(key, build(groundHue, Math.min(0.32, groundStrength), h, Math.min(0.85, Math.max(0.35, s))));
  }
  return cache.get(key);
}

const STEAM_ART = "https://shared.akamai.steamstatic.com/store_item_assets/";
const storeUrl = (path) => (path.startsWith("https:") ? path : STEAM_ART + path);

/** Oyunun geniş görseli ve kapağı; ikisi de yoksa `null` döner ve arayüz baş harfleri gösterir. */
export function gameArt({ id, cover, hero }) {
  const known = isKnownGame(id) ? ART[id] : null;
  return {
    hero: hero || (known ? storeUrl(known.hero) : null),
    cover: cover || (known ? storeUrl(known.cover) : null),
    focus: (!hero && known?.focus) || 0.5,
  };
}

// ratio: görselin kutudan kaç kat geniş olduğu, at: karakterin kutuda duracağı yer.
const CROPS = { wide: { ratio: 1.3, at: 0.64 }, square: { ratio: 2.5, at: 0.6 }, tall: { ratio: 4.4, at: 0.5 } };

/** Geniş görsel kırpılınca karakter görünür kalsın: yatay `object-position` yüzdesi. */
export function heroPosition(focus, crop) {
  const { ratio, at } = CROPS[crop];
  return Math.round(clamp((focus * ratio - at) / (ratio - 1)) * 100);
}

/** Kapağı olmayan oyunun üzerinde yazan baş harfler. */
export function initials(title) {
  const words = String(title ?? "").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const picked = words.length > 1 ? words.slice(0, 2).map((word) => Array.from(word)[0]).join("") : Array.from(words[0] ?? "?").slice(0, 2).join("");
  return picked.toLocaleUpperCase("tr");
}
