import { BOARD_W, BOARD_H, RECT, GOAL_19, GOAL_60, getGlyph } from '../core/constants.js';
import { splitScoreDigits, isRotatedView } from '../core/state.js';
import { buildAtlasCanvas } from './atlasData.js';
import { EffectsManager } from './effectsManager.js';

// Exact 3x5 team letter bitmaps matching R4A1/R4A2 panels & AIR/AIB sprites
const TEAM_LETTER_3X5 = Object.freeze({
  R: ['110', '101', '101', '110', '101'],
  B: ['110', '101', '110', '101', '110'],
});

// Unified team palette harmonizing atlas RED (#ff4040) with high-contrast UI BLUE (#4064ff)
const TURN_POINTER_COLORS = Object.freeze({
  R: { fill: '#ff4040', letter: '#ffffff', tick: '#ff4040' },
  B: { fill: '#4064ff', letter: '#ffffff', tick: '#4064ff' },
});

// Exact atlas undo-border green (ATLAS_PALETTE[4] = [64, 255, 64, 255], used by R7A1)
const METER_CURRENT_Q_COLOR = '#40ff40';

function getActiveTurnContext(state) {
  if (!state || !state.slots) return null;
  if (state.slots.S0N2 === RECT.GR) {
    const team = state.slots.S2R4 === RECT.R4A1 ? 'R' : 'B';
    return { side: '19', team };
  }
  if (state.slots.S0N1 === RECT.GR) {
    const team = state.slots.S1R4 === RECT.R4A1 ? 'R' : 'B';
    return { side: '60', team };
  }
  return null;
}

function computeWinReadyInfo(state) {
  if (
    !state ||
    !state.inPlay ||
    state.gameEnded ||
    state.menuOpen ||
    state.slots?.B1 !== RECT.EMP ||
    !state.canOperate ||
    !(state.Qn0 > 0)
  ) {
    return null;
  }
  let turnIs19 = null;
  if (state.slots?.S0N2 === RECT.GR) turnIs19 = true;
  else if (state.slots?.S0N1 === RECT.GR) turnIs19 = false;
  else return null;

  const goal = turnIs19 ? GOAL_19 : GOAL_60;
  const minusWins = Boolean(
    state.enabled?.C3 &&
    state.slots?.S3R3 === RECT.R3A1 &&
    state.Q - state.Qn0 === goal
  );
  const plusWins = Boolean(
    state.enabled?.C4 &&
    state.slots?.S4R3 === RECT.R3A2 &&
    state.Q + state.Qn0 === goal
  );
  if (!minusWins && !plusWins) return null;

  let isMatchWin = Boolean(state.infiniteMode);
  if (!isMatchWin) {
    const mult = state.slots?.S3R7 === RECT.R7A2 ? 2 : 1;
    const effPot = (state.bonusN || 1) * mult * 10;
    const limit = Math.min(1000, (state.targetC || 3) * 100);
    const myScore = turnIs19 ? (state.score19 || 0) : (state.score60 || 0);
    isMatchWin = myScore + effPot >= limit;
  }

  return {
    side: turnIs19 ? '19' : '60',
    dir: minusWins ? 'minus' : 'plus',
    Q: state.Q,
    goal,
    isMatchWin,
  };
}

export class CanvasRenderer {
  constructor(displayCanvas) {
    this.displayCanvas = displayCanvas;
    this.displayCtx = displayCanvas.getContext('2d');
    this.atlas = buildAtlasCanvas();
    this.effects = new EffectsManager({ canvasEl: displayCanvas });

    this.buffer = document.createElement('canvas');
    this.buffer.width = BOARD_W;
    this.buffer.height = BOARD_H;
    this.bctx = this.buffer.getContext('2d');
    this.bctx.imageSmoothingEnabled = false;

    this._lastState = null;
    this._rafId = null;
    this._onFxFrame = this._onFxFrame.bind(this);
  }

  _blit(rect, dx, dy) {
    if (!rect || rect[2] === 0 || rect[3] === 0) return;
    this.bctx.drawImage(
      this.atlas,
      rect[0], rect[1], rect[2], rect[3],
      dx, dy, rect[2], rect[3]
    );
  }

  _drawRightTurnArrow(dx, dy, team) {
    const ctx = this.bctx;
    const theme = TURN_POINTER_COLORS[team];
    if (!theme) {
      this._blit(RECT.GR, dx, dy);
      return;
    }
    ctx.fillStyle = theme.fill;
    // Exact 3x5 right-pointing arrow silhouette matching RECT.GR
    ctx.fillRect(dx, dy, 1, 5);
    ctx.fillRect(dx + 1, dy + 1, 1, 3);
    ctx.fillRect(dx + 2, dy + 2, 1, 1);
  }

  _drawGoalTicks(state) {
    const s = state?.slots;
    if (!s) return;
    const ctx = this.bctx;
    const team19 = s.S2R4 === RECT.R4A1 ? 'R' : (s.S2R4 === RECT.R4A2 ? 'B' : null);
    const team60 = s.S1R4 === RECT.R4A1 ? 'R' : (s.S1R4 === RECT.R4A2 ? 'B' : null);
    // Keep both winning goal ticks (19 at y=32, 60 at y=73) permanently fixed to their owning team's color
    if (team19) {
      ctx.fillStyle = TURN_POINTER_COLORS[team19].tick;
      ctx.fillRect(25, GOAL_19 + 13, 3, 1);
    }
    if (team60) {
      ctx.fillStyle = TURN_POINTER_COLORS[team60].tick;
      ctx.fillRect(25, GOAL_60 + 13, 3, 1);
    }
  }

  _drawMeterTurnPointer(q, turnCtx) {
    const ctx = this.bctx;
    const y0 = q + 13; // Exact horizontal centerline aligned with ruler tick (x=26, y=Q+13)

    // 1) High-visibility 3px horizontal green bar (matching R7A1 undo border #40ff40) at exact Q position (x=25..27, y0)
    ctx.fillStyle = METER_CURRENT_Q_COLOR;
    ctx.fillRect(25, y0, 3, 1);

    const theme = TURN_POINTER_COLORS[turnCtx?.team];
    if (!theme) {
      this._blit(RECT.GL, 29, q + 11);
      return;
    }

    // 2) Unified 8x7 pixel-art pointed team tag (x=29..36, y=y0-3..y0+3)
    //    Left 3x5 tip (x=29..31) preserves exact RECT.GL alignment;
    //    Right tag body (x=32..36) embeds exact 3x5 white 'R'/'B' matching R4A1/R4A2 panels.
    ctx.fillStyle = theme.fill;
    ctx.fillRect(29, y0, 1, 1);         // sharp tip
    ctx.fillRect(30, y0 - 1, 1, 3);     // arrowhead mid
    ctx.fillRect(31, y0 - 2, 1, 5);     // arrowhead base
    ctx.fillRect(32, y0 - 3, 4, 7);     // tag body (x=32..35)
    ctx.fillRect(36, y0 - 2, 1, 5);     // beveled right edge (x=36)

    // Exact 3x5 white R/B glyph centered at x=33..35, y=y0-2..y0+2
    const glyph = TEAM_LETTER_3X5[turnCtx.team];
    ctx.fillStyle = theme.letter;
    for (let row = 0; row < 5; row++) {
      const line = glyph[row];
      for (let col = 0; col < 3; col++) {
        if (line[col] === '1') {
          ctx.fillRect(33 + col, y0 - 2 + row, 1, 1);
        }
      }
    }
  }

  triggerEffect(type, payload) {
    const started = this.effects.trigger(type, payload);
    if (started) {
      this._scheduleFxLoop();
    }
    return started;
  }

  setEffectsSuppressed(suppressed) {
    this.effects.setSuppressed(suppressed);
    if (suppressed) {
      this._stopFxLoop();
      if (this._lastState) this._present(performance.now());
    } else if (this._lastState) {
      this.effects.setWinReady(computeWinReadyInfo(this._lastState));
      this._present(performance.now());
      if (this.effects.needsAnimationLoop()) {
        this._scheduleFxLoop();
      }
    }
  }

  setTensionAmbient(level, inPlay) {
    this.effects.setAmbientState(level, inPlay);
    if (this.effects.needsAnimationLoop()) {
      this._scheduleFxLoop();
    } else if (this._lastState && this._rafId === null) {
      this._present(performance.now());
    }
  }

  clearEffects() {
    this.effects.clear();
    this._stopFxLoop();
    if (this._lastState) {
      this._present(performance.now());
    }
  }

  _scheduleFxLoop() {
    if (this._rafId !== null || typeof requestAnimationFrame !== 'function') return;
    this._rafId = requestAnimationFrame(this._onFxFrame);
  }

  _stopFxLoop() {
    if (this._rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _onFxFrame(now) {
    this._rafId = null;
    if (!this._lastState) return;
    this.effects.update(now);
    this._present(now);
    if (this.effects.needsAnimationLoop()) {
      this._scheduleFxLoop();
    }
  }

  _present(now = performance.now()) {
    const state = this._lastState;
    if (!state) return;

    const dctx = this.displayCtx;
    const dw = this.displayCanvas.width;
    const dh = this.displayCanvas.height;
    const rotated = isRotatedView(state);
    const sx = dw / BOARD_W;
    const sy = dh / BOARD_H;

    dctx.save();
    dctx.imageSmoothingEnabled = false;
    dctx.clearRect(0, 0, dw, dh);
    if (rotated) {
      dctx.translate(dw, dh);
      dctx.rotate(Math.PI);
    }
    dctx.drawImage(this.buffer, 0, 0, BOARD_W, BOARD_H, 0, 0, dw, dh);

    if (this.effects.hasActiveEffects()) {
      dctx.save();
      dctx.scale(sx, sy);
      this.effects.drawBoardSpace(dctx, now);
      dctx.restore();
    }
    dctx.restore();

    if (this.effects.hasActiveEffects()) {
      dctx.save();
      dctx.imageSmoothingEnabled = false;
      dctx.scale(sx, sy);
      this.effects.drawScreenSpace(dctx, rotated, now);
      dctx.restore();
    }
  }

  resizeToContainer(scalePreset = 0) {
    const parent = this.displayCanvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const rect = parent.getBoundingClientRect();
    const availW = Math.max(102, rect.width);
    const availH = Math.max(151, rect.height);

    let cssW, cssH;
    if (scalePreset > 0) {
      const mult = scalePreset + 1;
      const maxMult = Math.min(availW / BOARD_W, availH / BOARD_H);
      const eff = Math.min(mult, maxMult);
      cssW = Math.floor(BOARD_W * eff);
      cssH = Math.floor(BOARD_H * eff);
    } else {
      const ratio = Math.min(availW / BOARD_W, availH / BOARD_H);
      cssW = Math.floor(BOARD_W * ratio);
      cssH = Math.floor(BOARD_H * ratio);
    }

    this.displayCanvas.style.width = `${cssW}px`;
    this.displayCanvas.style.height = `${cssH}px`;

    const pixelScale = Math.max(1, Math.round((cssW * dpr) / BOARD_W));
    const targetW = BOARD_W * pixelScale;
    const targetH = BOARD_H * pixelScale;
    if (this.displayCanvas.width !== targetW || this.displayCanvas.height !== targetH) {
      this.displayCanvas.width = targetW;
      this.displayCanvas.height = targetH;
    }
  }

  render(state) {
    const s = state.slots;
    const d = state.dice;
    const ctx = this.bctx;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);

    const turnCtx = getActiveTurnContext(state);

    this._blit(RECT.BG, 0, 0);
    this._drawGoalTicks(state);
    if (s.S1R1 === RECT.GL) {
      this._drawMeterTurnPointer(state.Q, turnCtx);
    } else {
      this._blit(s.S1R1, 29, state.Q + 11);
    }

    this._blit(s.S3R3, 54, 107);
    this._blit(s.S4R3, 77, 107);
    this._blit(s.S1R3, 54, 128);
    this._blit(s.S2R3, 77, 128);

    this._blit(s.S4R2, 54, 27);
    this._blit(s.S3R2, 54, 47);
    this._blit(s.S2R2, 54, 67);
    this._blit(s.S1R2, 54, 87);

    this._blit(s.S2R4, 27, 107);
    this._blit(s.S1R4, 27, 128);

    this._blit(s.S3R7, 5, 5);
    this._blit(s.S2R7, 26, 106);
    this._blit(s.S1R7, 26, 127);

    this._blit(s.S1R5, 78, 5);
    this._blit(s.S2R5, 53, 5);

    this._blit(s.S5R2, 54, 87 - 20 * state.twinsBlueIdx);

    if (s.S0N1 === RECT.GR && turnCtx?.side === '60') {
      this._drawRightTurnArrow(6, 134, turnCtx.team);
    } else {
      this._blit(s.S0N1, 6, 134);
    }
    if (s.S0N2 === RECT.GR && turnCtx?.side === '19') {
      this._drawRightTurnArrow(6, 113, turnCtx.team);
    } else {
      this._blit(s.S0N2, 6, 113);
    }

    if (state.showScores) {
      const d60 = splitScoreDigits(state.score60);
      this._blit(getGlyph('B', d60.d1000), 32, 140);
      this._blit(getGlyph('B', d60.d100), 36, 140);
      this._blit(getGlyph('B', d60.d10), 40, 140);
      this._blit(getGlyph('B', d60.d1), 44, 140);
    }
    this._blit(getGlyph('B', state.delta60.d3), 32, 129);
    this._blit(getGlyph('B', state.delta60.d0), 36, 129);
    this._blit(getGlyph('B', state.delta60.d2), 40, 129);
    this._blit(getGlyph('B', state.delta60.d1), 44, 129);

    this._blit(getGlyph(state.targetColor, state.targetDigit), 65, 131);
    this._blit(s.S2N0, 65, 131);

    if (state.showScores) {
      const d19 = splitScoreDigits(state.score19);
      this._blit(getGlyph('B', d19.d1000), 32, 119);
      this._blit(getGlyph('B', d19.d100), 36, 119);
      this._blit(getGlyph('B', d19.d10), 40, 119);
      this._blit(getGlyph('B', d19.d1), 44, 119);
    }
    this._blit(getGlyph('B', state.delta19.d3), 32, 108);
    this._blit(getGlyph('B', state.delta19.d0), 36, 108);
    this._blit(getGlyph('B', state.delta19.d2), 40, 108);
    this._blit(getGlyph('B', state.delta19.d1), 44, 108);

    this._blit(getGlyph('W', d.d4.diff), 93, 98);
    this._blit(getGlyph(d.d4.color, d.d4.glyph), 74, 93);

    this._blit(getGlyph('W', d.d8.diff), 93, 78);
    this._blit(getGlyph(d.d8.color, d.d8.glyph), 74, 73);

    this._blit(getGlyph('W', d.d12.diff2), 89, 58);
    this._blit(getGlyph('W', d.d12.diff1), 93, 58);
    this._blit(getGlyph(d.d12.color, d.d12.g2), 72, 53);
    this._blit(getGlyph(d.d12.color, d.d12.g1), 76, 53);
    this._blit(getGlyph(d.d12.color, d.d12.g0), 74, 53);

    this._blit(getGlyph('W', d.d20.diff2), 89, 28);
    this._blit(getGlyph('W', d.d20.diff1), 93, 28);
    this._blit(getGlyph(d.d20.color, d.d20.g2), 72, 33);
    this._blit(getGlyph(d.d20.color, d.d20.g1), 76, 33);
    this._blit(getGlyph(d.d20.color, d.d20.g0), 74, 33);

    const bn = state.bonusDigits;
    this._blit(getGlyph('W', bn.n2), 90, 16);
    this._blit(getGlyph('W', bn.n1), 94, 16);
    this._blit(getGlyph('W', bn.n3), 86, 16);
    this._blit(getGlyph('W', bn.n4), 82, 16);

    const inf = state.infDigits;
    this._blit(getGlyph('W', inf.o2), 65, 139);
    this._blit(getGlyph('W', inf.o1), 69, 139);
    this._blit(getGlyph('W', inf.o3), 61, 139);
    this._blit(getGlyph('W', inf.o4), 57, 139);

    const bp = state.bonusDelta;
    this._blit(getGlyph('W', bp.p0), 86, 6);
    this._blit(getGlyph('W', bp.p2), 90, 6);
    this._blit(getGlyph('W', bp.p1), 94, 6);

    if (!state.hideMainDice) {
      this._blit(getGlyph('W', d.d6.glyph), 86, 10);
      this._blit(getGlyph('W', d.d99.g1), 57, 10);
      this._blit(getGlyph('W', d.d99.g2), 65, 10);
    }

    this._blit(s.S1R6, 5, 91);
    this._blit(s.S2R6, 42, 91);
    this._blit(s.S3R6, 61, 110);
    this._blit(s.S4R6, 84, 110);
    this._blit(s.S5R6, 61, 90);
    this._blit(s.S6R6, 61, 70);
    this._blit(s.S7R6, 61, 50);
    this._blit(s.S8R6, 61, 30);
    this._blit(s.S9R6, 24, 121);

    if (state.showQ) {
      const qTens = Math.floor(state.Q / 10);
      const qOnes = state.Q % 10;
      this._blit(getGlyph('W', qTens), 65, 16);
      this._blit(getGlyph('W', qOnes), 69, 16);
    }

    this._blit(s.B1, 3, 3);
    this._blit(s.S4R7, 8, 67);

    this._lastState = state;
    this.effects.setWinReady(computeWinReadyInfo(state));
    const now = performance.now();
    if (this.effects.hasVisualOverlay()) {
      this.effects.update(now);
    }
    this._present(now);
    if (this.effects.needsAnimationLoop()) {
      this._scheduleFxLoop();
    } else {
      this._stopFxLoop();
    }
  }
}
