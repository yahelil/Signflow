import { aliases, phrases, numberNames } from './vocabulary.js';
import englishList from './english-words.json' with { type: 'json' };

const defaultEnglishWords = new Set(englishList);

const variantGroups = [
  ['LIGHT', 'LIGHT-WEIGHT', 'LIGHT-SHINE'],
  ['COOL', 'COOL-WEATHER'],
  ['FALL', 'FALL-DOWN'],
  ['BIG', 'BIG-SIZE'],
  ['CLOSE', 'CLOSE-UP'],
  ['COOK', 'COOK-CHEF'],
  ['EARLY', 'EARLY-TIME'],
  ['EYE', 'EYE-TURN'],
  ['FOOTBALL', 'FOOTBALL-BALL'],
  ['GO', 'GO-IMPERATIVE'],
  ['HERE', 'HERE-HERE'],
  ['HONEY', 'HONEY-NECTAR'],
  ['HUMAN', 'HUMAN-BEING', 'HUMAN-BEINGS'],
  ['KITCHEN', 'KITCHEN-ROOM'],
  ['LONG', 'LONG-TIME', 'LONG-DISTANCE'],
  ['LOOK', 'LOOK-APPEARANCE'],
  ['MENTOR', 'MENTOR-PERSON'],
  ['MODEL', 'MODEL-TYPE'],
  ['MOUTH', 'MOUTH-TALK'],
  ['PASS', 'PASS-THROW'],
  ['PLASTIC', 'PLASTIC-MATERIAL'],
  ['PURPLE', 'PURPLE-COLOR'],
  ['RUN', 'RUN-ARMS'],
  ['SAME', 'SAME-SAME'],
  ['SEE', 'SEE-SEE', 'SEE-WITNESS'],
  ['SEIZE', 'SEIZE-GRAB'],
  ['SHIRT', 'SHIRT-BODY'],
  ['SHORT', 'SHORT-DISTANCE'],
  ['SO', 'SO-SO'],
  ['SWING', 'SWING-ARMS', 'SWING-SEAT'],
  ['TEXT', 'TEXT-PAGER'],
  ['BACK', 'BACK-BODY'],
];

const contractions = {
  "can't": 'can not', cannot: 'can not', "won't": 'will not', "let's": 'let us',
  "shan't": 'will not', "i'm": 'i am', "ain't": 'not'
};
const omitted = new Set('a an the am is are was were be been being do does did of'.split(' '));
const infinitives = new Set(('meet learn see eat drink go play help read work watch sleep ' +
  'travel buy make visit write study practice speak sign cook swim drive walk run talk dance ' +
  'understand teach know live get find come stay take give leave try think say ask').split(' '));

const timeGlosses = new Set([
  'TODAY', 'TOMORROW', 'YESTERDAY', 'NOW', 'LATER', 'BEFORE', 'AFTER', 'SOON',
  'TONIGHT', 'MORNING', 'AFTERNOON', 'EVENING', 'NIGHT', 'ALWAYS', 'SOMETIMES',
  'NEVER', 'OFTEN', 'PAST', 'FUTURE', 'WILL', 'RECENTLY', 'EARLY', 'EARLY-TIME', 'LATE',
  'NEXT-WEEK', 'LAST-WEEK', 'NEXT-YEAR', 'LAST-YEAR', 'EVERY-MORNING',
  'EVERY-NIGHT', 'EVERY-WEEK', 'EVERY-YEAR', 'ALL-DAY', 'ALL-NIGHT', 'LONG-AGO',
  'ONE-WEEK-AGO', 'TWO-DAYS-AGO', 'TWO-YEARS-AGO', 'THREE-YEARS-AGO'
]);

const whGlosses = new Set([
  'WHO', 'WHAT', 'WHAT-PU', 'WHERE', 'WHEN', 'WHY', 'HOW', 'HOW-MANY', 'WHICH'
]);

const pastVerbs = new Set([
  'went', 'did', 'saw', 'ate', 'came', 'made', 'took', 'got', 'gave', 'found',
  'told', 'knew', 'thought', 'felt', 'left', 'kept', 'ran', 'sat', 'stood',
  'spoke', 'wrote', 'read', 'bought', 'brought', 'built', 'caught', 'chose',
  'drank', 'drove', 'fell', 'flew', 'forgot', 'heard', 'held', 'lost', 'met',
  'paid', 'put', 'said', 'sold', 'sent', 'slept', 'spent', 'taught', 'understood',
  'won', 'wore'
]);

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
  if (word === 'what' && Object.hasOwn(clips, 'WHAT-PU')) return 'WHAT-PU';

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

function isEnglishPhrase(gloss, englishWords) {
  const asPhrase = gloss.replace(/-/g, ' ').toLowerCase();
  if (englishWords.has(asPhrase)) return true;

  const parts = gloss.toLowerCase().split('-');
  if (parts.length < 2) return true;
  if (parts.some(p => p.length === 1 || p === 'pu' || /^\d+$/.test(p))) return false;
  return parts.every(p => englishWords.has(p));
}

export function variantsFor(key, clips, englishWords = defaultEnglishWords) {
  if (!key || !clips || !Object.hasOwn(clips, key)) return key ? [key] : [];
  const entry = clips[key];
  const base = key.replace(/(-\d+|-PU)$/, '');
  const list = new Set([key]);

  if (Array.isArray(entry.variants)) {
    for (const v of entry.variants) {
      if (typeof v === 'string' && Object.hasOwn(clips, v)) list.add(v);
    }
  }

  for (const group of variantGroups) {
    if (group.includes(key) || group.includes(base)) {
      for (const v of group) {
        if (Object.hasOwn(clips, v)) list.add(v);
      }
    }
  }

  const prefix = base + '-';
  for (const candidate of Object.keys(clips)) {
    if (candidate === key || list.has(candidate)) continue;
    if (candidate !== base && !candidate.startsWith(prefix)) continue;

    if (candidate === base || !isEnglishPhrase(candidate, englishWords)) {
      list.add(candidate);
    }
  }

  return [...list];
}

export function preferredVariant(keys, signer, clips) {
  if (!keys.length) return null;
  if (signer && clips) {
    const match = keys.find(k => clips[k]?.signer === signer);
    if (match) return match;
  }
  return keys[0];
}

const contextRules = [
  { key: 'FREE', target: 'FREE-S', match: /\b(freedom|set\s+\w*\s*free|break\s+free|born\s+free|you\s*(?:are|'re)\s+free|we\s*(?:are|'re)\s+free|they\s*(?:are|'re)\s+free|he\s*(?:is|'s)\s+free|she\s*(?:is|'s)\s+free|i\s*(?:am|'m)\s+free|are\s+you\s+free|am\s+i\s+free)\b/ },
  { key: 'COOL', target: 'COOL-WEATHER', match: /\b(weather|cold|chilly|breeze|outside|wind|air)\b/ },
  { key: 'LIGHT', target: 'LIGHT-WEIGHT', match: /\b(heavy|weight|carry|bag|box|not\s+heavy|you\s*(?:are|'re)\s+(?:\w+\s+)?light|it\s*(?:is|'s)\s+(?:\w+\s+)?light|she\s*(?:is|'s)\s+(?:\w+\s+)?light|he\s*(?:is|'s)\s+(?:\w+\s+)?light|so\s+light|very\s+light|pretty\s+light)\b/ },
  { key: 'LIGHT', target: 'LIGHT-SHINE', match: /\b(shine|bright|sun|lamp|turn\s+on|bulb)\b/ },
  { key: 'PRETTY', target: 'A-LITTLE-BIT', match: /\bpretty\s+(light|heavy|good|bad|big|small|fast|slow|cold|hot|cool|warm|tall|short|old|young|far|close|easy|hard|nice|tired|busy|hungry|thirsty|happy|sad|smart|funny|late|early|sure|well|fun|loud|quiet|soft|dark|bright|clean|dirty|full|empty)\b/ },
  { key: 'FALL', target: 'FALL-DOWN', match: /\b(down|trip|slip|fell|stumble)\b/ }
];

function applyContextRules(tokens, normalized, clips) {
  for (const rule of contextRules) {
    if (!Object.hasOwn(clips, rule.target) || !rule.match.test(normalized)) continue;
    for (const token of tokens) {
      if (token.key === rule.key) token.key = rule.target;
    }
  }
}

function applyAslWordOrder(tokens) {
  if (tokens.length < 2) return tokens;

  const times = [];
  const wh = [];
  const finish = [];
  const body = [];

  for (const token of tokens) {
    if (timeGlosses.has(token.key)) times.push(token);
    else if (whGlosses.has(token.key)) wh.push(token);
    else if (token.key === 'FINISH') finish.push(token);
    else body.push(token);
  }

  // Flip simple "NOT <word>" into "<word> NOT"
  for (let i = 0; i < body.length - 1; i++) {
    if (body[i].key === 'NOT') {
      [body[i], body[i + 1]] = [body[i + 1], body[i]];
      i++;
    }
  }

  // Flip "GO <destination>" into "<destination> GO"
  for (let i = 0; i < body.length - 1; i++) {
    if (body[i].key === 'GO') {
      [body[i], body[i + 1]] = [body[i + 1], body[i]];
      i++;
    }
  }

  return [...times, ...body, ...finish, ...wh];
}

function getGrammarHints(rawText, tokens) {
  const hints = [];
  const isQuestion = rawText.includes('?');
  const hasWh = tokens.some(t => whGlosses.has(t.key));
  const startsYesNo = /^\s*(do|does|did|is|are|was|were|can|could|will|would|should|have|has)\b/i.test(rawText);

  if (hasWh) {
    hints.push('WH-question: furrow eyebrows');
  } else if (isQuestion || startsYesNo) {
    hints.push('Yes/No question: raise eyebrows');
  }

  return hints;
}

export function translate(text, clips, { aslOrder = true } = {}) {
  const tokens = [], skipped = [], spelled = [], missing = [];
  const normalized = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[’‘]/g, "'").replace(/&/g, ' and ');
  const futureKey = Object.hasOwn(clips, 'WILL') ? 'WILL' : (Object.hasOwn(clips, 'FUTURE') ? 'FUTURE' : null);

  // Never combine a phrase across a clause or sentence boundary.
  for (const clause of normalized.split(/[.!?;,:\n]+/)) {
    const clauseTokens = [];
    const words = (clause.match(/\p{L}+(?:'\p{L}+)*|\p{N}+|\p{S}/gu) || []).flatMap(expand);
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const prev = words[i - 1];
      const next = words[i + 1];

      // Handle "going to" / "gonna" / "will" future tense marker
      if (aslOrder && futureKey && (w === 'gonna' || w === 'will' || (w === 'going' && next === 'to'))) {
        if (!clauseTokens.some(t => timeGlosses.has(t.key))) {
          clauseTokens.push({ key: futureKey, source: w === 'going' ? 'going to' : w });
        }
        if (w === 'going' && next === 'to') i++;
        continue;
      }

      // Handle "already" / "done" as FINISH marker
      if (aslOrder && (w === 'already' || w === 'done') && Object.hasOwn(clips, 'FINISH')) {
        if (!clauseTokens.some(t => t.key === 'FINISH')) {
          clauseTokens.push({ key: 'FINISH', source: w });
        }
        continue;
      }

      const match = compound(words, i, clips);
      if (match) {
        clauseTokens.push({ key: match.key, source: match.source });
        i += match.length - 1;
        continue;
      }
      if (omitted.has(w) || (w === 'to' && (infinitives.has(next) || /^(go|goes|went|going)$/.test(prev)))) {
        skipped.push(w);
        continue;
      }
      if (aslOrder && (pastVerbs.has(w) || (w.length > 3 && /ed$/.test(w))) && Object.hasOwn(clips, 'PAST')) {
        if (!clauseTokens.some(t => timeGlosses.has(t.key))) {
          clauseTokens.push({ key: 'PAST', source: w });
        }
      }
      const key = lookup(w, clips);
      if (key) { clauseTokens.push({ key, source: w }); continue; }
      const chars = w.replaceAll("'", '').toUpperCase();
      if (/^[A-Z]+$/.test(chars)) spelled.push(chars);
      for (const c of chars) {
        const letter = /^[A-Z]$/.test(c);
        const unit = letter ? 'LETTER-' + c : lookup(c, clips);
        if (unit && clips[unit]) clauseTokens.push({ key: unit, source: w, letter });
        else missing.push(c);
      }
    }
    applyContextRules(clauseTokens, clause, clips);
    tokens.push(...(aslOrder ? applyAslWordOrder(clauseTokens) : clauseTokens));
  }

  const hints = aslOrder ? getGrammarHints(text, tokens) : [];
  return { tokens, skipped, spelled, missing, hints };
}