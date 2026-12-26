const https = require('https');
const fs = require('fs');

const url = 'https://image.api.playstation.com/vulcan/img/rnd/202011/1717/GemRaOZaCMhGxQ9dRhnQQyT5.png';
const dest = 'public/covers/demons-souls.png';

https.get(url, {
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36',
    'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'
  }
}, (res) => {
  if (res.statusCode === 200) {
    res.pipe(fs.createWriteStream(dest));
    console.log('Success downloaded official image!');
  } else {
    console.log('Failed with status:', res.statusCode);
  }
}).on('error', (err) => {
  console.log('Error:', err.message);
});
