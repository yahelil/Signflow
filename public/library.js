import { icon } from './icons.js';
import { numberNames, aliases, phrases } from './vocabulary.js';

const numericKeys = new Map(Object.entries(numberNames).map(([digits, key]) => [key, Number(digits)]));
const normalize = value => value.toLowerCase().replace(/[’']/g, '').replace(/[-\s]+/g,' ').trim();

function group(key) {
  if (/^LETTER-[A-Z]$/.test(key)) return 'Alphabet';
  if (numericKeys.has(key)) return 'Numbers';
  return key.includes('-') ? 'Phrases' : 'Words';
}

function displayName(key) {
  if (/^LETTER-[A-Z]$/.test(key)) return 'Letter ' + key.at(-1);
  const name = key.replace(/^DONT-/, "DON'T-").replaceAll('-', ' ').toLowerCase();
  return name.charAt(0).toUpperCase() + name.slice(1);
}

// Build once. Only a page of results ever needs image elements.
export function indexLibrary(clips) {
  const vocab = new Map();
  for (const [name, key] of Object.entries({...aliases, ...phrases, ...numberNames})) {
    if (!vocab.has(key)) vocab.set(key, []);
    vocab.get(key).push(normalize(name));
  }
  return Object.keys(clips).sort().filter(key => {
    const match = key.match(/^(.+)-(\d+|PU)$/);
    return !(match && Object.hasOwn(clips, match[1]));
  }).map(key => {
    const name = displayName(key);
    const terms = [normalize(name), ...(vocab.get(key) || []), normalize(clips[key].gloss)];
    return { key, name, terms, group: group(key) };
  });
}

export function searchLibrary(index, search, category = 'All') {
  const query = normalize(search);
  const matches = [];
  for (const item of index) {
    if (category !== 'All' && item.group !== category) continue;
    const { terms } = item;
    let rank;
    if (!query || terms[0] === query) rank = 0;
    else if (item.group === 'Alphabet' && item.key.at(-1).toLowerCase() === query) rank = 1;
    else if (terms.includes(query)) rank = 2;
    else if (terms[0].startsWith(query)) rank = 3;
    else if (terms.some(term => term.includes(query))) rank = 4;
    else continue;
    matches.push({ item, rank });
  }
  return matches.sort((a,b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    if (category === 'Numbers') return numericKeys.get(a.item.key) - numericKeys.get(b.item.key);
    return 0;
  }).map(match => match.item);
}

export function openLibrary(index, show, select, online, initialQuery = '') {
  const pageSize = 12;
  let page = 0, category = 'All', matches;
  show('Sign library', `
    <div id="libraryPanel">
      <input type="search" id="search" maxlength="64" placeholder="Search signs, phrases or numbers" aria-label="Search signs" autocomplete="off">
      <div class="filters" role="group" aria-label="Filter signs"></div>
      <div class="libraryList"></div>
      <button class="onlineSearch" hidden>Look up this term on SignASL online</button>
      <div class="libraryFooter">
        <span role="status" id="resultsCount"></span>
        <button aria-label="Previous page">${icon('left')}</button>
        <button aria-label="Next page">${icon('right')}</button>
      </div>
    </div>`);
  const search = document.getElementById('search');
  const list = document.querySelector('.libraryList');
  search.value = initialQuery;
  const onlineButton = document.querySelector('.onlineSearch');
  onlineButton.onclick = () => online(search.value.trim());
  const filters = document.querySelector('.filters');
  const [previous, next] = document.querySelectorAll('.libraryFooter button');

  function renderPage() {
    list.replaceChildren();
    const first = page * pageSize;
    const last = Math.min(first + pageSize, matches.length);
    for (const {key, name} of matches.slice(first, last)) {
      const button = document.createElement('button');
      const img = document.createElement('img');
      img.src = 'thumbs/' + key + '.jpg';
      img.alt = '';
      img.onerror = () => img.hidden = true;
      button.append(img, name);
      button.title = 'Play ' + name;
      button.onclick = () => select(name, key);
      list.append(button);
    }
    list.scrollTop = 0;
    if (!last) list.textContent = 'No matching clips. Try another word or use fingerspelling in the text box.';
    previous.disabled = !page;
    next.disabled = last === matches.length;
    const total = matches.length.toLocaleString('en-US');
    document.getElementById('resultsCount').textContent = last
      ? `${first + 1}–${last} of ${total} ${matches.length === 1 ? 'sign' : 'signs'}`
      : '0 signs';
  }

  function refresh() {
    page = 0;
    for (const button of filters.children) button.setAttribute('aria-pressed', button.textContent === category);
    onlineButton.hidden = !online || !search.value.trim();
    matches = searchLibrary(index, search.value, category);
    renderPage();
  }

  for (const group of ['All','Words','Phrases','Numbers','Alphabet']) {
    const filter = document.createElement('button');
    filter.textContent = group;
    filter.onclick = () => { category = group; refresh(); };
    filters.append(filter);
  }
  previous.onclick = () => { page--; renderPage(); };
  next.onclick = () => { page++; renderPage(); };
  search.oninput = refresh;
  search.onkeydown = event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      list.querySelector('button')?.click();
    }
  };
  refresh();
  search.focus();
}
