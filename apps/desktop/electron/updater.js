// Kendini güncelleme: yeni sürümü GitHub'dan indirir, doğrular, uygulama kapanınca exe'yi değiştirir.
const { createHash } = require('node:crypto');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const OWNER = 'EmirkanAkin';
const REPO = `${OWNER}/Kulliyat`;
/** Deponun adı değişebilir, sahibi değişmez; GitHub eski addan yenisine yönlendirir. */
const OUR_RELEASES = new RegExp(`^https://github\\.com/${OWNER}/[\\w.-]+/releases/download/`);
const ASSET = 'Kulliyat-Portable.exe';
const MAX_SIZE = 400 * 1024 * 1024;

const parts = (version) => (/^v?(\d+)\.(\d+)\.(\d+)$/.exec(version ?? '') ?? []).slice(1).map(Number);

function isNewer(candidate, current) {
  const [a, b] = [parts(candidate), parts(current)];
  if (a.length !== 3 || b.length !== 3) return false;
  const index = a.findIndex((value, i) => value !== b[i]);
  return index >= 0 && a[index] > b[index];
}

/** Sürüm notlarının ilk bölümündeki maddeler; başlık ve biçim işaretleri atılır. */
function readNotes(body) {
  const [first = ''] = String(body ?? '').split(/^## /m).slice(1);
  return first.split('\n').filter((line) => /^[-*] /.test(line)).slice(0, 6)
    .map((line) => line.slice(2).replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '').trim());
}

/** Yeni sürüm varsa bilgilerini, yoksa `null` döndürür. Özeti olmayan ya da başka yerden gelen dosyada hata verir. */
async function findUpdate(current, { fetch, testServer } = {}) {
  const origin = testServer ?? 'https://api.github.com';
  const response = await fetch(`${origin}/repos/${REPO}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`GitHub ${response.status}`);
  const release = await response.json();
  if (!isNewer(release.tag_name, current)) return null;
  const asset = release.assets?.find(({ name }) => name === ASSET);
  const sha256 = /^sha256:([0-9a-f]{64})$/i.exec(asset?.digest ?? '')?.[1]?.toLowerCase();
  const ours = testServer ? asset?.browser_download_url.startsWith(`${testServer}/`) : OUR_RELEASES.test(asset?.browser_download_url);
  if (!sha256 || !ours || !(asset.size > 0 && asset.size <= MAX_SIZE)) throw new Error('Yayındaki dosya kabul edilmedi');
  return { version: release.tag_name.replace(/^v/, ''), notes: readNotes(release.body), url: asset.browser_download_url, size: asset.size, sha256 };
}

/** Dosyayı exe'nin yanına indirir. Boyutu ya da özeti tutmazsa siler ve hata verir. */
async function download(update, target, { fetch, onProgress }) {
  const file = await fs.promises.open(target, 'w');
  try {
    // Zaman aşımı toplam süreye değil, veri gelmeyen aralığa bakar; yavaş bağlantıda indirme yarıda kesilmez.
    const stalled = new AbortController();
    let timer = setTimeout(() => stalled.abort(), 30_000);
    const hash = createHash('sha256');
    let received = 0;
    try {
      const response = await fetch(update.url, { signal: stalled.signal });
      if (!response.ok) throw new Error(`İndirme ${response.status}`);
      for await (const chunk of response.body) {
        clearTimeout(timer);
        timer = setTimeout(() => stalled.abort(), 30_000);
        received += chunk.length;
        if (received > update.size) throw new Error('Dosya beklenenden büyük');
        hash.update(chunk);
        await file.writeFile(chunk);
        onProgress(Math.floor((received / update.size) * 100));
      }
    } finally {
      clearTimeout(timer);
    }
    if (received !== update.size || hash.digest('hex') !== update.sha256) throw new Error('Dosya doğrulanamadı');
    await file.sync();
    await file.close();
  } catch (error) {
    await file.close().catch(() => {});
    await fs.promises.rm(target, { force: true });
    throw error;
  }
}

// Taşınabilir exe çalıştığı sürece kendi dosyasını kilitli tutar. Bu yüzden değişimi, o kapanınca küçük bir betik yapar.
// Yeni dosya yerine konamazsa eskisi geri gelir; iki durumda da uygulama yeniden açılır.
// Başlatan süreç kapanınca alt süreçleri de kapandığından betik önce kendini bağımsız olarak yeniden başlatır (-Launch).
const SWAP = String.raw`param([switch]$Launch)
$ErrorActionPreference = 'Stop'
if ($Launch) {
  $arguments = '-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "' + $PSCommandPath + '"'
  Start-Process -FilePath (Get-Process -Id $PID).Path -WindowStyle Hidden -ArgumentList $arguments
  exit
}
$plan = [IO.File]::ReadAllText("$PSScriptRoot\guncelle.json") | ConvertFrom-Json
$exe = $plan.exe
$old = "$exe.eski"
try { Wait-Process -Id $plan.waitFor -Timeout 60 } catch { }
$ok = $false
for ($i = 0; $i -lt 30 -and -not $ok; $i++) {
  try {
    if (Test-Path -LiteralPath $old) { Remove-Item -LiteralPath $old -Force }
    [IO.File]::Move($exe, $old)
    try { [IO.File]::Move($plan.newFile, $exe); $ok = $true } catch { [IO.File]::Move($old, $exe); throw }
  } catch { Start-Sleep -Milliseconds 500 }
}
[IO.File]::WriteAllText("$PSScriptRoot\guncelleme.json", (ConvertTo-Json @{ ok = $ok; version = $plan.version }))
$start = @{ FilePath = $exe; WorkingDirectory = [IO.Path]::GetDirectoryName($exe) }
if ($plan.arguments) { $start.ArgumentList = $plan.arguments }
Start-Process @start
`;

/** Uygulamayı kapatmadan hemen önce çağrılır; `waitFor` kapanması beklenen taşınabilir exe'nin süreç numarasıdır. */
function scheduleSwap({ exe, newFile, dataDir, version, waitFor, keepDataDir }) {
  const script = path.join(dataDir, 'guncelle.ps1');
  fs.writeFileSync(script, `\ufeff${SWAP}`);
  const plan = { exe, newFile, version, waitFor, arguments: keepDataDir ? `--user-data-dir="${dataDir}"` : '' };
  fs.writeFileSync(path.join(dataDir, 'guncelle.json'), JSON.stringify(plan));
  const powershell = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const starter = spawn(powershell, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script, '-Launch'], {
    stdio: 'ignore', windowsHide: true, cwd: dataDir,
  });
  return new Promise((resolve, reject) => {
    starter.once('error', reject);
    starter.once('exit', (code) => (code === 0 ? resolve() : reject(new Error(`Güncelleme betiği başlamadı (${code})`))));
  });
}

/** Son güncellemenin sonucunu bir kez döndürür ve geride kalan dosyaları temizler. */
function takeResult({ exe, dataDir }) {
  const file = path.join(dataDir, 'guncelleme.json');
  let result = null;
  try {
    result = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch { /* Güncelleme yapılmamış. */ }
  for (const leftover of [file, path.join(dataDir, 'guncelle.ps1'), path.join(dataDir, 'guncelle.json'), `${exe}.eski`, `${exe}.yeni`]) {
    try {
      fs.rmSync(leftover, { force: true });
    } catch { /* Kilitliyse sonraki açılışta silinir. */ }
  }
  return result;
}

module.exports = { ASSET, download, findUpdate, isNewer, readNotes, scheduleSwap, takeResult };
