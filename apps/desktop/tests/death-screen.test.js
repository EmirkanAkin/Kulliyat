const assert = require('node:assert/strict');
const { test } = require('node:test');
const { FRAME, LIMIT, createDeathWatch, deathScreenScore } = require('../lib/death-screen.ts');

// Tanıyıcının bildiğinden başka bir yazı tipi ve harf aralığıyla "YOU DIED": her rakam bir noktanın doluluğu.
const TIMES = [
  '4766751000156763000003788884000003576752000146664000000000257677776420000003576641046767777777200367677766410000',
  '0499800000019820000069300039700000189700000003920000000000007983334897200000199600002994222238500019963335996100',
  '0059800000019100000792000001980000069400000001800000000000004950000049930000079300000891000002500008910000079810',
  '0008950000064000005950000000596000069400000001800000000000005950000005991000079300000892000000200008920000007970',
  '0002992000280000019920000000199100069400000001800000000000005950000000896000079300000892000000000008920000002993',
  '0000598000820000049900000000089400069400000001800000000000005950000000599000079300000892000022000008920000000896',
  '0000089405600000069700000000079600069400000001800000000000005950000000399200079300000891000062000008920000000698',
  '0000039938000000079700000000069700069400000001800000000000005950000000299200079300000897777892000008920000000599',
  '0000006993000000069700000000069700069400000001800000000000005950000000299200079300000893111282000008920000000599',
  '0000001980000000069800000000079600069400000001800000000000005950000000399100079300000891000032000008920000000698',
  '0000001980000000049900000000089400059400000001800000000000005950000000598000079300000892000000000008920000000896',
  '0000001980000000019920000000199100059500000002700000000000005950000000895000079300000892000000000008920000002992',
  '0000001980000000005960000000495000039700000005600000000000005950000004980000079300000892000000140008920000007960',
  '0000001980000000000792000001970000009910000019200000000000004950000049920000079300000891000000720008910000069700',
  '0000004992000000000079300039600000002993101494000000000000007973224796100000199600002995222238800019952225895000',
  '0000146666400000000003777773000000000169988720000000000000257677666410000003576641046767777777300367677666300000',
];

/** Yazıyı koyu bir sahnenin ortasına, verilen boyda ve renkte koyar. */
function scene(rows, { width = 120, height = 20, color = [130, 30, 28], ground = () => [30, 28, 26], down = 4 } = {}) {
  const pixels = new Uint8ClampedArray(FRAME.width * FRAME.height * 4);
  const [left, top] = [(FRAME.width - width) >> 1, ((FRAME.height - height) >> 1) + down];
  for (let y = 0; y < FRAME.height; y++) {
    for (let x = 0; x < FRAME.width; x++) {
      const [row, column] = [Math.floor(((y - top) / height) * rows.length), Math.floor(((x - left) / width) * rows[0].length)];
      const ink = Number(rows[row]?.[column] ?? 0) / 9;
      const back = ground(x, y);
      pixels.set([0, 1, 2].map((i) => back[i] * (1 - ink) + color[i] * ink), (y * FRAME.width + x) * 4);
    }
  }
  return pixels;
}
const swap = (row) => [...row].reverse().join('');

test('ölüm ekranı: yazı değişik boy, renk ve zeminde tanınır', () => {
  assert.ok(deathScreenScore(scene(TIMES)) > LIMIT);
  assert.ok(deathScreenScore(scene(TIMES, { width: 90, height: 13, color: [106, 44, 43], down: 0 })) > LIMIT);
  assert.ok(deathScreenScore(scene(TIMES, { width: 176, height: 33, color: [76, 10, 22], down: 8 })) > LIMIT);
  // Arkada kahverengi, dalgalı bir sahne.
  assert.ok(deathScreenScore(scene(TIMES, { color: [150, 30, 25], ground: (x, y) => [50 + ((x * 7 + y * 13) % 30), 42 + ((x * 5) % 20), 30] })) > LIMIT);
});

test('ölüm ekranı: başka kırmızı görüntüler sayılmaz', () => {
  const empty = ['0'.repeat(112)];
  assert.equal(deathScreenScore(scene(empty)), 0);
  assert.ok(deathScreenScore(scene(TIMES.map(swap))) < LIMIT); // başka harfler
  assert.ok(deathScreenScore(scene(['9'.repeat(112)])) < LIMIT); // can çubuğu
  assert.ok(deathScreenScore(scene(['99990'.repeat(22)], { height: 14 })) < LIMIT);
  assert.ok(deathScreenScore(scene(TIMES, { color: [220, 220, 220] })) < LIMIT); // beyaz yazı
  assert.ok(deathScreenScore(scene(empty, { ground: (x, y) => [120 + ((x * y) % 90), 40, 20] })) < LIMIT); // alev
  assert.ok(deathScreenScore(scene(TIMES, { down: 50 })) < LIMIT); // alt yazı
});

test('ölüm ekranı: bir ölüm bir kez sayılır', () => {
  const watch = createDeathWatch();
  const see = (scores, start) => scores.filter((score, index) => watch(score, start + index * 350)).length;
  assert.equal(see([0, 0.9, 0, 0.9, 0], 0), 0); // tek kare
  assert.equal(see([0.3, 0.8, 0.9, 0.9, 0.9, 0.2, 0.9, 0.9, 0], 10_000), 1); // yazı kararıp gelse de
  assert.equal(see([0.9, 0.9, 0.9], 15_000), 0); // ekran henüz yeni kayboldu
  assert.equal(see(Array(20).fill(0), 17_000), 0);
  assert.equal(see([0.9, 0.9, 0.9], 30_000), 1);
});
