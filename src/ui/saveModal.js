export class SaveModal {
  constructor({ modalEl, saveManager, i18n, onAfterImport, onAfterReset, onReturnMain }) {
    this.modalEl = modalEl;
    this.saveManager = saveManager;
    this.i18n = i18n;
    this.onAfterImport = onAfterImport;
    this.onAfterReset = onAfterReset;
    this.onReturnMain = onReturnMain;

    this._open = false;
    this._resetArmed = false;

    this.titleEl = modalEl.querySelector('#modal-title');
    this.closeBtn = modalEl.querySelector('#btn-close-modal');
    this.summaryEl = modalEl.querySelector('#save-summary');
    this.msgEl = modalEl.querySelector('#save-msg');
    this.fileInput = modalEl.querySelector('#save-file-input');
    this.exportBtn = modalEl.querySelector('#btn-export-save');
    this.importBtn = modalEl.querySelector('#btn-import-save');
    this.returnMainBtn = modalEl.querySelector('#btn-return-main');
    this.resetBtn = modalEl.querySelector('#btn-reset-save');
    this.shortcutBox = modalEl.querySelector('#shortcut-box');

    this.closeBtn.addEventListener('click', () => this.close());
    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) this.close();
    });

    this.exportBtn.addEventListener('click', () => {
      this.saveManager.exportToFile();
      this._setMessage(this.i18n.t('modal.exportOk'), 'ok');
    });

    this.importBtn.addEventListener('click', () => {
      this.fileInput.value = '';
      this.fileInput.click();
    });

    this.fileInput.addEventListener('change', async () => {
      const file = this.fileInput.files?.[0];
      if (!file) return;
      try {
        await this.saveManager.importFromFile(file, {
          invalidJson: this.i18n.t('modal.importInvalidJson'),
          invalidSchema: this.i18n.t('modal.importInvalidSchema'),
        });
        this.onAfterImport?.();
        this.applyLanguage();
        this._setMessage(this.i18n.t('modal.importOk'), 'ok');
      } catch (err) {
        this._setMessage(err.message || this.i18n.t('modal.importErr'), 'err');
      }
    });

    this.returnMainBtn.addEventListener('click', () => {
      this.onReturnMain?.();
      this.close();
    });

    this.resetBtn.addEventListener('click', () => {
      if (!this._resetArmed) {
        this._resetArmed = true;
        this.resetBtn.textContent = this.i18n.t('modal.resetConfirmBtn');
        this.resetBtn.classList.add('armed');
        return;
      }
      this.saveManager.reset();
      this._resetArmed = false;
      this.resetBtn.classList.remove('armed');
      this.onAfterReset?.();
      this.applyLanguage();
      this._setMessage(this.i18n.t('modal.resetOk'), 'ok');
    });

    window.addEventListener('keydown', (e) => {
      if (this._open && e.key === 'Escape') {
        this.close();
      }
    });

    this.applyLanguage();
  }

  isOpen() {
    return this._open;
  }

  open() {
    this._open = true;
    this._resetArmed = false;
    this.resetBtn.classList.remove('armed');
    this._setMessage('', '');
    this.applyLanguage();
    this.modalEl.classList.add('open');
  }

  close() {
    this._open = false;
    this.modalEl.classList.remove('open');
  }

  applyLanguage() {
    const t = (k, v) => this.i18n.t(k, v);
    this.titleEl.textContent = t('modal.title');
    this.closeBtn.setAttribute('aria-label', t('modal.close'));
    this.exportBtn.textContent = t('modal.exportBtn');
    this.importBtn.textContent = t('modal.importBtn');
    this.returnMainBtn.textContent = t('modal.returnMainBtn');
    this.resetBtn.textContent = this._resetArmed ? t('modal.resetConfirmBtn') : t('modal.resetBtn');

    if (this.shortcutBox) {
      this.shortcutBox.innerHTML = `
        <strong>${t('modal.shortcutsTitle')}</strong><br />
        ${t('modal.shortcutLine1')}<br />
        ${t('modal.shortcutLine2')}<br />
        ${t('modal.shortcutLine3')}<br />
        ${t('modal.shortcutLine4')}
      `;
    }

    this.renderSummary();
  }

  _setMessage(text, kind) {
    this.msgEl.textContent = text;
    this.msgEl.className = `modal-msg ${kind}`;
  }

  renderSummary() {
    const t = (k, v) => this.i18n.t(k, v);
    const d = this.saveManager.data;
    const stages = t('modal.stages') || [];
    const stageText = stages[d.progressStage] || `Stage ${d.progressStage}`;
    const keyText = d.bettingMilestone >= 5 && d.twinsKey ? `[${d.twinsKey}]` : t('modal.unacquired');
    const speedLabel = d.aiSpeedBonus > 0
      ? t('modal.speedBonus', { bonus: d.aiSpeedBonus, delay: Math.max(0, 40 - d.aiSpeedBonus) })
      : t('modal.speedDefault');
    const rbText = d.rulebookCleared ? t('modal.rulebookCleared') : t('modal.rulebookUncleared');

    this.summaryEl.innerHTML = `
      <div class="stat-row"><span>${t('modal.stage')}</span><strong>${stageText}</strong></div>
      <div class="stat-row"><span>${t('modal.rulebookStatus')}</span><strong class="${d.rulebookCleared ? 'gold' : ''}">${rbText}</strong></div>
      <div class="stat-row"><span>${t('modal.bettingScore')}</span><strong>${t('modal.pointsUnit', { n: d.bettingScore.toLocaleString() })}</strong></div>
      <div class="stat-row"><span>${t('modal.highScore')}</span><strong>${t('modal.pointsUnit', { n: d.highScore.toLocaleString() })}</strong></div>
      <div class="stat-row"><span>${t('modal.totalGames')}</span><strong>${t('modal.gamesUnit', { n: d.totalBettingGames.toLocaleString() })}</strong></div>
      <div class="stat-row"><span>${t('modal.aiSpeedBonus')}</span><strong>${speedLabel}</strong></div>
      <div class="stat-row"><span>${t('modal.twinsKey')}</span><strong class="gold">${keyText}</strong></div>
    `;
  }
}
