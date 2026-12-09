export class SoundManager {
  constructor(initialMuted = false) {
    this.muted = initialMuted;
    this.ctx = null;
    this.buffers = new Map();
    this.loading = null;
    this.unlocked = false;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    return this.ctx;
  }

  async preload() {
    if (this.loading) return this.loading;
    const files = {
      click: './audio/click.wav',
      stay: './audio/stay.wav',
      effect: './audio/effect.wav',
    };
    this.loading = (async () => {
      const ctx = this._ensureContext();
      if (!ctx) return;
      await Promise.all(
        Object.entries(files).map(async ([name, url]) => {
          try {
            const res = await fetch(url);
            if (!res.ok) return;
            const arr = await res.arrayBuffer();
            const buf = await ctx.decodeAudioData(arr);
            this.buffers.set(name, buf);
          } catch {
            // Audio fetch failed (e.g. file:// without local server)
          }
        })
      );
    })();
    return this.loading;
  }

  unlock() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!this.unlocked) {
      this.unlocked = true;
      this.preload();
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  play(name) {
    if (this.muted) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const buf = this.buffers.get(name);
    if (!buf) {
      this.preload();
      return;
    }
    try {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore transient WebAudio errors
    }
  }
}
