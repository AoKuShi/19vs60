import { BOARD_W, BOARD_H, GOAL_19, GOAL_60 } from '../core/constants.js';

/**
 * 5-Tier Importance Metadata for 19vs60 Pixel-Art VFX.
 * Tier 1 (Subtle) -> Tier 5 (Maximum Climax).
 */
export const EFFECT_CATALOG = Object.freeze({
  high_roll: { tier: 1, label: 'High Roll', durationMs: 260, shake: 0 },
  die_promote: { tier: 1, label: 'Die Promote', durationMs: 240, shake: 0 },
  undo: { tier: 1, label: 'Undo Rewind', durationMs: 260, shake: 0 },

  bonus_q40: { tier: 2, label: 'Q=40 Bonus', durationMs: 440, shake: 1 },
  bonus_d12_10: { tier: 2, label: 'd12=10 Bonus', durationMs: 420, shake: 1 },
  bonus_d20_10: { tier: 2, label: 'd20=10 Bonus', durationMs: 440, shake: 1 },
  x2_activate: { tier: 2, label: 'x2 Wager', durationMs: 460, shake: 1 },

  bc_crash: { tier: 3, label: 'BC Crash', durationMs: 560, shake: 2 },
  prob_swing: { tier: 3, label: 'Win-Prob Swing', durationMs: 500, shake: 2 },
  kill_shot: { tier: 3, label: 'Kill-Shot Threat', durationMs: 540, shake: 2 },

  d20_20_roll: { tier: 4, label: 'd20=20 Jackpot', durationMs: 920, shake: 3 },
  d20_20_double: { tier: 4, label: 'Pot x2 Surge', durationMs: 820, shake: 3 },
  round_win: { tier: 4, label: 'Round Victory', durationMs: 800, shake: 3 },

  match_win: { tier: 5, label: 'Match Victory', durationMs: 1300, shake: 3 },
  twins_trigger: { tier: 5, label: 'THE TWINS Trigger', durationMs: 1100, shake: 3 },
  twins_clear: { tier: 5, label: 'THE TWINS Defeated', durationMs: 1350, shake: 3 },
});

// Exact logical anchor coordinates on the 102x151 pixel board (verified against RECT dimensions in constants.js)
const ANCHORS = {
  d4: { x: 75, y: 95, rx: 54, ry: 87, rw: 43, rh: 17 },
  d8: { x: 75, y: 75, rx: 54, ry: 67, rw: 43, rh: 17 },
  d12: { x: 75, y: 55, rx: 54, ry: 47, rw: 43, rh: 17 },
  d20: { x: 75, y: 35, rx: 54, ry: 27, rw: 43, rh: 17 },
  bonusPot: { x: 87, y: 13, rx: 77, ry: 4, rw: 21, rh: 18 },
  x2Badge: { x: 8, y: 11, rx: 5, ry: 5, rw: 7, rh: 12 },
  score19: { x: 37, y: 116, rx: 27, ry: 107, rw: 21, rh: 18 },
  score60: { x: 37, y: 137, rx: 27, ry: 128, rw: 21, rh: 18 },
  btnMinus: { x: 64, y: 116, rx: 54, ry: 107, rw: 20, rh: 18 },
  btnPlus: { x: 87, y: 116, rx: 77, ry: 107, rw: 20, rh: 18 },
  goal19: { x: 26, y: GOAL_19 + 13 },
  goal60: { x: 26, y: GOAL_60 + 13 },
  q40: { x: 26, y: 40 + 13 },
  boardCenter: { x: 51, y: 72 },
};

const PALETTES = {
  red: ['#ff4848', '#ff8a7a', '#ffd452', '#ffffff'],
  blue: ['#4878ff', '#8cb4ff', '#ffd452', '#ffffff'],
  gold: ['#ffd452', '#fff0a8', '#ff9e2c', '#ffffff'],
  mint: ['#48ff8c', '#a8ffd0', '#ffffff'],
  sky: ['#58d8ff', '#b8f0ff', '#ffffff'],
  cyan: ['#58d8ff', '#a58bff', '#e8f4ff'],
  crimson: ['#ff3b5c', '#ffd452', '#ff8a7a', '#ffffff'],
  twins: ['#ff4848', '#4878ff', '#ffd452', '#ffffff'],
  winReady: ['#40ff88', '#a8ffd0', '#ffd452', '#ffffff'],
  jackpot: ['#ffffff', '#fff3a8', '#ffd452', '#ff9e2c'],
};

// Crisp 3x5 pixel bitmap glyphs for micro callouts
const MINI_FONT = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '001', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  '+': ['000', '010', '111', '010', '000'],
  '-': ['000', '000', '111', '000', '000'],
  'x': ['000', '101', '010', '101', '000'],
  '!': ['010', '010', '010', '000', '010'],
  'B': ['110', '101', '110', '101', '110'],
  'C': ['111', '100', '100', '100', '111'],
  'G': ['111', '100', '101', '101', '111'],
  'I': ['111', '010', '010', '010', '111'],
  'K': ['101', '101', '110', '101', '101'],
  'L': ['100', '100', '100', '100', '111'],
  'M': ['101', '111', '101', '101', '101'],
  'N': ['111', '101', '101', '101', '101'],
  'O': ['111', '101', '101', '101', '111'],
  'P': ['111', '101', '111', '100', '100'],
  'S': ['111', '100', '111', '001', '111'],
  'T': ['111', '010', '010', '010', '010'],
  'W': ['101', '101', '101', '111', '101'],
  ' ': ['000', '000', '000', '000', '000'],
};

// Exact 7x5 pixel bitmaps of meter goal labels ('19' at x=17..23, y=30..34; '60' at x=17..23, y=71..75)
// Verified 1:1 against RECT.BG in atlasData.js so yellow sparkle overlays match original digits with 0px drift.
const METER_GOAL_LABEL_BITMAPS = Object.freeze({
  19: {
    x: 17,
    y: 30,
    rows: [
      '.1..111',
      '11..1.1',
      '.1..111',
      '.1....1',
      '.1...11',
    ],
  },
  60: {
    x: 17,
    y: 71,
    rows: [
      '11..111',
      '1...1.1',
      '111.1.1',
      '1.1.1.1',
      '111.111',
    ],
  },
});

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function steppedAlpha(t) {
  // Retro 4-step alpha falloff (1.0 -> 0.85 -> 0.55 -> 0.25 -> 0)
  if (t < 0.35) return 1.0;
  if (t < 0.65) return 0.82;
  if (t < 0.85) return 0.52;
  return 0.24;
}

function getDieAnchor(dieType) {
  if (dieType === 20) return ANCHORS.d20;
  if (dieType === 12) return ANCHORS.d12;
  if (dieType === 8) return ANCHORS.d8;
  return ANCHORS.d4;
}

function getQAnchor(q) {
  const safeQ = clamp(typeof q === 'number' ? q : 42, 0, 70);
  // Track ruler is x=26, GL arrow (3x5) sits at (29, Q+11) with pointed tip centered at y=Q+13
  return { x: 26, y: safeQ + 13 };
}

function teamPalette(team) {
  if (team === 'R' || team === 'RED' || team === '19') return PALETTES.red;
  if (team === 'B' || team === 'BLUE' || team === '60') return PALETTES.blue;
  return PALETTES.gold;
}

export class EffectsManager {
  constructor({ canvasEl = null } = {}) {
    this.canvasEl = canvasEl;
    this.particles = [];
    this.rings = [];
    this.flashes = [];
    this.beams = [];
    this.callouts = [];
    this.rimFlashes = [];
    this.rays = [];
    this.delayedSpawns = [];

    this.suppressed = false; // True in max-speed mode
    this.ambientTension = 'calm'; // 'calm' | 'focus' | 'clutch'
    this.inPlay = false;
    this.winReady = null; // { side: '19'|'60', dir: 'minus'|'plus', Q, goal, isMatchWin } | null

    this._lastNow = 0;
    this._lastSwingAt = -9999;
    this._shakeTimer = null;
    this._flashClassTimer = null;
    this._history = []; // Diagnostic ring buffer for E2E verification
  }

  _prefersReducedMotion() {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  setSuppressed(suppressed) {
    this.suppressed = Boolean(suppressed);
    if (this.suppressed) {
      this.clear();
    }
  }

  setAmbientState(tensionLevel, inPlay) {
    this.ambientTension = tensionLevel || 'calm';
    this.inPlay = Boolean(inPlay);
  }

  setWinReady(winReadyInfo) {
    this.winReady = this.suppressed ? null : (winReadyInfo || null);
    if (this.canvasEl) {
      this.canvasEl.classList.toggle('is-win-ready', Boolean(this.winReady));
      this.canvasEl.classList.toggle('is-win-ready-mp', Boolean(this.winReady?.isMatchWin));
    }
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.flashes.length = 0;
    this.beams.length = 0;
    this.callouts.length = 0;
    this.rimFlashes.length = 0;
    this.rays.length = 0;
    this.delayedSpawns.length = 0;
    this.winReady = null;
    if (this._shakeTimer) {
      clearTimeout(this._shakeTimer);
      this._shakeTimer = null;
    }
    if (this._flashClassTimer) {
      clearTimeout(this._flashClassTimer);
      this._flashClassTimer = null;
    }
    this._clearCanvasClasses();
  }

  _clearCanvasClasses() {
    if (!this.canvasEl) return;
    this.canvasEl.classList.remove(
      'fx-shake-1',
      'fx-shake-2',
      'fx-shake-3',
      'fx-flare-gold',
      'fx-flare-jackpot',
      'fx-flare-winready',
      'fx-flare-red',
      'fx-flare-blue',
      'fx-flare-crimson',
      'is-win-ready',
      'is-win-ready-mp'
    );
  }

  hasVisualOverlay() {
    if (this.suppressed) return false;
    if (
      this.particles.length > 0 ||
      this.rings.length > 0 ||
      this.flashes.length > 0 ||
      this.beams.length > 0 ||
      this.callouts.length > 0 ||
      this.rimFlashes.length > 0 ||
      this.rays.length > 0 ||
      this.delayedSpawns.length > 0 ||
      this.winReady !== null
    ) {
      return true;
    }
    return this.inPlay && this.ambientTension === 'clutch' && !this._prefersReducedMotion();
  }

  needsAnimationLoop() {
    if (this.suppressed) return false;
    if (
      this.particles.length > 0 ||
      this.rings.length > 0 ||
      this.flashes.length > 0 ||
      this.beams.length > 0 ||
      this.callouts.length > 0 ||
      this.rimFlashes.length > 0 ||
      this.rays.length > 0 ||
      this.delayedSpawns.length > 0
    ) {
      return true;
    }
    if (this._prefersReducedMotion()) return false;
    return this.winReady !== null || (this.inPlay && this.ambientTension === 'clutch');
  }

  hasActiveEffects() {
    return this.hasVisualOverlay();
  }

  getRecentEvents() {
    return this._history.slice();
  }

  _triggerShake(level) {
    if (!this.canvasEl || level <= 0 || this._prefersReducedMotion()) return;
    const cls = level >= 3 ? 'fx-shake-3' : level === 2 ? 'fx-shake-2' : 'fx-shake-1';
    this.canvasEl.classList.remove('fx-shake-1', 'fx-shake-2', 'fx-shake-3');
    // Force reflow cleanly only when restarting shake
    void this.canvasEl.offsetWidth;
    this.canvasEl.classList.add(cls);
    if (this._shakeTimer) clearTimeout(this._shakeTimer);
    this._shakeTimer = setTimeout(() => {
      this.canvasEl?.classList.remove('fx-shake-1', 'fx-shake-2', 'fx-shake-3');
    }, level >= 3 ? 340 : level === 2 ? 240 : 160);
  }

  _triggerFrameFlare(tone, durationMs = 420) {
    if (!this.canvasEl) return;
    const cls =
      tone === 'jackpot'
        ? 'fx-flare-jackpot'
        : tone === 'winready'
          ? 'fx-flare-winready'
          : tone === 'red'
            ? 'fx-flare-red'
            : tone === 'blue'
              ? 'fx-flare-blue'
              : tone === 'crimson'
                ? 'fx-flare-crimson'
                : 'fx-flare-gold';
    this.canvasEl.classList.remove(
      'fx-flare-gold',
      'fx-flare-jackpot',
      'fx-flare-winready',
      'fx-flare-red',
      'fx-flare-blue',
      'fx-flare-crimson'
    );
    void this.canvasEl.offsetWidth;
    this.canvasEl.classList.add(cls);
    if (this._flashClassTimer) clearTimeout(this._flashClassTimer);
    this._flashClassTimer = setTimeout(() => {
      this.canvasEl?.classList.remove(
        'fx-flare-gold',
        'fx-flare-jackpot',
        'fx-flare-winready',
        'fx-flare-red',
        'fx-flare-blue',
        'fx-flare-crimson'
      );
    }, durationMs);
  }

  _spawnBurst(cx, cy, count, palette, { minSpeed = 12, maxSpeed = 36, lifeMs = 340, size = 1, gravity = 18, inward = false } = {}) {
    const reduced = this._prefersReducedMotion();
    const n = reduced ? Math.max(2, Math.ceil(count * 0.4)) : count;
    const now = performance.now();
    for (let i = 0; i < n; i++) {
      const baseAngle = (Math.PI * 2 * i) / n;
      const jitter = (Math.random() - 0.5) * (Math.PI / Math.max(4, n));
      const angle = baseAngle + jitter;
      const spd = (minSpeed + Math.random() * (maxSpeed - minSpeed)) * (reduced ? 0.55 : 1);
      const startDist = inward ? 8 + Math.random() * 6 : Math.random() * 2;
      const dir = inward ? -1 : 1;
      this.particles.push({
        x: cx + Math.cos(angle) * startDist,
        y: cy + Math.sin(angle) * startDist,
        vx: Math.cos(angle) * spd * dir,
        vy: Math.sin(angle) * spd * dir,
        gravity: inward ? 0 : gravity,
        drag: 0.92,
        size: size > 1 && i % 3 === 0 ? 2 : 1,
        color: palette[i % palette.length],
        born: now,
        life: lifeMs * (0.78 + Math.random() * 0.36),
      });
    }
  }

  _spawnRing(cx, cy, startR, endR, color, lifeMs = 360, shape = 'oct') {
    this.rings.push({
      cx,
      cy,
      startR,
      endR,
      color,
      shape,
      born: performance.now(),
      life: lifeMs,
    });
  }

  _spawnBoxFlash(rx, ry, rw, rh, color, lifeMs = 260, fillAlpha = 0.16) {
    this.flashes.push({
      rx,
      ry,
      rw,
      rh,
      color,
      fillAlpha,
      born: performance.now(),
      life: lifeMs,
    });
  }

  _spawnBeam(x0, y0, x1, y1, color, lifeMs = 300) {
    this.beams.push({
      x0,
      y0,
      x1,
      y1,
      color,
      born: performance.now(),
      life: lifeMs,
    });
  }

  _spawnCallout(x, y, text, color, lifeMs = 560, rise = 8) {
    this.callouts.push({
      x: clamp(x, 12, BOARD_W - 12),
      y: clamp(y, 10, BOARD_H - 10),
      text: String(text),
      color,
      rise: this._prefersReducedMotion() ? 2 : rise,
      born: performance.now(),
      life: lifeMs,
    });
  }

  _spawnRimFlash(color, lifeMs = 380, thickness = 1) {
    this.rimFlashes.push({
      color,
      thickness,
      born: performance.now(),
      life: lifeMs,
    });
  }

  _spawnStarRays(cx, cy, maxLen, color, lifeMs = 420, diagonal = true) {
    this.rays.push({
      cx,
      cy,
      maxLen,
      color,
      diagonal,
      born: performance.now(),
      life: lifeMs,
    });
  }

  /**
   * Trigger a semantic gameplay VFX event.
   * Returns true if the effect was scheduled/spawned, false if suppressed/cooldown-skipped.
   */
  trigger(type, payload = {}) {
    const meta = EFFECT_CATALOG[type];
    if (!meta) return false;
    if (this.suppressed) return false;

    const now = performance.now();
    if (type === 'prob_swing' && now - this._lastSwingAt < 650) {
      return false;
    }
    if (type === 'prob_swing') {
      this._lastSwingAt = now;
    }

    this._history.push({ type, tier: meta.tier, at: now, payload });
    if (this._history.length > 40) this._history.shift();

    switch (type) {
      // ==================== TIER 1: SUBTLE ====================
      case 'high_roll': {
        const dieType = payload.dieType || 4;
        const val = payload.val || dieType;
        const a = getDieAnchor(dieType);
        const pal =
          dieType === 20
            ? PALETTES.gold
            : dieType === 12
              ? PALETTES.sky
              : dieType === 8
                ? PALETTES.mint
                : ['#ffffff', '#ffd452'];
        const count = dieType === 20 ? 11 : dieType === 12 ? 8 : dieType === 8 ? 7 : 5;
        this._spawnBoxFlash(a.rx, a.ry, a.rw, a.rh, pal[0], 240, 0.14);
        this._spawnBurst(a.x, a.y, count, pal, {
          minSpeed: 10,
          maxSpeed: dieType >= 12 ? 28 : 22,
          lifeMs: 250,
          gravity: 10,
        });
        if (dieType === 20 && val >= 18) {
          this._spawnRing(a.x, a.y, 4, 13, '#ffd452', 260, 'diamond');
        }
        break;
      }

      case 'die_promote': {
        const fromA = getDieAnchor(payload.fromDie || 4);
        const toA = getDieAnchor(payload.toDie || 8);
        const pal = payload.toDie === 20 ? PALETTES.gold : payload.toDie === 12 ? PALETTES.sky : PALETTES.mint;
        this._spawnBeam(fromA.x, fromA.y, toA.x, toA.y, pal[0], 230);
        this._spawnBoxFlash(toA.rx, toA.ry, toA.rw, toA.rh, pal[0], 220, 0.12);
        this._spawnBurst(toA.x, toA.y, 5, pal, { minSpeed: 8, maxSpeed: 20, lifeMs: 220, gravity: 6 });
        break;
      }

      case 'undo': {
        const scoreA = payload.side === '60' ? ANCHORS.score60 : ANCHORS.score19;
        this._spawnBoxFlash(scoreA.rx, scoreA.ry, scoreA.rw, scoreA.rh, '#58d8ff', 260, 0.18);
        this._spawnBurst(scoreA.x, scoreA.y, 8, PALETTES.cyan, {
          minSpeed: 14,
          maxSpeed: 26,
          lifeMs: 260,
          inward: true,
        });
        this._spawnCallout(scoreA.x, scoreA.y - 8, '-3', '#8be8ff', 420, 6);
        break;
      }

      // ==================== TIER 2: MODERATE ====================
      case 'bonus_q40': {
        const qa = ANCHORS.q40;
        const bp = ANCHORS.bonusPot;
        this._spawnRing(qa.x, qa.y, 3, 15, '#ffd452', 420, 'oct');
        this._spawnBurst(qa.x, qa.y, 13, PALETTES.gold, { minSpeed: 14, maxSpeed: 34, lifeMs: 400, size: 2, gravity: 14 });
        this._spawnBeam(qa.x, qa.y, bp.x, bp.y, '#ffd452', 320);
        this._spawnBoxFlash(bp.rx, bp.ry, bp.rw, bp.rh, '#ffd452', 380, 0.22);
        this._spawnCallout(37, qa.y - 3, '+3', '#ffd452', 520, 8);
        this._triggerShake(1);
        this._triggerFrameFlare('gold', 300);
        break;
      }

      case 'bonus_d12_10':
      case 'bonus_d20_10': {
        const dieA = type === 'bonus_d20_10' ? ANCHORS.d20 : ANCHORS.d12;
        const bp = ANCHORS.bonusPot;
        this._spawnBoxFlash(dieA.rx, dieA.ry, dieA.rw, dieA.rh, '#ffd452', 360, 0.20);
        this._spawnRing(dieA.x, dieA.y, 4, 15, '#ffd452', 380, 'diamond');
        this._spawnBurst(dieA.x, dieA.y, type === 'bonus_d20_10' ? 14 : 12, PALETTES.gold, {
          minSpeed: 14,
          maxSpeed: 34,
          lifeMs: 380,
          size: 2,
          gravity: 14,
        });
        this._spawnBeam(dieA.x, dieA.y, bp.x, bp.y, '#ffd452', 300);
        this._spawnBoxFlash(bp.rx, bp.ry, bp.rw, bp.rh, '#ffd452', 380, 0.22);
        this._spawnCallout(dieA.x, dieA.y - 7, '+3', '#ffd452', 500, 8);
        this._triggerShake(1);
        this._triggerFrameFlare('gold', 300);
        break;
      }

      case 'x2_activate': {
        const a = ANCHORS.x2Badge;
        this._spawnBoxFlash(a.rx, a.ry, a.rw, a.rh, '#ffd452', 420, 0.26);
        this._spawnRing(a.x, a.y, 4, 18, '#ffd452', 440, 'oct');
        this._spawnBurst(a.x, a.y, 14, PALETTES.gold, { minSpeed: 14, maxSpeed: 36, lifeMs: 420, size: 2, gravity: 12 });
        this._spawnRimFlash('#ffd452', 340, 1);
        this._spawnCallout(10, 21, 'x2', '#ffd452', 560, 6);
        this._triggerShake(1);
        this._triggerFrameFlare('gold', 360);
        break;
      }

      // ==================== TIER 3: HIGH ====================
      case 'bc_crash': {
        const qa = getQAnchor(payload.Q);
        const d20 = ANCHORS.d20;
        const bp = ANCHORS.bonusPot;
        const btn = payload.dir === 'plus' ? ANCHORS.btnPlus : ANCHORS.btnMinus;
        this._spawnRing(qa.x, qa.y, 3, 20, '#ff3b5c', 500, 'oct');
        this._spawnRing(qa.x, qa.y, 2, 13, '#ffd452', 420, 'diamond');
        this._spawnBurst(qa.x, qa.y, 18, PALETTES.crimson, { minSpeed: 18, maxSpeed: 46, lifeMs: 480, size: 2, gravity: 16 });
        this._spawnBeam(qa.x, qa.y, d20.x, d20.y, '#ff5c6c', 320);
        this._spawnBeam(d20.x, d20.y, bp.x, bp.y, '#ffd452', 340);
        this._spawnBoxFlash(d20.rx, d20.ry, d20.rw, d20.rh, '#ff5c6c', 440, 0.24);
        this._spawnBoxFlash(btn.rx, btn.ry, btn.rw, btn.rh, '#ffd452', 320, 0.2);
        this._spawnRimFlash('#ff3b5c', 420, 1);
        this._spawnCallout(qa.x + 8, qa.y - 6, 'BC!', '#ffd452', 580, 9);
        this._triggerShake(2);
        this._triggerFrameFlare('crimson', 420);
        break;
      }

      case 'prob_swing': {
        const qa = getQAnchor(payload.Q);
        const pal = teamPalette(payload.favorTeam);
        const accent = pal[0];
        this._spawnRing(qa.x, qa.y, 4, 18, accent, 480, 'diamond');
        this._spawnBurst(qa.x, qa.y, 12, pal, { minSpeed: 14, maxSpeed: 36, lifeMs: 440, size: 2, gravity: 8 });
        this._spawnRimFlash(accent, 420, 1);
        this._triggerShake(payload.isClutch ? 2 : 1);
        const tone = payload.favorTeam === 'R' ? 'red' : payload.favorTeam === 'B' ? 'blue' : 'gold';
        this._triggerFrameFlare(tone, 380);
        break;
      }

      case 'kill_shot': {
        const qa = getQAnchor(payload.Q);
        const targetSide = payload.targetSide === '60' ? '60' : '19';
        const goalA = targetSide === '19' ? ANCHORS.goal19 : ANCHORS.goal60;
        const winBtn = payload.dir === 'plus' ? ANCHORS.btnPlus : ANCHORS.btnMinus;
        const isMP = Boolean(payload.isMatchPoint);
        const primary = isMP ? '#ffd452' : '#40ff88';
        const secondary = isMP ? '#40ff88' : '#ffd452';
        this._spawnStarRays(goalA.x, goalA.y, 11, primary, 420, false);
        this._spawnRing(qa.x, qa.y, 2, 11, primary, 460, 'diamond');
        this._spawnRing(goalA.x, goalA.y, 2, 14, primary, 520, 'oct');
        this._spawnBeam(qa.x, qa.y, goalA.x, goalA.y, primary, 300);
        this._spawnBeam(qa.x + 4, qa.y, winBtn.x, winBtn.y, secondary, 340);
        this._spawnBoxFlash(winBtn.rx, winBtn.ry, winBtn.rw, winBtn.rh, primary, 520, 0.28);
        this._spawnBurst(goalA.x, goalA.y, 16, PALETTES.winReady, {
          minSpeed: 12,
          maxSpeed: 34,
          lifeMs: 480,
          size: 2,
          gravity: 8,
        });
        this._spawnRimFlash(primary, 460, isMP ? 2 : 1);
        this._spawnCallout(37, goalA.y - 4, isMP ? 'MP!' : `${targetSide}!`, primary, 660, 8);
        this._spawnCallout(winBtn.x, winBtn.y - 10, 'GO!', '#ffffff', 580, 6);
        this._triggerShake(isMP ? 2 : 1);
        this._triggerFrameFlare(isMP ? 'gold' : 'winready', 480);
        break;
      }

      // ==================== TIER 4: VERY HIGH ====================
      case 'd20_20_roll': {
        const d20 = ANCHORS.d20;
        const bp = ANCHORS.bonusPot;
        this._spawnBoxFlash(d20.rx, d20.ry, d20.rw, d20.rh, '#ffffff', 660, 0.42);
        this._spawnStarRays(d20.x, d20.y, 22, '#ffffff', 520, true);
        this._spawnRing(d20.x, d20.y, 2, 20, '#ffffff', 500, 'diamond');
        this._spawnRing(d20.x, d20.y, 3, 32, '#ffd452', 720, 'oct');
        this._spawnBurst(d20.x, d20.y, 26, PALETTES.jackpot, {
          minSpeed: 20,
          maxSpeed: 62,
          lifeMs: 700,
          size: 2,
          gravity: 18,
        });
        this._spawnBeam(d20.x, d20.y, bp.x, bp.y, '#ffffff', 340);
        this._spawnBeam(d20.x - 6, d20.y + 3, bp.x, bp.y, '#ffd452', 420);
        this._spawnRimFlash('#ffd452', 720, 2);
        this._spawnCallout(d20.x, d20.y - 9, '20!', '#fff3a8', 880, 11);
        this._triggerShake(3);
        this._triggerFrameFlare('jackpot', 780);

        // Staggered jackpot aftershock wave
        this.delayedSpawns.push({
          at: now + 120,
          fn: () => {
            this._spawnRing(d20.x, d20.y, 4, 42, '#ff9e2c', 620, 'oct');
            this._spawnStarRays(d20.x, d20.y, 18, '#ffd452', 400, true);
            this._spawnBurst(d20.x, d20.y, 16, PALETTES.gold, {
              minSpeed: 16,
              maxSpeed: 48,
              lifeMs: 560,
              size: 2,
              gravity: 22,
            });
            this._spawnRimFlash('#ffffff', 320, 1);
          },
        });
        break;
      }

      case 'd20_20_double': {
        const bp = ANCHORS.bonusPot;
        this._spawnBoxFlash(bp.rx, bp.ry, bp.rw, bp.rh, '#ffffff', 640, 0.44);
        this._spawnStarRays(bp.x, bp.y, 18, '#fff3a8', 480, true);
        this._spawnRing(bp.x, bp.y, 2, 16, '#ffffff', 440, 'diamond');
        this._spawnRing(bp.x, bp.y, 3, 28, '#ffd452', 660, 'oct');
        this._spawnBurst(bp.x, bp.y, 28, PALETTES.jackpot, {
          minSpeed: 18,
          maxSpeed: 56,
          lifeMs: 660,
          size: 2,
          gravity: 26,
        });
        this._spawnRimFlash('#ffd452', 620, 2);
        this._spawnCallout(bp.x - 10, bp.y + 8, 'x2!', '#fff3a8', 820, 10);
        this._triggerShake(3);
        this._triggerFrameFlare('jackpot', 680);

        this.delayedSpawns.push({
          at: now + 150,
          fn: () => {
            this._spawnBurst(bp.x, bp.y + 4, 12, PALETTES.gold, {
              minSpeed: 12,
              maxSpeed: 38,
              lifeMs: 500,
              size: 2,
              gravity: 28,
            });
          },
        });
        break;
      }

      case 'round_win': {
        const winnerSide = payload.winnerSide === '60' ? '60' : '19';
        const goalA = winnerSide === '19' ? ANCHORS.goal19 : ANCHORS.goal60;
        const scoreA = winnerSide === '19' ? ANCHORS.score19 : ANCHORS.score60;
        const pal = teamPalette(payload.team || winnerSide);
        this._spawnRing(goalA.x, goalA.y, 3, 28, pal[0], 680, 'oct');
        this._spawnRing(goalA.x, goalA.y, 2, 18, '#ffd452', 520, 'diamond');
        this._spawnBurst(goalA.x, goalA.y, 28, pal, { minSpeed: 18, maxSpeed: 56, lifeMs: 680, size: 2, gravity: 24 });
        this._spawnBeam(goalA.x, goalA.y, scoreA.x, scoreA.y, '#ffd452', 380);
        this._spawnBoxFlash(scoreA.rx, scoreA.ry, scoreA.rw, scoreA.rh, pal[0], 620, 0.28);
        this._spawnRimFlash(pal[0], 600, 2);
        this._spawnCallout(goalA.x + 12, goalA.y, 'WIN!', '#ffd452', 760, 10);
        this._triggerShake(3);
        this._triggerFrameFlare(payload.team === 'B' ? 'blue' : 'red', 600);
        break;
      }

      // ==================== TIER 5: MAXIMUM CLIMAX ====================
      case 'match_win': {
        const pal = teamPalette(payload.team);
        const tone = payload.team === 'B' ? 'blue' : 'red';
        const scoreA = payload.winnerSide === '60' ? ANCHORS.score60 : ANCHORS.score19;
        // Wave 1 (immediate center burst)
        this._spawnRing(51, 58, 4, 42, pal[0], 860, 'oct');
        this._spawnRing(51, 58, 3, 30, '#ffd452', 700, 'diamond');
        this._spawnBurst(51, 58, 26, pal, { minSpeed: 22, maxSpeed: 64, lifeMs: 820, size: 2, gravity: 28 });
        this._spawnBoxFlash(scoreA.rx, scoreA.ry, scoreA.rw, scoreA.rh, '#ffd452', 900, 0.32);
        this._spawnRimFlash('#ffd452', 900, 2);
        this._spawnCallout(51, 52, 'WIN!', '#ffd452', 1100, 12);
        this._triggerShake(3);
        this._triggerFrameFlare(tone, 1100);

        // Wave 2 & 3 staggered celebratory fireworks
        this.delayedSpawns.push({
          at: now + 220,
          fn: () => {
            this._spawnRing(26, 38, 3, 24, '#ffd452', 640, 'oct');
            this._spawnBurst(26, 38, 16, PALETTES.gold, { minSpeed: 16, maxSpeed: 48, lifeMs: 680, size: 2, gravity: 26 });
          },
        });
        this.delayedSpawns.push({
          at: now + 440,
          fn: () => {
            this._spawnRing(76, 44, 3, 26, pal[0], 680, 'oct');
            this._spawnBurst(76, 44, 18, pal, { minSpeed: 18, maxSpeed: 50, lifeMs: 720, size: 2, gravity: 26 });
            this._spawnRimFlash(pal[0], 500, 1);
          },
        });
        break;
      }

      case 'twins_trigger':
      case 'twins_clear': {
        const isClear = type === 'twins_clear';
        this._spawnRing(36, 62, 3, 34, '#ff4848', 780, 'oct');
        this._spawnRing(66, 62, 3, 34, '#4878ff', 780, 'oct');
        this._spawnBurst(51, 62, isClear ? 34 : 24, PALETTES.twins, {
          minSpeed: 20,
          maxSpeed: 58,
          lifeMs: isClear ? 840 : 660,
          size: 2,
          gravity: 20,
        });
        this._spawnRimFlash('#ffd452', 780, 2);
        this._spawnCallout(51, 58, 'TWINS', '#ffd452', 950, 10);
        this._triggerShake(3);
        this._triggerFrameFlare(isClear ? 'gold' : 'crimson', 820);
        if (isClear) {
          this.delayedSpawns.push({
            at: now + 260,
            fn: () => {
              this._spawnBurst(30, 42, 14, PALETTES.red, { minSpeed: 16, maxSpeed: 46, lifeMs: 660, size: 2, gravity: 24 });
              this._spawnBurst(72, 42, 14, PALETTES.blue, { minSpeed: 16, maxSpeed: 46, lifeMs: 660, size: 2, gravity: 24 });
            },
          });
        }
        break;
      }

      default:
        return false;
    }

    return true;
  }

  /**
   * Advance all active particle physics & scheduled waves.
   */
  update(now = performance.now()) {
    if (this.suppressed) return;
    const dt = this._lastNow > 0 ? Math.min(0.05, Math.max(0.001, (now - this._lastNow) / 1000)) : 0.016;
    this._lastNow = now;

    // Fire staggered waves
    for (let i = this.delayedSpawns.length - 1; i >= 0; i--) {
      if (now >= this.delayedSpawns[i].at) {
        const item = this.delayedSpawns.splice(i, 1)[0];
        item.fn();
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (now - p.born >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    const prune = (arr) => {
      for (let i = arr.length - 1; i >= 0; i--) {
        if (now - arr[i].born >= arr[i].life) arr.splice(i, 1);
      }
    };
    prune(this.rings);
    prune(this.flashes);
    prune(this.beams);
    prune(this.callouts);
    prune(this.rimFlashes);
    prune(this.rays);

    if (!this.hasActiveEffects()) {
      this._lastNow = 0;
    }
  }

  /**
   * Draw board-space pixel effects (inside logical 102x151 coordinate space, respecting 180° PvP rotation).
   * ctx is already scaled by pixelScale (dw/BOARD_W, dh/BOARD_H) and rotated if PvP rotation is active.
   */
  drawBoardSpace(ctx, now = performance.now()) {
    if (this.suppressed) return;

    // 0) Persistent Live Winning-Move Beacon (pixel-exact alignment to 20x18 button & Q+13 ruler tick!)
    if (this.winReady) {
      const wr = this.winReady;
      const reduced = this._prefersReducedMotion();
      const speed = wr.isMatchWin ? 0.013 : 0.009;
      const pulse = reduced ? 0.85 : 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(now * speed));
      const primary = wr.isMatchWin ? '#ffd452' : '#40ff88';
      const btn = wr.dir === 'plus' ? ANCHORS.btnPlus : ANCHORS.btnMinus;
      const goalY = wr.goal + 13; // Exact center of the 19/60 tick mark & GL arrow tip (Q+11+2)
      const qY = clamp(wr.Q, 0, 70) + 13;

      ctx.save();
      // a) Flush 1px emerald/gold frame + white corner pips on exact 20x18 winning (- or +) button
      ctx.fillStyle = primary;
      ctx.globalAlpha = 0.14 * pulse;
      ctx.fillRect(btn.rx, btn.ry, btn.rw, btn.rh);
      ctx.globalAlpha = pulse;
      ctx.fillRect(btn.rx, btn.ry, btn.rw, 1);
      ctx.fillRect(btn.rx, btn.ry + btn.rh - 1, btn.rw, 1);
      ctx.fillRect(btn.rx, btn.ry, 1, btn.rh);
      ctx.fillRect(btn.rx + btn.rw - 1, btn.ry, 1, btn.rh);
      // Crisp white 3px L-corners flush inside the button border
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.65 + 0.35 * pulse;
      ctx.fillRect(btn.rx, btn.ry, 3, 1);
      ctx.fillRect(btn.rx, btn.ry, 1, 3);
      ctx.fillRect(btn.rx + btn.rw - 3, btn.ry, 3, 1);
      ctx.fillRect(btn.rx + btn.rw - 1, btn.ry, 1, 3);
      ctx.fillRect(btn.rx, btn.ry + btn.rh - 1, 3, 1);
      ctx.fillRect(btn.rx, btn.ry + btn.rh - 3, 1, 3);
      ctx.fillRect(btn.rx + btn.rw - 3, btn.ry + btn.rh - 1, 3, 1);
      ctx.fillRect(btn.rx + btn.rw - 1, btn.ry + btn.rh - 3, 1, 3);

      // b) High-contrast golden sparkling path along the ruler (x=25..27) from Q to Goal (19 or 60).
      //    Between qY and goalY (d=1..dist-1), x=25 & x=27 are pure black and x=24/x=28 stay clean 1px margins,
      //    leaving the green Q bar (y=qY) and team-colored goal tick (y=goalY) completely untouched.
      const dirStep = goalY >= qY ? 1 : -1;
      const dist = Math.abs(goalY - qY);
      const pathPeriod = 4;
      const pathPhase = reduced ? 0 : Math.floor(now / (wr.isMatchWin ? 50 : 62)) % pathPeriod;
      for (let d = 1; d < dist; d++) {
        const py = qY + dirStep * d;
        const slot = (d - pathPhase + 400) % pathPeriod;
        if (reduced) {
          const isNode = d % 2 === 1;
          ctx.fillStyle = isNode ? '#fff6a8' : '#ffc820';
          ctx.globalAlpha = 0.96;
          ctx.fillRect(26, py, 1, 1);
          if (isNode) {
            ctx.fillStyle = '#ffe438';
            ctx.globalAlpha = 0.82;
            ctx.fillRect(25, py, 1, 1);
            ctx.fillRect(27, py, 1, 1);
          }
        } else if (slot === 0) {
          // Bright 3px-wide sparkling crest racing toward the goal
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 1.0;
          ctx.fillRect(26, py, 1, 1);
          ctx.fillStyle = '#ffe438';
          ctx.globalAlpha = 0.94;
          ctx.fillRect(25, py, 1, 1);
          ctx.fillRect(27, py, 1, 1);
        } else if (slot === pathPeriod - 1) {
          // Warm trailing sparkle glow right behind the advancing crest
          ctx.fillStyle = '#fff498';
          ctx.globalAlpha = 1.0;
          ctx.fillRect(26, py, 1, 1);
          ctx.fillStyle = '#ffbe18';
          ctx.globalAlpha = 0.48;
          ctx.fillRect(25, py, 1, 1);
          ctx.fillRect(27, py, 1, 1);
        } else {
          // Luminous continuous golden spine replacing the faint gray ruler along the route
          ctx.fillStyle = '#ffc820';
          ctx.globalAlpha = 0.86 + 0.14 * pulse;
          ctx.fillRect(26, py, 1, 1);
        }
      }

      // c) Sparkling yellow highlight directly on the meter's '19' or '60' number (replaces old crosshair).
      //    Keep the 19/60 goal tick at (x=25..27, goalY) permanently in its owning team's fixed color.
      const label = METER_GOAL_LABEL_BITMAPS[wr.goal];
      if (label) {
        const shimmer = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(now * (wr.isMatchWin ? 0.017 : 0.013));
        const baseColor = reduced
          ? '#ffe438'
          : shimmer >= 0.72
            ? '#fff066'
            : shimmer >= 0.28
              ? '#ffe028'
              : '#ffae12';
        const glintStep = reduced ? -1 : Math.floor(now / (wr.isMatchWin ? 60 : 78)) % 11;

        ctx.globalAlpha = 1.0;
        for (let row = 0; row < label.rows.length; row++) {
          const rowBits = label.rows[row];
          for (let col = 0; col < rowBits.length; col++) {
            if (rowBits[col] !== '1') continue;
            const diag = col + row;
            if (!reduced && diag === glintStep) {
              ctx.fillStyle = '#ffffff';
            } else if (!reduced && diag === glintStep - 1) {
              ctx.fillStyle = '#fff8a8';
            } else {
              ctx.fillStyle = baseColor;
            }
            ctx.fillRect(label.x + col, label.y + row, 1, 1);
          }
        }
      }
      ctx.restore();
    }

    // 1) Box flashes (slot highlight)
    for (let i = 0; i < this.flashes.length; i++) {
      const f = this.flashes[i];
      const t = clamp((now - f.born) / f.life, 0, 1);
      const a = steppedAlpha(t);
      ctx.save();
      ctx.fillStyle = f.color;
      ctx.globalAlpha = f.fillAlpha * a;
      ctx.fillRect(f.rx, f.ry, f.rw, f.rh);
      ctx.globalAlpha = a;
      // Crisp 1px pixel border
      ctx.fillRect(f.rx, f.ry, f.rw, 1);
      ctx.fillRect(f.rx, f.ry + f.rh - 1, f.rw, 1);
      ctx.fillRect(f.rx, f.ry, 1, f.rh);
      ctx.fillRect(f.rx + f.rw - 1, f.ry, 1, f.rh);
      ctx.restore();
    }

    // 2) Pixel tracer beams
    for (let i = 0; i < this.beams.length; i++) {
      const b = this.beams[i];
      const t = clamp((now - b.born) / b.life, 0, 1);
      ctx.save();
      ctx.fillStyle = b.color;
      for (let k = 0; k < 5; k++) {
        const s = clamp(t - k * 0.07, 0, 1);
        if (s <= 0 || s >= 1) continue;
        const arc = Math.sin(s * Math.PI) * -5;
        const px = Math.round(b.x0 + (b.x1 - b.x0) * s);
        const py = Math.round(b.y0 + (b.y1 - b.y0) * s + arc);
        ctx.globalAlpha = (1 - k * 0.18) * steppedAlpha(t);
        const sz = k === 0 ? 2 : 1;
        ctx.fillRect(px, py, sz, sz);
      }
      ctx.restore();
    }

    // 3) Expanding pixel rings (octagonal or diamond outline snapped to 1px grid)
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      const t = clamp((now - r.born) / r.life, 0, 1);
      const eased = 1 - Math.pow(1 - t, 2);
      const rad = Math.round(r.startR + (r.endR - r.startR) * eased);
      ctx.save();
      ctx.fillStyle = r.color;
      ctx.globalAlpha = steppedAlpha(t);
      if (r.shape === 'diamond') {
        for (let d = 0; d <= rad; d++) {
          const dx = d;
          const dy = rad - d;
          ctx.fillRect(Math.round(r.cx + dx), Math.round(r.cy + dy), 1, 1);
          ctx.fillRect(Math.round(r.cx - dx), Math.round(r.cy + dy), 1, 1);
          ctx.fillRect(Math.round(r.cx + dx), Math.round(r.cy - dy), 1, 1);
          ctx.fillRect(Math.round(r.cx - dx), Math.round(r.cy - dy), 1, 1);
        }
      } else {
        // Pixel midpoint circle (crisp retro ring!)
        let x = rad;
        let y = 0;
        let err = 1 - x;
        const cx = Math.round(r.cx);
        const cy = Math.round(r.cy);
        while (x >= y) {
          ctx.fillRect(cx + x, cy + y, 1, 1);
          ctx.fillRect(cx + y, cy + x, 1, 1);
          ctx.fillRect(cx - y, cy + x, 1, 1);
          ctx.fillRect(cx - x, cy + y, 1, 1);
          ctx.fillRect(cx - x, cy - y, 1, 1);
          ctx.fillRect(cx - y, cy - x, 1, 1);
          ctx.fillRect(cx + y, cy - x, 1, 1);
          ctx.fillRect(cx + x, cy - y, 1, 1);
          y++;
          if (err < 0) {
            err += 2 * y + 1;
          } else {
            x--;
            err += 2 * (y - x) + 1;
          }
        }
      }
      ctx.restore();
    }

    // 4) Pixel particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const t = clamp((now - p.born) / p.life, 0, 1);
      const px = Math.round(p.x);
      const py = Math.round(p.y);
      if (px < -2 || px > BOARD_W + 1 || py < -2 || py > BOARD_H + 1) continue;
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = steppedAlpha(t);
      ctx.fillRect(px, py, p.size, p.size);
      ctx.restore();
    }

    // 5) Crisp pixel star-rays (d20=20 jackpot & kill-shot flares)
    for (let i = 0; i < this.rays.length; i++) {
      const ray = this.rays[i];
      const t = clamp((now - ray.born) / ray.life, 0, 1);
      const eased = 1 - Math.pow(1 - t, 2);
      const len = Math.round(ray.maxLen * eased);
      const cx = Math.round(ray.cx);
      const cy = Math.round(ray.cy);
      ctx.save();
      ctx.fillStyle = ray.color;
      ctx.globalAlpha = steppedAlpha(t);
      // Horizontal & vertical cross rays
      ctx.fillRect(cx - len, cy, len * 2 + 1, 1);
      ctx.fillRect(cx, cy - len, 1, len * 2 + 1);
      if (ray.diagonal) {
        const dLen = Math.round(len * 0.65);
        for (let k = 1; k <= dLen; k++) {
          ctx.fillRect(cx + k, cy + k, 1, 1);
          ctx.fillRect(cx - k, cy + k, 1, 1);
          ctx.fillRect(cx + k, cy - k, 1, 1);
          ctx.fillRect(cx - k, cy - k, 1, 1);
        }
      }
      ctx.restore();
    }

    // 6) Inner board rim flashes
    for (let i = 0; i < this.rimFlashes.length; i++) {
      const rf = this.rimFlashes[i];
      const t = clamp((now - rf.born) / rf.life, 0, 1);
      const th = rf.thickness;
      ctx.save();
      ctx.fillStyle = rf.color;
      ctx.globalAlpha = steppedAlpha(t) * 0.85;
      ctx.fillRect(0, 0, BOARD_W, th);
      ctx.fillRect(0, BOARD_H - th, BOARD_W, th);
      ctx.fillRect(0, 0, th, BOARD_H);
      ctx.fillRect(BOARD_W - th, 0, th, BOARD_H);
      ctx.restore();
    }

    // 7) Subtle corner pixel brackets during Clutch tension (harmonized with winReady when active)
    if (this.inPlay && (this.ambientTension === 'clutch' || this.winReady) && !this._prefersReducedMotion()) {
      const pulse = 0.38 + 0.48 * (0.5 + 0.5 * Math.sin(now * 0.009));
      ctx.save();
      ctx.fillStyle = this.winReady
        ? (this.winReady.isMatchWin ? '#ffd452' : '#40ff88')
        : '#ff6c5c';
      ctx.globalAlpha = pulse;
      const len = 5;
      // Top-left
      ctx.fillRect(1, 1, len, 1);
      ctx.fillRect(1, 1, 1, len);
      // Top-right
      ctx.fillRect(BOARD_W - 1 - len, 1, len, 1);
      ctx.fillRect(BOARD_W - 2, 1, 1, len);
      // Bottom-left
      ctx.fillRect(1, BOARD_H - 2, len, 1);
      ctx.fillRect(1, BOARD_H - 1 - len, 1, len);
      // Bottom-right
      ctx.fillRect(BOARD_W - 1 - len, BOARD_H - 2, len, 1);
      ctx.fillRect(BOARD_W - 2, BOARD_H - 1 - len, 1, len);
      ctx.restore();
    }
  }

  /**
   * Draw crisp upright 3x5 pixel micro-callouts (always readable even in 180° rotated PvP).
   * ctx is scaled by pixelScale (dw/BOARD_W, dh/BOARD_H) WITHOUT rotation.
   */
  drawScreenSpace(ctx, rotated = false, now = performance.now()) {
    if (this.suppressed || this.callouts.length === 0) return;

    for (let i = 0; i < this.callouts.length; i++) {
      const c = this.callouts[i];
      const t = clamp((now - c.born) / c.life, 0, 1);
      const eased = 1 - Math.pow(1 - t, 2);
      const baseX = rotated ? BOARD_W - c.x : c.x;
      const baseY = rotated ? BOARD_H - c.y : c.y;
      const text = c.text;
      const totalW = text.length * 4 - 1;
      const drawX = clamp(Math.round(baseX - totalW / 2), 2, BOARD_W - totalW - 2);
      const drawY = clamp(Math.round(baseY - 3 - c.rise * eased), 2, BOARD_H - 7);

      ctx.save();
      ctx.globalAlpha = steppedAlpha(t);
      // 1px dark shadow for unmistakable pixel readability
      this._drawMiniText(ctx, text, drawX + 1, drawY + 1, '#08090c');
      this._drawMiniText(ctx, text, drawX, drawY + 1, '#08090c');
      this._drawMiniText(ctx, text, drawX, drawY, c.color);
      ctx.restore();
    }
  }

  _drawMiniText(ctx, text, x, y, color) {
    ctx.fillStyle = color;
    let cursorX = x;
    for (let i = 0; i < text.length; i++) {
      const glyph = MINI_FONT[text[i]] || MINI_FONT[text[i].toUpperCase()] || MINI_FONT[' '];
      for (let row = 0; row < 5; row++) {
        const line = glyph[row];
        for (let col = 0; col < 3; col++) {
          if (line[col] === '1') {
            ctx.fillRect(cursorX + col, y + row, 1, 1);
          }
        }
      }
      cursorX += 4;
    }
  }
}
