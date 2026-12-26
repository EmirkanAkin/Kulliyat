const https = require('https');
const fs = require('fs');

function download(url, dest) {
  https.get(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' }
  }, (res) => {
    if(res.statusCode === 200) {
      res.pipe(fs.createWriteStream(dest));
      console.log('Downloaded', dest);
    } else {
      console.log('Failed', url, res.statusCode);
    }
  });
}

download('https://gmedia.playstation.com/is/image/SIEPDC/bloodborne-screen-02-ps4-us-23mar15?$1600px$', 'public/headers/bloodborne-hero.png');
download('https://gmedia.playstation.com/is/image/SIEPDC/demons-souls-screen-01-ps5-us-12jun20?$1600px$', 'public/headers/demons-souls-hero.png');
