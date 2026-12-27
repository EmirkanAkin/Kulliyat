/**
 * Ölüm ekranını tanır: ekranın ortasında kırmızı "YOU DIED" yazısı. Oyuna dokunmaz, yalnız ekranın küçültülmüş
 * görüntüsüne bakar. Yazının yeri, boyu ve sıklığı oyuna göre değiştiğinden birkaç ölçekte aranır.
 */

/**
 * Özellik ayarlarda görünsün mü? Gerçek oyunda 50 ölümlük bir kayıt elle sayılanla tutmadan yayımlanmaz; tutmazsa
 * burası `false` yapılır.
 */
export const AVAILABLE = true
export const FRAME = { width: 320, height: 180 }
/** Kaç milisaniyede bir bakılır. */
export const LOOK_MS = 350
/** Ölüm ekranında "YOU DIED" yazan oyunlar. */
export const DEATH_SCREENS = ["elden-ring", "dark-souls", "dark-souls-ii", "dark-souls-iii", "demons-souls", "bloodborne"]

/** Bundan yüksek benzerlik ölüm ekranıdır. */
export const LIMIT = 0.7
const WIDTHS = [72, 79, 87, 96, 105, 116, 127, 140, 154, 169, 186, 200]
const ASPECTS = [5.1, 5.9, 6.8, 7.8]
const FAINT = 14 // bundan az kırmızılık yazı sayılmaz
const REGION = { left: 50, top: 58, width: 220, height: 68 }

// Serbest lisanslı EB Garamond ile yazılmış "YOU DIED": her rakam bir noktanın doluluğu.
const SHAPE = [
  "6777740006778600000378899610000006777600000047675000000068778777775100000057777720067667666760004787877777620000",
  "1699500001694100007731013894000001798100000017950000000003993000138950000003996100014993111282000289600002797100",
  "0079500000650000087000000079500000394000000002910000000000890000000697000000790000000890000034000059200000049920",
  "0019910002800000690000000008930000394000000002910000000000891000000079600000791000000890000000000059300000005980",
  "0005960007300001950000000004980000394000000002900000000000891000000029910000791000000890000000000059300000000894",
  "0000892036000005930000000001992000394000000002900000000000891000000007940000791000000890000100000059300000000597",
  "0000397081000007920000000000894000394000000002900000000000891000000005960000791000000890001600000059300000000299",
  "0000079840000008920000000000795000394000000002800000000000891000000004960000791000000897668700000059300000000299",
  "0000029900000008920000000000694000394000000002800000000000891000000004960000791000000892114700000059300000000299",
  "0000009800000008940000000000693000394000000002800000000000891000000005940000791000000890000400000059300000000298",
  "0000009800000006960000000000791000395000000003800000000000891000000007920000791000000890000000000059300000000594",
  "0000009800000002990000000000970000297000000006600000000000891000000019700000791000000890000000000059300000000890",
  "0000009800000000795000000004920000099100000009200000000000890000000079100000791000000890000003100059300000004930",
  "0000009900000000189300000029400000049700000067000000000000791000000692000000790000000890000008100059400000039500",
  "0000169951000000017962001584000000006994223770000000000003998311148820000004996100014996333388000189941113793000",
  "0002776677200000000379888610000000000379998400000000000067767777773000000167667730167666677773004776777777400000",
]
/** Harflerin kalıptaki sütunları. */
const LETTERS = [[0, 14], [15, 31], [33, 49], [56, 72], [73, 81], [82, 95], [96, 112]]

type Template = { width: number; height: number; pad: number; values: Float32Array; norm: number }

/** İnce harfler bir noktalık kaymada kaybolmasın. */
function blur(source: Float32Array, width: number, height: number) {
  const result = new Float32Array(source.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let [sum, weight] = [0, 0]
      for (let j = Math.max(0, y - 1); j <= Math.min(height - 1, y + 1); j++) {
        for (let i = Math.max(0, x - 1); i <= Math.min(width - 1, x + 1); i++) {
          const part = (i === x ? 2 : 1) * (j === y ? 2 : 1)
          sum += source[j * width + i] * part
          weight += part
        }
      }
      result[y * width + x] = sum / weight
    }
  }
  return result
}

/** Yazıyı verilen boya getirir; çevresinde boşluk ister ki kırmızı bir yüzeyin parçası yazıya benzemesin. */
function createTemplate(textWidth: number, aspect: number): Template {
  const textHeight = Math.round(textWidth / aspect)
  const pad = Math.max(2, Math.round(textHeight * 0.3))
  const [width, height] = [textWidth + 2 * pad, textHeight + 2 * pad]
  const values = new Float32Array(width * height)
  const steps = [1 / 6, 3 / 6, 5 / 6]
  for (let y = 0; y < textHeight; y++) {
    for (let x = 0; x < textWidth; x++) {
      let sum = 0
      for (const j of steps) {
        const row = SHAPE[Math.floor(((y + j) / textHeight) * SHAPE.length)]
        for (const i of steps) sum += Number(row[Math.floor(((x + i) / textWidth) * row.length)])
      }
      values[(y + pad) * width + x + pad] = sum
    }
  }
  const soft = blur(values, width, height)
  const mean = soft.reduce((total, value) => total + value, 0) / soft.length
  let squares = 0
  for (let i = 0; i < soft.length; i++) squares += (soft[i] -= mean) ** 2
  return { width, height, pad, values: soft, norm: Math.sqrt(squares) }
}

type Found = { score: number; template: Template; x: number; y: number }
let templates: Template[] | null = null
const ROUGH = 0.3 // harflere bakmaya değer en az benzerlik

/** Görüntünün ölüm ekranına benzerliği, 0 ile 1 arasında. `pixels`: FRAME boyunda RGBA. */
export function deathScreenScore(pixels: ArrayLike<number>) {
  const { left, top, width, height } = REGION
  const red = new Float32Array(width * height)
  let strong = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = ((y + top) * FRAME.width + x + left) * 4
      // Ateş ve kahverengi zemin de biraz kırmızıdır; yeşili ya da mavisi olan nokta çabuk söner.
      const value = Math.max(0, pixels[at] - 1.4 * Math.max(pixels[at + 1], pixels[at + 2]))
      red[y * width + x] = value
      if (value > FAINT) strong++
    }
  }
  // Çoğu karede ortada kırmızı yazı kadar kırmızılık yoktur ya da her yer kırmızıdır; aramaya gerek kalmaz.
  if (strong < 60 || strong > red.length * 0.45) return 0
  const map = blur(red, width, height)
  const line = width + 1
  const sums = new Float64Array(line * (height + 1))
  const squares = new Float64Array(sums.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y + 1) * line + x + 1
      const value = map[y * width + x]
      sums[at] = value + sums[at - 1] + sums[at - line] - sums[at - line - 1]
      squares[at] = value * value + squares[at - 1] + squares[at - line] - squares[at - line - 1]
    }
  }
  templates ??= WIDTHS.flatMap((size) => ASPECTS.map((aspect) => createTemplate(size, aspect))).filter((item) => item.width <= width - 4 && item.height <= height - 4)
  const found: Found[] = []
  for (const template of templates) {
    let best: Found | null = null
    const area = template.width * template.height
    const [middle, center] = [(width - template.width) >> 1, (height - template.height) >> 1]
    for (let y = Math.max(0, center - 12); y <= Math.min(height - template.height, center + 12); y += 2) {
      for (let x = Math.max(0, middle - 6); x <= Math.min(width - template.width, middle + 6); x += 2) {
        const [a, b] = [y * line + x, (y + template.height) * line + x]
        const sum = sums[b + template.width] - sums[b] - sums[a + template.width] + sums[a]
        const spread = squares[b + template.width] - squares[b] - squares[a + template.width] + squares[a] - (sum * sum) / area
        if (spread < area * 9) continue
        let product = 0
        for (let row = 0; row < template.height; row++) {
          const [from, to] = [row * template.width, (y + row) * width + x]
          for (let column = 0; column < template.width; column++) product += template.values[from + column] * map[to + column]
        }
        const score = product / (template.norm * Math.sqrt(spread))
        if (score > (best?.score ?? ROUGH)) best = { score, template, x, y }
      }
    }
    if (best) found.push(best)
  }
  return Math.max(0, ...found.sort((a, b) => b.score - a.score).slice(0, 5).map((item) => letterScore(map, item)))
}

/**
 * Harflerin arası oyundan oyuna değişir; her harf kendi yerinin çevresinde ayrıca aranır. En zayıf harfler ağır basar:
 * "YOU LOSE" ilk üç harfiyle geçemez.
 */
function letterScore(map: Float32Array, { template, x: left, y: top }: Found) {
  const { width, height, pad, values } = template
  const textWidth = width - 2 * pad
  const reach = Math.max(2, Math.round((height - 2 * pad) * 0.45))
  const scores = LETTERS.map(([start, end]) => {
    const from = Math.max(0, Math.floor(pad + (start / SHAPE[0].length) * textWidth) - 1)
    const to = Math.min(width, Math.ceil(pad + (end / SHAPE[0].length) * textWidth) + 1)
    let best = 0
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        if (top + dy < 0 || top + dy + height > REGION.height || left + dx + from < 0 || left + dx + to > REGION.width) continue
        let [count, a, b, aa, bb, ab] = [0, 0, 0, 0, 0, 0]
        for (let y = 0; y < height; y++) {
          for (let x = from; x < to; x++) {
            const [p, q] = [values[y * width + x], map[(top + dy + y) * REGION.width + left + dx + x]]
            count++
            a += p
            b += q
            aa += p * p
            bb += q * q
            ab += p * q
          }
        }
        const spread = (aa - (a * a) / count) * (bb - (b * b) / count)
        if (spread > 0) best = Math.max(best, (ab - (a * b) / count) / Math.sqrt(spread))
      }
    }
    return best
  }).sort((a, b) => a - b)
  const average = (list: number[]) => list.reduce((total, score) => total + score, 0) / list.length
  return (average(scores) + average(scores.slice(0, 3))) / 2
}

const NEEDED = 2
const REARM_MS = 5000

/** Ardışık iki karede görülen ölüm ekranını bir kez bildirir; ekran bir süre kaybolmadan yenisini saymaz. */
export function createDeathWatch() {
  let [hits, armed, lastHit] = [0, true, -Infinity]
  return (score: number, now: number) => {
    if (score >= LIMIT) {
      hits++
      lastHit = now
      if (!armed || hits < NEEDED) return false
      armed = false
      return true
    }
    hits = 0
    if (now - lastHit >= REARM_MS) armed = true
    return false
  }
}
