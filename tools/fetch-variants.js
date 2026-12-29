#!/usr/bin/env node
// Helper to discover (and optionally download) alternate ASL Signbank glosses
// for words that already exist in public/clips.json.
//
// Usage:
//   node tools/fetch-variants.js FREE COOL BREAK
//   node tools/fetch-variants.js --download <gloss-id> <KEY> [BASE_KEY]
//
// Note: Review ASL Signbank's reuse conditions before downloading media.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const clipsPath = join(root, 'public', 'clips.json');
const clipsDir = join(root, 'public', 'clips');
const clips = JSON.parse(readFileSync(clipsPath, 'utf8'));

const args = process.argv.slice(2);

if (args[0] === '--download') {
  const [, id, key, baseKey] = args;
  if (!id || !key) {
    console.error('Usage: node tools/fetch-variants.js --download <gloss-id> <KEY> [BASE_KEY]');
    process.exit(1);
  }
  const upperKey = key.toUpperCase();
  const pageUrl = `https://aslsignbank.com/dictionary/gloss/${id}.html`;
  console.log(`Fetching entry page: ${pageUrl}`);
  const res = await fetch(pageUrl);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${pageUrl}`);
  const html = await res.text();
  const match = html.match(/([^\s"'<>]+\.mp4)/i);
  if (!match) {
    console.error('Could not find an MP4 source URL on that entry page.');
    process.exit(1);
  }
  const videoUrl = new URL(match[1], pageUrl).href;
  const imgMatch = html.match(/og:image"\s+content="([^"]+\.jpg)"/i);
  if (imgMatch) {
    const thumbPath = join(root, 'public', 'thumbs', `${upperKey}.jpg`);
    if (!existsSync(thumbPath)) {
      const imgRes = await fetch(new URL(imgMatch[1], pageUrl).href);
      if (imgRes.ok) {
        writeFileSync(thumbPath, Buffer.from(await imgRes.arrayBuffer()));
        console.log(`Saved thumbnail -> ${thumbPath}`);
      }
    }
  }
  const outPath = join(clipsDir, `${upperKey}.mp4`);
  if (existsSync(outPath)) {
    console.log(`${outPath} already exists.`);
  } else {
    console.log(`Downloading ${videoUrl} -> ${outPath}`);
    const vidRes = await fetch(videoUrl);
    if (!vidRes.ok) throw new Error(`HTTP ${vidRes.status} downloading video`);
    const buf = Buffer.from(await vidRes.arrayBuffer());
    writeFileSync(outPath, buf);
    console.log(`Saved ${buf.length} bytes.`);
  }
  const glossMatch = html.match(/<title>([^<]+)<\/title>/i);
  const gloss = glossMatch ? glossMatch[1].replace(/\s*[-|].*$/, '').trim() : upperKey;
  clips[upperKey] = {
    id: Number(id),
    gloss,
    duration: clips[upperKey]?.duration ?? 1.5
  };
  if (baseKey && clips[baseKey.toUpperCase()]) {
    const base = clips[baseKey.toUpperCase()];
    base.variants = [...new Set([...(base.variants || []), upperKey])];
    console.log(`Linked ${upperKey} as a variant of ${baseKey.toUpperCase()}.`);
  }
  writeFileSync(clipsPath, JSON.stringify(clips, null, 2) + '\n');
  console.log(`Updated ${clipsPath}. (Run ffprobe to set the exact duration for ${upperKey}.mp4.)`);
  process.exit(0);
}

const words = args.length ? args : ['FREE', 'COOL', 'BREAK', 'SHOW', 'LIGHT'];
for (const word of words) {
  const upper = word.toUpperCase();
  const existing = Object.keys(clips).filter(k => k === upper || k.startsWith(upper + '-'));
  console.log(`\n=== ${upper} ===`);
  console.log(`Local clips: ${existing.length ? existing.join(', ') : '(none)'}`);
  if (clips[upper]) {
    console.log(`  Current ${upper} -> Signbank id ${clips[upper].id} (${clips[upper].gloss})`);
  }
  const searchUrl = `https://aslsignbank.com/signs/search/?search=${encodeURIComponent(word)}&translation=`;
  console.log(`Search URL: ${searchUrl}`);
  try {
    const res = await fetch(searchUrl);
    if (!res.ok) {
      console.log(`  (HTTP ${res.status} — open the Search URL in your browser)`);
      continue;
    }
    const html = await res.text();
    const entries = [...html.matchAll(/\/dictionary\/gloss\/(\d+)\.html[^>]*>([^<]+)</g)]
      .map(([, id, label]) => ({ id, label: label.trim() }))
      .filter((e, i, arr) => e.label && arr.findIndex(x => x.id === e.id) === i)
      .slice(0, 12);
    if (!entries.length) {
      console.log('  (No gloss links parsed — check Search URL in browser.)');
    } else {
      for (const e of entries) {
        const mark = Object.values(clips).some(c => String(c.id) === e.id) ? ' [local]' : '';
        console.log(`  ${e.id}\t${e.label}${mark}`);
      }
    }
  } catch (err) {
    console.log(`  (Fetch failed: ${err.message})`);
  }
}
