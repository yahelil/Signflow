// Alternate video surfaces so the next MP4 can buffer while the current sign plays.
const HEAD_TRIM = 0.3;
const TAIL_TRIM = 0.65;
const FADE_MS = 160;

export class SequencePlayer {
  constructor(container, update) {
    this.videos = [...container.querySelectorAll('video')];
    this.update = update;
    this.rate = 1;
    this.loop = false;
    this.queue = [];
    this.attempt = 0;
    this.failed = new Set();
    this.seekHandlers = new WeakMap();
    this.trimFrame = null;
    this.fadeTimers = new WeakMap();
    this.videos.forEach(video => {
      video.muted = true;
      video.onended = () => {
        if (video === this.active && video.ended && this.playing) this.advance();
      };
      video.onerror = () => {
        if (video === this.active && video.error) this.fail();
      };
    });
  }

  headOffset(index) {
    if (index <= 0) return 0;
    const item = this.queue[index];
    if (!item || item.letter || item.duration <= 1.2) return 0;
    return HEAD_TRIM;
  }

  effectiveDuration(index, duration) {
    const item = this.queue[index];
    const head = this.headOffset(index);
    const hasTail = index + 1 < this.queue.length && !(item?.letter || duration <= 1.2);
    const raw = hasTail ? Math.max(0.25, duration - TAIL_TRIM) : duration;
    return Math.max(0.15, raw - head);
  }

  watchTrim() {
    cancelAnimationFrame(this.trimFrame);
    const check = () => {
      if (!this.playing || !this.active || this.finished) return;
      const item = this.queue[this.index];
      const hasNext = this.index + 1 < this.queue.length || this.loop;
      if (hasNext && item && !item.letter) {
        const duration = Number.isFinite(this.active.duration) && this.active.duration > 0
          ? this.active.duration
          : item.duration || 0;
        if (duration > 1.2 && this.active.currentTime >= Math.max(0.25, duration - TAIL_TRIM)) {
          this.advance();
          return;
        }
      }
      this.trimFrame = requestAnimationFrame(check);
    };
    this.trimFrame = requestAnimationFrame(check);
  }

  setTime(video, offset) {
    const prev = this.seekHandlers.get(video);
    if (prev) {
      video.removeEventListener('loadedmetadata', prev);
      this.seekHandlers.delete(video);
    }
    if (video.readyState >= 1) {
      try { video.currentTime = offset; } catch {}
    } else {
      const onReady = () => {
        this.seekHandlers.delete(video);
        try { video.currentTime = offset; } catch {}
      };
      this.seekHandlers.set(video, onReady);
      video.addEventListener('loadedmetadata', onReady, { once: true });
    }
  }

  load(tokens, clips, play) {
    this.pause(false);
    this.active = null;
    this.failed.clear();
    this.total = 0;
    this.queue = tokens.map((token, index) => {
      const start = this.total;
      const { duration } = clips[token.key];
      const noTrim = Boolean(token.letter || duration <= 1.2);
      const head = !noTrim && index > 0 ? HEAD_TRIM : 0;
      const hasTail = !noTrim && index + 1 < tokens.length;
      const playable = Math.max(0.15, (hasTail ? Math.max(0.25, duration - TAIL_TRIM) : duration) - head);
      this.total += playable;
      return { ...token, start, duration, playable };
    });
    this.index = -1;
    this.finished = false;
    this.playing = play && this.queue.length > 0;
    this.jump(0);
  }

  prepare(video, key) {
    if (video.dataset.key !== key || video.error) {
      video.dataset.key = key;
      video.src = 'clips/' + key + '.mp4';
      video.load();
    }
  }

  jump(index, offset = 0, play = this.playing) {
    if (!this.queue.length) return this.update();
    const safeIndex = Math.max(0, Math.min(index, this.queue.length - 1));
    this.playing = play;
    clearTimeout(this.stall);
    this.finished = false;
    const item = this.queue[safeIndex];
    const outgoing = this.active;
    const video = this.videos.find(v => v.dataset.key === item.key) ||
      this.videos.find(v => v !== outgoing);
    this.index = safeIndex;
    this.active = video;
    this.prepare(video, item.key);
    this.setTime(video, offset);
    video.playbackRate = this.rate;
    const other = this.videos.find(v => v !== video);
    const reveal = () => {
      if (this.active !== video) return;
      video.classList.add('visible');
      other.classList.remove('visible');
      if (outgoing && outgoing !== video) outgoing.pause();
    };
    if (video.readyState >= 1) reveal();
    else video.addEventListener('canplay', reveal, { once: true });
    const next = this.queue[safeIndex + 1] || this.queue[0];
    if (next.key !== item.key) {
      this.prepare(other, next.key);
      const nextHead = this.headOffset(safeIndex + 1 < this.queue.length ? safeIndex + 1 : 0);
      if (other.currentTime !== nextHead) this.setTime(other, nextHead);
    }
    if (this.playing) this.play();
    else this.update();
  }

  get elapsed() {
    if (this.finished) return this.total;
    const item = this.queue[this.index];
    if (!this.active || !item) return 0;
    const head = this.headOffset(this.index);
    return item.start + Math.max(0, this.active.currentTime - head);
  }

  seek(seconds) {
    if (!this.queue.length) return;
    const time = Math.max(0, Math.min(seconds, Math.max(0, this.total - .02)));
    const found = this.queue.findLastIndex(item => item.start <= time);
    const index = found >= 0 ? found : 0;
    this.jump(index, Math.max(0, time - this.queue[index].start));
  }

  play() {
    if (!this.queue.length) return;
    this.playing = true;
    if (this.finished) return this.jump(0);
    const video = this.active;
    if (video.error) return this.fail();
    const ticket = ++this.attempt;
    clearTimeout(this.stall);
    this.stall = setTimeout(() => this.fail(), 10000);
    video.playbackRate = this.rate;
    video.play().then(() => {
      if (ticket === this.attempt) {
        clearTimeout(this.stall);
        this.watchTrim();
      }
    }).catch(error => {
      if (ticket !== this.attempt) return;
      if (error.name === 'AbortError') {
        if (this.playing && !this.finished && video.paused) {
          video.play().then(() => {
            if (ticket === this.attempt) {
              clearTimeout(this.stall);
              this.watchTrim();
            }
          }).catch(err => {
            if (ticket !== this.attempt || err.name === 'AbortError') return;
            if (err.name === 'NotAllowedError') this.pause();
            else this.fail();
          });
        }
        return;
      }
      if (error.name === 'NotAllowedError') this.pause();
      else this.fail();
    });
    this.update();
  }

  pause(notify = true) {
    this.attempt++;
    this.playing = false;
    cancelAnimationFrame(this.trimFrame);
    clearTimeout(this.stall);
    this.active?.pause();
    if (notify && this.active) this.update();
  }

  toggle() {
    if (this.playing) this.pause();
    else this.play();
  }

  advance() {
    if (this.index + 1 < this.queue.length) {
      const nextIndex = this.index + 1;
      return this.jump(nextIndex, this.headOffset(nextIndex));
    }
    if (this.loop) return this.jump(0);
    this.finished = true;
    this.pause();
  }

  fail() {
    clearTimeout(this.stall);
    this.failed.add(this.queue[this.index].key);
    this.attempt++;
    this.active.pause();
    if (this.playing && this.queue.some(item => !this.failed.has(item.key))) {
      this.stall = setTimeout(() => this.advance(), 900);
    } else this.pause(false);
    this.update();
  }
}
