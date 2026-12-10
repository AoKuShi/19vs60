import { RECT } from '../core/constants.js';

const RULEBOOK_W = RECT.S1B1[2]; // 96
const RULEBOOK_H = RECT.S1B1[3]; // 102
const CANVAS_SCALE = 6;

// Pixel-exact box definitions in logical 96x102 rulebook coordinates (S1B1).
// Semantically shared regions (e.g. d20, >3, green undo box) intentionally overlap where appropriate.
export const RULEBOOK_ZONES = [
  {
    id: 'start_d4',
    // Red dotted d4 box: x=[33..47], y=[3..17]
    rects: [[33, 3, 15, 15]],
    polygon: [[33, 3], [48, 3], [48, 18], [33, 18]],
  },
  {
    id: 'op_turn',
    // -> dribble +OR- -> blue dotted swap: top x=[49..87], y=[4..17] + blue box x=[78..92], y=[18..32]
    rects: [[49, 4, 39, 14], [78, 18, 15, 15]],
    polygon: [[49, 4], [88, 4], [88, 18], [93, 18], [93, 33], [78, 33], [78, 18], [49, 18]],
  },
  {
    id: 'reroll',
    // d^2 <- : x=[4..31], y=[4..16]
    rects: [[4, 4, 28, 13]],
    polygon: [[4, 4], [32, 4], [32, 17], [4, 17]],
  },
  {
    id: 'reroll_diff',
    // 1d > 2d -> 1d - 2d ^ : x=[19..72], y=[19..29]
    rects: [[19, 19, 54, 11]],
    polygon: [[19, 19], [73, 19], [73, 30], [19, 30]],
  },
  {
    id: 'reroll_upgrade',
    // 1d <= 2d -> d8 d12 d20 : x=[4..61], y=[35..47] + d20 x=[63..77], y=[34..48]
    rects: [[4, 35, 59, 13], [63, 34, 15, 15]],
    polygon: [[4, 35], [63, 35], [63, 34], [78, 34], [78, 49], [63, 49], [63, 48], [4, 48]],
  },
  {
    id: 'd20_rule',
    // White box [d20 pot x2] : x=[63..92], y=[34..48]
    rects: [[63, 34, 30, 15]],
    polygon: [[63, 34], [93, 34], [93, 49], [63, 49]],
  },
  {
    id: 'board_range',
    // White box [10 <= dribble <= 69] : x=[3..33], y=[50..64]
    rects: [[3, 50, 31, 15]],
    polygon: [[3, 50], [34, 50], [34, 65], [3, 65]],
  },
  {
    id: 'bc_rule',
    // <10, >69 -> BC -> ^ -> d20 : bottom x=[35..72], y=[50..62] + d20 x=[63..77], y=[34..49]
    rects: [[35, 50, 38, 13], [63, 34, 15, 16]],
    polygon: [[63, 34], [78, 34], [78, 50], [73, 50], [73, 63], [35, 63], [35, 50], [63, 50]],
  },
  {
    id: 'bonus_event',
    // Row 5 white box [d12/d20 0, dribble 40, BC -> +10 & +3] : x=[3..78], y=[66..80]
    rects: [[3, 66, 76, 15]],
    polygon: [[3, 66], [79, 66], [79, 81], [3, 81]],
  },
  {
    id: 'no_repeat',
    // Row 6 left white box [undo, d20, BC no repeat x] : x=[3..61], y=[82..96]
    rects: [[3, 82, 59, 15]],
    polygon: [[3, 82], [62, 82], [62, 97], [3, 97]],
  },
  {
    id: 'undo_rule',
    // Green undo box x=[78..92], y=[50..64] + arrow x=[82..87], y=[65..69] + [>3 ->] x=[67..87], y=[70..76]
    rects: [[78, 50, 15, 15], [82, 65, 6, 5], [67, 70, 21, 7]],
    polygon: [[78, 50], [93, 50], [93, 65], [88, 65], [88, 77], [67, 77], [67, 70], [82, 70], [82, 65], [78, 65]],
  },
  {
    id: 'undo_x0',
    // Green undo box x=[78..92], y=[50..64] + arrow & X x=[82..88], y=[65..84] + [>X0 ->] x=[65..88], y=[85..92]
    rects: [[78, 50, 15, 15], [82, 65, 7, 20], [65, 85, 24, 8]],
    polygon: [[78, 50], [93, 50], [93, 65], [89, 65], [89, 93], [65, 93], [65, 85], [82, 85], [82, 65], [78, 65]],
  },
];

function getZoneArea(zone) {
  let area = 0;
  for (const [, , rw, rh] of zone.rects) {
    area += rw * rh;
  }
  return area;
}

function pointInZone(x, y, zone) {
  for (const [rx, ry, rw, rh] of zone.rects) {
    if (x >= rx && x <= rx + rw && y >= ry && y <= ry + rh) {
      return true;
    }
  }
  return false;
}

export class RulebookModal {
  constructor({ modalEl, atlas, saveManager, soundManager, i18n, onStateChange }) {
    this.modalEl = modalEl;
    this.atlas = atlas;
    this.saveManager = saveManager;
    this.sound = soundManager;
    this.i18n = i18n;
    this.onStateChange = onStateChange;

    this._open = false;
    this._quizIndex = 0;
    this._solvedIds = new Set();
    this._hoverZoneId = null;
    this._downPt = null;
    this._selectedZoneId = RULEBOOK_ZONES[0].id;
    this._flashZoneId = null;
    this._flashKind = null; // 'ok' | 'wrong'
    this._flashTimer = null;
    this._feedbackKey = null; // 'wrong' | 'solved' | 'correct' | 'cleared'
    this._justCleared = false;

    this.cardEl = modalEl.querySelector('.rulebook-card');
    this.titleEl = modalEl.querySelector('#rulebook-modal-title');
    this.legendEl = modalEl.querySelector('#rulebook-legend');
    this.layoutEl = modalEl.querySelector('.rb-layout');
    this.canvasWrap = modalEl.querySelector('.rb-canvas-wrap');
    this.canvas = modalEl.querySelector('#rulebook-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.bodyEl = modalEl.querySelector('#rulebook-panel-body');
    this.closeBtn = modalEl.querySelector('#btn-close-rulebook');

    this.canvas.width = RULEBOOK_W * CANVAS_SCALE;
    this.canvas.height = RULEBOOK_H * CANVAS_SCALE;
    this._lastCssW = 0;
    this._lastCssH = 0;

    this._bindEvents();
  }

  _bindEvents() {
    this.closeBtn.addEventListener('click', () => this.close({ giveUpIfIncomplete: true }));
    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) {
        this.close({ giveUpIfIncomplete: true });
      }
    });

    window.addEventListener('keydown', (e) => {
      if (this._open && e.key === 'Escape') {
        this.close({ giveUpIfIncomplete: true });
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const pt = this._clientToLogical(e.clientX, e.clientY);
      const zone = pt ? this._pickHoverZone(pt.x, pt.y) : null;
      const nextId = zone ? zone.id : null;
      if (nextId !== this._hoverZoneId) {
        this._hoverZoneId = nextId;
        this.canvas.style.cursor = nextId ? 'pointer' : 'default';
        this._drawCanvas();
      }
    });

    this.canvas.addEventListener('pointerleave', () => {
      if (this._hoverZoneId !== null) {
        this._hoverZoneId = null;
        this.canvas.style.cursor = 'default';
        this._drawCanvas();
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      this.sound.unlock();
      this._downPt = this._clientToLogical(e.clientX, e.clientY);
    });

    this.canvas.addEventListener('pointerup', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const upPt = this._clientToLogical(e.clientX, e.clientY);
      const downPt = this._downPt;
      this._downPt = null;
      if (!upPt || !downPt) return;
      if (Math.hypot(upPt.x - downPt.x, upPt.y - downPt.y) > 8) return;
      this._handleCanvasClick(upPt.x, upPt.y);
    });

    this.canvas.addEventListener('pointercancel', () => {
      this._downPt = null;
    });

    const scheduleFit = () => {
      if (!this._open) return;
      requestAnimationFrame(() => this._fitCanvas());
    };
    window.addEventListener('resize', scheduleFit);
    window.addEventListener('orientationchange', () => setTimeout(scheduleFit, 120));

    if (typeof ResizeObserver !== 'undefined' && this.layoutEl) {
      this._resizeObserver = new ResizeObserver(scheduleFit);
      this._resizeObserver.observe(this.layoutEl);
    }
  }

  _fitCanvas() {
    if (!this._open || !this.canvasWrap || !this.layoutEl) return;

    const wrapStyle = getComputedStyle(this.canvasWrap);
    const padX = (parseFloat(wrapStyle.paddingLeft) || 0) + (parseFloat(wrapStyle.paddingRight) || 0);
    const padY = (parseFloat(wrapStyle.paddingTop) || 0) + (parseFloat(wrapStyle.paddingBottom) || 0);

    const wrapW = this.canvasWrap.clientWidth;
    const layoutH = this.layoutEl.clientHeight;
    if (wrapW <= 0 || layoutH <= 0) return;

    const availW = Math.max(96, wrapW - padX);
    const isStacked = window.matchMedia('(max-width: 780px)').matches
      && !window.matchMedia('(max-height: 540px) and (min-width: 560px)').matches;
    let availH;
    if (isStacked) {
      const ratioCap = this.isCleared() ? 0.44 : 0.48;
      availH = Math.max(140, Math.min(360, Math.floor(layoutH * ratioCap) - padY));
    } else {
      availH = Math.max(102, this.canvasWrap.clientHeight - padY);
    }

    const scale = Math.min(availW / RULEBOOK_W, availH / RULEBOOK_H);
    const cssW = Math.max(96, Math.floor(RULEBOOK_W * scale));
    const cssH = Math.max(102, Math.floor(RULEBOOK_H * scale));

    if (cssW !== this._lastCssW || cssH !== this._lastCssH) {
      this._lastCssW = cssW;
      this._lastCssH = cssH;
      this.canvas.style.width = `${cssW}px`;
      this.canvas.style.height = `${cssH}px`;
    }
  }

  isOpen() {
    return this._open;
  }

  isCleared() {
    return Boolean(this.saveManager.data.rulebookCleared);
  }

  resetProgress() {
    this._quizIndex = 0;
    this._solvedIds.clear();
    this._feedbackKey = null;
    this._justCleared = false;
    this._flashZoneId = null;
    this._flashKind = null;
    if (this._flashTimer) {
      clearTimeout(this._flashTimer);
      this._flashTimer = null;
    }
  }

  open() {
    this._open = true;
    this._hoverZoneId = null;
    if (!this.isCleared()) {
      this.resetProgress();
    } else {
      this._justCleared = false;
      if (!this._selectedZoneId) {
        this._selectedZoneId = RULEBOOK_ZONES[0].id;
      }
    }
    this.render();
    this.modalEl.classList.add('open');
    this._fitCanvas();
    requestAnimationFrame(() => this._fitCanvas());
  }

  close({ giveUpIfIncomplete = false } = {}) {
    if (!this._open) return;
    this._open = false;
    this.modalEl.classList.remove('open');

    if (!this.saveManager.data.rulebookIntroShown) {
      this.saveManager.data.rulebookIntroShown = true;
      this.saveManager.save();
    }

    if (giveUpIfIncomplete && !this.isCleared()) {
      this.resetProgress();
    }
    this.onStateChange?.();
  }

  _clientToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * RULEBOOK_W,
      y: ((clientY - rect.top) / rect.height) * RULEBOOK_H,
    };
  }

  _getMatchingZones(x, y) {
    const hits = [];
    for (const zone of RULEBOOK_ZONES) {
      if (pointInZone(x, y, zone)) {
        hits.push(zone);
      }
    }
    hits.sort((a, b) => getZoneArea(a) - getZoneArea(b));
    return hits;
  }

  _pickHoverZone(x, y) {
    const hits = this._getMatchingZones(x, y);
    if (hits.length === 0) return null;
    if (!this.isCleared()) {
      // Only hover unsolved zones so solved areas never interfere
      const unsolved = hits.filter((z) => !this._solvedIds.has(z.id));
      return unsolved[0] || null;
    }
    return hits.find((z) => z.id !== this._selectedZoneId) || hits[0];
  }

  _triggerFlash(zoneId, kind, durationMs = 550) {
    this._flashZoneId = zoneId;
    this._flashKind = kind;
    if (this._flashTimer) clearTimeout(this._flashTimer);
    this._flashTimer = setTimeout(() => {
      this._flashZoneId = null;
      this._flashKind = null;
      this._flashTimer = null;
      if (this._open) this._drawCanvas();
    }, durationMs);
  }

  _handleCanvasClick(x, y) {
    const hits = this._getMatchingZones(x, y);
    if (hits.length === 0) return;

    if (this.isCleared()) {
      this.sound.play('click');
      // Cycle through overlapping zones if user clicks the same overlapping spot again
      const curIdx = hits.findIndex((z) => z.id === this._selectedZoneId);
      const chosen = curIdx >= 0 && hits.length > 1 ? hits[(curIdx + 1) % hits.length] : hits[0];
      this._selectedZoneId = chosen.id;
      this.render();
      const activeItem = this.bodyEl.querySelector(`[data-zone-id="${chosen.id}"]`);
      activeItem?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }

    const target = RULEBOOK_ZONES[this._quizIndex];
    if (!target) return;

    // Prioritize exact target match when overlapping zones exist
    if (hits.some((z) => z.id === target.id)) {
      this.sound.play('effect');
      this._solvedIds.add(target.id);
      this._hoverZoneId = null;
      this._triggerFlash(target.id, 'ok', 420);
      this._quizIndex += 1;

      if (this._quizIndex >= RULEBOOK_ZONES.length) {
        this.saveManager.data.rulebookCleared = true;
        this.saveManager.data.rulebookIntroShown = true;
        this.saveManager.save();
        this._justCleared = true;
        this._feedbackKey = 'cleared';
        this._selectedZoneId = RULEBOOK_ZONES[0].id;
        this.onStateChange?.();
      } else {
        this._feedbackKey = 'correct';
      }
      this.render();
      return;
    }

    // Prefer unsolved wrong zone over already-solved zones so solved areas don't block feedback
    const unsolvedHits = hits.filter((z) => !this._solvedIds.has(z.id));
    if (unsolvedHits.length > 0) {
      const picked = unsolvedHits[0];
      this.sound.play('stay');
      this._feedbackKey = 'wrong';
      this._triggerFlash(picked.id, 'wrong', 520);
      this.render();
      return;
    }

    // Clicked strictly inside an already-solved area with no unsolved overlap
    this.sound.play('stay');
    this._feedbackKey = 'solved';
    this.render();
  }

  _tracePolygon(ctx, polygon) {
    const s = CANVAS_SCALE;
    ctx.beginPath();
    for (let i = 0; i < polygon.length; i++) {
      const px = polygon[i][0] * s;
      const py = polygon[i][1] * s;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  _drawZone(ctx, zone, style) {
    ctx.save();
    ctx.lineJoin = 'round';
    this._tracePolygon(ctx, zone.polygon);
    if (style.fill) {
      ctx.fillStyle = style.fill;
      ctx.fill();
    }
    if (style.dash) {
      ctx.setLineDash(style.dash);
    }
    ctx.lineWidth = style.lineWidth;
    ctx.strokeStyle = style.stroke;
    ctx.stroke();
    ctx.restore();
  }

  _drawCanvas() {
    const ctx = this.ctx;
    const s = CANVAS_SCALE;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.imageSmoothingEnabled = false;

    const [sx, sy, sw, sh] = RECT.S1B1;
    ctx.drawImage(this.atlas, sx, sy, sw, sh, 0, 0, sw * s, sh * s);

    const cleared = this.isCleared();

    // Pass 1: subtle guide outlines ONLY for unsolved zones during quiz
    // (Already solved zones are intentionally omitted so they don't clutter or block remaining choices)
    if (!cleared) {
      for (const zone of RULEBOOK_ZONES) {
        if (this._solvedIds.has(zone.id)) continue;
        if (zone.id === this._hoverZoneId || zone.id === this._flashZoneId) continue;
        this._drawZone(ctx, zone, {
          lineWidth: 1.5,
          dash: [6, 4],
          stroke: 'rgba(255, 255, 255, 0.24)',
        });
      }
    }

    // Pass 2: active selection / hover / flash overlays on top
    if (cleared) {
      const selected = RULEBOOK_ZONES.find((z) => z.id === this._selectedZoneId);
      if (selected) {
        this._drawZone(ctx, selected, {
          fill: 'rgba(255, 212, 82, 0.24)',
          lineWidth: 3.5,
          stroke: '#ffd452',
        });
      }
      if (this._hoverZoneId && this._hoverZoneId !== this._selectedZoneId) {
        const hovered = RULEBOOK_ZONES.find((z) => z.id === this._hoverZoneId);
        if (hovered) {
          this._drawZone(ctx, hovered, {
            fill: 'rgba(92, 184, 255, 0.16)',
            lineWidth: 2.5,
            stroke: '#7cd1ff',
          });
        }
      }
    } else {
      if (this._hoverZoneId && this._hoverZoneId !== this._flashZoneId && !this._solvedIds.has(this._hoverZoneId)) {
        const hovered = RULEBOOK_ZONES.find((z) => z.id === this._hoverZoneId);
        if (hovered) {
          this._drawZone(ctx, hovered, {
            fill: 'rgba(92, 184, 255, 0.24)',
            lineWidth: 3,
            stroke: '#7cd1ff',
          });
        }
      }

      if (this._flashZoneId) {
        const flashed = RULEBOOK_ZONES.find((z) => z.id === this._flashZoneId);
        if (flashed) {
          if (this._flashKind === 'wrong') {
            this._drawZone(ctx, flashed, {
              fill: 'rgba(255, 64, 64, 0.36)',
              lineWidth: 3.5,
              stroke: '#ff4040',
            });
          } else if (this._flashKind === 'ok') {
            this._drawZone(ctx, flashed, {
              fill: 'rgba(64, 255, 100, 0.32)',
              lineWidth: 3.5,
              stroke: '#40ff64',
            });
          }
        }
      }
    }
  }

  render() {
    const t = (k, v) => this.i18n.t(k, v);
    const cleared = this.isCleared();

    this.cardEl?.classList.toggle('is-completed', cleared);
    this.cardEl?.classList.toggle('is-quiz', !cleared);

    this.closeBtn.setAttribute('aria-label', t('modal.close'));
    this.titleEl.textContent = cleared ? t('rulebook.completedTitle') : t('rulebook.quizTitle');
    this.legendEl.textContent = t('rulebook.legend');

    this._drawCanvas();

    if (!cleared) {
      this._renderQuizBody();
    } else {
      this._renderCompletedBody();
      if (this._justCleared) {
        this.bodyEl.scrollTop = 0;
      }
    }

    if (this._open) {
      requestAnimationFrame(() => this._fitCanvas());
    }
  }

  _renderQuizBody() {
    const t = (k, v) => this.i18n.t(k, v);
    const total = RULEBOOK_ZONES.length;
    const current = Math.min(this._quizIndex + 1, total);
    const zone = RULEBOOK_ZONES[this._quizIndex] || RULEBOOK_ZONES[0];
    const item = t(`rulebook.items.${zone.id}`);

    let fbText = '';
    let fbClass = '';
    if (this._feedbackKey === 'wrong') {
      fbText = t('rulebook.wrongFeedback');
      fbClass = 'err';
    } else if (this._feedbackKey === 'solved') {
      fbText = t('rulebook.alreadySolved');
      fbClass = 'err';
    } else if (this._feedbackKey === 'correct') {
      fbText = t('rulebook.correctFeedback');
      fbClass = 'ok';
    }

    const pct = Math.round((this._quizIndex / total) * 100);

    this.bodyEl.innerHTML = `
      <div class="rb-quiz-wrap">
        <div class="rb-progress-row">
          <span class="rb-progress-label">${t('rulebook.progress', { current, total })}</span>
          <span class="rb-progress-pct">${pct}%</span>
        </div>
        <div class="rb-progress-bar">
          <div class="rb-progress-fill" style="width:${pct}%"></div>
        </div>
        <p class="rb-instruction">${t('rulebook.instruction')}</p>
        <div class="rb-question-card">
          <div class="rb-question-num">RULE #${current}</div>
          <div class="rb-question-text">${item.text}</div>
        </div>
        <div class="rb-feedback ${fbClass}" aria-live="polite">${fbText}</div>
        <div class="rb-quiz-footer">
          <button type="button" id="btn-rb-giveup" class="modal-btn danger full">${t('rulebook.giveUpBtn')}</button>
          <div class="rb-giveup-hint">${t('rulebook.giveUpHint')}</div>
        </div>
      </div>
    `;

    this.bodyEl.querySelector('#btn-rb-giveup')?.addEventListener('click', () => {
      this.sound.play('stay');
      this.close({ giveUpIfIncomplete: true });
    });
  }

  _renderCompletedBody() {
    const t = (k, v) => this.i18n.t(k, v);
    const extraRules = t('rulebook.extraRules') || [];

    const bannerHtml = this._justCleared
      ? `<div class="rb-cleared-banner">${t('rulebook.clearedBanner')}</div>`
      : '';

    const listHtml = RULEBOOK_ZONES.map((z, idx) => {
      const item = t(`rulebook.items.${z.id}`);
      const active = z.id === this._selectedZoneId ? 'is-selected' : '';
      return `
        <button type="button" class="rb-rule-item ${active}" data-zone-id="${z.id}">
          <div class="rb-rule-head">
            <span class="rb-rule-num">${idx + 1}.</span>
            <span class="rb-rule-tag">${item.tag}</span>
          </div>
          <div class="rb-rule-desc">${item.text}</div>
        </button>
      `;
    }).join('');

    const extraHtml = extraRules
      .map((line) => `<li>${line}</li>`)
      .join('');

    this.bodyEl.innerHTML = `
      <div class="rb-completed-wrap">
        ${bannerHtml}
        <p class="rb-instruction">${t('rulebook.completedHint')}</p>
        <div class="rb-rule-list">${listHtml}</div>
        <div class="rb-extra-box">
          <div class="rb-extra-title">${t('rulebook.extraTitle')}</div>
          <ul>${extraHtml}</ul>
        </div>
      </div>
    `;

    this.bodyEl.querySelectorAll('.rb-rule-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.unlock();
        this.sound.play('click');
        this._selectedZoneId = btn.dataset.zoneId;
        this.bodyEl.querySelectorAll('.rb-rule-item').forEach((b) => {
          b.classList.toggle('is-selected', b.dataset.zoneId === this._selectedZoneId);
        });
        this._drawCanvas();
      });
    });
  }
}
