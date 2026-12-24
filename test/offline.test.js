import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createPacks } from '../packs.js';
import { MAP, packURL, SHELL } from '../public/offline-config.js';
import { parseRange } from '../public/ranges.js';

const root = fileURLToPath(new URL('../public/',import.meta.url));

test('byte ranges for video playback and seeking', () => {
  assert.deepEqual(parseRange(null,100),{start:0,end:99});
  assert.deepEqual(parseRange('bytes=0-1',100),{start:0,end:1});
  assert.deepEqual(parseRange('bytes=12-',100),{start:12,end:99});
  assert.deepEqual(parseRange('bytes=-9',100),{start:91,end:99});
  assert.deepEqual(parseRange('bytes=15-105',100),{start:15,end:99});
  for (const range of ['bytes=-','bytes=-0','bytes=101-','bytes=5-4','bytes=1-3,5-8']) {
    assert.equal(parseRange(range,100),null);
  }
});

test('offline shell and media packs cover the complete catalogue', async () => {
  for (const path of SHELL) assert.ok(statSync(root + (path === './' ? 'index.html' : path)).isFile());
  const serve = createPacks(root);
  async function read(path) {
    let body, length;
    await serve(path,{method:'GET'},{
      setHeader(name,value) { if (name === 'Content-Length') length = value; },
      end(data) { body = data; }
    });
    assert.equal(body.length,length);
    return body;
  }
  const {files,sizes} = JSON.parse(await read(MAP));
  const keys = Object.keys(JSON.parse(readFileSync(root + 'clips.json')));
  assert.equal(Object.keys(files).length,keys.length * 2);
  const groups = sizes.map(() => []);
  for (const key of keys) {
    for (const path of ['clips/' + key + '.mp4','thumbs/' + key + '.jpg']) {
      const [group,start,size] = files[path];
      groups[group].push({path,start,size});
    }
  }
  for (const [i,group] of groups.entries()) {
    const pack = await read(packURL(i));
    assert.equal(pack.length,sizes[i]);
    for (const {path,start,size} of group) {
      assert.ok(pack.subarray(start,start+size).equals(readFileSync(root + path)),path);
    }
  }
});
