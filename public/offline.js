import { icon } from './icons.js';
import { MAP, MEDIA_CACHE, packURL, SHELL_CACHE, SHELL } from './offline-config.js';

const byId = id => document.getElementById(id);
const absolute = path => new URL(path, document.baseURI).href;

export function setupOffline({portable, show, clips}) {
  const nav = byId('offline');
  nav.hidden = false;
  const keys = Object.keys(clips);
  const count = keys.length.toLocaleString('en-US');
  function label(text, ready) {
    nav.classList.toggle('saved', ready);
    nav.innerHTML = icon(ready ? 'check' : 'download') + '<span>' + text + '</span>';
    nav.setAttribute('aria-label',text);
  }
  if (portable) {
    label('Offline ready',true);
    nav.onclick = () => show('Offline ready',
      '<p>All <strong>' + count + ' signs</strong> are included. Open <strong>Signflow.html</strong> anytime, even without Wi-Fi.</p>' +
      '<p>To use Signflow on another computer, copy the whole Signflow folder, including <strong>Media</strong>.</p>');
    return;
  }

  let cache, index, error = '', busy = true, active;
  const saved = new Set();
  const complete = () => index && saved.size === index.sizes.length && !error;
  function render() {
    const total = index?.sizes.reduce((a,b) => a + b,0);
    const bytes = [...saved].reduce((sum,i) => sum + index.sizes[i],0);
    const percent = total ? Math.floor(bytes * 100 / total) : 0;
    const ready = Boolean(complete());
    label(ready ? 'Offline ready' : active ? 'Saving ' + percent + '%' : saved.size ? 'Resume' : 'Save offline', ready);
    const button = byId('saveLibrary');
    if (!button) return;
    byId('saveProgress').value = percent;
    byId('saveProgress').hidden = !active && saved.size === 0;
    byId('saveStatus').textContent = error || (ready
      ? 'All ' + count + ' signs are ready offline on this device.'
      : active ? 'Saving ' + percent + '% · Keep Signflow open until the download finishes.'
      : busy ? 'Checking offline storage…'
      : saved.size ? 'Paused at ' + percent + '%. You can resume on this device.'
      : 'Save all ' + count + ' signs, including videos and thumbnails (about 320 MB).');
    button.disabled = busy || Boolean(active?.signal.aborted);
    button.hidden = ready;
    button.textContent = active ? 'Pause' : saved.size ? 'Resume download' : error ? 'Try again' : 'Save library';
  }

  nav.onclick = () => {
    const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    show('Use Signflow offline', (installed ? '' :
      '<p><strong>Want a home screen icon?</strong> Install first, then open the icon to save your library. In Safari, use Share → Add to Home Screen. In Chrome, open the menu and choose Install app or Add to Home screen.</p>') +
      '<div class="storage"><p id="saveStatus" role="status"></p><progress aria-label="Download progress" id="saveProgress" max="100"></progress>' +
      '<button id="saveLibrary">Save library</button></div>' +
      '<p>Offline signs stay in this browser or installed app. Clearing site data or running low on space can remove them. SignASL lookup needs internet access.</p>');
    byId('saveLibrary').onclick = () => {
      if (active) {
        active.abort();
        render();
      } else {
        navigator.storage?.persist?.().catch(() => {});
        prepare(true);
      }
    };
    render();
  };

  async function readIndex(download) {
    const stored = await cache.match(MAP);
    if (!stored && !download) return;
    const response = stored || await fetch(MAP, {cache:'no-store', redirect:'error'});
    const data = await response.json();
    if (!response.ok || !data.sizes.length || !keys.every(key =>
      data.files['clips/' + key + '.mp4'] && data.files['thumbs/' + key + '.jpg'])) {
      throw new Error('Incomplete library index');
    }
    if (!stored) await cache.put(MAP, new Response(JSON.stringify(data)));
    index = data;
    const urls = new Set((await cache.keys()).map(request => request.url));
    saved.clear();
    index.sizes.forEach((_,i) => {
      if (urls.has(absolute(packURL(i)))) saved.add(i);
    });
  }

  async function savePacks() {
    const pending = index.sizes.map((_,i) => i).filter(i => !saved.has(i));
    active = new AbortController();
    busy = false;
    render();
    async function worker() {
      const {signal} = active;
      while (pending.length && !signal.aborted) {
        const i = pending.shift();
        const path = packURL(i);
        const response = await fetch(path,{signal,cache:'no-store',redirect:'error'});
        const data = await response.arrayBuffer();
        if (!response.ok || data.byteLength !== index.sizes[i]) throw new Error('Incomplete download');
        await cache.put(path,new Response(data));
        saved.add(i);
        render();
      }
    }
    let failure;
    await Promise.all([worker(),worker(),worker()].map(task => task.catch(e => {
      if (!active.signal.aborted) failure = e;
      active.abort();
    })));
    if (failure) throw failure;
  }

  async function prepare(download) {
    busy = true;
    error = '';
    render();
    let timeout;
    try {
      if (!window.isSecureContext || !navigator.serviceWorker || !window.caches) {
        error = 'Open Signflow in a browser over HTTPS or use the portable desktop download.';
        return;
      }
      await navigator.serviceWorker.register('./sw.js', {type:'module'});
      await Promise.race([navigator.serviceWorker.ready, new Promise((_,reject) => {
        timeout = setTimeout(() => reject(new Error('Install timed out')),30000);
      })]);
      const shell = await caches.open(SHELL_CACHE);
      const urls = new Set((await shell.keys()).map(request => request.url));
      if (!SHELL.every(path => urls.has(absolute(path)))) throw new Error('App files missing');
      cache = await caches.open(MEDIA_CACHE);
      await readIndex(download);
      if (download && !complete()) await savePacks();
    } catch (e) {
      error = e.name === 'QuotaExceededError'
        ? 'Storage full. Free up space on this device, then resume.'
        : 'Could not finish saving. Check your connection and browser storage, then try again.';
    } finally {
      clearTimeout(timeout);
      active = null;
      busy = false;
      render();
    }
  }
  prepare(false);
}
