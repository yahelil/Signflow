import { setupOffline } from './offline.js';
import { showOnline } from './online.js';
import { indexLibrary, openLibrary } from './library.js';
import { translate, variantsFor, preferredVariant } from './translate.js';
import { icon } from './icons.js';
import { SequencePlayer } from './player.js';

const portable = Boolean(document.getElementById('catalogue'));
const $ = id => document.getElementById(id);
const input = $('input'), seek = $('seek'), strip = $('tokens'), modal = document.querySelector('dialog');
document.querySelectorAll('[data-icon]').forEach(i => i.outerHTML = icon(i.dataset.icon));
const waves = Array.from({length:17}, (_, i) =>
  `<path d="M-70 ${95+i*14} C 165 ${-40+i*20},250 ${335-i*9},550 ${210-i*4} M 900 ${250-i*5} C 1090 ${315-i*12},1250 ${-50+i*20},1510 ${75+i*14}"/>`).join('');
document.querySelector('.waves').innerHTML = `<svg viewBox="0 0 1440 460" preserveAspectRatio="none" fill="none" stroke="url(#fade)" stroke-width="1.2"><defs><linearGradient id="fade" gradientUnits="userSpaceOnUse" x2="1440"><stop stop-color="#cdd5ff"/><stop offset=".34" stop-color="#f1f3ff" stop-opacity="0"/><stop offset=".66" stop-color="#f1f3ff" stop-opacity="0"/><stop offset="1" stop-color="#cdd5ff"/></linearGradient></defs>${waves}</svg>`;

let clips, lastText, lastSingle, result, buttons = [], current, history = [], animation;
const player = new SequencePlayer($('player'), update);
const entry = key => 'https://aslsignbank.haskins.yale.edu/dictionary/gloss/' + clips[key].id + '.html';
const label = key => key.replace(/^LETTER-([A-Z])$/, '$1');
const time = t => Math.floor(t/60) + ':' + String(Math.floor(t%60)).padStart(2, '0');
const makeButton = (text, action) => {
  const button = document.createElement('button');
  button.textContent = text;
  button.onclick = action;
  return button;
};

function refreshInput() {
  $('count').textContent = input.value.length + ' / 300';
  $('translate').disabled = !clips || !input.value.trim();
  $('clear').disabled = !input.value;
  $('notice').textContent = lastText !== undefined && input.value !== lastText && player.queue.length
    ? 'Translate to update the video' : '';
}

function build(text, play = true, single = null) {
  if (!clips) return;
  lastSingle = single;
  input.value = lastText = text;
  result = single ? { tokens:[{ key:single, source:text, letter:single.startsWith('LETTER-') }], skipped:[], spelled:[], missing:[] } : translate(text, clips);
  if (play && result.tokens.length && !single) {
    history = [text, ...history.filter(t => t !== text)].slice(0,20);
  }
  $('poster').hidden = play || !result.tokens.length;
  strip.replaceChildren();
  current = null;
  const preferredSigner = (() => {
    const counts = new Map();
    for (const t of result.tokens) {
      const s = clips[t.key]?.signer;
      if (s) counts.set(s, (counts.get(s) || 0) + 1);
    }
    let best = null, max = 0;
    for (const [s, c] of counts) if (c > max) { best = s; max = c; }
    return best;
  })();
  result.tokens = result.tokens.map(token => {
    const variants = variantsFor(token.key, clips);
    const chosen = variants.length > 1 ? preferredVariant(variants, preferredSigner, clips) : token.key;
    return { ...token, key: chosen, variants };
  });
  buttons = result.tokens.map(({ key, source, letter, variants }, index) => {
    if (index) strip.insertAdjacentHTML('beforeend', icon('right'));
    const button = makeButton(label(key), () => {
      player.jump(index, 0, true);
    });
    button.className = 'token';
    button.title = source + ' → ' + (letter ? 'Fingerspell ' : '') + label(key);
    button.setAttribute('aria-label', 'Play from ' + button.title);
    const img = document.createElement('img');
    img.src = 'thumbs/' + key + '.jpg';
    img.loading = 'lazy';
    img.alt = '';
    img.onerror = () => img.hidden = true;
    button.prepend(img);
    const wrap = document.createElement('div');
    wrap.className = 'tokenWrap';
    wrap.append(button);
    if (variants.length > 1) {
      const swap = makeButton('⇄ Switch', e => {
        e.stopPropagation();
        const cur = variants.indexOf(result.tokens[index].key);
        const nextKey = variants[(cur + 1) % variants.length];
        result.tokens[index] = { ...result.tokens[index], key: nextKey };
        player.load(result.tokens, clips, true);
        player.jump(index, 0, true);
        button.lastChild.textContent = label(variants[0]);
        img.src = 'thumbs/' + nextKey + '.jpg';
      });
      swap.className = 'swapVariant';
      swap.title = 'Switch sign variant (' + variants.length + ' options)';
      swap.setAttribute('aria-label', swap.title);
      wrap.append(swap);
    }
    strip.append(wrap);
    return button;
  });
  $('signCount').textContent = buttons.length + (buttons.length === 1 ? ' sign' : ' signs');
  strip.scrollLeft = 0;
  if (!buttons.length) strip.textContent = text ? 'No playable signs found.' : 'Your signs will appear here.';
  player.load(result.tokens, clips, play);
  refreshInput();
  if (!buttons.length && text) $('notice').textContent = 'Try a word or a different sentence.';
  updateScroll();
}

function updateScroll() {
  const controls = document.querySelector('.scrollTools');
  controls.hidden = strip.scrollWidth <= strip.clientWidth + 1;
  $('previous').disabled = strip.scrollLeft <= 1;
  $('next').disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
}
new ResizeObserver(updateScroll).observe(strip);
strip.onscroll = updateScroll;
$('previous').onclick = () => strip.scrollBy({left:-strip.clientWidth*.75, behavior:'smooth'});
$('next').onclick = () => strip.scrollBy({left:strip.clientWidth*.75, behavior:'smooth'});

function tick() {
  const seconds = player.elapsed;
  const scaled = seconds / player.rate;
  $('elapsed').textContent = time(player.finished ? Math.max(1, scaled) : scaled);
  seek.value = seconds;
  seek.style.setProperty('--progress', (seconds / (player.total || 1) * 100) + '%');
  if (player.playing) animation = requestAnimationFrame(tick);
}

function update() {
  const item = player.queue[player.index];
  const failed = item && player.failed.has(item.key);
  $('empty').hidden = !!item && !failed;
  $('empty').textContent = failed ? 'Clip unavailable · ' + label(item.key) : 'Translate a sentence to see it signed.';
  $('badge').hidden = !item;
  document.querySelector('.controls').hidden = !item;
  $('surface').disabled = !item;
  $('loop').disabled = !item;
  if (item) {
    if (player.playing || player.elapsed > 0 || failed) $('poster').hidden = true;
    $('badge').textContent = item.letter ? 'FS · ' + label(item.key) : item.key;
    $('badge').href = entry(item.key);
    const helpTerm = !item.letter ? (item.source || label(item.key)).toLowerCase().replace(/[^a-z]/g, '') : '';
    const badgeHelp = $('badgeHelp');
    badgeHelp.hidden = !helpTerm;
    if (helpTerm) {
      badgeHelp.href = `https://www.lifeprint.com/asl101/pages-signs/${helpTerm[0]}/${helpTerm}.htm`;
    }
    const active = buttons[player.index];
    if (current !== active) {
      current?.removeAttribute('aria-current');
      active.setAttribute('aria-current','true');
      current = active;
      const bounds = strip.getBoundingClientRect(), box = active.getBoundingClientRect();
      if (box.right > bounds.right || box.left < bounds.left) strip.scrollLeft += box.left - bounds.left - 6;
    }
    current.classList.toggle('failed', failed);
  }
  const details = [];
  if (result.spelled.length) details.push('Fingerspelled · ' + result.spelled.join(', '));
  if (result.missing.length) details.push('No clip for ' + result.missing.join(' '));
  if (player.failed.size) {
    details.push('Unavailable clips · ' + [...player.failed].join(', '));
    if (portable) details.push('Extract the entire ZIP and keep Media beside Signflow.html.');
  }
  const note = $('details');
  const summary = details.join('   /   ');
  if (note.dataset.summary !== summary) {
    note.dataset.summary = summary;
    note.textContent = summary;
    if (!portable && navigator.onLine) for (const term of new Set(result.spelled)) {
      if (term.length > 64) continue;
      const button = makeButton('Find ' + term + ' on SignASL', () => online(term));
      button.className = 'onlineSearch';
      note.append(' ',button);
    }
  }
  $('details').hidden = !details.length;
  $('play').innerHTML = icon(player.playing ? 'pause' : 'play');
  $('play').title = player.playing ? 'Pause' : 'Play';
  $('play').setAttribute('aria-label', $('play').title);
  $('surface').setAttribute('aria-label', $('play').title + ' video');
  $('duration').textContent = time(Math.max(1, player.total / player.rate));
  seek.max = player.total || 1;
  cancelAnimationFrame(animation);
  tick();
}

input.oninput = () => { if (player.playing) player.pause(); refreshInput(); };
input.onkeydown = e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('editor').requestSubmit(); }
};
$('editor').onsubmit = e => {
  e.preventDefault();
  if (input.value.trim()) build(input.value, true, input.value === lastText ? lastSingle : null);
};
$('clear').onclick = () => { build('', false); input.focus(); };
const sentencePool = [
  'Good morning!',
  'Thank you!',
  'I love you.',
  'How are you?',
  'Nice to meet you.',
  'What is your name?',
  'Please help me.',
  'Have a good day!',
  'See you later!',
  'I am sorry.',
  'Where is the bathroom?',
  'I understand.'
];
function randomTryOption(used) {
  const pickSentence = Math.random() < 0.5;
  if (pickSentence) {
    const available = sentencePool.filter(s => !used.has(s));
    if (available.length) return available[Math.floor(Math.random() * available.length)];
  }
  if (!clips) return null;
  const keys = Object.keys(clips).filter(k => !k.startsWith('LETTER-'));
  for (let i = 0; i < 20 && keys.length; i++) {
    const key = keys[Math.floor(Math.random() * keys.length)];
    const phrase = key.toLowerCase().replace(/-/g, ' ');
    const text = phrase[0].toUpperCase() + phrase.slice(1);
    if (!used.has(text)) return text;
  }
  return null;
}
document.querySelectorAll('[data-text]').forEach(btn => btn.onclick = () => {
  const chosen = btn.dataset.text;
  build(chosen);
  const used = new Set([...document.querySelectorAll('[data-text]')].map(b => b.dataset.text));
  const next = randomTryOption(used);
  if (next) {
    btn.dataset.text = next;
    btn.textContent = next.replace(/[.!?]+$/, '');
  }
});
$('play').onclick = $('surface').onclick = () => player.toggle();
$('replay').onclick = () => player.jump(0, 0, true);
seek.oninput = () => { $('poster').hidden = true; player.seek(seek.valueAsNumber); };
$('loop').onclick = () => {
  player.loop = !player.loop;
  $('loop').setAttribute('aria-checked', player.loop);
};
function rates(open) {
  $('speeds').hidden = !open;
  $('rate').setAttribute('aria-expanded',open);
}
for (const speed of [.5, .75, 1, 1.25, 1.5, 2]) {
  const btn = makeButton(speed + '×', () => {
    player.rate = speed;
    if (player.active) player.active.playbackRate = speed;
    $('rate').innerHTML = speed + '×' + icon('down');
    for (const option of $('speeds').children) option.setAttribute('aria-pressed', option === btn);
    rates(false);
    update();
    $('rate').focus();
  });
  btn.setAttribute('aria-pressed',speed === 1);
  $('speeds').append(btn);
}
$('rate').onclick = () => rates($('speeds').hidden);
document.addEventListener('click', e => { if (!e.target.closest('.speed')) rates(false); });

function fullIcon() {
  const full = document.fullscreenElement || $('player').classList.contains('expanded');
  $('fullscreen').innerHTML = icon(full ? 'shrink' : 'expand');
  $('fullscreen').title = full ? 'Exit fullscreen' : 'Fullscreen';
  $('fullscreen').setAttribute('aria-label', $('fullscreen').title);
}
document.onfullscreenchange = fullIcon;
$('fullscreen').onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  const el = $('player');
  if (el.classList.contains('expanded')) el.classList.remove('expanded');
  else {
    try { await el.requestFullscreen(); }
    catch { el.classList.add('expanded'); }
  }
  fullIcon();
};
document.addEventListener('keydown', e => {
  if (modal.open) return;
  if (e.key === 'Escape') {
    rates(false);
    $('player').classList.remove('expanded');
    fullIcon();
  }
  if (e.target.closest('input,textarea,button,a')) return;
  if (e.code === 'Space') { e.preventDefault(); player.toggle(); }
});

function show(title, content) {
  if (player.playing) player.pause();
  $('dialog-title').textContent = title;
  $('content').innerHTML = content;
  modal.showModal();
}
$('close').onclick = () => modal.close();
modal.onclick = e => {
  if (e.target !== modal) return;
  const r = modal.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
};
$('history').onclick = () => {
  show('History', '<p>' + (history.length ? 'Your last translations in this tab. Reloading clears them.' : 'Your translations will appear here until you reload the page.') + '</p><div class="historyList"></div>');
  for (const text of history) document.querySelector('.historyList').append(makeButton(text, () => {
    modal.close();
    build(text);
  }));
  if (history.length) {
    const clear = makeButton('Clear history', () => { history = []; modal.close(); });
    clear.className = 'textButton';
    $('content').append(clear);
  }
};
let library;
function online(term) {
  showOnline(term, show, () => browse(term));
}
modal.addEventListener('close', () => {
  if (!modal.open) $('content').replaceChildren();
});
$('library').onclick = () => browse();
function browse(query = '') {
  if (!clips) return;
  library ??= indexLibrary(clips);
  openLibrary(library, show, (name, key) => {
    modal.close();
    build(name, true, key);
  }, portable || !navigator.onLine ? null : online, query);
}
$('help').onclick = () => {
  show('How it works', `<p><strong>Enter English.</strong> Select Translate or press Ctrl/⌘ + Enter. Common contractions are expanded and words like “the” and “are” may be dropped. Some phrases, such as “thank you”, use a single sign.</p>
    <p><strong>Follow the signs.</strong> The uppercase labels are glosses, short names for individual signs. Select a sign to play from there. Unrecognized words use separate letter clips marked FS. The sign for a word can vary with context.</p>
    <p><strong>Control playback.</strong> Use the space bar to play or pause outside of controls. Drag the timeline to seek, change speed with 1× or loop the sequence.</p>
    <p><strong>Limitations.</strong> The sequence generally follows English word order. Isolated signs from different people cannot convey all ASL grammar, facial cues or transitions. Check meanings with a fluent signer before relying on them.</p>
    <p>Translation and playback stay local. ${portable
      ? 'Keep Signflow.html and its Media folder together. Only external credit links need internet access.'
      : 'For more examples when connected, search the library and choose SignASL online. Only that lookup term is sent to the dictionary. Its embedded videos play separately.'}</p>`);
};
$('sources').onclick = () => {
  show('Clip sources', `<p>Video and stills from <a href="https://aslsignbank.haskins.yale.edu/about/conditions/" target="_blank" rel="noopener">ASL Signbank</a> (ASL Signbank, 2026), an annotation resource. The original recordings were trimmed, muted and re-encoded. Clips, stills and sequences are shared under <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a> for noncommercial use.</p>
    <p><strong>Current sequence</strong></p><div class="sourceList"></div>
    <p>Hochgesang, J. A., Crasborn, O., &amp; Lillo-Martin, D. (2017–2026). <em>ASL Signbank.</em> <a href="https://doi.org/10.6084/m9.figshare.9741788" target="_blank" rel="noopener">doi:10.6084/m9.figshare.9741788</a></p>`);
  if (result?.skipped.length) {
    const note = document.createElement('p');
    note.textContent = 'Words omitted by the mapping rules · ' + result.skipped.join(', ');
    document.querySelector('.sourceList').before(note);
  }
  const list = document.querySelector('.sourceList');
  for (const key of new Set(player.queue.map(t => t.key))) {
    const link = document.createElement('a');
    link.href = entry(key);
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = key + ' (' + clips[key].gloss + ')';
    list.append(link);
  }
  if (!list.childElementCount) list.textContent = 'No signs selected.';
};
async function start() {
  try {
    clips = portable
      ? JSON.parse(document.getElementById('catalogue').textContent)
      : await (await fetch('clips.json')).json();
    build(input.value, false);
    setupOffline({ portable, show, clips });
  } catch (e) {
    console.error(e);
    $('notice').textContent = portable
      ? 'Open Signflow.html from the extracted folder.'
      : 'Library unavailable. Reconnect and reload Signflow.';
    $('library').disabled = true;
  }
}
// Drag-and-drop panel reordering (saved in localStorage)
const ws = document.getElementById('workspace') || document.querySelector('.workspace');
if (ws) {
  const ORDER_KEY = 'signflow-panel-order';
  const applyOrder = order => {
    for (const id of order) {
      const el = ws.querySelector(`[data-panel="${id}"]`);
      if (el) ws.appendChild(el);
    }
  };
  try {
    const saved = JSON.parse(localStorage.getItem(ORDER_KEY) || 'null');
    if (Array.isArray(saved) && saved.length === 3) applyOrder(saved);
  } catch {}

  let dragged = null;
  ws.addEventListener('dragstart', e => {
    if (e.target.closest('textarea,input,button,a,#seek')) {
      e.preventDefault();
      return;
    }
    const panel = e.target.closest('[data-panel]');
    if (!panel || panel.parentElement !== ws) return;
    dragged = panel;
    panel.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', panel.dataset.panel);
  });

  ws.addEventListener('dragover', e => {
    const target = e.target.closest('[data-panel]');
    if (!dragged || !target || target === dragged || target.parentElement !== ws) return;
    e.preventDefault();
    target.classList.add('drag-over');
  });

  ws.addEventListener('dragleave', e => {
    const target = e.target.closest('[data-panel]');
    if (target) target.classList.remove('drag-over');
  });

  ws.addEventListener('drop', e => {
    const target = e.target.closest('[data-panel]');
    if (!dragged || !target || target === dragged || target.parentElement !== ws) return;
    e.preventDefault();
    target.classList.remove('drag-over');

    // Swap the two panels in DOM order
    const kids = [...ws.children].filter(el => el.hasAttribute('data-panel'));
    const i = kids.indexOf(dragged);
    const j = kids.indexOf(target);
    [kids[i], kids[j]] = [kids[j], kids[i]];
    kids.forEach(el => ws.appendChild(el));

    localStorage.setItem(ORDER_KEY, JSON.stringify(kids.map(el => el.dataset.panel)));
  });

  ws.addEventListener('dragend', () => {
    if (dragged) dragged.classList.remove('dragging');
    ws.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
    dragged = null;
  });
}
start();
