import { SaveManager } from './storage/saveManager.js';
import { I18nManager } from './i18n/i18n.js';
import { SoundManager } from './audio/soundManager.js';
import { CanvasRenderer } from './render/canvasRenderer.js';
import { BettingManager } from './betting/bettingManager.js';
import { createPersistentConfig } from './core/state.js';
import { GameEngine } from './core/rules.js';
import { InputHandler } from './ui/inputHandler.js';
import { TerminalPanel } from './ui/terminalPanel.js';
import { SaveModal } from './ui/saveModal.js';
import { RulebookModal } from './ui/rulebookModal.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const btnRules = document.getElementById('btn-rules');
  const soundControl = document.getElementById('sound-control');
  const btnSound = document.getElementById('btn-sound');
  const soundVolumeSlider = document.getElementById('sound-volume');
  const btnSpeed = document.getElementById('btn-speed');
  const btnBetting = document.getElementById('btn-betting');
  const btnTerminal = document.getElementById('btn-terminal');
  const btnSave = document.getElementById('btn-save');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const langSelect = document.getElementById('lang-select');

  const saveManager = new SaveManager();
  const i18n = new I18nManager(saveManager);
  const soundManager = new SoundManager(saveManager.data.soundMuted, saveManager.data.soundVolume);
  const renderer = new CanvasRenderer(canvas);
  const bettingManager = new BettingManager(saveManager, i18n);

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
    i18n,
    onVisibilityChange: () => {
      requestAnimationFrame(handleResize);
      setTimeout(handleResize, 220);
    },
  });

  const rulebookModal = new RulebookModal({
    modalEl: document.getElementById('rulebook-modal'),
    atlas: renderer.atlas,
    saveManager,
    soundManager,
    i18n,
    onStateChange: () => {
      updateToolbar();
      if (saveModal.isOpen()) saveModal.renderSummary();
    },
  });

  const applyTensionUI = (level) => {
    const isMax = engine.isMaxSpeedMode();
    const s = engine.state;
    const activePlay = Boolean(s && s.inPlay && !s.gameEnded && !s.menuOpen);
    btnSpeed.classList.toggle('is-tension-focus', !isMax && activePlay && level === 'focus');
    btnSpeed.classList.toggle('is-tension-clutch', !isMax && activePlay && level === 'clutch');
    canvas.classList.toggle('is-tension-focus', !isMax && activePlay && level === 'focus');
    canvas.classList.toggle('is-tension-clutch', !isMax && activePlay && level === 'clutch');
  };

  const updateToolbar = () => {
    const t = (k, v) => i18n.t(k, v);
    const d = saveManager.data;
    const unlockedBetting = d.progressStage >= 5;
    const isMaxSpeed = engine.isMaxSpeedMode();
    const effectiveMuted = isMaxSpeed || cfg.soundMuted || cfg.soundVolume <= 0;
    const displayVol = effectiveMuted ? 0 : cfg.soundVolume;

    btnRules.textContent = d.rulebookCleared ? t('topbar.rulesCleared') : t('topbar.rules');
    btnRules.classList.toggle('is-active', rulebookModal.isOpen());

    soundControl.classList.toggle('is-locked', isMaxSpeed);
    soundControl.classList.toggle('is-muted', effectiveMuted);
    btnSound.disabled = isMaxSpeed;
    soundVolumeSlider.disabled = isMaxSpeed;
    btnSound.textContent = effectiveMuted ? '🔇' : displayVol < 45 ? '🔉' : '🔊';
    soundVolumeSlider.value = String(displayVol);
    soundVolumeSlider.style.setProperty('--vol-pct', `${displayVol}%`);

    const soundTip = isMaxSpeed
      ? t('topbar.soundLocked')
      : effectiveMuted
        ? t('topbar.soundOff')
        : `${t('topbar.soundOn')} (${displayVol}%)`;
    btnSound.setAttribute('aria-label', soundTip);
    btnSound.title = soundTip;
    soundControl.title = soundTip;
    soundVolumeSlider.setAttribute('aria-label', t('topbar.soundVolumeAria'));

    btnSpeed.hidden = !unlockedBetting;
    if (unlockedBetting) {
      btnSpeed.textContent = isMaxSpeed ? t('topbar.speedMax') : t('topbar.speedAuto');
      btnSpeed.classList.toggle('is-speed-max', isMaxSpeed);
    }
    applyTensionUI(engine.getTensionLevel());

    btnBetting.hidden = !unlockedBetting;
    if (unlockedBetting) {
      btnBetting.textContent = cfg.bettingMode ? t('topbar.bettingOn') : t('topbar.bettingOff');
      btnBetting.classList.toggle('is-active', cfg.bettingMode);
    }

    btnTerminal.textContent = t('topbar.terminal');
    btnTerminal.classList.toggle('is-active', terminalPanel.isOpen());

    btnSave.textContent = t('topbar.save');
    btnFullscreen.textContent = document.fullscreenElement ? t('topbar.windowed') : t('topbar.fullscreen');

    langSelect.value = i18n.getLang();
    langSelect.setAttribute('aria-label', t('topbar.langAria'));
  };

  const saveModal = new SaveModal({
    modalEl: document.getElementById('save-modal'),
    saveManager,
    i18n,
    onAfterImport: () => {
      cfg.soundMuted = saveManager.data.soundMuted;
      cfg.soundVolume = saveManager.data.soundVolume;
      cfg.lastNonZeroVolume = cfg.soundVolume > 0 ? cfg.soundVolume : 100;
      cfg.speedMode = saveManager.data.progressStage >= 5 && saveManager.data.speedMode === 'max' ? 'max' : 'auto';
      cfg.bettingMode = false;
      i18n.syncFromSave();
      rulebookModal.resetProgress();
      engine.forceReturnToMain();
      terminalPanel.cancelPending();
      terminalPanel.renderWelcome();
      handleResize();
      updateToolbar();
    },
    onAfterReset: () => {
      cfg.soundMuted = false;
      cfg.soundVolume = 100;
      cfg.lastNonZeroVolume = 100;
      cfg.speedMode = 'auto';
      cfg.bettingMode = false;
      cfg.aiLv = 0;
      cfg.targetC = 3;
      cfg.infiniteMode = false;
      cfg.isPvP = false;
      i18n.syncFromSave();
      rulebookModal.resetProgress();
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
      onTensionChange: (level) => applyTensionUI(level),
      onOpenSettingsModal: () => saveModal.open(),
      onTerminalMessage: (type, payload) => {
        terminalPanel.showEventMessage(type, payload);
        updateToolbar();
      },
      onRequestBet: (opts) => terminalPanel.requestBet(opts),
      onBettingMatchEnd: (settlement) => terminalPanel.showBettingResult(settlement),
    },
  });

  i18n.onChange(() => {
    updateToolbar();
    saveModal.applyLanguage();
    terminalPanel.refreshLanguage();
    if (rulebookModal.isOpen()) {
      rulebookModal.render();
    }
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
    isModalOpen: () => saveModal.isOpen() || rulebookModal.isOpen(),
  });

  // Top toolbar actions
  btnRules.addEventListener('click', () => {
    soundManager.unlock();
    rulebookModal.open();
    updateToolbar();
  });

  btnSound.addEventListener('click', () => {
    soundManager.unlock();
    engine.toggleSound();
    btnSound.blur();
  });

  soundVolumeSlider.addEventListener('input', () => {
    soundManager.unlock();
    engine.setSoundVolume(soundVolumeSlider.value, { persist: false });
  });

  soundVolumeSlider.addEventListener('change', () => {
    soundManager.unlock();
    engine.setSoundVolume(soundVolumeSlider.value, { persist: true });
    soundVolumeSlider.blur();
  });

  soundVolumeSlider.addEventListener('pointerup', () => {
    soundVolumeSlider.blur();
  });

  btnSpeed.addEventListener('click', () => {
    soundManager.unlock();
    engine.toggleSpeedMode();
    btnSpeed.blur();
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

  langSelect.addEventListener('change', () => {
    i18n.setLang(langSelect.value, { persist: true });
  });

  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', () => setTimeout(handleResize, 150));
  document.addEventListener('fullscreenchange', () => {
    updateToolbar();
    setTimeout(handleResize, 100);
  });

  // Boot game
  engine.init(cfg);
  handleResize();
  updateToolbar();

  // Open Rulebook Quiz automatically on first launch until cleared or dismissed
  if (!saveManager.data.rulebookCleared && !saveManager.data.rulebookIntroShown) {
    rulebookModal.open();
    updateToolbar();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
