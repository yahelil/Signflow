import test from 'node:test';
import assert from 'node:assert/strict';
import { findEmbeds, slugFor } from '../signasl.js';

test('online lookups accept short dictionary terms, never arbitrary URLs or paths', () => {
  assert.equal(slugFor(' Ice Cream '), 'ice-cream');
  assert.equal(slugFor("Don't know"), 'dont-know');
  for (const invalid of ['','..','https://example.org','night?q=other','../a','x'.repeat(65)]) {
    assert.equal(slugFor(invalid),'');
  }
});

test('online lookup extracts only distinct widget references', () => {
  const page = '<a data-videoref="abc123"></a><a data-videoref="abc123"></a>' +
    '<a data-videoref="bad/../../"></a><a data-videoref="xy320"></a>';
  assert.deepEqual(findEmbeds(page),['abc123','xy320']);
  assert.deepEqual(findEmbeds('<p>No results</p>'),[]);
});
