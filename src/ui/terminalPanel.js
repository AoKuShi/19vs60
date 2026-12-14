export class TerminalPanel {
  constructor({ panelEl, logEl, controlsEl, closeBtnEl, saveManager, bettingManager, i18n, onVisibilityChange }) {
    this.panelEl = panelEl;
    this.logEl = logEl;
    this.controlsEl = controlsEl;
    this.closeBtnEl = closeBtnEl;
    this.saveManager = saveManager;
    this.betting = bettingManager;
    this.i18n = i18n;
    this.onVisibilityChange = onVisibilityChange;

    this._pendingResolver = null;
    this._pendingTimer = null;
    this._isAutoPassing = false;
    this._isOpen = false;
    this._lastView = { kind: 'welcome', payload: null };

    closeBtnEl?.addEventListener('click', () => {
      if (!this._pendingResolver || this._isAutoPassing) {
        this.setOpen(false);
      }
    });

    this.renderWelcome();
  }

  _t(key, vars = null) {
    return this.i18n.t(key, vars);
  }

  isOpen() {
    return this._isOpen;
  }

  setOpen(open) {
    this._isOpen = Boolean(open);
    this.panelEl.classList.toggle('open', this._isOpen);
    this.onVisibilityChange?.(this._isOpen);
  }

  toggle() {
    if (this._pendingResolver && !this._isAutoPassing && this._isOpen) return;
    this.setOpen(!this._isOpen);
  }

  _isMaxSpeed() {
    const d = this.saveManager?.data;
    return Boolean(d && d.progressStage >= 5 && d.speedMode === 'max');
  }

  _renderAutoPassControl({ locked, onInstantSkip = null } = {}) {
    this.controlsEl.innerHTML = '';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `bet-btn bet-autopass is-active${locked ? ' is-locked' : ''}`;
    btn.setAttribute('aria-pressed', 'true');
    btn.dataset.autopassActive = locked ? 'locked' : 'manual';
    btn.textContent = locked
      ? this._t('terminal.betAutoPassActiveZero')
      : this._t('terminal.betAutoPassActiveCancel');
    btn.addEventListener('click', () => {
      if (locked) {
        onInstantSkip?.();
        return;
      }
      this.betting.setAutoPass(false);
      btn.classList.remove('is-active');
      btn.setAttribute('aria-pressed', 'false');
      btn.dataset.autopassActive = 'off';
      btn.disabled = true;
      btn.textContent = this._t('terminal.betAutoPassCancelled');
    });
    this.controlsEl.appendChild(btn);
  }

  cancelPending() {
    if (this._pendingTimer) {
      clearTimeout(this._pendingTimer);
      this._pendingTimer = null;
    }
    this._isAutoPassing = false;
    if (this._pendingResolver) {
      const res = this._pendingResolver;
      this._pendingResolver = null;
      this.controlsEl.innerHTML = '';
      res(false);
    } else {
      this.controlsEl.innerHTML = '';
    }
  }

  refreshLanguage() {
    this.closeBtnEl?.setAttribute('aria-label', this._t('terminal.close'));
    const activeAutoBtn = this.controlsEl?.querySelector('[data-autopass-active]');
    if (activeAutoBtn) {
      const mode = activeAutoBtn.dataset.autopassActive;
      activeAutoBtn.textContent =
        mode === 'locked'
          ? this._t('terminal.betAutoPassActiveZero')
          : mode === 'manual'
            ? this._t('terminal.betAutoPassActiveCancel')
            : this._t('terminal.betAutoPassCancelled');
    }
    if (this._pendingResolver) return;
    if (this._lastView.kind === 'welcome') {
      this.renderWelcome();
    } else if (this._lastView.kind === 'event') {
      const { type, payload } = this._lastView;
      if (type === 'betting_unlocked' || type === 'betting_intro' || type === 'key_header') {
        this.showEventMessage(type, payload, { preserveOpen: true });
      }
    }
  }

  _setLines(lines) {
    this.logEl.innerHTML = '';
    for (const item of lines) {
      const div = document.createElement('div');
      if (typeof item === 'string') {
        div.className = 'term-line';
        div.textContent = item;
      } else {
        div.className = `term-line ${item.cls || ''}`;
        div.textContent = item.text;
      }
      this.logEl.appendChild(div);
    }
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }

  _appendLines(lines) {
    for (const item of lines) {
      const div = document.createElement('div');
      if (typeof item === 'string') {
        div.className = 'term-line';
        div.textContent = item;
      } else {
        div.className = `term-line ${item.cls || ''}`;
        div.textContent = item.text;
      }
      this.logEl.appendChild(div);
    }
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }

  renderWelcome() {
    this._lastView = { kind: 'welcome', payload: null };
    const d = this.saveManager.data;
    const lines = [];
    if (d.progressStage >= 5 && d.bettingMilestone >= 5) {
      lines.push({ text: this._t('terminal.welcomeEqualTrue'), cls: 'term-accent' });
    } else {
      lines.push({ text: this._t('terminal.welcomeEqual'), cls: 'term-accent' });
    }
    lines.push('');

    if (d.progressStage >= 5) {
      lines.push('----------------------------------------');
      lines.push({ text: this._t('terminal.keyBetting'), cls: 'term-green' });
      lines.push({ text: this._t('terminal.keySpeed'), cls: 'term-green' });
      lines.push('----------------------------------------');
    } else {
      lines.push(this._t('terminal.hintMenuRulebook'));
    }

    if (d.bettingMilestone >= 5 && d.twinsKey) {
      lines.push('');
      lines.push({ text: this._t('terminal.twinsKeyLine', { key: d.twinsKey }), cls: 'term-gold' });
    }

    lines.push('');
    lines.push({ text: this._t('terminal.keyGuide1'), cls: 'term-dim' });
    lines.push({ text: this._t('terminal.keyGuide2'), cls: 'term-dim' });

    this._setLines(lines);
    this.controlsEl.innerHTML = '';
  }

  showEventMessage(type, payload = {}, { preserveOpen = false } = {}) {
    if (type === 'key_header') {
      this.renderWelcome();
      return;
    }

    this._lastView = { kind: 'event', type, payload };

    if (type === 'betting_unlocked') {
      if (!preserveOpen) this.setOpen(true);
      this._setLines([
        { text: '========================================', cls: 'term-green' },
        { text: this._t('terminal.unlockTitle'), cls: 'term-green' },
        { text: this._t('terminal.unlockSub'), cls: 'term-accent' },
        '',
        { text: this._t('terminal.unlockDescHeader'), cls: 'term-gold' },
        this._t('terminal.unlockDesc1'),
        this._t('terminal.unlockDesc2'),
        this._t('terminal.unlockDesc3'),
        this._t('terminal.unlockDesc4'),
        '',
        { text: this._t('terminal.unlockKeysHeader'), cls: 'term-green' },
        this._t('terminal.unlockKeyI'),
        this._t('terminal.unlockKeyP'),
        '',
        { text: this._t('terminal.unlockFooter'), cls: 'term-dim' },
        { text: '========================================', cls: 'term-green' },
      ]);
      this.controlsEl.innerHTML = '';
      return;
    }

    if (type === 'twins_thanks') {
      if (!preserveOpen) this.setOpen(true);
      const quote = payload.isFriend
        ? this._t('terminal.twinsQuoteFriend')
        : this._t('terminal.twinsQuoteThanks');
      this._appendLines(['', { text: quote, cls: 'term-accent' }]);
      return;
    }

    if (type === 'betting_intro') {
      if (!preserveOpen) this.setOpen(true);
      const lines = [
        { text: this._t('terminal.betIntroTitle'), cls: 'term-green' },
        this._t('terminal.betIntro1'),
        this._t('terminal.betIntro2'),
        this._t('terminal.betIntro3'),
        this._t('terminal.betIntro4'),
        this._t('terminal.betIntro5'),
        this._t('terminal.betIntro6'),
      ];
      if (payload.milestone < 5) {
        lines.push({ text: this._t('terminal.betIntroMilestone'), cls: 'term-gold' });
      }
      lines.push('----------------------------------------');
      const scoreLabel =
        payload.score === 100
          ? this._t('terminal.betScoreStart')
          : this._t('terminal.betScoreVal', { score: payload.score.toLocaleString() });
      lines.push({ text: scoreLabel, cls: 'term-accent' });
      lines.push(this._t('terminal.betHighScore', { score: payload.highScore.toLocaleString() }));
      lines.push(this._t('terminal.betTotalGames', { count: payload.totalGames }));
      lines.push('');
      lines.push({ text: this._t('terminal.betStartHint'), cls: 'term-dim' });
      this._setLines(lines);
      this.controlsEl.innerHTML = '';
    }
  }

  requestBet({ isInitial, targetC, roundNum, roundLogs }) {
    this.cancelPending();
    this._lastView = { kind: 'betting', payload: null };

    const ownedScore = isInitial ? this.betting.getScore() : this.betting.getRawScore();
    const remainingCap = isInitial ? ownedScore : this.betting.getRemainingGameCap();
    const maxBet = isInitial ? ownedScore : this.betting.getMaxBettable();
    const lockedZero = !isInitial && maxBet <= 0;
    if (lockedZero) {
      this.betting.setAutoPass(true);
    }
    const shouldAutoPass = !isInitial && (lockedZero || this.betting.autoPass);

    if (!shouldAutoPass) {
      this.setOpen(true);
    }

    const lines = [];
    if (roundLogs.length > 0) {
      for (const l of roundLogs) {
        lines.push({ text: l, cls: 'term-log' });
      }
      lines.push('');
    }
    lines.push({ text: this._t('terminal.betOwned', { score: ownedScore.toLocaleString() }), cls: 'term-accent' });
    if (!isInitial) {
      lines.push({
        text: this._t('terminal.betCapStatus', {
          max: maxBet.toLocaleString(),
          spent: this.betting.gameBetSpent.toLocaleString(),
          cap: this.betting.gameBetCap.toLocaleString(),
        }),
        cls: maxBet <= 0 ? 'term-dim' : 'term-gold',
      });
    }
    lines.push(this._t('terminal.betGameInfo', { target: targetC, round: roundNum }));
    if (isInitial) {
      lines.push({ text: this._t('terminal.betFirstRuleHint'), cls: 'term-gold' });
    }

    if (shouldAutoPass) {
      const reasonKey =
        ownedScore <= 0
          ? 'terminal.betZeroAutoPass'
          : remainingCap <= 0
            ? 'terminal.betCapZeroAutoPass'
            : 'terminal.betManualAutoPass';
      lines.push({ text: this._t(reasonKey), cls: 'term-dim' });
      this.betting.placeBet('P', 0);
      lines.push({ text: this._t('terminal.betRoundPass', { round: roundNum }), cls: 'term-dim' });
      lines.push({ text: this._t('terminal.betInProgress'), cls: 'term-green' });
      this._setLines(lines);

      return new Promise((resolve) => {
        this._pendingResolver = resolve;
        this._isAutoPassing = true;
        const finishAutoPass = () => {
          if (this._pendingTimer) {
            clearTimeout(this._pendingTimer);
            this._pendingTimer = null;
          }
          if (this._pendingResolver === resolve) {
            this._pendingResolver = null;
            this._isAutoPassing = false;
            resolve(true);
          }
        };
        this._renderAutoPassControl({
          locked: lockedZero,
          onInstantSkip: finishAutoPass,
        });
        const delayMs = this._isMaxSpeed() ? 0 : 280;
        this._pendingTimer = setTimeout(finishAutoPass, delayMs);
      });
    }

    this._setLines(lines);

    return new Promise((resolve) => {
      this._pendingResolver = resolve;
      this._isAutoPassing = false;
      let selectedPick = 'R';
      const defaultBet = Math.min(maxBet, Math.max(1, Math.floor(maxBet / 2)));
      const maxChipLabel = maxBet === ownedScore ? 'ALL-IN' : this._t('terminal.betChipMax');

      this.controlsEl.innerHTML = `
        <div class="bet-box">
          <div class="bet-pick-row">
            <button type="button" class="bet-btn bet-red active" data-pick="R">${this._t('terminal.betRedBtn')}</button>
            <button type="button" class="bet-btn bet-blue" data-pick="B">${this._t('terminal.betBlueBtn')}</button>
            <button type="button" class="bet-btn bet-pass" data-pick="P"${isInitial ? ' disabled aria-disabled="true"' : ''}>${this._t('terminal.betPassBtn')}</button>
          </div>
          <div class="bet-amount-row">
            <input type="number" class="bet-input" min="1" max="${maxBet}" value="${defaultBet}" inputmode="numeric" placeholder="${this._t('terminal.betInputPlaceholder')}" />
            <button type="button" class="bet-submit">${this._t('terminal.betSubmitDefault')}</button>
          </div>
          <div class="bet-quick-row">
            <button type="button" class="bet-chip" data-pct="0.1">10%</button>
            <button type="button" class="bet-chip" data-pct="0.25">25%</button>
            <button type="button" class="bet-chip" data-pct="0.5">50%</button>
            <button type="button" class="bet-chip" data-pct="1">${maxChipLabel}</button>
          </div>
          ${isInitial
            ? '<div class="bet-cap-hint" aria-live="polite"></div>'
            : `<button type="button" class="bet-btn bet-autopass" data-autopass="1">${this._t('terminal.betAutoPassBtn')}</button>`}
          <div class="bet-error" aria-live="polite"></div>
        </div>
      `;

      const pickBtns = this.controlsEl.querySelectorAll('[data-pick]');
      const amtInput = this.controlsEl.querySelector('.bet-input');
      const quickRow = this.controlsEl.querySelector('.bet-quick-row');
      const submitBtn = this.controlsEl.querySelector('.bet-submit');
      const capHintEl = this.controlsEl.querySelector('.bet-cap-hint');
      const autoPassBtn = this.controlsEl.querySelector('[data-autopass="1"]');
      const errEl = this.controlsEl.querySelector('.bet-error');

      const updateFirstCapPreview = () => {
        if (!capHintEl) return;
        const n = Math.floor(Number(amtInput.value));
        if (!Number.isFinite(n) || n <= 0 || n > maxBet) {
          capHintEl.textContent = '';
          return;
        }
        const totalCap = Math.min(Number.MAX_SAFE_INTEGER, n * 10);
        const remainAfterFirst = Math.max(0, Math.min(ownedScore - n, totalCap - n));
        if (ownedScore - n <= 0) {
          capHintEl.textContent = this._t('terminal.betFirstCapAllInPreview', {
            cap: totalCap.toLocaleString(),
          });
        } else {
          capHintEl.textContent = this._t('terminal.betFirstCapPreview', {
            cap: totalCap.toLocaleString(),
            remain: remainAfterFirst.toLocaleString(),
          });
        }
      };

      const updatePickUI = (pick) => {
        if (isInitial && pick === 'P') {
          errEl.textContent = this._t('terminal.betErrFirstRequired');
          return;
        }
        selectedPick = pick;
        pickBtns.forEach((b) => b.classList.toggle('active', b.dataset.pick === pick));
        const isPass = pick === 'P';
        amtInput.disabled = isPass;
        quickRow.style.opacity = isPass ? '0.35' : '1';
        submitBtn.textContent = isPass
          ? this._t('terminal.betSubmitPass')
          : this._t('terminal.betSubmitSide', { side: pick === 'R' ? 'RED' : 'BLUE' });
        errEl.textContent = '';
      };

      const finish = (pick, amount, { activateAutoPass = false } = {}) => {
        if (this._pendingResolver !== resolve) return;
        if (isInitial && (pick === 'P' || activateAutoPass)) {
          errEl.textContent = this._t('terminal.betErrFirstRequired');
          return;
        }
        if (activateAutoPass) {
          this.betting.setAutoPass(true);
        }
        const res = this.betting.placeBet(pick, amount);
        if (!res.ok) {
          if (activateAutoPass) this.betting.setAutoPass(false);
          errEl.textContent = res.error;
          return;
        }

        const nextLines = [...lines];
        if (res.pick !== 'P') {
          nextLines.push({
            text: this._t('terminal.betRoundPicked', {
              round: roundNum,
              pick: res.pick,
              amount: res.amount.toLocaleString(),
              remain: this.betting.getRawScore().toLocaleString(),
            }),
            cls: res.pick === 'R' ? 'term-red' : 'term-blue',
          });
          if (res.autoPass) {
            nextLines.push({ text: this._t('terminal.betBecameZeroAutoPass'), cls: 'term-gold' });
          }
        } else {
          nextLines.push({
            text: this._t('terminal.betRoundPass', { round: roundNum }),
            cls: 'term-dim',
          });
          if (activateAutoPass) {
            nextLines.push({ text: this._t('terminal.betManualAutoPass'), cls: 'term-dim' });
          }
        }
        nextLines.push({ text: this._t('terminal.betInProgress'), cls: 'term-green' });
        this._setLines(nextLines);

        if (this.betting.autoPass) {
          this._renderAutoPassControl({ locked: this.betting.isAutoPassLocked() });
        } else {
          this.controlsEl.innerHTML = '';
        }

        this._pendingResolver = null;
        resolve(true);
      };

      pickBtns.forEach((b) => {
        b.addEventListener('click', () => {
          if (b.disabled) return;
          updatePickUI(b.dataset.pick);
          if (b.dataset.pick === 'P') {
            finish('P', 0);
          } else {
            amtInput.focus();
          }
        });
      });

      this.controlsEl.querySelectorAll('.bet-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          if (selectedPick === 'P') updatePickUI('R');
          const pct = Number(chip.dataset.pct);
          const v = pct >= 1 ? maxBet : Math.max(1, Math.floor(maxBet * pct));
          amtInput.value = String(v);
          errEl.textContent = '';
          updateFirstCapPreview();
        });
      });

      amtInput.addEventListener('input', () => {
        errEl.textContent = '';
        updateFirstCapPreview();
      });

      autoPassBtn?.addEventListener('click', () => {
        finish('P', 0, { activateAutoPass: true });
      });

      submitBtn.addEventListener('click', () => {
        finish(selectedPick, amtInput.value);
      });

      amtInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          finish(selectedPick, amtInput.value);
        }
      });

      updatePickUI('R');
      updateFirstCapPreview();
    });
  }

  showBettingResult(settlement) {
    this.cancelPending();
    this.setOpen(true);
    this._lastView = { kind: 'result', payload: null };

    const lines = [];
    for (const l of settlement.roundLogs) {
      lines.push({ text: l, cls: 'term-log' });
    }
    lines.push('');
    lines.push({ text: this._t('terminal.betResultSuccess'), cls: 'term-green' });
    if (settlement.successLines.length === 0) {
      lines.push({ text: this._t('terminal.betResultNone'), cls: 'term-dim' });
    } else {
      for (const l of settlement.successLines) lines.push({ text: l, cls: 'term-green' });
    }

    lines.push('');
    lines.push({ text: this._t('terminal.betResultFail'), cls: 'term-red' });
    if (settlement.failLines.length === 0) {
      lines.push({ text: this._t('terminal.betResultNone'), cls: 'term-dim' });
    } else {
      for (const l of settlement.failLines) lines.push({ text: l, cls: 'term-red' });
    }

    lines.push('');
    lines.push('----------------------------------------');
    lines.push(this._t('terminal.betResultTotal', { gain: settlement.totalGain.toLocaleString() }));
    lines.push({
      text: this._t('terminal.betResultScore', {
        before: settlement.beforeScore.toLocaleString(),
        gain: settlement.totalGain.toLocaleString(),
        after: (settlement.rawAfterScore ?? settlement.afterScore).toLocaleString(),
      }),
      cls: 'term-accent',
    });

    if (settlement.wasResetTo100) {
      lines.push({ text: this._t('terminal.betResultReset100'), cls: 'term-dim' });
    }
    if (settlement.newHighScore) {
      lines.push({ text: this._t('terminal.betResultNewHigh'), cls: 'term-gold' });
    }
    for (const msg of settlement.milestoneMessages) {
      lines.push({ text: msg, cls: 'term-gold' });
    }

    this._setLines(lines);

    return new Promise((resolve) => {
      this._pendingResolver = resolve;
      this.controlsEl.innerHTML = `
        <div class="bet-box">
          <div class="bet-question">${this._t('terminal.betPlayAgainQ')}</div>
          <div class="bet-pick-row">
            <button type="button" class="bet-btn bet-green" data-ans="Y">${this._t('terminal.betPlayAgainY')}</button>
            <button type="button" class="bet-btn bet-pass" data-ans="N">${this._t('terminal.betPlayAgainN')}</button>
          </div>
        </div>
      `;

      const choose = (yes) => {
        this.controlsEl.innerHTML = '';
        if (this._pendingResolver === resolve) {
          this._pendingResolver = null;
          resolve(yes);
        }
      };

      this.controlsEl.querySelector('[data-ans="Y"]').addEventListener('click', () => choose(true));
      this.controlsEl.querySelector('[data-ans="N"]').addEventListener('click', () => choose(false));
    });
  }
}
