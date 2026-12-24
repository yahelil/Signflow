// Alternate video surfaces so the next MP4 can buffer while the current sign plays.
export class SequencePlayer {
  constructor(container, update) {
    this.videos = [...container.querySelectorAll('video')];
    this.update = update;
    this.rate = 1;
    this.loop = false;
    this.queue = [];
    this.attempt = 0;
    this.failed = new Set();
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

  load(tokens, clips, play) {
    this.pause(false);
    this.active = null;
    this.failed.clear();
    this.total = 0;
    this.queue = tokens.map(token => {
      const start = this.total;
      const { duration } = clips[token.key];
      this.total += duration;
      return { ...token, start, duration };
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
    this.playing = play;
    clearTimeout(this.stall);
    this.finished = false;
    const item = this.queue[index];
    const video = this.videos.find(v => v.dataset.key === item.key) ||
      this.videos.find(v => v !== this.active);
    this.active?.pause();
    this.index = index;
    this.active = video;
    this.prepare(video, item.key);
    video.currentTime = offset;
    video.playbackRate = this.rate;
    video.classList.add('visible');
    const other = this.videos.find(v => v !== video);
    other.classList.remove('visible');
    const next = this.queue[index + 1] || this.queue[0];
    if (next.key !== item.key) {
      this.prepare(other, next.key);
      if (other.currentTime) other.currentTime = 0;
    }
    if (this.playing) this.play();
    else this.update();
  }

  get elapsed() {
    if (this.finished) return this.total;
    return this.active ? this.queue[this.index].start + this.active.currentTime : 0;
  }

  seek(seconds) {
    if (!this.queue.length) return;
    const time = Math.min(seconds, this.total - .02);
    const index = this.queue.findLastIndex(item => item.start <= time);
    this.jump(index, time - this.queue[index].start);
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
      if (ticket === this.attempt) clearTimeout(this.stall);
    }).catch(error => {
      if (ticket !== this.attempt || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') this.pause();
      else this.fail();
    });
    this.update();
  }

  pause(notify = true) {
    this.attempt++;
    this.playing = false;
    clearTimeout(this.stall);
    this.active?.pause();
    if (notify && this.active) this.update();
  }

  toggle() {
    if (this.playing) this.pause();
    else this.play();
  }

  advance() {
    if (this.index + 1 < this.queue.length) return this.jump(this.index + 1);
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
