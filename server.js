const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const MUSIC_DIR = __dirname;

const MIME = { '.mp3': 'audio/mpeg', '.html': 'text/html', '.js': 'application/javascript' };

http.createServer((req, res) => {
  if (req.url === '/' || req.url === '/index.html') {
    const html = fs.readFileSync(path.join(MUSIC_DIR, 'index.html'));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(html);
  }

  if (req.url === '/songs') {
    const files = fs.readdirSync(MUSIC_DIR).filter(f => f.endsWith('.mp3')).sort((a, b) => {
      const na = parseInt(a), nb = parseInt(b);
      return na - nb;
    });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(files));
  }

  if (req.url.startsWith('/music/')) {
    const filename = decodeURIComponent(req.url.slice(7));
    const filepath = path.resolve(MUSIC_DIR, filename);

    if (!filepath.startsWith(MUSIC_DIR) || !fs.existsSync(filepath)) {
      res.writeHead(404); return res.end('Not found');
    }

    const stat = fs.statSync(filepath);
    const range = req.headers.range;

    if (range) {
      const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
      const start = parseInt(startStr, 10);
      const end = endStr ? parseInt(endStr, 10) : stat.size - 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': 'audio/mpeg',
      });
      return fs.createReadStream(filepath, { start, end }).pipe(res);
    }

    res.writeHead(200, {
      'Content-Length': stat.size,
      'Content-Type': 'audio/mpeg',
      'Accept-Ranges': 'bytes',
    });
    return fs.createReadStream(filepath).pipe(res);
  }

  res.writeHead(404); res.end('Not found');
}).listen(PORT, () => {
  console.log(`\n  Music Quiz → http://localhost:${PORT}\n`);
});
