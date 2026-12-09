export class TerminalPanel {
  constructor({ panelEl, logEl, controlsEl, closeBtnEl, saveManager, bettingManager, onVisibilityChange }) {
    this.panelEl = panelEl;
    this.logEl = logEl;
    this.controlsEl = controlsEl;
    this.saveManager = saveManager;
    this.betting = bettingManager;
    this.onVisibilityChange = onVisibilityChange;

    this._pendingResolver = null;
    this._isOpen = false;

    closeBtnEl?.addEventListener('click', () => {
      if (!this._pendingResolver) {
        this.setOpen(false);
      }
    });

    this.renderWelcome();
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
    if (this._pendingResolver && this._isOpen) return;
    this.setOpen(!this._isOpen);
  }

  cancelPending() {
    if (this._pendingResolver) {
      const res = this._pendingResolver;
      this._pendingResolver = null;
      this.controlsEl.innerHTML = '';
      res(false);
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
    const d = this.saveManager.data;
    const lines = [];
    if (d.progressStage >= 5 && d.bettingMilestone >= 5) {
      lines.push({ text: '...주사위는 언제나 평등합니다. ..진짜로.', cls: 'term-accent' });
    } else {
      lines.push({ text: '...주사위는 언제나 평등합니다.', cls: 'term-accent' });
    }
    lines.push('');

    if (d.progressStage >= 5) {
      lines.push('----------------------------------------');
      lines.push({ text: 'i - AI 배팅모드 On/Off (메인화면)', cls: 'term-green' });
      lines.push({ text: 'p - AI 속도 조절 1/2/3', cls: 'term-green' });
      lines.push('----------------------------------------');
    } else {
      lines.push('메뉴(≡)에서 픽토그램 룰북을 확인하세요.');
    }

    if (d.bettingMilestone >= 5 && d.twinsKey) {
      lines.push('');
      lines.push({ text: `열쇠 : [${d.twinsKey}] - AI모드 메인화면에서 사용`, cls: 'term-gold' });
    }

    lines.push('');
    lines.push({ text: 'KEY: 1(4/활성주사위) 2(8) 3(12) 4(20) 5(6) 6(99)', cls: 'term-dim' });
    lines.push({ text: '     q(-) w(+) a(설정) s(메뉴) e(되돌리기) o(소리)', cls: 'term-dim' });

    this._setLines(lines);
    this.controlsEl.innerHTML = '';
  }

  showEventMessage(type, payload = {}) {
    if (type === 'key_header') {
      this.renderWelcome();
      return;
    }

    if (type === 'betting_unlocked') {
      this.setOpen(true);
      this._setLines([
        { text: '========================================', cls: 'term-green' },
        { text: "축하합니다! 'AI배팅모드'가 해금되었습니다.", cls: 'term-green' },
        '',
        '<Added key>',
        'i - AI 배팅모드 On/Off (메인화면에서만 사용 가능)',
        'p - AI 속도 조절 1/2/3',
        '',
        '상단 툴바 또는 키보드로 사용할 수 있습니다.',
        '메뉴 버튼(≡) → 돌아가기(↻)로 메인화면으로 이동하세요.',
        { text: '========================================', cls: 'term-green' },
      ]);
      this.controlsEl.innerHTML = '';
      return;
    }

    if (type === 'twins_thanks') {
      this.setOpen(true);
      const quote = payload.isFriend
        ? '|R| "우린 친구야. 그렇지?" |B|'
        : '|R| "놀아줘서 고마워." |B|';
      this._appendLines(['', { text: quote, cls: 'term-accent' }]);
      return;
    }

    if (type === 'betting_intro') {
      this.setOpen(true);
      const lines = [
        { text: '<AI 배팅모드 규칙>', cls: 'term-green' },
        '1. 승리 예측 성공 시, 배팅 점수에 비례해 추가 점수를 얻습니다.',
        '   실패 시 배팅 점수에 비례해 차감됩니다.',
        '2. 일찍 배팅할수록 추가 점수가 커집니다. (최대 2배)',
        "3. '↓*2' 라운드는 얻는 추가 점수가 두 배가 됩니다.",
      ];
      if (payload.milestone < 5) {
        lines.push({ text: '- 시작점수(100점)에서 10배 달성마다 보상이 주어집니다.', cls: 'term-gold' });
      }
      lines.push('----------------------------------------');
      const scoreLabel =
        payload.score === 100
          ? '점수 : 100 (시작점수)'
          : `점수 : ${payload.score.toLocaleString()}`;
      lines.push({ text: scoreLabel, cls: 'term-accent' });
      lines.push(`최고 기록 : ${payload.highScore.toLocaleString()} 점`);
      lines.push(`총 '${payload.totalGames}' 회 게임을 진행했습니다.`);
      lines.push('');
      lines.push({ text: '초록 화살표(→)를 눌러 배팅을 시작하세요.', cls: 'term-dim' });
      this._setLines(lines);
      this.controlsEl.innerHTML = '';
    }
  }

  /**
   * Non-blocking interactive bet prompt (replaces Python console input()).
   * Resolves true once bet/pass is submitted, or false if cancelled.
   */
  requestBet({ isInitial, targetC, roundNum, roundLogs }) {
    this.cancelPending();
    this.setOpen(true);

    const score = isInitial ? this.betting.getScore() : this.betting.getRawScore();
    const lines = [];
    if (roundLogs.length > 0) {
      for (const l of roundLogs) {
        lines.push({ text: l, cls: 'term-log' });
      }
      lines.push('');
    }
    lines.push({ text: `보유 점수 : ${score.toLocaleString()}`, cls: 'term-accent' });
    lines.push(`게임 유형 : 유한 ${targetC}00점 | Round ${roundNum}`);

    // If score === 0 mid-match, auto-pass cleanly like original
    if (score <= 0) {
      lines.push({ text: '보유 점수가 0이므로 이번 라운드는 자동 패스합니다...', cls: 'term-dim' });
      this._setLines(lines);
      this.betting.placeBet('P', 0);
      this.controlsEl.innerHTML = '';
      return new Promise((resolve) => {
        this._pendingResolver = resolve;
        const t = setTimeout(() => {
          if (this._pendingResolver === resolve) {
            this._pendingResolver = null;
            resolve(true);
          }
        }, 650);
        // Allow manual skip button too
        const btn = document.createElement('button');
        btn.className = 'bet-btn bet-pass';
        btn.textContent = '다음 라운드 진행 ▶';
        btn.onclick = () => {
          clearTimeout(t);
          if (this._pendingResolver === resolve) {
            this._pendingResolver = null;
            this.controlsEl.innerHTML = '';
            resolve(true);
          }
        };
        this.controlsEl.appendChild(btn);
      });
    }

    this._setLines(lines);

    return new Promise((resolve) => {
      this._pendingResolver = resolve;
      let selectedPick = 'R';

      this.controlsEl.innerHTML = `
        <div class="bet-box">
          <div class="bet-pick-row">
            <button type="button" class="bet-btn bet-red active" data-pick="R">RED (R)</button>
            <button type="button" class="bet-btn bet-blue" data-pick="B">BLUE (B)</button>
            <button type="button" class="bet-btn bet-pass" data-pick="P">넘기기 (P)</button>
          </div>
          <div class="bet-amount-row">
            <input type="number" class="bet-input" min="1" max="${score}" value="${Math.min(score, Math.max(1, Math.floor(score / 2)))}" inputmode="numeric" placeholder="배팅 점수" />
            <button type="button" class="bet-submit">배팅 확정</button>
          </div>
          <div class="bet-quick-row">
            <button type="button" class="bet-chip" data-pct="0.1">10%</button>
            <button type="button" class="bet-chip" data-pct="0.25">25%</button>
            <button type="button" class="bet-chip" data-pct="0.5">50%</button>
            <button type="button" class="bet-chip" data-pct="1">ALL-IN</button>
          </div>
          <div class="bet-error" aria-live="polite"></div>
        </div>
      `;

      const pickBtns = this.controlsEl.querySelectorAll('[data-pick]');
      const amtInput = this.controlsEl.querySelector('.bet-input');
      const amtRow = this.controlsEl.querySelector('.bet-amount-row');
      const quickRow = this.controlsEl.querySelector('.bet-quick-row');
      const submitBtn = this.controlsEl.querySelector('.bet-submit');
      const errEl = this.controlsEl.querySelector('.bet-error');

      const updatePickUI = (pick) => {
        selectedPick = pick;
        pickBtns.forEach((b) => b.classList.toggle('active', b.dataset.pick === pick));
        const isPass = pick === 'P';
        amtInput.disabled = isPass;
        quickRow.style.opacity = isPass ? '0.35' : '1';
        submitBtn.textContent = isPass ? '패스하고 진행' : `${pick === 'R' ? 'RED' : 'BLUE'} 배팅 확정`;
        errEl.textContent = '';
      };

      const finish = (pick, amount) => {
        const res = this.betting.placeBet(pick, amount);
        if (!res.ok) {
          errEl.textContent = res.error;
          return;
        }
        const nextLines = [...lines];
        if (res.pick !== 'P') {
          nextLines.push({
            text: `Round${roundNum} : ${res.pick}-${res.amount.toLocaleString()} (잔여 ${this.betting.getRawScore().toLocaleString()})`,
            cls: res.pick === 'R' ? 'term-red' : 'term-blue',
          });
        } else {
          nextLines.push({ text: `Round${roundNum} : PASS`, cls: 'term-dim' });
        }
        nextLines.push({ text: '게임 진행 중...', cls: 'term-green' });
        this._setLines(nextLines);
        this.controlsEl.innerHTML = '';

        if (this._pendingResolver === resolve) {
          this._pendingResolver = null;
          resolve(true);
        }
      };

      pickBtns.forEach((b) => {
        b.addEventListener('click', () => {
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
          const v = pct >= 1 ? score : Math.max(1, Math.floor(score * pct));
          amtInput.value = String(v);
          errEl.textContent = '';
        });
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
    });
  }

  /**
   * Displays match settlement and asks whether to play again (Y/N).
   */
  showBettingResult(settlement) {
    this.cancelPending();
    this.setOpen(true);

    const lines = [];
    for (const l of settlement.roundLogs) {
      lines.push({ text: l, cls: 'term-log' });
    }
    lines.push('');
    lines.push({ text: '<성공>', cls: 'term-green' });
    if (settlement.successLines.length === 0) {
      lines.push({ text: '(없음)', cls: 'term-dim' });
    } else {
      for (const l of settlement.successLines) lines.push({ text: l, cls: 'term-green' });
    }

    lines.push('');
    lines.push({ text: '<실패>', cls: 'term-red' });
    if (settlement.failLines.length === 0) {
      lines.push({ text: '(없음)', cls: 'term-dim' });
    } else {
      for (const l of settlement.failLines) lines.push({ text: l, cls: 'term-red' });
    }

    lines.push('');
    lines.push('----------------------------------------');
    lines.push(`합계 : +${settlement.totalGain.toLocaleString()}`);
    lines.push({
      text: `점수 : ${settlement.beforeScore.toLocaleString()} + ${settlement.totalGain.toLocaleString()} = ${settlement.afterScore.toLocaleString()}`,
      cls: 'term-accent',
    });

    if (settlement.wasResetTo100) {
      lines.push({ text: '점수가 100 미만이어서 100점으로 초기화되었습니다.', cls: 'term-dim' });
    }
    if (settlement.newHighScore) {
      lines.push({ text: '최고 기록이 갱신되었습니다!', cls: 'term-gold' });
    }
    for (const msg of settlement.milestoneMessages) {
      lines.push({ text: msg, cls: 'term-gold' });
    }

    this._setLines(lines);

    return new Promise((resolve) => {
      this._pendingResolver = resolve;
      this.controlsEl.innerHTML = `
        <div class="bet-box">
          <div class="bet-question">게임을 다시 진행하시겠습니까?</div>
          <div class="bet-pick-row">
            <button type="button" class="bet-btn bet-green" data-ans="Y">다시 진행 (Y)</button>
            <button type="button" class="bet-btn bet-pass" data-ans="N">대기 화면 (N)</button>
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
