import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { translate } from '../public/translate.js';

const clips = JSON.parse(readFileSync(new URL('../public/clips.json', import.meta.url)));
const keys = text => translate(text, clips).tokens.map(t => t.key);

test('maps the default and example prompts', () => {
  assert.deepEqual(keys('Hello, how are you today?'), ['HELLO','HOW','YOU','TODAY']);
  assert.deepEqual(keys('Good morning!'), ['GOOD','MORNING']);
  assert.deepEqual(keys('Thank you!'), ['THANK-YOU']);
  assert.deepEqual(keys('I love you.'), ['I-LOVE-YOU']);
});

test('expands contractions, keeps negation, and matches phrases within boundaries', () => {
  assert.deepEqual(keys("I'm happy. I don’t like apples!"), ['I','HAPPY','I','DONT-LIKE','APPLE']);
  assert.deepEqual(keys('You’re welcome!'), ['WELCOME']);
  assert.deepEqual(keys("I can't go."), ['I','CAN','NOT','GO']);
  assert.deepEqual(keys('I love. You know?'), ['I','LOVE','YOU','KNOW']);
  assert.deepEqual(keys('How many books?'), ['HOW-MANY','BOOK']);
  assert.deepEqual(keys('They’re running to school.'), ['THEY','RUN','TO','SCHOOL']);
});

test('fingerspells unfamiliar words, keeps repeats and reports unavailable characters', () => {
  const result = translate('Zöe, zoo 23 🐈', clips);
  assert.deepEqual(result.spelled, ['ZOE','ZOO']);
  assert.deepEqual(result.missing, ['🐈']);
  assert.deepEqual(result.tokens.map(t => t.key), [
    'LETTER-Z','LETTER-O','LETTER-E','LETTER-Z','LETTER-O','LETTER-O','TWENTY-THREE'
  ]);
  assert.deepEqual(translate('Joe', {}).missing, ['J','O','E']);
  assert.deepEqual(keys('   ...   '), []);
  assert.deepEqual(translate('The cat is tired.', clips).skipped, ['the','is']);
});

test('all 26 letters and all manifest files are bundled', () => {
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') assert.ok(clips['LETTER-' + ch]);
  for (const [key, clip] of Object.entries(clips)) {
    assert.match(key, /^[A-Z-]+$/);
    assert.ok(Number.isInteger(clip.id) && clip.gloss && clip.duration > 0);
    for (const path of ['clips/' + key + '.mp4', 'thumbs/' + key + '.jpg']) {
      assert.ok(statSync(new URL('../public/' + path, import.meta.url)).size > 0, path);
    }
  }
});
