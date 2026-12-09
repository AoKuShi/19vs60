import { SaveManager } from './storage/saveManager.js';
import { SoundManager } from './audio/soundManager.js';
import { CanvasRenderer } from './render/canvasRenderer.js';
import { BettingManager } from './betting/bettingManager.js';
import { createPersistentConfig } from './core/state.js';
import { GameEngine } from './core/rules.js';
import { InputHandler } from './ui/inputHandler.js';
import { TerminalPanel } from './ui/terminalPanel.js';
import { SaveModal } from './ui/saveModal.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const btnSound = document.getElementById('btn-sound');
  const btnSpeed = document.getElementById('btn-speed');
  const btnBetting = document.getElementById('btn-betting');
  const btnTerminal = document.getElementById('btn-terminal');
  const btnSave = document.getElementById('btn-save');
  const btnFullscreen = document.getElementById('btn-fullscreen');

  const saveManager = new SaveManager();
  const soundManager = new SoundManager(saveManager.data.soundMuted);
  const renderer = new CanvasRenderer(canvas);
  const bettingManager = new BettingManager(saveManager);

  const cfg = createPersistentConfig(saveManager.data);

  const handleResize = () => {
    renderer.resizeToContainer(saveManager.data.scalePreset);
    if (engine.state) {
      engine.render();
    }
  };

  const terminalPanel = new TerminalPanel({
    panelEl: document.getElementById('terminal-panel'),
    logEl: document.getElementById('terminal-log'),
    controlsEl: document.getElementById('terminal-controls'),
    closeBtnEl: document.getElementById('btn-close-terminal'),
    saveManager,
    bettingManager,
    onVisibilityChange: () => {
      // Wait for flex layout transition then resize canvas cleanly
      requestAnimationFrame(handleResize);
      setTimeout(handleResize, 220);
    },
  });

  const updateToolbar = () => {
    const d = saveManager.data;
    const unlockedBetting = d.progressStage >= 5;

    btnSound.textContent = cfg.soundMuted ? '🔇 음소거' : '🔊 소리';
    btnSound.classList.toggle('is-muted', cfg.soundMuted);

    btnSpeed.hidden = !unlockedBetting;
    if (unlockedBetting) {
      const lvl = cfg.ts <= 40 ? '속도 1(고속)' : cfg.ts === 80 ? '속도 2(보통)' : '속도 3(기본)';
      btnSpeed.textContent = `⚡ ${lvl}`;
    }

    btnBetting.hidden = !unlockedBetting;
    if (unlockedBetting) {
      btnBetting.textContent = cfg.bettingMode ? '🎲 배팅 ON' : '🎲 배팅 OFF';
      btnBetting.classList.toggle('is-active', cfg.bettingMode);
    }

    btnTerminal.classList.toggle('is-active', terminalPanel.isOpen());
  };

  const saveModal = new SaveModal({
    modalEl: document.getElementById('save-modal'),
    saveManager,
    onAfterImport: () => {
      cfg.soundMuted = saveManager.data.soundMuted;
      soundManager.setMuted(cfg.soundMuted);
      cfg.bettingMode = false;
      engine.forceReturnToMain();
      terminalPanel.cancelPending();
      terminalPanel.renderWelcome();
      handleResize();
      updateToolbar();
    },
    onAfterReset: () => {
      cfg.soundMuted = false;
      cfg.bettingMode = false;
      cfg.ts = 160;
      cfg.aiLv = 0;
      cfg.targetC = 3;
      cfg.infiniteMode = false;
      cfg.isPvP = false;
      soundManager.setMuted(false);
      engine.forceReturnToMain();
      terminalPanel.cancelPending();
      terminalPanel.renderWelcome();
      handleResize();
      updateToolbar();
    },
    onReturnMain: () => {
      terminalPanel.cancelPending();
      engine.forceReturnToMain();
      terminalPanel.renderWelcome();
      updateToolbar();
    },
  });

  const engine = new GameEngine({
    saveManager,
    soundManager,
    renderer,
    bettingManager,
    hooks: {
      onStatusChange: () => updateToolbar(),
      onOpenSettingsModal: () => saveModal.open(),
      onTerminalMessage: (type, payload) => {
        terminalPanel.showEventMessage(type, payload);
        updateToolbar();
      },
      onRequestBet: (opts) => terminalPanel.requestBet(opts),
      onBettingMatchEnd: (settlement) => terminalPanel.showBettingResult(settlement),
    },
  });

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen API unsupported (e.g. iOS Safari)
    } finally {
      setTimeout(handleResize, 100);
    }
  };

  const handleScaleChange = (dir) => {
    const d = saveManager.data;
    if (dir === 'auto') d.scalePreset = 0;
    else if (dir === 'down') d.scalePreset = d.scalePreset === 0 ? 3 : Math.max(1, d.scalePreset - 1);
    else if (dir === 'up') d.scalePreset = d.scalePreset === 0 ? 5 : Math.min(5, d.scalePreset + 1);
    saveManager.save();
    handleResize();
  };

  new InputHandler({
    canvas,
    engine,
    onScaleChange: handleScaleChange,
    onToggleFullscreen: toggleFullscreen,
    isModalOpen: () => saveModal.isOpen(),
  });

  // Top toolbar actions
  btnSound.addEventListener('click', () => {
    soundManager.unlock();
    engine.toggleSound();
  });

  btnSpeed.addEventListener('click', () => {
    soundManager.unlock();
    engine.cycleAiSpeed();
  });

  btnBetting.addEventListener('click', () => {
    soundManager.unlock();
    engine.toggleBettingMode();
  });

  btnTerminal.addEventListener('click', () => {
    terminalPanel.toggle();
    updateToolbar();
  });

  btnSave.addEventListener('click', () => {
    saveModal.open();
  });

  btnFullscreen.addEventListener('click', () => {
    toggleFullscreen();
  });

  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', () => setTimeout(handleResize, 150));
  document.addEventListener('fullscreenchange', () => {
    btnFullscreen.textContent = document.fullscreenElement ? '⛶ 창모드' : '⛶ 전체화면';
    setTimeout(handleResize, 100);
  });

  // Boot game
  engine.init(cfg);
  handleResize();
  updateToolbar();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
