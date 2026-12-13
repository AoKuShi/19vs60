import { BOARD_W, BOARD_H, HITBOXES, RECT } from '../core/constants.js';
import { isRotatedView } from '../core/state.js';

const HITBOX_ORDER = ['C0', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C11'];

export class InputHandler {
  constructor({ canvas, engine, onScaleChange, onToggleFullscreen, isModalOpen }) {
    this.canvas = canvas;
    this.engine = engine;
    this.onScaleChange = onScaleChange;
    this.onToggleFullscreen = onToggleFullscreen;
    this.isModalOpen = isModalOpen;

    this._downBtn = null;
    this._bindEvents();
  }

  _clientToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    let x = ((clientX - rect.left) / rect.width) * BOARD_W;
    let y = ((clientY - rect.top) / rect.height) * BOARD_H;
    if (isRotatedView(this.engine.state)) {
      x = BOARD_W - x;
      y = BOARD_H - y;
    }
    return { x, y };
  }

  _hitTest(clientX, clientY) {
    const pt = this._clientToLogical(clientX, clientY);
    if (!pt) return null;
    for (const id of HITBOX_ORDER) {
      const [bx, by, bw, bh] = HITBOXES[id];
      if (pt.x >= bx && pt.x <= bx + bw && pt.y >= by && pt.y <= by + bh) {
        return id;
      }
    }
    return null;
  }

  _isOnMainScreen() {
    const s = this.engine.state;
    return s && (s.slots.S3R3 === RECT.R3D1 || s.slots.S3R3 === RECT.R3D2);
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      this.engine.sound.unlock();
      this._downBtn = this._hitTest(e.clientX, e.clientY);
    });

    this.canvas.addEventListener('pointerup', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const hit = this._hitTest(e.clientX, e.clientY);
      const down = this._downBtn;
      this._downBtn = null;
      if (hit && hit === down) {
        this.engine.handleButton(hit);
      }
    });

    this.canvas.addEventListener('pointercancel', () => {
      this._downBtn = null;
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const hit = this._hitTest(e.clientX, e.clientY);
      const active = hit && !this.engine.state.inputLocked && this.engine.state.enabled[hit];
      this.canvas.style.cursor = active ? 'pointer' : 'default';
    });

    // Prevent double-tap zoom / context menu on game board
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      if (this.isModalOpen?.()) return;
      const activeEl = document.activeElement;
      const tag = activeEl?.tagName;
      if (tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (tag === 'INPUT') {
        if (activeEl.type !== 'range' || e.key.startsWith('Arrow')) return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key.toLowerCase();
      const code = e.code;

      if (key === 'a') {
        e.preventDefault();
        this.engine.handleButton('C1');
      } else if (key === 's') {
        e.preventDefault();
        this.engine.handleButton('C2');
      } else if (key === 'q') {
        e.preventDefault();
        this.engine.handleButton('C3');
      } else if (key === 'w') {
        e.preventDefault();
        this.engine.handleButton('C4');
      } else if (key === '1' || code === 'Numpad1') {
        e.preventDefault();
        this.engine.handleKey1();
      } else if (key === '2' || code === 'Numpad2') {
        e.preventDefault();
        this.engine.handleButton('C6');
      } else if (key === '3' || code === 'Numpad3') {
        e.preventDefault();
        this.engine.handleButton('C7');
      } else if (key === '4' || code === 'Numpad4') {
        e.preventDefault();
        this.engine.handleButton('C8');
      } else if (key === '5' || code === 'Numpad5') {
        e.preventDefault();
        this.engine.handleButton('C9');
      } else if (key === '6' || code === 'Numpad6') {
        e.preventDefault();
        this.engine.handleButton('C0');
      } else if (key === 'e') {
        e.preventDefault();
        this.engine.handleUndoKey();
      } else if (key === 'o') {
        e.preventDefault();
        this.engine.toggleSound();
      } else if (key === 'p') {
        e.preventDefault();
        this.engine.toggleSpeedMode();
      } else if (key === 'i') {
        e.preventDefault();
        this.engine.toggleBettingMode();
      } else if ((key === '7' || code === 'Numpad7') && this._isOnMainScreen()) {
        e.preventDefault();
        this.onScaleChange?.('auto');
      } else if ((key === '8' || code === 'Numpad8') && this._isOnMainScreen()) {
        e.preventDefault();
        this.onScaleChange?.('down');
      } else if ((key === '9' || code === 'Numpad9') && this._isOnMainScreen()) {
        e.preventDefault();
        this.onScaleChange?.('up');
      } else if ((key === '0' || code === 'Numpad0') && this._isOnMainScreen()) {
        e.preventDefault();
        this.onToggleFullscreen?.();
      }
    });
  }
}
