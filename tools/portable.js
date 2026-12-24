import { build } from 'esbuild';
import { mkdir, readFile, copyFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

// Browsers restrict module loading and fetch() from file URLs. Inline the small
// resources and keep MP4s and thumbnails on disk for native streaming and seeking.
const root = fileURLToPath(new URL('../', import.meta.url));
const dest = join(root, 'dist', 'Signflow');
const asset = path => join(root, 'public', path);
const text = path => readFile(asset(path), 'utf8');
const data = async (path, type) => 'data:' + type + ';base64,' + (await readFile(asset(path))).toString('base64');

const bundle = await build({
  entryPoints: [asset('app.js')], bundle: true, write: false,
  format: 'iife', target: 'es2022', charset: 'utf8'
});
const script = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const catalog = JSON.parse(await text('clips.json'));
const css = (await text('style.css')).replace('fonts/dm-sans.woff2', await data('fonts/dm-sans.woff2','font/woff2'));
const html = (await text('index.html'))
  .replace(/  <link rel="(?:manifest|preload|apple-touch-icon)".*\n/g, '')
  .replace(/  <script type="module".*\n/, '')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
  .replaceAll('mark.svg', await data('mark.svg','image/svg+xml'))
  .replace('hello.jpg', await data('hello.jpg','image/jpeg'))
  .replace('<head>', '<head>\n  <base href="./Media/">')
  .replace('</body>', () => `<script type="application/json" id="catalogue">${JSON.stringify(catalog).replaceAll('<','\\u003c')}</script>
  <script>${script}</script>
</body>`);

for (const folder of ['clips','thumbs']) await mkdir(join(dest,'Media',folder), {recursive:true});
for (const key of Object.keys(catalog)) {
  for (const path of ['clips/' + key + '.mp4', 'thumbs/' + key + '.jpg']) {
    await copyFile(asset(path), join(dest,'Media',path));
  }
}
await writeFile(join(dest, 'Signflow.html'), html);
await copyFile(asset('fonts/OFL.txt'),join(dest,'Media','FONT-LICENSE.txt'));
await writeFile(join(dest, 'Read me.txt'), `Signflow offline

Extract the entire ZIP first. Double-click Signflow.html and open it in a
modern browser such as Chrome, Edge or Safari. No installation is needed.

Keep the Media folder beside Signflow.html. Copy the entire Signflow
folder when moving it to another computer or a USB drive.

This edition includes ${Object.keys(catalog).length.toLocaleString('en-US')} local video clips. Online SignASL search
is omitted. The credit links open online when you choose to follow them.
The result uses individual signs and cannot reproduce full ASL grammar.

Source and terms
Video and stills (ASL Signbank, 2026) by Hochgesang, J. A., Crasborn, O.,
& Lillo-Martin, D. (2017–2026). ASL Signbank. https://aslsignbank.com
https://doi.org/10.6084/m9.figshare.9741788
Trimmed, muted, scaled and re-encoded. Stills extracted for previews.
CC BY-NC-SA 4.0, personal noncommercial use.
https://creativecommons.org/licenses/by-nc-sa/4.0/
The source links for each sign are available under Clips by ASL Signbank.
DM Sans is under the SIL Open Font License (Media/FONT-LICENSE.txt).
`);
console.log('Portable edition ready at',dest);
