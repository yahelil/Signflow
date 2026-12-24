import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { indexLibrary, searchLibrary } from '../public/library.js';
import { translate } from '../public/translate.js';

const base = new URL('../public/', import.meta.url);
const clips = JSON.parse(readFileSync(new URL('clips.json', base)));
const library = indexLibrary(clips);
const match = (query, category) => searchLibrary(library, query, category).map(item => item.key);
const keys = text => translate(text, clips).tokens.map(t => t.key);

test('library filters partition the catalogue and handle number and letter lookups', () => {
  const categories = ['Words', 'Phrases', 'Numbers', 'Alphabet'];
  const keys = categories.flatMap(category => match('',category));
  assert.deepEqual(keys.sort(), Object.keys(clips).sort());
  assert.equal(match('','Alphabet').length, 26);
  assert.equal(match('x','Alphabet')[0], 'LETTER-X');
  assert.deepEqual(match('','Numbers').slice(0,3), ['ZERO', 'ONE', 'TWO']);
  assert.equal(match('14','Numbers')[0], 'FOURTEEN');
  assert.equal(match('mom')[0], 'MOTHER');
  assert.equal(match('bikE')[0], 'BICYCLE');
  assert.equal(match('  thank  you ','Phrases')[0], 'THANK-YOU');
  assert.deepEqual(match('no-such-clip-here'), []);
});

test('new signs work in sentences, including inflected words and synonyms', () => {
  assert.deepEqual(keys('We visited a museum.'), ['WE','VISIT','MUSEUM']);
  assert.deepEqual(keys('My sister rides a bike.'), ['MY','SISTER','RIDE','BICYCLE']);
  assert.deepEqual(keys('I saw zebras.'), ['I','SEE','ZEBRA']);
  assert.deepEqual(keys('We study English.'), ['WE','STUDY','ENGLISH']);
  assert.deepEqual(keys('14 apples'), ['FOURTEEN','APPLE']);
});

test('longest phrase wins, including numeric units, without crossing sentence boundaries', () => {
  const subset = Object.fromEntries(['TWO','TWO-WEEKS','TWO-WEEKS-AGO','AGO','WEEKS','NEXT','NEXT-WEEK','WEEK']
    .map(key => [key, {}]));
  const mapped = text => translate(text, subset).tokens.map(t => t.key);
  assert.deepEqual(mapped('2 weeks ago, next week.'), ['TWO-WEEKS-AGO','NEXT-WEEK']);
  assert.deepEqual(mapped('Two weeks. Ago.'), ['TWO-WEEKS','AGO']);
  assert.deepEqual(mapped('Next, week'), ['NEXT','WEEK']);
});

test('the catalogue contains one source ID, MP4 and thumbnail per sign', () => {
  const names = Object.keys(clips).sort();
  assert.equal(new Set(Object.values(clips).map(c => c.id)).size, names.length);
  const videos = new URL('clips/', base);
  assert.deepEqual(readdirSync(videos).sort(), names.map(k => k + '.mp4').sort());
  assert.deepEqual(readdirSync(new URL('thumbs/',base)).sort(), names.map(k => k + '.jpg').sort());
  const seen = new Map();
  for (const key of names) {
    const bytes = readFileSync(new URL(key + '.mp4',videos));
    assert.equal(bytes.toString('ascii',4,8),'ftyp',key);
    const digest = createHash('sha256').update(bytes).digest('hex');
    assert.ok(!seen.has(digest), key + ' repeats ' + seen.get(digest));
    seen.set(digest,key);
  }
});

test('phrases and number units resolve to real recordings', () => {
  assert.deepEqual(keys('2 weeks ago. Next week.'), ['TWO-WEEKS-AGO','NEXT-WEEK']);
  assert.deepEqual(keys('New York. High school. Ice cream.'), ['NEW-YORK','HIGH-SCHOOL','ICE-CREAM']);
  assert.deepEqual(keys("I don't know."), ['I','DONT-KNOW']);
  assert.equal(match('high school','Phrases')[0],'HIGH-SCHOOL');
});
