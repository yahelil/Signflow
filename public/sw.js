import { SHELL, SHELL_CACHE, MEDIA_CACHE, MAP, packURL } from './offline-config.js';
import { parseRange } from './ranges.js';

const base = self.registration.scope;
const shell = new Set(SHELL.map(path => new URL(path,base).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const requests = [...shell].map(url => new Request(url, {cache:'reload', redirect:'error'}));
    await cache.addAll(requests);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

let index;
async function serveMedia(request, path) {
  const cache = await caches.open(MEDIA_CACHE);
  if (!index) {
    const response = await cache.match(MAP);
    if (!response) return fetch(request);
    index = (await response.json()).files;
  }
  const record = index[path];
  if (!record) return fetch(request);
  const [group, offset, size] = record;
  const response = await cache.match(packURL(group));
  if (!response) return fetch(request);

  const range = request.headers.get('range');
  const slice = parseRange(range,size);
  if (!slice) return new Response(null, {status:416, headers:{'Content-Range':'bytes */' + size}});
  const { start, end } = slice;
  const headers = new Headers({
    'Content-Type': path.endsWith('.mp4') ? 'video/mp4' : 'image/jpeg',
    'Accept-Ranges': 'bytes',
    'Content-Length': String(end - start + 1)
  });
  if (range) headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  const blob = await response.blob();
  return new Response(blob.slice(offset + start, offset + end + 1), {status:range ? 206 : 200, headers});
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(base)) return;
  const path = new URL(request.url);
  path.search = '';
  const relative = path.href.slice(base.length);
  if (relative.startsWith('clips/') || relative.startsWith('thumbs/')) {
    event.respondWith(serveMedia(request, relative));
  } else if (shell.has(path.href) || relative === 'index.html') {
    const url = relative === 'index.html' ? base : path.href;
    event.respondWith(caches.open(SHELL_CACHE).then(cache => cache.match(url)).then(r => r || fetch(request)));
  }
});
