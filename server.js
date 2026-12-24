import http, { createServer } from 'node:http';
import { createPacks } from './packs.js';
import { parseRange } from './public/ranges.js';
import { lookupSign } from './signasl.js';

// Honor system proxies on Node versions with built-in proxy support.
http.setGlobalProxyFromEnv?.();
import { createReadStream, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const types = {
  png: 'image/png', webmanifest: 'application/manifest+json',
  html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript',
  mp4: 'video/mp4', jpg: 'image/jpeg', json: 'application/json',
  svg: 'image/svg+xml', woff2: 'font/woff2', txt: 'text/plain'
};
const port = Number(process.env.PORT || 3000);
const root = fileURLToPath(new URL('./public/', import.meta.url));

let packs;
createServer((req, res) => {
  const fail = code => res.writeHead(code).end();
  if (!['GET', 'HEAD'].includes(req.method)) return fail(405);
  const path = req.url.split('?')[0];
  if (path === '/api/signasl') return lookupSign(req,res);
  const file = path === '/' ? 'index.html' : path.slice(1);
  if (file.startsWith('offline/')) {
    try {
      packs ??= createPacks(root);
      return packs(file,req,res);
    } catch { return fail(500); }
  }
  if (!/^[\w./-]+$/.test(file) || file.includes('..')) return fail(404);
  const info = statSync(root + file, { throwIfNoEntry: false });
  if (!info?.isFile()) return fail(404);

  res.setHeader('Content-Type', types[file.split('.').at(-1)] || 'application/octet-stream');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', file.startsWith('clips/') ? 'private, max-age=3600' : 'no-cache');
  const range = parseRange(req.headers.range, info.size);
  if (!range) {
    res.setHeader('Content-Range', 'bytes */' + info.size);
    return fail(416);
  }
  const {start, end} = range;
  if (req.headers.range) {
    res.statusCode = 206;
    res.setHeader('Content-Range', `bytes ${start}-${end}/${info.size}`);
  }
  res.setHeader('Content-Length', end - start + 1);
  if (req.method === 'HEAD') return res.end();
  const stream = createReadStream(root + file, { start, end });
  stream.on('error', () => res.destroy());
  res.on('close', () => stream.destroy());
  stream.pipe(res);
}).listen(port, '0.0.0.0', () => console.log('Signflow listening on http://localhost:' + port));
