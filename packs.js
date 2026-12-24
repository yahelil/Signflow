import { readFileSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { MAP, packURL } from './public/offline-config.js';

// Combine 24 signs per request for the one-time download. The small index
// supplies byte offsets so a service worker can slice out one MP4 or JPEG.
export function createPacks(root) {
  const files = {};
  const groups = [];
  const sizes = [];
  const keys = Object.keys(JSON.parse(readFileSync(root + 'clips.json', 'utf8'))).sort();
  keys.forEach((key, i) => {
    const group = Math.floor(i / 24);
    groups[group] ??= [];
    sizes[group] ??= 0;
    for (const path of ['clips/' + key + '.mp4', 'thumbs/' + key + '.jpg']) {
      const size = statSync(root + path).size;
      files[path] = [group, sizes[group], size];
      groups[group].push(root + path);
      sizes[group] += size;
    }
  });
  const index = Buffer.from(JSON.stringify({files,sizes}));
  const paths = new Map(groups.map((_,i) => [packURL(i),i]));
  return async (path,req,res) => {
    const group = paths.get(path);
    if (path !== MAP && group === undefined) return res.writeHead(404).end();
    res.setHeader('Content-Type', path === MAP ? 'application/json' : 'application/octet-stream');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Length', path === MAP ? index.length : sizes[group]);
    if (req.method === 'HEAD') return res.end();
    if (path === MAP) return res.end(index);
    try {
      const pieces = await Promise.all(groups[group].map(file => readFile(file)));
      res.end(Buffer.concat(pieces));
    } catch {
      res.removeHeader('Content-Length');
      res.writeHead(500).end();
    }
  };
}
