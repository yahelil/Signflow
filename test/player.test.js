import test from 'node:test';
import assert from 'node:assert/strict';
import { SequencePlayer } from '../public/player.js';

globalThis.requestAnimationFrame ??= () => 1;
globalThis.cancelAnimationFrame ??= () => {};

function makeVideo() {
  const classes = new Set();
  const listeners = new Map();
  return {
    muted: false,
    dataset: {},
    src: '',
    currentTime: 0,
    duration: 2,
    readyState: 1,
    playbackRate: 1,
    paused: true,
    ended: false,
    error: null,
    classList: {
      add: c => classes.add(c),
      remove: c => classes.delete(c),
      contains: c => classes.has(c)
    },
    addEventListener: (ev, fn) => listeners.set(ev, fn),
    removeEventListener: ev => listeners.delete(ev),
    load() {
      this.readyState = 0;
      this.currentTime = 0;
    },
    fireMetadata() {
      this.readyState = 2;
      for (const ev of ['loadedmetadata', 'canplay']) {
        const fn = listeners.get(ev);
        listeners.delete(ev);
        if (fn) fn();
      }
    },
    play() {
      this.paused = false;
      return Promise.resolve();
    },
    pause() {
      this.paused = true;
    }
  };
}

function makePlayer() {
  const videos = [makeVideo(), makeVideo()];
  let updates = 0;
  const player = new SequencePlayer(
    { querySelectorAll: () => videos },
    () => { updates++; }
  );
  return { player, videos, getUpdates: () => updates };
}

test('switches between two signs and replays cleanly', async () => {
  const { player, videos } = makePlayer();
  const clips = { HELLO: { duration: 2 }, WORLD: { duration: 2 } };
  player.load([{ key: 'HELLO' }, { key: 'WORLD' }], clips, true);
  assert.equal(player.index, 0);
  assert.equal(player.playing, true);

  videos[0].fireMetadata();
  videos[1].fireMetadata();
  assert.ok(videos[0].classList.contains('visible'));
  player.advance();
  assert.equal(player.index, 1);
  assert.equal(player.active, videos[1]);
  assert.ok(videos[1].classList.contains('visible'));
  assert.ok(!videos[0].classList.contains('visible'));

  player.advance();
  assert.equal(player.finished, true);
  assert.equal(player.playing, false);

  player.jump(0, 0, true);
  assert.equal(player.finished, false);
  assert.equal(player.playing, true);
  assert.equal(player.index, 0);
  assert.equal(player.active.currentTime, 0);
});

test('seek clamps out-of-range values without crashing', () => {
  const { player } = makePlayer();
  player.load([{ key: 'A' }], { A: { duration: 0.01 } }, false);
  player.seek(-5);
  assert.equal(player.index, 0);
  player.seek(10);
  assert.equal(player.index, 0);
});

test('trims total duration for multi-sign sequences', () => {
  const { player } = makePlayer();
  player.load([{ key: 'A' }, { key: 'B' }], { A: { duration: 2 }, B: { duration: 2 } }, false);
  assert.ok(player.total < 4, `expected trimmed total < 4, got ${player.total}`);
});
