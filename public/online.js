// Keep the third-party widget in its own sandbox. It never sees the editor or history.
export async function showOnline(term, show, back) {
  const slug = term.trim().toLowerCase().replace(/['’]/g, '').replace(/[ -]+/g, '-');
  const valid = /^[a-z0-9]+(?:-[a-z0-9]+){0,5}$/.test(slug) && slug.length <= 64;
  const link = 'https://www.signasl.org/word.php?word=' + encodeURIComponent(term);
  show('SignASL online', `
    <div id="online">
      <div class="onlineNav">
        <button class="textButton" id="backToLibrary">← Local library</button>
        <a target="_blank" rel="noopener noreferrer">Open on SignASL</a>
      </div>
      <p role="status">Looking up this term…</p>
      <div class="variants" hidden>
        <button aria-label="Previous video">‹</button>
        <span></span>
        <button aria-label="Next video">›</button>
      </div>
      <div class="widget"></div>
    </div>`);
  const panel = document.getElementById('online');
  const variants = panel.querySelector('.variants');
  const status = panel.querySelector('p');
  const widget = panel.querySelector('.widget');
  const [prev, next] = variants.querySelectorAll('button');
  panel.querySelector('a').href = link;
  document.getElementById('backToLibrary').onclick = back;
  if (!valid) {
    status.textContent = 'Use a short word or phrase, or open the dictionary to search directly.';
    return;
  }
  try {
    const response = await fetch('/api/signasl?term=' + encodeURIComponent(slug), {
      signal: AbortSignal.timeout(10500)
    });
    if (!response.ok) throw new Error('Online lookup unavailable');
    const { refs } = await response.json();
    if (!panel.isConnected || !panel.closest('dialog')?.open) return;
    if (!refs.length) {
      status.textContent = 'No embedded video found for “' + term + '”. Try the dictionary link above.';
      return;
    }
    let index = 0;
    function render() {
      const ref = refs[index];
      if (!/^[a-zA-Z0-9_-]{1,64}$/.test(ref)) return;
      const frame = document.createElement('iframe');
      frame.title = 'SignASL video for ' + term;
      frame.referrerPolicy = 'no-referrer';
      frame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox');
      frame.allow = 'fullscreen';
      frame.srcdoc = `<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer">
        <style>body{margin:0;font:15px sans-serif}blockquote{margin:20px 0}a{color:#4355ed}</style>
        <blockquote class="signasldata-embed" data-sd-theme="light" data-vidref="${ref}">
          <a href="https://www.signasl.org/sign/${slug}" target="_blank" rel="noreferrer">Open the video on SignASL if it doesn’t load.</a>
        </blockquote>
        <script async src="https://embed.signasl.org/widgets.js" charset="utf-8"></script>`;
      widget.replaceChildren(frame);
      variants.hidden = refs.length === 1;
      variants.querySelector('span').textContent = 'Video ' + (index+1) + ' of ' + refs.length;
      prev.disabled = index === 0;
      next.disabled = index === refs.length-1;
    }
    status.textContent = '“' + term + '” · Online examples are separate from the offline sequence.';
    prev.onclick = () => { index--; render(); };
    next.onclick = () => { index++; render(); };
    render();
  } catch {
    status.textContent = 'The online lookup is unavailable. Use the dictionary link above or keep fingerspelling offline.';
  }
}
