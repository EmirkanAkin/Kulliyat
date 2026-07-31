const fs = require('fs');
const https = require('https');
const path = require('path');

const covers = [
  { url: 'https://steamcdn-a.akamaihd.net/steam/apps/1245620/library_600x900.jpg', dest: 'elden-ring.png' },
  { url: 'https://steamcdn-a.akamaihd.net/steam/apps/814380/library_600x900.jpg', dest: 'sekiro.png' },
  { url: 'https://steamcdn-a.akamaihd.net/steam/apps/1627720/library_600x900.jpg', dest: 'lies-of-p.png' },
  { url: 'https://steamcdn-a.akamaihd.net/steam/apps/374320/library_600x900.jpg', dest: 'dark-souls-3.png' },
  { url: 'https://steamcdn-a.akamaihd.net/steam/apps/335300/library_600x900.jpg', dest: 'dark-souls-2.png' },
  { url: 'https://steamcdn-a.akamaihd.net/steam/apps/570940/library_600x900.jpg', dest: 'dark-souls.png' },
  // Using direct Wikipedia upload links for PS exclusives (they usually work with a standard Node User-Agent)
  { url: 'https://upload.wikimedia.org/wikipedia/en/6/68/Bloodborne_Cover_Wallpaper.jpg', dest: 'bloodborne.png' },
  { url: 'https://upload.wikimedia.org/wikipedia/en/8/87/Demon%27s_Souls_Cover_Art.jpg', dest: 'demons-souls.png' }
];

const destDir = path.join(__dirname, '..', 'public', 'covers');
if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });

async function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const request = https.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    }, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302) {
        return downloadFile(response.headers.location, dest).then(resolve).catch(reject);
      }
      
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to get '${url}' (${response.statusCode})`));
        return;
      }
      
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => {}); 
      reject(err);
    });
  });
}

async function main() {
  for (const cover of covers) {
    try {
      console.log(`Downloading ${cover.dest}...`);
      await downloadFile(cover.url, path.join(destDir, cover.dest));
      console.log(`Success: ${cover.dest}`);
    } catch (e) {
      console.error(`Error downloading ${cover.dest}:`, e.message);
    }
  }
}

main();
