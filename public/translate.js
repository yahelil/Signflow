import { aliases, phrases, numberNames } from './vocabulary.js';

const contractions = {
  "can't": 'can not', cannot: 'can not', "won't": 'will not', "let's": 'let us',
  "shan't": 'will not', "i'm": 'i am', "ain't": 'not'
};
const omitted = new Set('a an the am is are was were be been being do does did of'.split(' '));
const infinitives = new Set(('meet learn see eat drink go play help read work watch sleep ' +
  'travel buy make visit write study practice speak sign cook swim drive walk run talk dance ' +
  'understand teach know live get find come stay take give leave try think say ask').split(' '));

function expand(word) {
  if (Object.hasOwn(contractions, word)) return contractions[word].split(' ');
  return word.replace(/n't$/, ' not').replace(/'re$/, ' are').replace(/'ll$/, ' will')
    .replace(/'ve$/, ' have').replace(/'s$/, ' is').replace(/'d$/, ' would').split(' ');
}

// Try a base form only after an exact match. Some related words have different signs.
function roots(word) {
  const forms = [word];
  if (word.length < 4) return forms;
  if (/i(es|ed)$/.test(word)) forms.push(word.slice(0,-3) + 'y');
  if (/s$/.test(word) && !/ss$/.test(word)) forms.push(word.slice(0,-1));
  if (/(ches|shes|ses|xes|zes|oes)$/.test(word)) forms.push(word.slice(0,-2));
  if (/(ing|ed)$/.test(word)) {
    const stem = word.replace(/(ing|ed)$/, '');
    if (stem.length > 1) forms.push(stem, stem + 'e', stem.replace(/(.)\1$/, '$1'));
  }
  return forms;
}

function lookup(word, clips) {
  for (const form of roots(word)) {
    const exact = form.toUpperCase();
    if (Object.hasOwn(clips, exact)) return exact;
    const key = numberNames[form] || aliases[form];
    if (typeof key === 'string' && Object.hasOwn(clips, key)) return key;
  }
}

function compound(words, start, clips) {
  // Longest phrase first. A digit can participate in a phrase like "2 weeks".
  for (let length = Math.min(6, words.length - start); length >= 2; length--) {
    const slice = words.slice(start, start + length);
    const source = slice.join(' ');
    const key = slice.map(w => Object.hasOwn(numberNames, w) ? numberNames[w] : w.toUpperCase()).join('-');
    if (clips[key]) return { key, source, length };
    const alias = phrases[source];
    if (alias && clips[alias]) return { key:alias, source, length };
  }
}

export function translate(text, clips) {
  const tokens = [], skipped = [], spelled = [], missing = [];
  const normalized = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[’‘]/g, "'").replace(/&/g, ' and ');

  // Never combine a phrase across a clause or sentence boundary.
  for (const clause of normalized.split(/[.!?;,:\n]+/)) {
    const words = (clause.match(/\p{L}+(?:'\p{L}+)*|\p{N}+|\p{S}/gu) || []).flatMap(expand);
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const match = compound(words, i, clips);
      if (match) {
        tokens.push({ key:match.key, source:match.source });
        i += match.length - 1;
        continue;
      }
      if (omitted.has(w) || (w === 'to' && infinitives.has(words[i+1]))) {
        skipped.push(w);
        continue;
      }
      const key = lookup(w, clips);
      if (key) { tokens.push({key, source:w}); continue; }
      const chars = w.replaceAll("'", '').toUpperCase();
      if (/^[A-Z]+$/.test(chars)) spelled.push(chars);
      for (const c of chars) {
        const letter = /^[A-Z]$/.test(c);
        const unit = letter ? 'LETTER-' + c : lookup(c, clips);
        if (unit && clips[unit]) tokens.push({key:unit, source:w, letter});
        else missing.push(c);
      }
    }
  }
  return { tokens, skipped, spelled, missing };
}
