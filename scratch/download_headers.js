const fs = require('fs');
const https = require('https');
const path = require('path');

const headers = [
  { url: 'https://steamcdn-a.akamaihd.net/steam/apps/1245620/page_bg_generated_v6b.jpg', dest: 'elden-ring-hero.png' },
  { url: 'https://steamcdn-a.akamaihd.net/steam/apps/814380/page_bg_generated_v6b.jpg', dest: 'sekiro-hero.png' },
  { url: 'https://steamcdn-a.akamaihd.net/steam/apps/1627720/page_bg_generated_v6b.jpg', dest: 'lies-of-p-hero.png' },
  { url: 'https://steamcdn-a.akamaihd.net/steam/apps/374320/page_bg_generated_v6b.jpg', dest: 'dark-souls-3-hero.png' },
  { url: 'https://steamcdn-a.akamaihd.net/steam/apps/335300/page_bg_generated_v6b.jpg', dest: 'dark-souls-2-hero.png' },
  { url: 'https://steamcdn-a.akamaihd.net/steam/apps/570940/page_bg_generated_v6b.jpg', dest: 'dark-souls-hero.png' },
  // Bloodborne and Demon's Souls (custom PlayStation wallpapers or IGDB)
  { url: 'https://images.igdb.com/igdb/image/upload/t_1080p/co2lqn.jpg', dest: 'demons-souls-hero.png' },
  { url: 'https://images.igdb.com/igdb/image/upload/t_1080p/ar4d5.jpg', dest: 'bloodborne-hero.png' }
];

const destDir = path.join(__dirname, '..', 'public', 'headers');
if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });

async function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const request = https.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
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
  for (const header of headers) {
    try {
      console.log(`Downloading ${header.dest}...`);
      await downloadFile(header.url, path.join(destDir, header.dest));
      console.log(`Success: ${header.dest}`);
    } catch (e) {
      console.error(`Error downloading ${header.dest}:`, e.message);
    }
  }
}

main();
