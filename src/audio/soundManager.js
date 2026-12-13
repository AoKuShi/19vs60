export class SoundManager {
  constructor(initialMuted = false, initialVolume = 100) {
    this.muted = Boolean(initialMuted);
    this.volume = this._clampVolume(initialVolume);
    this.ctx = null;
    this.gainNode = null;
    this.buffers = new Map();
    this.loading = null;
    this.unlocked = false;
    this._lastPlayTime = new Map();
  }

  _clampVolume(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 100;
    return Math.max(0, Math.min(100, Math.round(n)));
  }

  _applyGain() {
    if (!this.gainNode || !this.ctx) return;
    const effectiveGain = this.muted || this.volume <= 0
      ? 0
      : Math.pow(this.volume / 100, 1.35);
    try {
      this.gainNode.gain.setTargetAtTime(effectiveGain, this.ctx.currentTime, 0.008);
    } catch {
      this.gainNode.gain.value = effectiveGain;
    }
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.gainNode = this.ctx.createGain();
        this.gainNode.connect(this.ctx.destination);
        this._applyGain();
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
    this._applyGain();
  }

  setVolume(volume) {
    this.volume = this._clampVolume(volume);
    this._applyGain();
  }

  getVolume() {
    return this.volume;
  }

  toggleMute() {
    this.muted = !this.muted;
    this._applyGain();
    return this.muted;
  }

  play(name) {
    if (this.muted || this.volume <= 0) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const minGap = name === 'click' ? 28 : 20;
    const prev = this._lastPlayTime.get(name) ?? -Infinity;
    if (now - prev < minGap) return;

    const ctx = this._ensureContext();
    if (!ctx || !this.gainNode) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const buf = this.buffers.get(name);
    if (!buf) {
      this.preload();
      return;
    }
    try {
      this._lastPlayTime.set(name, now);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.gainNode);
      src.start(0);
    } catch {
      // Ignore transient WebAudio errors
    }
  }
}
