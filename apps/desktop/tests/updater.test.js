const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { after, test } = require('node:test');
const { ASSET, download, findUpdate, isNewer, readNotes, scheduleSwap, takeResult } = require('../electron/updater');

const content = Buffer.from('yeni sürüm');
const sha256 = createHash('sha256').update(content).digest('hex');
const URL_BASE = 'https://github.com/EmirkanAkin/Kulliyat/releases/download';
const release = (asset = {}) => ({
  tag_name: 'v2.1.0', body: '## 2.1.0\n\n- **Yeni** [özellik](https://a.b)\n\n## 2.0.0\n\n- Eski',
  assets: [{ name: ASSET, size: content.length, digest: `sha256:${sha256}`, browser_download_url: `${URL_BASE}/v2.1.0/${ASSET}`, ...asset }],
});
const answer = (body) => async () => Response.json(body);
const folders = [];
const folder = () => folders[folders.push(fs.mkdtempSync(path.join(os.tmpdir(), 'külliyat güncelleme '))) - 1];
after(() => folders.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })));

test('sürümler sayı olarak karşılaştırılır', () => {
  assert.ok(isNewer('v2.10.0', '2.9.9'));
  for (const old of ['2.1.0', '2.0.9', '1.9.9', 'v2.2.0-beta', '', undefined]) assert.ok(!isNewer(old, '2.1.0'), String(old));
});

test('notlar yalnız son sürümden ve düz yazı olarak okunur', () => {
  assert.deepEqual(readNotes(release().body), ['Yeni özellik']);
  assert.deepEqual(readNotes(null), []);
});

test('yeni sürümü bulur; özeti olmayan ya da başka yerden gelen dosyayı kabul etmez', async () => {
  assert.equal((await findUpdate('2.0.0', { fetch: answer(release()) })).version, '2.1.0');
  assert.equal(await findUpdate('2.1.0', { fetch: answer(release()) }), null);
  // Deponun adı değişince kurulu uygulamalar güncellenebilmeli.
  assert.ok(await findUpdate('2.0.0', { fetch: answer(release({ browser_download_url: `https://github.com/EmirkanAkin/baska-ad/releases/download/v2.1.0/${ASSET}` })) }));
  for (const bad of [{ digest: null }, { browser_download_url: 'https://example.com/a.exe' }, { browser_download_url: `https://github.com/baskasi/Kulliyat/releases/download/v2.1.0/${ASSET}` }, { size: 0 }, { name: 'baska.exe' }]) {
    await assert.rejects(findUpdate('2.0.0', { fetch: answer(release(bad)) }));
  }
});

test('indirilen dosya doğrulanır; bozuksa geride bir şey kalmaz', async () => {
  const target = path.join(folder(), 'Kulliyat.exe.yeni');
  const update = { url: 'x', size: content.length, sha256 };
  const seen = [];
  await download(update, target, { fetch: async () => new Response(content), onProgress: (value) => seen.push(value) });
  assert.deepEqual(fs.readFileSync(target), content);
  assert.equal(seen.at(-1), 100);
  for (const bad of ['başka bir şey ama uzun', 'kısa', 'yeni sürüM']) {
    await assert.rejects(download(update, target, { fetch: async () => new Response(bad), onProgress() {} }));
    assert.ok(!fs.existsSync(target));
  }
});

const until = async (check) => {
  for (let i = 0; i < 150 && !check(); i++) await new Promise((resolve) => setTimeout(resolve, 200));
  assert.ok(check());
};

test('değişim: yeni dosya yerine geçer, konamazsa eskisi kalır', { skip: process.platform !== 'win32' }, async () => {
  // Betik sonunda exe'yi başlatır; zararsız, hemen kapanan bir Windows aracı kullanılır.
  const tool = path.join(process.env.SystemRoot, 'System32', 'where.exe');
  const run = async (withNew) => {
    const dir = folder();
    const [exe, dataDir] = [path.join(dir, "Emir'in Külliyatı.exe"), path.join(dir, 'veri')];
    fs.mkdirSync(dataDir);
    fs.copyFileSync(tool, exe);
    if (withNew) fs.writeFileSync(`${exe}.yeni`, Buffer.concat([fs.readFileSync(tool), Buffer.from('yeni')]));
    await scheduleSwap({ exe, newFile: `${exe}.yeni`, dataDir, version: '2.1.0', waitFor: 999999 });
    await until(() => fs.existsSync(path.join(dataDir, 'guncelleme.json')));
    return { exe, dataDir, size: fs.statSync(exe).size };
  };
  const [good, bad] = await Promise.all([run(true), run(false)]);
  assert.equal(good.size, fs.statSync(tool).size + 4);
  assert.equal(bad.size, fs.statSync(tool).size);
  await new Promise((resolve) => setTimeout(resolve, 1500));
  assert.deepEqual(takeResult(good), { ok: true, version: '2.1.0' });
  assert.equal(takeResult(bad).ok, false);
  assert.equal(takeResult(good), null);
  assert.ok(!fs.existsSync(`${good.exe}.eski`));
});

test('taşınabilir exe: her açılış kendi klasörünü kullanır', () => {
  // Klasör ortak olunca ikinci kez açmak, çalışan kopyanın dosyalarını siliyor ve panel açılmıyordu.
  assert.equal(require('../package.json').build.portable.unpackDirName, true);
});
