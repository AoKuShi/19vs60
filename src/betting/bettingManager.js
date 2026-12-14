export class BettingManager {
  constructor(saveManager, i18n = null) {
    this.saveManager = saveManager;
    this.i18n = i18n;
    this.resetMatch();
  }

  _t(key, vars, fallback) {
    return this.i18n ? this.i18n.t(key, vars) : fallback;
  }

  resetMatch({ ensureMin = false } = {}) {
    this.currentPick = 'P';
    this.currentAmount = 0;
    this.redBets = [];
    this.blueBets = [];
    this.roundLogs = [];
    this.roundNumber = 0;
    this.firstBetAmount = 0;
    this.gameBetCap = 0;
    this.gameBetSpent = 0;
    this.autoPass = false;
    if (ensureMin) {
      this.ensureMinimumForNewGame();
    }
  }

  isMatchInProgress() {
    return (
      this.firstBetAmount > 0 ||
      this.gameBetSpent > 0 ||
      this.roundNumber > 0 ||
      this.redBets.length > 0 ||
      this.blueBets.length > 0
    );
  }

  isFirstRound() {
    return !this.isMatchInProgress();
  }

  ensureMinimumForNewGame() {
    const d = this.saveManager.data;
    if (!this.isMatchInProgress() && d.bettingScore < 100) {
      d.bettingScore = 100;
      this.saveManager.save();
      return true;
    }
    return false;
  }

  getScore() {
    this.ensureMinimumForNewGame();
    return this.saveManager.data.bettingScore;
  }

  getRawScore() {
    return this.saveManager.data.bettingScore;
  }

  getRemainingGameCap() {
    if (this.isFirstRound()) {
      return this.getRawScore();
    }
    return Math.max(0, this.gameBetCap - this.gameBetSpent);
  }

  getMaxBettable() {
    const owned = Math.max(0, this.getRawScore());
    if (this.isFirstRound()) {
      return owned;
    }
    return Math.min(owned, this.getRemainingGameCap());
  }

  isAutoPassLocked() {
    return !this.isFirstRound() && this.getMaxBettable() <= 0;
  }

  setAutoPass(enabled) {
    if (this.isFirstRound()) {
      this.autoPass = false;
      return false;
    }
    if (this.getMaxBettable() <= 0) {
      this.autoPass = true;
      return true;
    }
    this.autoPass = Boolean(enabled);
    return this.autoPass;
  }

  placeBet(pick, amount) {
    const cleanPick = String(pick || 'P').trim().toUpperCase();
    const firstRound = this.isFirstRound();

    if (cleanPick !== 'R' && cleanPick !== 'B') {
      if (firstRound) {
        return {
          ok: false,
          error: this._t(
            'terminal.betErrFirstRequired',
            null,
            '첫 라운드에서는 넘기기할 수 없습니다. RED 또는 BLUE에 1점 이상 배팅하세요.'
          ),
        };
      }
      this.currentPick = 'P';
      this.currentAmount = 0;
      if (this.getMaxBettable() <= 0) {
        this.autoPass = true;
      }
      return { ok: true, pick: 'P', amount: 0, maxBettable: this.getMaxBettable(), autoPass: this.autoPass };
    }

    const maxBet = this.getMaxBettable();
    const rawNum = Number(amount);
    const bet = Math.floor(rawNum);
    if (maxBet <= 0) {
      this.autoPass = true;
      return {
        ok: false,
        error: this._t('terminal.betErrZeroCap', null, '남은 배팅 가능 금액이 0입니다.'),
      };
    }
    if (!Number.isFinite(rawNum) || String(amount).trim() === '' || bet <= 0 || bet > maxBet) {
      return {
        ok: false,
        error: this._t('terminal.betErrRange', { max: maxBet.toLocaleString() }, `1 ~ ${maxBet.toLocaleString()} 사이의 점수를 입력하세요.`),
      };
    }

    if (firstRound) {
      this.firstBetAmount = bet;
      this.gameBetCap = Math.min(Number.MAX_SAFE_INTEGER, bet * 10);
      this.gameBetSpent = bet;
    } else {
      this.gameBetSpent += bet;
    }

    this.currentPick = cleanPick;
    this.currentAmount = bet;
    this.saveManager.data.bettingScore = Math.max(0, this.saveManager.data.bettingScore - bet);
    this.saveManager.save();

    const nextMaxBet = this.getMaxBettable();
    if (nextMaxBet <= 0) {
      this.autoPass = true;
    }

    return {
      ok: true,
      pick: cleanPick,
      amount: bet,
      maxBettable: nextMaxBet,
      remainingCap: this.getRemainingGameCap(),
      gameBetCap: this.gameBetCap,
      gameBetSpent: this.gameBetSpent,
      autoPass: this.autoPass,
    };
  }

  recordRound({ targetC, redScore, blueScore, isDoubleNext, winner = null }) {
    this.roundNumber += 1;
    const rn = this.roundNumber;
    const mult = isDoubleNext ? 2 : 1;
    const tag = isDoubleNext ? '↓*2' : '';

    const winPart = winner
      ? this._t('terminal.roundWinSuffix', { winner }, ` <${winner}> 승리.`)
      : '';
    const betPart =
      this.currentPick !== 'P'
        ? `#${this.currentPick}-${this.currentAmount.toLocaleString()}${tag ? ' ' + tag : ''}`
        : `pass${tag ? ' ' + tag : ''}`;

    const line = `${targetC}H Round${rn} R[${redScore}:${blueScore}]B${winPart} | ${betPart}`;
    this.roundLogs.push(line);

    if (this.currentPick === 'R') {
      this.redBets.push({ amount: this.currentAmount, round: rn, mult });
    } else if (this.currentPick === 'B') {
      this.blueBets.push({ amount: this.currentAmount, round: rn, mult });
    }
    return line;
  }

  settleMatch(winner) {
    const totalRounds = Math.max(1, this.roundNumber);
    const winBets = winner === 'RED' ? this.redBets : this.blueBets;
    const loseBets = winner === 'RED' ? this.blueBets : this.redBets;

    const successLines = [];
    const failLines = [];
    let totalGain = 0;

    for (const b of winBets) {
      const val = Math.round(b.amount + (((totalRounds + 1 - b.round) * b.mult * b.amount) / totalRounds));
      totalGain += val;
      successLines.push(`Round${b.round} : +${val.toLocaleString()}`);
    }

    for (const b of loseBets) {
      const val = Math.round(b.amount - (((totalRounds + 1 - b.round) * b.amount) / totalRounds));
      totalGain += val;
      failLines.push(`Round${b.round} : +${val.toLocaleString()}`);
    }

    const d = this.saveManager.data;
    const beforeScore = d.bettingScore;
    const rawAfterScore = beforeScore + totalGain;
    let afterScore = rawAfterScore;
    let wasResetTo100 = false;
    if (afterScore < 100) {
      afterScore = 100;
      wasResetTo100 = true;
    }
    d.bettingScore = afterScore;

    let newHighScore = false;
    if (d.highScore < afterScore) {
      d.highScore = afterScore;
      newHighScore = true;
    }

    const milestoneMessages = [];
    if (afterScore >= 1000 && d.bettingMilestone === 0) {
      d.bettingMilestone = 1;
      d.aiSpeedBonus = 20;
      milestoneMessages.push(this._t('terminal.milestone1', null, '축하합니다! 1,000 점을 넘겨 AI의 속도가 증가했습니다.'));
    }
    if (afterScore >= 10000 && d.bettingMilestone === 1) {
      d.bettingMilestone = 2;
      d.aiSpeedBonus = 30;
      milestoneMessages.push(this._t('terminal.milestone2', null, '축하합니다! 10,000 점을 넘겨 AI의 속도가 더욱 증가했습니다.'));
    }
    if (afterScore >= 100000 && d.bettingMilestone === 2) {
      d.bettingMilestone = 3;
      d.aiSpeedBonus = 35;
      milestoneMessages.push(this._t('terminal.milestone3', null, '축하합니다! 100,000 점을 넘겨 AI의 속도가 더더욱 증가했습니다.'));
    }
    if (afterScore >= 1000000 && d.bettingMilestone === 3) {
      d.bettingMilestone = 4;
      d.aiSpeedBonus = 40;
      milestoneMessages.push(this._t('terminal.milestone4', null, '축하합니다! 1,000,000 점을 넘겨 AI의 속도가 최대치가 되었습니다.'));
    }
    if (afterScore >= 10000000 && d.bettingMilestone === 4) {
      d.bettingMilestone = 5;
      let key = 0;
      let place = 1;
      for (let i = 0; i < 6; i++) {
        key += (Math.floor(Math.random() * 6) + 1) * place;
        place *= 10;
      }
      d.twinsKey = key;
      milestoneMessages.push(this._t('terminal.milestone5a', null, '축하합니다! 10,000,000 점을 넘겨 쌍둥이에게서 열쇠를 받았습니다.'));
      milestoneMessages.push(this._t('terminal.milestone5b', null, 'AI배팅모드에서 얻을 수 있는 모든 보상을 획득했습니다. 열쇠는 메인화면에서 사용하실 수 있습니다.'));
      milestoneMessages.push(this._t('terminal.milestone5c', { key: d.twinsKey }, `열쇠 : [${d.twinsKey}]`));
    }

    d.totalBettingGames += 1;
    this.saveManager.save();

    const result = {
      winner,
      roundLogs: [...this.roundLogs],
      successLines,
      failLines,
      totalGain,
      beforeScore,
      rawAfterScore,
      afterScore,
      wasResetTo100,
      newHighScore,
      milestoneMessages,
      twinsKey: d.twinsKey,
      aiSpeedBonus: d.aiSpeedBonus,
    };

    this.resetMatch();
    return result;
  }
}
