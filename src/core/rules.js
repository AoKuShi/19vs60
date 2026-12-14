import {
  RECT,
  MIN_Q,
  MAX_Q,
  GOAL_19,
  GOAL_60,
  BONUS_Q,
  INITIAL_Q,
  MAX_SCORE,
  MAX_BONUS_FINITE,
  MAX_BONUS_INFINITE,
  MAX_TURNS,
  UNDO_STACKS_BY_ONES,
  AI_LV_MAP,
  AI_LV_PROB,
  aiLvToRank,
  getAiSprite,
} from './constants.js';
import { createMatchState, splitScoreDigits } from './state.js';
import { SpeedController } from './speedController.js';
import {
  isAllOnesOnMain,
  isFiveDiceOnes,
  pushTwinsKeyDigit,
  getTwinsRiggedRoll,
} from './twins.js';
import { executeAiTurn } from '../ai/aiEngine.js';
import { decideProbAiX2 } from '../ai/probAi.js';

function randInt(min, maxInclusive) {
  return Math.floor(Math.random() * (maxInclusive - min + 1)) + min;
}

export class GameEngine {
  constructor({ saveManager, soundManager, renderer, bettingManager, hooks }) {
    this.saveManager = saveManager;
    this.sound = soundManager;
    this.renderer = renderer;
    this.betting = bettingManager;
    this.hooks = hooks || {};

    this.cfg = null;
    this.state = null;
    this.turnJustEnded = false;
    this.plusMinusHighlight = false;
    this.abortController = null;
    this.aiLoopRunning = false;
    this._lastYieldTime = performance.now();
    this.speedController = new SpeedController();
    this._lastNotifiedTensionLevel = 'calm';
    this._lastKillShotKey = '';
  }

  init(cfg) {
    this.cfg = cfg;
    this.state = createMatchState(cfg);
    this.speedController.resetMatch();
    this._lastKillShotKey = '';
    this.cfg.ts = this.speedController.getEffectiveTs(
      this.cfg,
      this.saveManager.data,
      this.state,
      'ui',
      { update: false }
    );
    this.syncSoundState();
    this.renderer?.setEffectsSuppressed?.(this.isMaxSpeedMode());
    this.renderer?.clearEffects?.();
    this._notifyTensionIfChanged();
    this.render();
    this.hooks.onStatusChange?.();
  }

  isMaxSpeedMode() {
    const unlocked = (this.saveManager?.data?.progressStage ?? 0) >= 5;
    return Boolean(unlocked && this.cfg && this.cfg.speedMode === 'max');
  }

  isHighSpeedMode() {
    return this.isMaxSpeedMode();
  }

  getTensionLevel() {
    return this.isMaxSpeedMode() ? 'max' : this.speedController.getTensionLevel();
  }

  _getTeamForSide(side) {
    const s = this.state;
    if (!s) return 'R';
    if (side === '19') return s.slots?.S2R4 === RECT.R4A1 ? 'R' : 'B';
    return s.slots?.S1R4 === RECT.R4A1 ? 'R' : 'B';
  }

  emitEffect(type, payload = {}) {
    if (this.isMaxSpeedMode()) return false;
    const triggered = this.renderer?.triggerEffect?.(type, payload) ?? false;
    this.hooks.onEffect?.(type, payload, triggered);
    return triggered;
  }

  _isCurrentRollWinning() {
    const s = this.state;
    if (!s || !s.inPlay || !s.canOperate || !(s.Qn0 > 0)) return false;
    const turnIs19 = s.slots?.S0N2 === RECT.GR;
    const myGoal = turnIs19 ? GOAL_19 : GOAL_60;
    return s.Q - s.Qn0 === myGoal || s.Q + s.Qn0 === myGoal;
  }

  _evaluateVolatilityEffects(eventKind, prevLevel) {
    const s = this.state;
    if (!s || !s.inPlay || this.isMaxSpeedMode()) return;
    const snap = this.speedController.getSnapshot();
    if (!snap) return;

    const turnIs19 = s.slots?.S0N2 === RECT.GR;
    const activeSide = turnIs19 ? '19' : '60';
    const activeTeam = this._getTeamForSide(activeSide);
    const myGoal = turnIs19 ? GOAL_19 : GOAL_60;

    // 1) Immediate winning move currently available on the die (always highlighted regardless of bonusN!)
    if (snap.killShotOnDie && eventKind !== 'd20_20') {
      const dir = s.Q - s.Qn0 === myGoal ? 'minus' : 'plus';
      const key = `${s.turnCount}:${s.Q}:${s.Qn0}:${dir}`;
      if (key !== this._lastKillShotKey) {
        this._lastKillShotKey = key;
        this.emitEffect('kill_shot', {
          Q: s.Q,
          dir,
          targetSide: activeSide,
          team: activeTeam,
          isMatchPoint: snap.matchKillShotOnDie,
          leverage: snap.leverage,
        });
        return;
      }
    }

    // 2) Dramatic ExactMatch-V2 win-probability volatility swing:
    //    Only fire on committed board moves ('operate', excluding Q=40 which has its own bonus VFX)
    //    or locked dice rolls (2nd-roll locked diff or d20 — NEVER on a 1st roll where reroll/promotion is open).
    const isCommittedOperate = eventKind === 'operate' && s.Q !== BONUS_Q;
    const isLockedRoll = eventKind === 'roll' && !s.diceSecondRoll && s.canOperate && s.Qn0 > 0;
    if (isCommittedOperate || isLockedRoll) {
      const majorW = snap.deltaW >= 0.09;
      const majorLeveragedP =
        snap.deltaP >= 0.32 && (snap.leverage >= 0.35 || snap.isNearMP || snap.isMatchPoint || snap.isInf);

      if (majorW || majorLeveragedP) {
        const favor19 = snap.signedDeltaW !== 0 ? snap.signedDeltaW > 0 : snap.signedDeltaP >= 0;
        const favorTeam = this._getTeamForSide(favor19 ? '19' : '60');
        this.emitEffect('prob_swing', {
          Q: s.Q,
          favorTeam,
          deltaW: snap.deltaW,
          deltaP: snap.deltaP,
          leverage: snap.leverage,
          isClutch: snap.level === 'clutch',
        });
      }
    }
  }

  _notifyTensionIfChanged() {
    const level = this.getTensionLevel();
    const s = this.state;
    const activePlay = Boolean(s && s.inPlay && !s.gameEnded && !s.menuOpen);
    this.renderer?.setTensionAmbient?.(activePlay ? level : 'calm', activePlay);
    if (level !== this._lastNotifiedTensionLevel) {
      this._lastNotifiedTensionLevel = level;
      this.hooks.onTensionChange?.(level, this.speedController.getTension());
    }
  }

  getStepTs(eventKind = 'step', { update = true } = {}) {
    const prevLevel = this.speedController.getTensionLevel();
    const ts = this.speedController.getEffectiveTs(
      this.cfg,
      this.saveManager.data,
      this.state,
      eventKind,
      { update }
    );
    if (this.cfg) {
      this.cfg.ts = ts;
    }
    this._notifyTensionIfChanged();
    if (update) {
      this._evaluateVolatilityEffects(eventKind, prevLevel);
    }
    return ts;
  }

  syncSoundState() {
    if (!this.cfg) return;
    const effectiveMuted =
      this.cfg.soundMuted ||
      this.cfg.soundVolume <= 0 ||
      this.isMaxSpeedMode();
    this.sound.setVolume(this.cfg.soundVolume);
    this.sound.setMuted(effectiveMuted);
  }

  render() {
    this.renderer.render(this.state);
  }

  abortAsync() {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.aiLoopRunning = false;
  }

  async delay(ms, signal) {
    if (signal?.aborted) return;
    if (ms <= 0) {
      const now = performance.now();
      if (now - this._lastYieldTime >= 16) {
        this._lastYieldTime = now;
        await new Promise((resolve) => {
          const id = setTimeout(() => {
            signal?.removeEventListener('abort', onAbort);
            resolve();
          }, 0);
          const onAbort = () => {
            clearTimeout(id);
            resolve();
          };
          if (signal) {
            if (signal.aborted) {
              clearTimeout(id);
              resolve();
            } else {
              signal.addEventListener('abort', onAbort, { once: true });
            }
          }
        });
      }
      return;
    }
    await new Promise((resolve) => {
      const id = setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(id);
        resolve();
      };
      if (signal) {
        if (signal.aborted) {
          clearTimeout(id);
          resolve();
        } else {
          signal.addEventListener('abort', onAbort, { once: true });
        }
      }
    });
  }

  isMatchScoreReached() {
    const s = this.state;
    const limit = s.targetC * 100;
    return s.score60 >= limit || s.score19 >= limit || s.infiniteWin !== 0;
  }

  getTeamScores() {
    const s = this.state;
    const redScore = s.slots.S2R4 === RECT.R4A1 ? s.score19 : s.score60;
    const blueScore = s.slots.S2R4 === RECT.R4A2 ? s.score19 : s.score60;
    return { redScore, blueScore };
  }

  setAiSlot(slotNum) {
    const s = this.state;
    const spr = getAiSprite(s.aiColor, s.aiRank);
    s.slots.S1R6 = slotNum === 1 ? spr : RECT.EMP;
    s.slots.S2R6 = slotNum === 2 ? spr : RECT.EMP;
    s.slots.S3R6 = slotNum === 3 ? spr : RECT.EMP;
    s.slots.S4R6 = slotNum === 4 ? spr : RECT.EMP;
    s.slots.S5R6 = slotNum === 5 ? spr : RECT.EMP;
    s.slots.S6R6 = slotNum === 6 ? spr : RECT.EMP;
    s.slots.S7R6 = slotNum === 7 ? spr : RECT.EMP;
    s.slots.S8R6 = slotNum === 8 ? spr : RECT.EMP;
    s.slots.S9R6 = slotNum === 9 ? spr : RECT.EMP;
  }

  setBothAiIdle() {
    const s = this.state;
    s.slots.S1R6 = getAiSprite('R', s.aiRank);
    s.slots.S2R6 = getAiSprite('B', s.aiRank);
    s.slots.S3R6 = RECT.EMP;
    s.slots.S4R6 = RECT.EMP;
    s.slots.S5R6 = RECT.EMP;
    s.slots.S6R6 = RECT.EMP;
    s.slots.S7R6 = RECT.EMP;
    s.slots.S8R6 = RECT.EMP;
    s.slots.S9R6 = RECT.EMP;
  }

  nPlus(skipPlayerPlus3 = false) {
    const s = this.state;
    s.bonusN += 1;
    s.bonusDelta.p0 = 11;
    s.bonusDelta.p1 = 0;
    s.bonusDelta.p2 = 1;

    const maxN = s.infiniteMode ? MAX_BONUS_INFINITE : MAX_BONUS_FINITE;
    if (s.bonusN > maxN) {
      s.bonusN = maxN;
      s.bonusDelta.p2 = 0;
    }

    const n = s.bonusN;
    const n2 = n % 10;
    let n3 = Math.floor((n % 100) / 10);
    let n4 = Math.floor((n % 1000) / 100);
    if (n4 === 0) n4 = 10;
    if (n3 === 0 && n4 === 10) n3 = 10;
    s.bonusDigits = { n1: 0, n2, n3, n4 };

    if (!skipPlayerPlus3) {
      if (s.slots.S0N1 === RECT.GR) {
        const next = s.score60 + 3;
        if (next >= MAX_SCORE) {
          s.score60 = MAX_SCORE;
          s.delta60 = { d3: 10, d0: 10, d2: 11, d1: 0, undoSpent: 0 };
        } else {
          s.score60 = next;
          s.delta60 = { d3: 10, d0: 10, d2: 11, d1: 3, undoSpent: 0 };
        }
      } else if (s.slots.S0N2 === RECT.GR) {
        const next = s.score19 + 3;
        if (next >= MAX_SCORE) {
          s.score19 = MAX_SCORE;
          s.delta19 = { d3: 10, d0: 10, d2: 11, d1: 0, undoSpent: 0 };
        } else {
          s.score19 = next;
          s.delta19 = { d3: 10, d0: 10, d2: 11, d1: 3, undoSpent: 0 };
        }
      }
    }
  }

  saveUndoSnapshot() {
    const s = this.state;
    s.undoSnapshot = {
      S1R2: s.slots.S1R2,
      S2R2: s.slots.S2R2,
      S3R2: s.slots.S3R2,
      S4R2: s.slots.S4R2,
      S3R3: s.slots.S3R3,
      S4R3: s.slots.S4R3,
      dice: structuredClone(s.dice),
      Qn0: s.Qn0,
      canOperate: s.canOperate,
      diceSecondRoll: s.diceSecondRoll,
      lastDiceType: s.lastDiceType,
      enabled: {
        C3: s.enabled.C3,
        C4: s.enabled.C4,
        C5: s.enabled.C5,
        C6: s.enabled.C6,
        C7: s.enabled.C7,
        C8: s.enabled.C8,
      },
    };
  }

  restoreUndoSnapshot() {
    const s = this.state;
    const snap = s.undoSnapshot;
    if (!snap) return;

    s.slots.S1R2 = snap.S1R2;
    s.slots.S2R2 = snap.S2R2;
    s.slots.S3R2 = snap.S3R2;
    s.slots.S4R2 = snap.S4R2;
    s.slots.S3R3 = snap.S3R3;
    s.slots.S4R3 = snap.S4R3;

    s.dice = structuredClone(snap.dice);
    s.Qn0 = snap.Qn0;
    s.canOperate = Boolean(snap.canOperate);
    s.diceSecondRoll = snap.diceSecondRoll;
    s.lastDiceType = snap.lastDiceType;

    s.enabled.C3 = snap.enabled.C3;
    s.enabled.C4 = snap.enabled.C4;
    s.enabled.C5 = snap.enabled.C5;
    s.enabled.C6 = snap.enabled.C6;
    s.enabled.C7 = snap.enabled.C7;
    s.enabled.C8 = snap.enabled.C8;

    s.slots.S1R7 = RECT.EMP;
    s.slots.S2R7 = RECT.EMP;
    s.enabled.C10 = false;
    s.enabled.C11 = false;

    if (s.twinsMode) {
      if (s.twinsBlueIdx === 1) {
        s.dice.d8.glyph = 10;
      } else if (s.twinsBlueIdx === 2) {
        s.dice.d12.g0 = 10;
        s.dice.d12.g1 = 10;
        s.dice.d12.g2 = 10;
      } else if (s.twinsBlueIdx === 3) {
        s.dice.d20.g0 = 10;
        s.dice.d20.g1 = 10;
        s.dice.d20.g2 = 10;
      }
    }
  }

  _updateUndoFrame() {
    const s = this.state;
    if (s.slots.S0N1 === RECT.GR) {
      if (s.score60 % 10 > 0) {
        s.slots.S1R7 = RECT.R7A1;
        s.slots.S2R7 = RECT.EMP;
        s.enabled.C10 = true;
        s.enabled.C11 = false;
      } else {
        s.slots.S1R7 = RECT.EMP;
        s.slots.S2R7 = RECT.EMP;
        s.enabled.C10 = false;
        s.enabled.C11 = false;
      }
    } else if (s.slots.S0N2 === RECT.GR) {
      if (s.score19 % 10 > 0) {
        s.slots.S1R7 = RECT.EMP;
        s.slots.S2R7 = RECT.R7A1;
        s.enabled.C10 = false;
        s.enabled.C11 = true;
      } else {
        s.slots.S1R7 = RECT.EMP;
        s.slots.S2R7 = RECT.EMP;
        s.enabled.C10 = false;
        s.enabled.C11 = false;
      }
    }
  }

  _swapSides(silent = false) {
    const s = this.state;
    if (!silent) this.sound.play('click');

    const tmpBox = s.slots.S1R4;
    s.slots.S1R4 = s.slots.S2R4;
    s.slots.S2R4 = tmpBox;

    const tmpScore = s.score60;
    s.score60 = s.score19;
    s.score19 = tmpScore;

    const tmpDelta = s.delta60;
    s.delta60 = s.delta19;
    s.delta19 = tmpDelta;

    if (s.aiModeActive) {
      s.aiOn19Side = !s.aiOn19Side;
    }
    s.swapped = !s.swapped;
  }

  // ==================== BUTTON ACTIONS ====================

  actionC0() {
    const s = this.state;
    this.sound.play('click');
    s.dice.d99.g1 = randInt(0, 9);
    s.dice.d99.g2 = randInt(0, 9);

    if (s.slots.S3R3 === RECT.R3D2) {
      const matched = pushTwinsKeyDigit(s, this.saveManager.data, 6);
      if (!matched && !s.isPvP && isFiveDiceOnes(s)) {
        const pair = randInt(0, 9);
        s.dice.d99.g1 = pair;
        s.dice.d99.g2 = pair;
      }
    }
  }

  actionC1() {
    const s = this.state;
    const save = this.saveManager.data;
    if (s.menuOpen) {
      this.sound.play('stay');
      if (!s.creditsOpen) {
        s.slots.S1R3 = RECT.R3B5;
        s.slots.B1 = RECT.S2B1;
        s.creditsOpen = true;
        if (save.progressStage <= 3) {
          s.slots.S4R7 = RECT.R7A3;
        }
      } else {
        s.slots.S1R3 = RECT.R3A5;
        s.slots.B1 = RECT.S1B1;
        s.creditsOpen = false;
        if (save.progressStage <= 3) {
          s.slots.S4R7 = RECT.EMP;
        }
      }
      return;
    }

    if (s.inSetup) {
      this.sound.play('click');
      s.targetC += 3;
      if (s.targetC === 12) s.targetC = 3;
      s.targetDigit = s.targetC;
      this.cfg.targetC = s.targetC;
      return;
    }

    this.sound.play('stay');
    if (!s.rotateScreen) {
      s.slots.S1R3 = RECT.R3E1;
      s.rotateScreen = true;
      this.cfg.rotateScreen = true;
    } else {
      s.slots.S1R3 = RECT.R3E2;
      s.rotateScreen = false;
      this.cfg.rotateScreen = false;
    }
  }

  actionC2() {
    const s = this.state;
    this.sound.play('stay');

    if (!s.menuOpen) {
      s.menuSnapshot = {
        targetDigit: s.targetDigit,
        S2N0: s.slots.S2N0,
        S1R3: s.slots.S1R3,
        S2R3: s.slots.S2R3,
        S3R3: s.slots.S3R3,
        S4R3: s.slots.S4R3,
        S1R7: s.slots.S1R7,
        S2R7: s.slots.S2R7,
        S3R7: s.slots.S3R7,
        S4R7: s.slots.S4R7,
        S3R6: s.slots.S3R6,
        S4R6: s.slots.S4R6,
        S9R6: s.slots.S9R6,
        B1: s.slots.B1,
        enabled: { ...s.enabled },
        creditsOpen: s.creditsOpen,
      };

      if (!this.cfg.twinsWinScreen) {
        s.slots.B1 = RECT.S1B1;
      }
      s.slots.S2N0 = RECT.EMP;
      s.slots.S2R3 = RECT.R3B4;
      s.slots.S4R3 = RECT.R3A7;
      s.slots.S3R3 = RECT.R3A6;
      s.slots.S1R3 = this.cfg.twinsWinScreen ? RECT.R3B5 : RECT.R3A5;
      s.slots.S1R7 = RECT.EMP;
      s.slots.S2R7 = RECT.EMP;
      s.slots.S3R6 = RECT.EMP;
      s.slots.S4R6 = RECT.EMP;
      s.slots.S9R6 = RECT.EMP;
      s.targetDigit = 10;

      s.enabled = {
        C0: false,
        C1: !this.cfg.twinsWinScreen,
        C2: true,
        C3: true,
        C4: true,
        C5: false,
        C6: false,
        C7: false,
        C8: false,
        C9: false,
        C10: false,
        C11: false,
      };
      s.menuOpen = true;
    } else {
      const m = s.menuSnapshot;
      if (m) {
        s.targetDigit = m.targetDigit;
        s.slots.S2N0 = m.S2N0;
        s.slots.S1R3 = m.S1R3;
        s.slots.S2R3 = RECT.R3A4;
        s.slots.S3R3 = m.S3R3;
        s.slots.S4R3 = m.S4R3;
        s.slots.S1R7 = m.S1R7;
        s.slots.S2R7 = m.S2R7;
        s.slots.S3R7 = m.S3R7;
        s.slots.S4R7 = m.S4R7;
        s.slots.S3R6 = m.S3R6;
        s.slots.S4R6 = m.S4R6;
        s.slots.S9R6 = m.S9R6;
        s.slots.B1 = this.cfg.twinsWinScreen ? m.B1 : RECT.EMP;
        s.enabled = { ...m.enabled };
      }
      s.menuSnapshot = null;
      s.menuOpen = false;
      s.creditsOpen = false;
    }
    this._notifyTensionIfChanged();
    this.hooks.onStatusChange?.();
  }

  async actionC3(signal = null, isAI = false, { skipAbort = false } = {}) {
    const s = this.state;
    const save = this.saveManager.data;

    if (s.menuOpen) {
      if (s.aiTurnPending && !s.gameEnded) return;
      if (!skipAbort) {
        this.abortAsync();
      }
      this.betting.resetMatch({ ensureMin: true });
      this.speedController.resetMatch();
      const uiTs = this.isMaxSpeedMode() ? this.getStepTs('ui', { update: false }) : 120;
      const delaySig = skipAbort ? signal : null;
      this.sound.play('click');
      await this.delay(Math.floor(uiTs / 4), delaySig);
      this.sound.play('stay');
      await this.delay(Math.floor((uiTs * 3) / 4), delaySig);
      if (delaySig?.aborted) return;

      const beatTwins =
        !s.isPvP &&
        s.aiColor === 'R' &&
        s.slots.S2R3 === RECT.R3C2 &&
        s.twinsMode;

      this.cfg.twinsWinScreen = beatTwins;
      this.state = createMatchState(this.cfg);
      const ns = this.state;

      if (save.progressStage >= 5 && save.bettingMilestone >= 5) {
        this.hooks.onTerminalMessage?.('key_header', { twinsKey: save.twinsKey });
      }

      if (this.cfg.twinsWinScreen) {
        ns.slots.B1 = RECT.S2B1;
        ns.slots.S3R3 = RECT.EMP;
        ns.slots.S4R3 = RECT.EMP;
        ns.slots.S1R3 = RECT.R3D5;
        ns.slots.S4R7 = RECT.R7A4;
        ns.enabled = {
          C0: false, C1: false, C2: true, C3: false, C4: false,
          C5: false, C6: false, C7: false, C8: false, C9: false,
          C10: false, C11: false,
        };

        if (save.progressStage === 4) {
          save.progressStage = 5;
          this.saveManager.save();
          this.cfg.pendingCreditsReveal = false;
          this.hooks.onTerminalMessage?.('betting_unlocked');
        } else if (s.justUnlockedBetting) {
          this.hooks.onTerminalMessage?.('betting_unlocked');
        } else {
          this.hooks.onTerminalMessage?.('twins_thanks', {
            isFriend: save.bettingMilestone >= 5,
          });
        }
      }

      this._lastKillShotKey = '';
      this.renderer?.clearEffects?.();
      this._notifyTensionIfChanged();
      this.render();
      this.hooks.onStatusChange?.();

      if (this.cfg.pendingCreditsReveal) {
        ns.inputLocked = true;
        this.render();
        await this.delay(320, null);
        ns.inputLocked = false;
        this.actionC2();
        this.render();
        ns.inputLocked = true;
        await this.delay(320, null);
        ns.inputLocked = false;
        this.actionC1();
        this.render();
        this.cfg.pendingCreditsReveal = false;
        save.creditsShownOnce = true;
        this.saveManager.save();
      }
      return;
    }

    if (s.bcState === 1) {
      this.sound.play('effect');
      s.delta60.d0 = 10;
      s.delta19.d0 = 10;
      s.dice.d20.diff1 = 10;
      s.dice.d20.diff2 = 10;

      this.nPlus(false);

      s.slots.S3R3 = RECT.R3B3;
      s.slots.S4R3 = RECT.R3B2;

      s.slots.S1R2 = RECT.R2A1;
      s.dice.d4.color = 'B';
      s.slots.S2R2 = RECT.R2A2;
      s.dice.d8.color = 'B';
      s.slots.S3R2 = RECT.R2A3;
      s.dice.d12.color = 'B';

      s.dice.d4.diff = 10;
      s.dice.d8.diff = 10;
      s.dice.d12.diff1 = 10;
      s.dice.d12.diff2 = 10;
      s.dice.d20.g0 = 10;
      s.dice.d20.g1 = 10;
      s.dice.d20.g2 = 10;

      s.slots.S4R2 = RECT.R2B4;
      s.slots.S1R7 = RECT.EMP;
      s.slots.S2R7 = RECT.EMP;

      s.enabled.C3 = false;
      s.enabled.C4 = false;
      s.enabled.C5 = false;
      s.enabled.C6 = false;
      s.enabled.C7 = false;
      s.enabled.C8 = true;
      s.enabled.C10 = false;
      s.enabled.C11 = false;

      s.bcTriggered = true;
      this.emitEffect('bc_crash', { Q: s.Q, dir: 'minus' });
      return;
    }

    if (s.canOperate) {
      s.Q -= s.Qn0;
      const hitGoal = s.Q === GOAL_19 || s.Q === GOAL_60;
      const ts = this.getStepTs(hitGoal ? 'round_win' : 'operate');
      if (hitGoal) {
        await this.delay(Math.floor(ts / 20), signal);
      } else {
        this.sound.play('click');
        await this.delay(Math.floor(ts / 2), signal);
        this.sound.play('click');
      }
      s.lastDiceType = 0;
      this.turnJustEnded = true;
      return;
    }

    if (s.aiSetup) {
      this.sound.play('click');
      if (!s.aiOn19Side) {
        s.slots.S3R3 = RECT.R3D4;
        s.aiOn19Side = true;
        this.cfg.aiSideMemory = 1;
        this.cfg.botModeSaved = false;
      } else {
        s.slots.S3R3 = RECT.R3D3;
        s.aiOn19Side = false;
        this.cfg.aiSideMemory = 0;
        this.cfg.botModeSaved = false;
      }
      return;
    }

    if (s.inSetup) {
      this._swapSides(false);
      return;
    }

    if (s.x2State === 1) {
      this.sound.play('click');
      s.slots.S3R3 = RECT.R3E4;
      s.slots.S3R7 = RECT.R7A2;

      const snap = s.roundSnapshot;
      if (snap) {
        if (s.slots.S0N2 === RECT.GR) {
          const next = snap.preWinScore + 9;
          if (next >= MAX_SCORE) {
            s.score19 = MAX_SCORE;
            s.delta19 = { d3: 10, d0: 10, d2: 11, d1: 0, undoSpent: 0 };
          } else {
            s.score19 = next;
            s.delta19 = { d3: 10, d0: 10, d2: 11, d1: 9, undoSpent: 0 };
          }
        } else if (s.slots.S0N1 === RECT.GR) {
          const next = snap.preWinScore + 9;
          if (next >= MAX_SCORE) {
            s.score60 = MAX_SCORE;
            s.delta60 = { d3: 10, d0: 10, d2: 11, d1: 0, undoSpent: 0 };
          } else {
            s.score60 = next;
            s.delta60 = { d3: 10, d0: 10, d2: 11, d1: 9, undoSpent: 0 };
          }
        }
      }
      s.x2State = 2;
      this.emitEffect('x2_activate', { side: s.slots.S0N2 === RECT.GR ? '19' : '60' });
      return;
    }

    if (s.x2State === 2) {
      this.sound.play('click');
      s.slots.S3R3 = RECT.R3E3;
      s.slots.S3R7 = RECT.EMP;

      const snap = s.roundSnapshot;
      if (snap) {
        if (s.slots.S0N2 === RECT.GR) {
          s.score19 = snap.postWinScore;
          s.delta19 = { ...snap.postWinDelta };
        } else if (s.slots.S0N1 === RECT.GR) {
          s.score60 = snap.postWinScore;
          s.delta60 = { ...snap.postWinDelta };
        }
      }
      s.x2State = 1;
      return;
    }

    this.sound.play('click');
    if (!s.isPvP) {
      s.slots.S3R3 = RECT.R3D1;
      s.isPvP = true;
      this.cfg.isPvP = true;
      if (this.cfg.bettingMode) {
        this.cfg.bettingMode = false;
      }
      s.enabled.C1 = true;
      s.slots.S1R3 = s.rotateScreen ? RECT.R3E1 : RECT.R3E2;
    } else {
      s.slots.S3R3 = RECT.R3D2;
      s.slots.S1R3 = RECT.R3D5;
      s.isPvP = false;
      this.cfg.isPvP = false;
      s.enabled.C1 = false;
    }
    this.hooks.onStatusChange?.();
  }

  async actionC4(signal = null, isAI = false) {
    const s = this.state;
    const save = this.saveManager.data;

    if (s.menuOpen) {
      if (!s.aiTurnPending && !s.inputLocked) {
        this.sound.play('stay');
        this.hooks.onOpenSettingsModal?.();
      }
      return;
    }

    if (s.bcState === 2) {
      this.sound.play('effect');
      s.delta60.d0 = 10;
      s.delta19.d0 = 10;
      s.dice.d20.diff1 = 10;
      s.dice.d20.diff2 = 10;

      this.nPlus(false);

      s.slots.S3R3 = RECT.R3B1;
      s.slots.S4R3 = RECT.R3B3;

      s.slots.S1R2 = RECT.R2A1;
      s.dice.d4.color = 'B';
      s.slots.S2R2 = RECT.R2A2;
      s.dice.d8.color = 'B';
      s.slots.S3R2 = RECT.R2A3;
      s.dice.d12.color = 'B';

      s.dice.d4.diff = 10;
      s.dice.d8.diff = 10;
      s.dice.d12.diff1 = 10;
      s.dice.d12.diff2 = 10;
      s.dice.d20.g0 = 10;
      s.dice.d20.g1 = 10;
      s.dice.d20.g2 = 10;

      s.slots.S4R2 = RECT.R2B4;
      s.slots.S1R7 = RECT.EMP;
      s.slots.S2R7 = RECT.EMP;

      s.enabled.C3 = false;
      s.enabled.C4 = false;
      s.enabled.C5 = false;
      s.enabled.C6 = false;
      s.enabled.C7 = false;
      s.enabled.C8 = true;
      s.enabled.C10 = false;
      s.enabled.C11 = false;

      s.bcTriggered = true;
      this.emitEffect('bc_crash', { Q: s.Q, dir: 'plus' });
      return;
    }

    if (s.canOperate) {
      s.Q += s.Qn0;
      const hitGoal = s.Q === GOAL_19 || s.Q === GOAL_60;
      const ts = this.getStepTs(hitGoal ? 'round_win' : 'operate');
      if (hitGoal) {
        await this.delay(Math.floor(ts / 20), signal);
      } else {
        this.sound.play('click');
        await this.delay(Math.floor(ts / 2), signal);
        this.sound.play('click');
      }
      s.lastDiceType = 0;
      this.turnJustEnded = true;
      return;
    }

    if (s.inSetup || s.x2State === 1 || s.x2State === 2) {
      if (this.cfg.bettingMode && s.bettingAwaitFirst && s.slots.S4R3 === RECT.R3E5 && s.slots.S1R3 === RECT.EMP) {
        this.betting.resetMatch({ ensureMin: true });
        s.inputLocked = true;
        this.render();
        const accepted = await this.hooks.onRequestBet?.({
          isInitial: true,
          targetC: s.targetC,
          roundNum: 1,
          roundLogs: [],
        });
        s.inputLocked = false;
        if (!accepted) {
          this.render();
          return;
        }
        s.bettingAwaitFirst = false;
        s.bettingActive = true;
      }

      if (s.botNextRound) {
        s.aiColor = s.slots.S2R4 === RECT.R4A1 ? 'R' : 'B';
        s.aiTurnPending = true;
        s.aiOn19Side = true;
        s.botMode = true;
        s.botNextRound = false;
      }

      if (s.slots.S3R7 === RECT.R7A5) {
        s.slots.S3R7 = RECT.EMP;
      }

      this.sound.play('click');

      if (s.nextRoundReady) {
        s.delta60 = { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 };
        s.delta19 = { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 };
        s.bonusDelta = { p0: 10, p1: 10, p2: 10 };
        s.slots.S1R2 = RECT.R2B1;
        s.dice.d4.color = 'W';
        s.nextRoundReady = false;
      }

      if (s.aiSetup) {
        s.aiRank = aiLvToRank(s.aiLv);
        if (!s.aiOn19Side) {
          s.slots.S1R6 = RECT.EMP;
          s.slots.S2R6 = getAiSprite('B', s.aiRank);
          s.aiColor = 'B';
        } else {
          s.slots.S1R6 = getAiSprite('R', s.aiRank);
          s.slots.S2R6 = RECT.EMP;
          s.aiColor = 'R';
          s.aiTurnPending = true;
        }

        const mb = s.dice.mainBackup;
        if (mb.d20) {
          s.dice.d20.g0 = mb.d20.g0;
          s.dice.d20.g1 = mb.d20.g1;
          s.dice.d20.g2 = mb.d20.g2;
        }
        if (mb.d12) {
          s.dice.d12.g0 = mb.d12.g0;
          s.dice.d12.g1 = mb.d12.g1;
          s.dice.d12.g2 = mb.d12.g2;
        }
        if (mb.d8 !== null) {
          s.dice.d8.glyph = mb.d8;
        }

        s.aiModeActive = true;
        s.aiSetup = false;
      }

      if (s.aiModeActive) {
        if (s.aiColor === 'R') this.setAiSlot(1);
        else this.setAiSlot(2);
        if (s.aiOn19Side) s.aiTurnPending = true;
      }

      s.slots.S1R1 = RECT.GL;
      s.slots.S0N2 = RECT.GR;
      s.slots.S0N1 = RECT.EMP;

      s.slots.S1R2 = RECT.R2B1;
      s.slots.S3R3 = RECT.R3B1;
      s.slots.S4R3 = RECT.R3B2;

      if (!s.infiniteMode) {
        s.slots.S1R3 = RECT.R3B0;
      } else {
        s.slots.S1R3 = RECT.INF_BTN_PATCH;
        s.slots.S2N0 = RECT.INF_SIGN_PATCH;
      }

      s.slots.S1R5 = RECT.EMP;
      s.targetColor = 'W';

      s.bonusN = 1;
      s.bonusDigits = { n1: 0, n2: 1, n3: 10, n4: 10 };

      s.dice.d4.glyph = 10;
      s.slots.S2R2 = RECT.R2A2;
      s.dice.d8.color = 'B';
      s.slots.S3R2 = RECT.R2A3;
      s.dice.d12.color = 'B';
      s.slots.S4R2 = RECT.R2A4;
      s.dice.d20.color = 'B';

      if (s.infiniteMode) {
        s.targetC = 1000;
      }

      s.inSetup = false;
      s.inPlay = true;
      s.showQ = true;
      s.x2State = 0;

      this.speedController.resetRound(s);
      this._notifyTensionIfChanged();

      s.enabled = {
        C0: false, C1: false, C2: true, C3: false, C4: false,
        C5: true, C6: false, C7: false, C8: false, C9: false,
        C10: false, C11: false,
      };

      if (s.twinsMode && s.aiLv === AI_LV_PROB) {
        s.slots.S5R2 = RECT.R2E1;
        s.twinsBlueIdx = 0;
      }

      this.hooks.onStatusChange?.();
      return;
    }

    // Enter Mode Setup from Main Screen
    this.sound.play('click');
    s.slots.S2R5 = RECT.EMP;
    s.slots.S1R5 = RECT.R5A1;
    s.slots.S1R3 = RECT.R3A0;

    s.enabled.C0 = false;
    s.enabled.C1 = true;

    if (s.infiniteMode) {
      if (!s.isPvP && save.progressStage <= 3) {
        s.infiniteMode = false;
      } else {
        s.slots.S1R5 = RECT.R5A2;
        s.slots.S1R3 = RECT.R3A00;
        s.slots.S2N0 = RECT.INF_HIDE_PATCH;
        s.enabled.C1 = false;
      }
    }

    s.inSetup = true;
    this.cfg.targetC = s.targetC;
    this.cfg.infiniteMode = s.infiniteMode;
    this.cfg.isPvP = s.isPvP;
    s.showScores = true;
    s.hideMainDice = true;

    if (s.isPvP) {
      s.slots.S3R3 = RECT.R3A8;
      s.targetDigit = s.targetC;
      this.hooks.onStatusChange?.();
      return;
    }

    if (!this.cfg.twinsWinScreen && isAllOnesOnMain(s) && save.progressStage > 3 && !this.cfg.bettingMode) {
      s.twinsMode = true;
      s.aiLv = AI_LV_PROB;
      s.infiniteMode = false;
      s.slots.S1R5 = RECT.R5A1;
      s.slots.S1R3 = save.progressStage >= 5 ? RECT.EMP : RECT.R3A0;
      s.slots.S2N0 = RECT.EMP;
      if (save.progressStage < 5) {
        s.targetC = 3;
      }
      this.emitEffect('twins_trigger', {});
    }

    s.dice.mainBackup = {
      d20: { g0: s.dice.d20.g0, g1: s.dice.d20.g1, g2: s.dice.d20.g2 },
      d12: { g0: s.dice.d12.g0, g1: s.dice.d12.g1, g2: s.dice.d12.g2 },
      d8: s.dice.d8.glyph,
    };

    s.dice.d20.g0 = 10; s.dice.d20.g1 = 10; s.dice.d20.g2 = 10;
    s.dice.d12.g0 = 10; s.dice.d12.g1 = 10; s.dice.d12.g2 = 10;
    s.dice.d8.glyph = 10;
    s.dice.d4.glyph = 10;
    s.targetDigit = s.targetC;

    if (this.cfg.aiSideMemory === 1) {
      s.aiOn19Side = true;
      s.slots.S3R3 = RECT.R3D4;
    } else {
      s.aiOn19Side = false;
      s.slots.S3R3 = RECT.R3D3;
    }

    if (this.cfg.bettingMode) {
      s.infiniteMode = false;
      this.cfg.infiniteMode = false;
      s.slots.S1R5 = RECT.R5A1;
      s.slots.S2N0 = RECT.EMP;
      s.slots.S3R3 = RECT.R3D6;
      s.botMode = true;
      s.aiOn19Side = true;
      this.cfg.botModeSaved = true;
      s.aiLv = AI_LV_PROB;
    }

    if (save.progressStage === 0) s.aiLv = AI_LV_MAP[1];
    else if (save.progressStage === 1) s.aiLv = AI_LV_MAP[2];
    else if (save.progressStage === 2) s.aiLv = AI_LV_MAP[3];
    else if (save.progressStage === 3) s.aiLv = AI_LV_MAP[4];

    this._applyAiLevelButtons(s.aiLv);

    if (this.cfg.bettingMode) {
      s.enabled.C1 = true;
      s.enabled.C3 = false;
      s.enabled.C5 = false;
      s.enabled.C6 = false;
      s.enabled.C7 = false;
      s.enabled.C8 = false;
      s.enabled.C9 = false;
      s.slots.S1R3 = RECT.EMP;
      s.slots.S4R3 = RECT.R3E5;
      s.slots.S3R7 = RECT.R7A5;
      s.bettingAwaitFirst = true;

      this.hooks.onTerminalMessage?.('betting_intro', {
        score: this.betting.getScore(),
        highScore: save.highScore,
        totalGames: save.totalBettingGames,
        milestone: save.bettingMilestone,
      });

      this.speedController.resetMatch();
      this.syncSoundState();
      this._notifyTensionIfChanged();
      this.render();
    }

    if (s.twinsMode) {
      s.aiOn19Side = true;
      s.slots.S4R2 = RECT.EMP;
      s.slots.S3R2 = RECT.EMP;
      s.slots.S3R3 = RECT.R3D6;
      s.enabled.C1 = save.progressStage >= 5;
      s.enabled.C3 = false;
      s.enabled.C5 = false;
      s.enabled.C6 = false;
      s.enabled.C7 = false;
      s.enabled.C8 = false;
      s.enabled.C9 = false;
      s.slots.S4R3 = RECT.R3E5;
    }

    s.aiSetup = true;

    if (save.progressStage <= 3) {
      s.enabled.C1 = false;
      s.enabled.C3 = false;
      s.enabled.C5 = false;
      s.enabled.C6 = false;
      s.enabled.C7 = false;
      s.enabled.C8 = false;
      s.enabled.C9 = false;
      s.slots.S4R3 = RECT.R3E5;
      if (save.progressStage === 0) {
        s.slots.S2R2 = RECT.R2E2;
        s.slots.S3R2 = RECT.R2E2;
        s.slots.S4R2 = RECT.R2E2;
      } else if (save.progressStage === 1) {
        s.slots.S3R2 = RECT.R2E2;
        s.slots.S4R2 = RECT.R2E2;
      } else if (save.progressStage === 2) {
        s.slots.S4R2 = RECT.R2E2;
      }
    }

    s.targetDigit = s.targetC;
    this.hooks.onStatusChange?.();
  }

  _applyAiLevelButtons(aiLv) {
    const s = this.state;
    s.slots.S1R2 = aiLv === AI_LV_MAP[1] ? RECT.R2C1 : RECT.R2D1;
    s.slots.S2R2 = aiLv === AI_LV_MAP[2] ? RECT.R2C2 : RECT.R2D2;
    s.slots.S3R2 = aiLv === AI_LV_MAP[3] ? RECT.R2C3 : RECT.R2D3;
    s.slots.S4R2 = aiLv === AI_LV_MAP[4] ? RECT.R2C4 : RECT.R2D4;
    s.enabled.C5 = aiLv !== AI_LV_MAP[1];
    s.enabled.C6 = aiLv !== AI_LV_MAP[2];
    s.enabled.C7 = aiLv !== AI_LV_MAP[3];
    s.enabled.C8 = aiLv !== AI_LV_MAP[4];
  }

  actionC5(isAI = false) {
    const s = this.state;
    this.sound.play('click');

    if (s.aiSetup) {
      s.aiLv = AI_LV_MAP[1];
      this.cfg.aiLv = AI_LV_MAP[1];
      this._applyAiLevelButtons(AI_LV_MAP[1]);
      return;
    }

    this.saveUndoSnapshot();

    const rigged = getTwinsRiggedRoll(s, 0, isAI);
    if (rigged === null && s.twinsMode) {
      if (s.twinsBlueIdx === 1) s.dice.d8.glyph = 10;
      else if (s.twinsBlueIdx === 2) { s.dice.d12.g0 = 10; s.dice.d12.g1 = 10; s.dice.d12.g2 = 10; }
      else if (s.twinsBlueIdx === 3) { s.dice.d20.g0 = 10; s.dice.d20.g1 = 10; s.dice.d20.g2 = 10; }
    }
    const val = rigged !== null ? rigged : randInt(1, 4);
    s.dice.d4.val = val;
    s.dice.d4.glyph = val;

    if (s.Q === BONUS_Q && s.inPlay) {
      s.bonusDelta = { p0: 10, p1: 10, p2: 10 };
      if (s.slots.S0N2 === RECT.GR) {
        s.delta60 = { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 };
      } else if (s.slots.S0N1 === RECT.GR) {
        s.delta19 = { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 };
      }
    }

    if (s.inPlay) {
      s.bcState = 0;
      s.bcLocked = false;
      s.bcTriggered = false;

      if (!s.diceSecondRoll) {
        s.slots.S3R3 = RECT.R3A1;
        s.slots.S4R3 = RECT.R3A2;
        s.dice.d4.o1 = val;
        s.dice.last4Val = val;
        s.enabled.C3 = true;
        s.enabled.C4 = true;
        s.diceSecondRoll = true;
        s.canOperate = true;
        s.Qn0 = val;
      } else {
        s.dice.d4.o2 = val;
        s.dice.last4Val = val;
        if (val >= s.dice.d4.o1) {
          s.slots.S1R2 = RECT.R2A1;
          s.dice.d4.color = 'B';
          s.enabled.C5 = false;

          s.slots.S3R3 = RECT.R3B1;
          s.slots.S4R3 = RECT.R3B2;
          s.enabled.C3 = false;
          s.enabled.C4 = false;

          s.slots.S2R2 = RECT.R2B2;
          s.dice.d8.glyph = 10;
          s.enabled.C6 = true;
          s.canOperate = false;
          s.Qn0 = 0;
        } else {
          const diff = s.dice.d4.o1 - val;
          s.dice.d4.diff = diff;
          s.slots.S1R2 = RECT.R2A1;
          s.dice.d4.color = 'B';
          s.Qn0 = diff;
          s.enabled.C5 = false;
          this.plusMinusHighlight = true;
        }
        s.diceSecondRoll = false;
      }
      s.lastDiceType = 4;
      this._updateUndoFrame();
      if (s.enabled.C6) {
        this.emitEffect('die_promote', { fromDie: 4, toDie: 8 });
      } else if (val === 4 && !this._isCurrentRollWinning()) {
        this.emitEffect('high_roll', { dieType: 4, val });
      }
      if (!isAI) {
        this.getStepTs('roll');
      }
    }

    pushTwinsKeyDigit(s, this.saveManager.data, 1);
  }

  actionC6(isAI = false) {
    const s = this.state;
    this.sound.play('click');

    if (s.aiSetup) {
      s.aiLv = AI_LV_MAP[2];
      this.cfg.aiLv = AI_LV_MAP[2];
      this._applyAiLevelButtons(AI_LV_MAP[2]);
      return;
    }

    this.saveUndoSnapshot();

    const rigged = getTwinsRiggedRoll(s, 1, isAI);
    const val = rigged !== null ? rigged : randInt(1, 8);
    s.dice.d8.val = val;
    s.dice.d8.glyph = val;

    if (s.inPlay) {
      s.bcState = 0;
      s.bcLocked = false;
      s.bcTriggered = false;

      if (!s.diceSecondRoll) {
        s.slots.S3R3 = RECT.R3A1;
        s.slots.S4R3 = RECT.R3A2;
        s.dice.d8.o1 = val;
        s.dice.d8.color = 'W';
        s.enabled.C3 = true;
        s.enabled.C4 = true;
        s.diceSecondRoll = true;
        s.canOperate = true;
        s.Qn0 = val;
      } else {
        s.dice.d8.o2 = val;
        if (val >= s.dice.d8.o1) {
          s.slots.S2R2 = RECT.R2A2;
          s.dice.d8.color = 'B';
          s.enabled.C6 = false;

          s.slots.S3R3 = RECT.R3B1;
          s.slots.S4R3 = RECT.R3B2;
          s.enabled.C3 = false;
          s.enabled.C4 = false;

          s.slots.S3R2 = RECT.R2B3;
          s.dice.d12.g0 = 10; s.dice.d12.g1 = 10; s.dice.d12.g2 = 10;
          s.enabled.C7 = true;
          s.canOperate = false;
          s.Qn0 = 0;
        } else {
          const diff = s.dice.d8.o1 - val;
          s.dice.d8.diff = diff;
          s.slots.S2R2 = RECT.R2A2;
          s.dice.d8.color = 'B';
          s.Qn0 = diff;
          s.enabled.C6 = false;
          this.plusMinusHighlight = true;
        }
        s.diceSecondRoll = false;
      }
      s.lastDiceType = 8;
      this._updateUndoFrame();
      if (s.enabled.C7) {
        this.emitEffect('die_promote', { fromDie: 8, toDie: 12 });
      } else if (val >= 7 && !this._isCurrentRollWinning()) {
        this.emitEffect('high_roll', { dieType: 8, val });
      }
      if (!isAI) {
        this.getStepTs('roll');
      }
    }

    pushTwinsKeyDigit(s, this.saveManager.data, 2);
  }

  actionC7(isAI = false) {
    const s = this.state;
    this.sound.play('click');

    if (s.aiSetup) {
      s.aiLv = AI_LV_MAP[3];
      this.cfg.aiLv = AI_LV_MAP[3];
      this._applyAiLevelButtons(AI_LV_MAP[3]);
      return;
    }

    this.saveUndoSnapshot();

    const rigged = getTwinsRiggedRoll(s, 2, isAI);
    const val = rigged !== null ? rigged : randInt(1, 12);
    s.dice.d12.val = val;
    if (val > 9) {
      s.dice.d12.g1 = val - 10;
      s.dice.d12.g2 = 1;
      s.dice.d12.g0 = 10;
    } else {
      s.dice.d12.g0 = val;
      s.dice.d12.g1 = 10;
      s.dice.d12.g2 = 10;
    }

    if (s.inPlay) {
      s.bcState = 0;
      s.bcLocked = false;
      s.bcTriggered = false;

      if (val === 10) {
        this.sound.play('effect');
        if (s.delta60.d0 === 12) s.delta60 = { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 };
        if (s.delta19.d0 === 12) s.delta19 = { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 };
        this.nPlus(false);
        this.emitEffect('bonus_d12_10', { val: 10 });
      }

      if (!s.diceSecondRoll) {
        s.slots.S3R3 = RECT.R3A1;
        s.slots.S4R3 = RECT.R3A2;
        s.dice.d12.o1 = val;
        s.dice.d12.color = 'W';
        s.enabled.C3 = true;
        s.enabled.C4 = true;
        s.diceSecondRoll = true;
        s.canOperate = true;
        s.Qn0 = val;
      } else {
        s.dice.d12.o2 = val;
        if (val >= s.dice.d12.o1) {
          s.slots.S3R2 = RECT.R2A3;
          s.dice.d12.color = 'B';
          s.enabled.C7 = false;

          s.slots.S3R3 = RECT.R3B1;
          s.slots.S4R3 = RECT.R3B2;
          s.enabled.C3 = false;
          s.enabled.C4 = false;

          s.slots.S4R2 = RECT.R2B4;
          s.dice.d20.g0 = 10; s.dice.d20.g1 = 10; s.dice.d20.g2 = 10;
          s.enabled.C8 = true;
          s.canOperate = false;
          s.Qn0 = 0;
        } else {
          const diff = s.dice.d12.o1 - val;
          if (diff > 9) {
            s.dice.d12.diff1 = diff - 10;
            s.dice.d12.diff2 = 1;
          } else {
            s.dice.d12.diff1 = diff;
            s.dice.d12.diff2 = 10;
          }
          s.slots.S3R2 = RECT.R2A3;
          s.dice.d12.color = 'B';
          s.Qn0 = diff;
          s.enabled.C7 = false;
          this.plusMinusHighlight = true;
        }
        s.diceSecondRoll = false;
      }
      s.lastDiceType = 12;
      this._updateUndoFrame();
      if (s.enabled.C8) {
        this.emitEffect('die_promote', { fromDie: 12, toDie: 20 });
      } else if (val >= 11 && !this._isCurrentRollWinning()) {
        this.emitEffect('high_roll', { dieType: 12, val });
      }
      if (!isAI) {
        this.getStepTs('roll');
      }
    }

    pushTwinsKeyDigit(s, this.saveManager.data, 3);
  }

  async actionC8(isAI = false, signal = null) {
    const s = this.state;
    this.sound.play('click');

    if (s.aiSetup) {
      s.aiLv = AI_LV_MAP[4];
      this.cfg.aiLv = AI_LV_MAP[4];
      this._applyAiLevelButtons(AI_LV_MAP[4]);
      return;
    }

    s.slots.S1R7 = RECT.EMP;
    s.slots.S2R7 = RECT.EMP;
    s.enabled.C10 = false;
    s.enabled.C11 = false;

    const rigged = getTwinsRiggedRoll(s, 3, isAI);
    const val = rigged !== null ? rigged : randInt(1, 20);
    s.dice.d20.val = val;
    if (val === 20) {
      s.dice.d20.g1 = 0; s.dice.d20.g2 = 2; s.dice.d20.g0 = 10;
    } else if (val > 9) {
      s.dice.d20.g1 = val - 10; s.dice.d20.g2 = 1; s.dice.d20.g0 = 10;
    } else {
      s.dice.d20.g0 = val; s.dice.d20.g1 = 10; s.dice.d20.g2 = 10;
    }

    if (s.inPlay) {
      const wasBC = s.bcState === 1 || s.bcState === 2;
      s.bcLocked = wasBC;
      s.bcTriggered = false;

      let rolled20 = false;
      if (val === 20 || val === 10) {
        this.sound.play('effect');
        if (val === 20) rolled20 = true;
        s.delta60 = { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 };
        s.delta19 = { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 };
        this.nPlus(false);
        if (val === 10) {
          this.emitEffect('bonus_d20_10', { val: 10 });
        }
      } else if (val >= 17) {
        const turnIs19 = s.slots?.S0N2 === RECT.GR;
        const myGoal = turnIs19 ? GOAL_19 : GOAL_60;
        if (s.Q - val !== myGoal && s.Q + val !== myGoal) {
          this.emitEffect('high_roll', { dieType: 20, val });
        }
      }

      s.dice.d20.o1 = val;
      s.slots.S4R2 = RECT.R2A4;
      s.dice.d20.color = 'B';
      s.slots.S3R3 = RECT.R3A1;
      s.slots.S4R3 = RECT.R3A2;
      s.enabled.C3 = true;
      s.enabled.C4 = true;
      s.enabled.C8 = false;
      s.canOperate = true;
      s.lastDiceType = 20;
      s.Qn0 = val;

      if (rolled20) {
        const prevLock = s.inputLocked;
        s.inputLocked = true;
        await this.postActionUpdate(signal);
        if (signal?.aborted || s.gameEnded) {
          s.inputLocked = prevLock;
          return;
        }

        const savedS3R3 = s.slots.S3R3;
        const savedS4R3 = s.slots.S4R3;
        if (s.slots.S3R3 === RECT.R3A1) s.slots.S3R3 = RECT.R3B1;
        else if (s.slots.S3R3 === RECT.R3A3) s.slots.S3R3 = RECT.R3B3;
        if (s.slots.S4R3 === RECT.R3A2) s.slots.S4R3 = RECT.R3B2;
        else if (s.slots.S4R3 === RECT.R3A3) s.slots.S4R3 = RECT.R3B3;

        s.dice.d20.diff1 = 2;
        s.dice.d20.diff2 = 12;
        this.emitEffect('d20_20_roll', { val: 20 });
        this.render();
        const ts20 = this.getStepTs('d20_20');
        await this.delay(ts20 * 3, signal);
        if (signal?.aborted) return;

        s.bonusDelta = { p0: 10, p1: 10, p2: 10 };
        s.dice.d20.diff1 = 10;
        s.dice.d20.diff2 = 10;
        this.render();
        await this.delay(ts20, signal);
        if (signal?.aborted) return;

        s.bonusN = s.bonusN * 2 - 1;
        this.nPlus(true);
        s.bonusDelta = { p0: 10, p1: 2, p2: 12 };
        const maxN = s.infiniteMode ? MAX_BONUS_INFINITE : MAX_BONUS_FINITE;
        if (s.bonusN >= maxN) {
          s.bonusDelta = { p0: 13, p1: 13, p2: 13 };
        }

        s.slots.S3R3 = savedS3R3;
        s.slots.S4R3 = savedS4R3;
        s.inputLocked = prevLock;
        this.sound.play('effect');
        this.emitEffect('d20_20_double', { bonusN: s.bonusN });
      } else if (!isAI) {
        this.getStepTs('roll');
      }
    }

    pushTwinsKeyDigit(s, this.saveManager.data, 4);
  }

  actionC9() {
    const s = this.state;
    this.sound.play('click');

    if (s.inSetup) {
      if (s.slots.S1R5 === RECT.R5A1) {
        s.slots.S1R5 = RECT.R5A2;
        s.slots.S1R3 = RECT.R3A00;
        s.slots.S2N0 = RECT.INF_HIDE_PATCH;
        s.infiniteMode = true;
        s.enabled.C1 = false;
      } else {
        s.slots.S1R5 = RECT.R5A1;
        s.slots.S1R3 = RECT.R3A0;
        s.slots.S2N0 = RECT.EMP;
        s.infiniteMode = false;
        s.enabled.C1 = true;
      }
      this.cfg.infiniteMode = s.infiniteMode;
      return;
    }

    s.dice.d6.glyph = randInt(1, 6);
    pushTwinsKeyDigit(s, this.saveManager.data, 5);
  }

  actionC10() {
    const s = this.state;
    if (!s.enabled.C10 || s.score60 % 10 === 0) return;
    this.sound.play('stay');

    if (s.delta60.d2 === 11) {
      s.delta60 = { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 };
    }
    if (s.delta19.d2 === 11) {
      s.delta19 = { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 };
    }

    s.score60 -= 3;
    const spent = s.delta60.undoSpent + 3;
    s.delta60 = {
      d3: 10,
      d0: 13,
      d2: spent >= 10 ? Math.floor(spent / 10) : 10,
      d1: spent % 10,
      undoSpent: spent,
    };

    this.restoreUndoSnapshot();
    this._lastKillShotKey = '';
    this.emitEffect('undo', { side: '60' });
  }

  actionC11() {
    const s = this.state;
    if (!s.enabled.C11 || s.score19 % 10 === 0) return;
    this.sound.play('stay');

    if (s.delta60.d2 === 11) {
      s.delta60 = { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 };
    }
    if (s.delta19.d2 === 11) {
      s.delta19 = { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 };
    }

    s.score19 -= 3;
    const spent = s.delta19.undoSpent + 3;
    s.delta19 = {
      d3: 10,
      d0: 13,
      d2: spent >= 10 ? Math.floor(spent / 10) : 10,
      d1: spent % 10,
      undoSpent: spent,
    };

    this.restoreUndoSnapshot();
    this._lastKillShotKey = '';
    this.emitEffect('undo', { side: '19' });
  }

  actionUndoActive() {
    if (this.state.enabled.C10) this.actionC10();
    else if (this.state.enabled.C11) this.actionC11();
  }

  async actionAnyActiveDice(isAI = false, signal = null) {
    const e = this.state.enabled;
    if (e.C5) this.actionC5(isAI);
    else if (e.C6) this.actionC6(isAI);
    else if (e.C7) this.actionC7(isAI);
    else if (e.C8) await this.actionC8(isAI, signal);
  }

  async aiPerformUndoAndReroll(signal) {
    const s = this.state;
    if (!s.enabled.C10 && !s.enabled.C11) return;
    this.actionUndoActive();
    this.setAiSlot(9);
    await this.postActionUpdate(signal);
    this.render();
    await this.delay(this.getStepTs('undo'), signal);
    if (signal?.aborted) return;

    let nextAiSlot = 5;
    if (s.enabled.C5) nextAiSlot = 5;
    else if (s.enabled.C6) nextAiSlot = 6;
    else if (s.enabled.C7) nextAiSlot = 7;
    else if (s.enabled.C8) nextAiSlot = 8;

    await this.actionAnyActiveDice(true, signal);
    if (s.enabled.C5) this.setAiSlot(5);
    else if (s.enabled.C6) this.setAiSlot(6);
    else if (s.enabled.C7) this.setAiSlot(7);
    else if (s.enabled.C8) this.setAiSlot(8);
    else this.setAiSlot(nextAiSlot);

    await this.postActionUpdate(signal);
    this.render();
    await this.delay(this.getStepTs('roll'), signal);
  }

  // ==================== POST-ACTION RULES ====================

  async postActionUpdate(signal = null) {
    const s = this.state;
    if (!s.inPlay || s.gameEnded) return;

    if (this.turnJustEnded) {
      this.turnJustEnded = false;

      s.slots.S4R2 = RECT.R2A4;
      s.slots.S3R2 = RECT.R2A3;
      s.slots.S2R2 = RECT.R2A2;
      s.slots.S1R2 = RECT.R2B1;
      s.dice.d20.color = 'B';
      s.dice.d12.color = 'B';
      s.dice.d8.color = 'B';
      s.dice.d4.color = 'W';

      s.dice.d4.diff = 10;
      s.dice.d8.diff = 10;
      s.dice.d12.diff1 = 10;
      s.dice.d12.diff2 = 10;
      s.dice.d20.diff1 = 10;
      s.dice.d20.diff2 = 10;
      s.dice.d4.glyph = 10;

      s.bonusDelta = { p0: 10, p1: 10, p2: 10 };
      s.delta60 = { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 };
      s.delta19 = { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 };

      s.slots.S3R3 = RECT.R3B1;
      s.slots.S4R3 = RECT.R3B2;
      s.slots.S1R7 = RECT.EMP;
      s.slots.S2R7 = RECT.EMP;

      s.Qn0 = 0;
      s.inSetup = false;
      s.inPlay = true;
      s.diceSecondRoll = false;
      s.canOperate = false;
      s.bcState = 0;
      s.bcLocked = false;
      s.bcTriggered = false;
      s.turnCount += 1;
      this._lastKillShotKey = '';

      s.enabled = {
        C0: false, C1: false, C2: true, C3: false, C4: false,
        C5: true, C6: false, C7: false, C8: false, C9: false,
        C10: false, C11: false,
      };

      if (s.aiModeActive) {
        s.aiTurnPending = true;
      }

      if (s.Q === BONUS_Q) {
        await this.delay(Math.floor(this.getStepTs('bonus_q40') / 2), signal);
        this.sound.play('effect');
        this.nPlus(false);
        this.emitEffect('bonus_q40', { Q: BONUS_Q });
      }

      const endedByGoalOrScore =
        s.Q === GOAL_19 || s.Q === GOAL_60 || this.isMatchScoreReached();
      if (!endedByGoalOrScore) {
        if (s.slots.S0N2 === RECT.GR) {
          s.slots.S0N2 = RECT.EMP;
          s.slots.S0N1 = RECT.GR;
        } else if (s.slots.S0N1 === RECT.GR) {
          s.slots.S0N1 = RECT.EMP;
          s.slots.S0N2 = RECT.GR;
        }
      }
    }

    if (this.plusMinusHighlight) {
      s.slots.S3R3 = RECT.R3A1;
      s.slots.S4R3 = RECT.R3A2;
      this.plusMinusHighlight = false;
    }

    if (!s.bcTriggered && s.Qn0 > 0) {
      if (s.Q - s.Qn0 < MIN_Q) {
        s.slots.S3R3 = RECT.R3A3;
        s.bcState = 1;
        if (s.bcLocked) {
          s.slots.S3R3 = RECT.R3B3;
          s.enabled.C3 = false;
        }
      } else if (s.Q + s.Qn0 > MAX_Q) {
        s.slots.S4R3 = RECT.R3A3;
        s.bcState = 2;
        if (s.bcLocked) {
          s.slots.S4R3 = RECT.R3B3;
          s.enabled.C4 = false;
        }
      } else {
        s.bcState = 0;
      }
    }

    let roundWinner = null;
    if (s.Q === GOAL_19) {
      roundWinner = '19';
      if (!s.infiniteMode) {
        if (s.slots.S3R7 === RECT.R7A2) {
          this.render();
          s.bonusN = s.bonusN * 2 - 1;
          this.nPlus(true);
          s.bonusDelta = { p0: 10, p1: 2, p2: 12 };
          s.slots.S3R7 = RECT.EMP;
        }
        const preWinScore = s.score19;
        s.score19 += s.bonusN * 10;
        const n = s.bonusN;
        const postWinDelta = {
          d1: 0,
          d2: n % 10,
          d0: n > 9 ? Math.floor((n % 100) / 10) : 11,
          d3: n > 9 ? 11 : 10,
          undoSpent: 0,
        };
        s.delta19 = { ...postWinDelta };
        s.roundSnapshot = { preWinScore, postWinScore: s.score19, postWinDelta };
      } else {
        const finalInf = Math.min(MAX_SCORE, s.bonusN * 10 + s.score19);
        const dig = splitScoreDigits(finalInf);
        s.infDigits = { o1: dig.d1, o2: dig.d10, o3: dig.d100, o4: dig.d1000 };
        s.delta19 = { d0: 7682, d1: 10, d2: 10, d3: 10, undoSpent: 0 };
        s.infiniteWin = 1;
      }
    } else if (s.Q === GOAL_60) {
      roundWinner = '60';
      if (!s.infiniteMode) {
        if (s.slots.S3R7 === RECT.R7A2) {
          this.render();
          s.bonusN = s.bonusN * 2 - 1;
          this.nPlus(true);
          s.bonusDelta = { p0: 10, p1: 2, p2: 12 };
          s.slots.S3R7 = RECT.EMP;
        }
        const preWinScore = s.score60;
        s.score60 += s.bonusN * 10;
        const n = s.bonusN;
        const postWinDelta = {
          d1: 0,
          d2: n % 10,
          d0: n > 9 ? Math.floor((n % 100) / 10) : 11,
          d3: n > 9 ? 11 : 10,
          undoSpent: 0,
        };
        s.delta60 = { ...postWinDelta };
        s.roundSnapshot = { preWinScore, postWinScore: s.score60, postWinDelta };
      } else {
        const finalInf = Math.min(MAX_SCORE, s.bonusN * 10 + s.score60);
        const dig = splitScoreDigits(finalInf);
        s.infDigits = { o1: dig.d1, o2: dig.d10, o3: dig.d100, o4: dig.d1000 };
        s.delta60 = { d0: 7682, d1: 10, d2: 10, d3: 10, undoSpent: 0 };
        s.infiniteWin = 2;
      }
    }

    if (roundWinner) {
      s.slots.S3R3 = RECT.R3E3;
      s.slots.S4R3 = RECT.R3A9;
      s.slots.S1R1 = RECT.EMP;
      s.slots.S0N2 = roundWinner === '19' ? RECT.GR : RECT.EMP;
      s.slots.S0N1 = roundWinner === '60' ? RECT.GR : RECT.EMP;
      s.slots.S1R7 = RECT.EMP;
      s.slots.S2R7 = RECT.EMP;

      s.slots.S1R2 = RECT.R2A1;
      s.slots.S2R2 = RECT.R2A2;
      s.slots.S3R2 = RECT.R2A3;
      s.slots.S4R2 = RECT.R2A4;
      s.dice.d4.color = 'B';
      s.dice.d8.color = 'B';
      s.dice.d12.color = 'B';
      s.dice.d20.color = 'B';
      s.dice.d4.glyph = s.dice.last4Val || 10;

      const winTs = this.getStepTs('round_win');
      if (s.aiModeActive) {
        await this.delay(Math.floor((winTs * 3) / 2), signal);
        if (s.aiColor === 'B') this.setAiSlot(2);
        else this.setAiSlot(1);
      }

      await this.delay(Math.floor(winTs / 4), signal);
      this.sound.play('effect');
      const roundLimit = s.targetC * 100;
      const willEndMatch =
        s.score60 >= roundLimit ||
        s.score19 >= roundLimit ||
        (!s.infiniteMode && (s.score60 >= 1000 || s.score19 >= 1000)) ||
        s.infiniteWin !== 0;
      if (!willEndMatch) {
        this.emitEffect('round_win', {
          winnerSide: roundWinner,
          team: this._getTeamForSide(roundWinner),
        });
      }
      await this.delay(Math.floor(winTs / 2), signal);
      this.sound.play('stay');
      this.render();

      s.showQ = false;
      s.canOperate = false;
      s.bcState = 0;
      s.inSetup = false;
      s.x2State = 1;

      s.enabled = {
        C0: false, C1: false, C2: true, C3: true, C4: true,
        C5: false, C6: false, C7: false, C8: false, C9: false,
        C10: false, C11: false,
      };

      s.nextRoundReady = true;
      s.aiTurnPending = false;

      if (s.botMode && !s.infiniteMode) {
        s.botNextRound = true;
      }
      s.botMode = false;
      s.Q = INITIAL_Q;
    }

    const limit = s.targetC * 100;
    const win60 = s.score60 >= limit || (!s.infiniteMode && s.score60 >= 1000) || s.infiniteWin === 2;
    const win19 = s.score19 >= limit || (!s.infiniteMode && s.score19 >= 1000) || s.infiniteWin === 1;

    if (win60 || win19) {
      s.slots.S1R1 = RECT.EMP;
      s.slots.S0N2 = win19 ? RECT.GR : RECT.EMP;
      s.slots.S0N1 = win19 ? RECT.EMP : RECT.GR;
      s.slots.S3R3 = RECT.R3A6;
      s.slots.S4R3 = RECT.R3A7;

      const redWon = (win60 && s.swapped) || (win19 && !s.swapped);
      s.slots.S2R3 = redWon ? RECT.R3C1 : RECT.R3C2;

      if (redWon && !s.isPvP) {
        this._advanceProgressionIfEligible();
      }

      const beatTwins =
        !s.isPvP &&
        s.aiColor === 'R' &&
        !redWon &&
        s.twinsMode;

      if (beatTwins && this.saveManager.data.progressStage === 4) {
        this.saveManager.data.progressStage = 5;
        this.saveManager.save();
        this.cfg.pendingCreditsReveal = false;
        s.justUnlockedBetting = true;
        this.hooks.onTerminalMessage?.('betting_unlocked');
      }

      s.enabled = {
        C0: false, C1: false, C2: false, C3: true, C4: true,
        C5: false, C6: false, C7: false, C8: false, C9: false,
        C10: false, C11: false,
      };

      s.menuOpen = true;
      s.gameEnded = true;
      s.aiTurnPending = false;
      s.botMode = false;
      s.infiniteWin = 0;
      this.speedController.resetMatch();
      this._notifyTensionIfChanged();
      if (beatTwins) {
        this.emitEffect('twins_clear', { team: 'B' });
      } else {
        this.emitEffect('match_win', {
          winnerSide: win19 ? '19' : '60',
          team: redWon ? 'R' : 'B',
        });
      }
      this.render();
      this.hooks.onStatusChange?.();
      return;
    }

    if (roundWinner && !s.gameEnded) {
      const prevLock = s.inputLocked;
      s.inputLocked = true;
      s.x2State = 0;
      s.slots.S0N1 = RECT.EMP;
      s.slots.S0N2 = RECT.EMP;
      this.render();

      const swapTs = this.getStepTs('round_swap');
      await this.delay(swapTs * 3, signal);
      if (signal?.aborted) return;

      this.sound.play('stay');
      this._swapSides(true);
      s.x2State = 1;
      s.inputLocked = prevLock;

      if (s.delta19.d1 === 0) {
        s.slots.S0N2 = RECT.GR;
        s.slots.S0N1 = RECT.EMP;
      } else if (s.delta60.d1 === 0) {
        s.slots.S0N2 = RECT.EMP;
        s.slots.S0N1 = RECT.GR;
      }

      if (s.aiModeActive) {
        const stack19 = UNDO_STACKS_BY_ONES[s.score19 % 10];
        const stack60 = UNDO_STACKS_BY_ONES[s.score60 % 10];
        const N = s.bonusN;

        if (s.slots.S0N2 === RECT.GR) {
          const aiOwns19 =
            (s.slots.S2R4 === RECT.R4A1 && s.aiColor === 'R') ||
            (s.slots.S2R4 === RECT.R4A2 && s.aiColor === 'B');
          if (s.botMode || s.botNextRound || aiOwns19) {
            this.setAiSlot(3);
            const wantX2 =
              s.aiLv === AI_LV_PROB
                ? decideProbAiX2(s, true)
                : (stack19 < 7 && N < 4) || (stack19 < 4 && N > 3 && N < 6 && stack19 + 3 > stack60);
            if (wantX2) {
              await this.actionC3(signal, true);
            }
            s.enabled.C3 = false;
          }
        } else if (s.slots.S0N1 === RECT.GR) {
          const aiOwns60 =
            (s.slots.S1R4 === RECT.R4A1 && s.aiColor === 'R') ||
            (s.slots.S1R4 === RECT.R4A2 && s.aiColor === 'B');
          if (s.botMode || s.botNextRound || aiOwns60) {
            this.setAiSlot(3);
            const wantX2 =
              s.aiLv === AI_LV_PROB
                ? decideProbAiX2(s, false)
                : (stack60 < 7 && N < 4) || (stack60 < 4 && N > 3 && N < 6 && stack60 + 3 > stack19);
            if (wantX2) {
              await this.actionC3(signal, true);
            }
            s.enabled.C3 = false;
          }
        }
      }

      this.render();
    }
  }

  _advanceProgressionIfEligible() {
    const save = this.saveManager.data;
    const lv = this.state.aiLv;
    let changed = false;
    if (lv === AI_LV_MAP[1] && save.progressStage === 0) {
      save.progressStage = 1;
      changed = true;
    } else if (lv === AI_LV_MAP[2] && save.progressStage === 1) {
      save.progressStage = 2;
      changed = true;
    } else if (lv === AI_LV_MAP[3] && save.progressStage === 2) {
      save.progressStage = 3;
      changed = true;
    } else if (lv === AI_LV_MAP[4] && save.progressStage === 3) {
      save.progressStage = 4;
      changed = true;
      if (!save.creditsShownOnce) {
        this.cfg.pendingCreditsReveal = true;
      }
    }
    if (changed) {
      this.saveManager.save();
    }
  }

  // ==================== USER DISPATCH & AI LOOP ====================

  async handleButton(buttonId) {
    const s = this.state;
    if (s.inputLocked || this.aiLoopRunning) return;
    if (!s.enabled[buttonId]) return;

    this.sound.unlock();
    const signal = this._ensureSignal();

    switch (buttonId) {
      case 'C0': this.actionC0(); break;
      case 'C1': this.actionC1(); break;
      case 'C2': this.actionC2(); break;
      case 'C3': await this.actionC3(signal, false); break;
      case 'C4': await this.actionC4(signal, false); break;
      case 'C5': this.actionC5(false); break;
      case 'C6': this.actionC6(false); break;
      case 'C7': this.actionC7(false); break;
      case 'C8': await this.actionC8(false, signal); break;
      case 'C9': this.actionC9(); break;
      case 'C10': this.actionC10(); break;
      case 'C11': this.actionC11(); break;
      default: return;
    }

    await this.postActionUpdate(signal);
    this.render();
    this._kickAiLoopIfNeeded();
  }

  async handleKey1() {
    const s = this.state;
    if (s.inputLocked || this.aiLoopRunning) return;
    this.sound.unlock();
    const signal = this._ensureSignal();

    if (s.enabled.C5) {
      this.actionC5(false);
    } else if (!s.aiSetup) {
      await this.actionAnyActiveDice(false, signal);
    } else {
      return;
    }

    await this.postActionUpdate(signal);
    this.render();
    this._kickAiLoopIfNeeded();
  }

  async handleUndoKey() {
    const s = this.state;
    if (s.inputLocked || this.aiLoopRunning) return;
    if (!s.enabled.C10 && !s.enabled.C11) return;
    this.sound.unlock();
    const signal = this._ensureSignal();

    this.actionUndoActive();
    await this.postActionUpdate(signal);
    this.render();
  }

  setSoundVolume(volume, { persist = true } = {}) {
    if (!this.cfg || this.isMaxSpeedMode()) return;
    const clamped = Math.max(0, Math.min(100, Math.round(Number(volume) || 0)));
    this.cfg.soundVolume = clamped;
    if (clamped <= 0) {
      this.cfg.soundMuted = true;
    } else {
      this.cfg.soundMuted = false;
      this.cfg.lastNonZeroVolume = clamped;
    }
    this.saveManager.data.soundVolume = clamped;
    this.saveManager.data.soundMuted = this.cfg.soundMuted;
    if (persist) {
      this.saveManager.save();
    }
    this.syncSoundState();
    this.hooks.onStatusChange?.();
  }

  async toggleSound() {
    const s = this.state;
    if (!this.cfg) return;

    // Max-speed mode locks audio muted without altering saved user sound preference
    if (this.isMaxSpeedMode()) {
      this.syncSoundState();
      this.hooks.onStatusChange?.();
      if (s && !s.inPlay && !s.inputLocked) {
        s.dice.d20.diff2 = 13;
        this.render();
        await this.delay(400, null);
        s.dice.d20.diff2 = 10;
        this.render();
      }
      return;
    }

    const currentlyMuted = this.cfg.soundMuted || this.cfg.soundVolume <= 0;
    if (currentlyMuted) {
      this.cfg.soundMuted = false;
      if (this.cfg.soundVolume <= 0) {
        this.cfg.soundVolume = this.cfg.lastNonZeroVolume > 0 ? this.cfg.lastNonZeroVolume : 100;
      }
    } else {
      if (this.cfg.soundVolume > 0) {
        this.cfg.lastNonZeroVolume = this.cfg.soundVolume;
      }
      this.cfg.soundMuted = true;
    }

    this.saveManager.data.soundMuted = this.cfg.soundMuted;
    this.saveManager.data.soundVolume = this.cfg.soundVolume;
    this.saveManager.save();
    this.syncSoundState();
    this.hooks.onStatusChange?.();

    if (s && !s.inPlay && !s.inputLocked) {
      s.dice.d20.diff2 = this.cfg.soundMuted ? 13 : 11;
      this.render();
      await this.delay(400, null);
      s.dice.d20.diff2 = 10;
      this.render();
    }
  }

  async toggleSpeedMode() {
    const s = this.state;
    const save = this.saveManager.data;
    if (!this.cfg || save.progressStage < 5) return;

    const nextMode = this.cfg.speedMode === 'max' ? 'auto' : 'max';
    this.cfg.speedMode = nextMode;
    save.speedMode = nextMode;
    this.saveManager.save();

    this.getStepTs('ui', { update: false });
    this.syncSoundState();
    this.renderer?.setEffectsSuppressed?.(this.isMaxSpeedMode());
    this._notifyTensionIfChanged();
    this.hooks.onStatusChange?.();

    if (s && !s.inPlay && !s.inputLocked) {
      s.dice.d20.diff1 = nextMode === 'max' ? 1 : 2;
      s.dice.d20.diff2 = nextMode === 'max' ? 13 : (this.cfg.soundMuted || this.cfg.soundVolume <= 0 ? 13 : 11);
      this.render();
      await this.delay(400, null);
      s.dice.d20.diff1 = 10;
      s.dice.d20.diff2 = 10;
      this.render();
    }
  }

  async cycleAiSpeed() {
    return this.toggleSpeedMode();
  }

  async toggleBettingMode() {
    const s = this.state;
    const save = this.saveManager.data;
    const onMain = s.slots.S3R3 === RECT.R3D1 || s.slots.S3R3 === RECT.R3D2;
    if (s.inputLocked || this.aiLoopRunning || save.progressStage < 5 || !onMain) return;

    this.cfg.bettingMode = !this.cfg.bettingMode;
    if (this.cfg.bettingMode && s.isPvP) {
      s.isPvP = false;
      this.cfg.isPvP = false;
      s.slots.S3R3 = RECT.R3D2;
      s.slots.S1R3 = RECT.R3D5;
      s.enabled.C1 = false;
    }
    s.dice.d20.diff2 = this.cfg.bettingMode ? 0 : 12;
    this.hooks.onStatusChange?.();
    this.render();
    await this.delay(400, null);
    s.dice.d20.diff2 = 10;
    this.render();
  }

  forceReturnToMain() {
    this.abortAsync();
    this.betting.resetMatch();
    this.speedController.resetMatch();
    this.cfg.twinsWinScreen = false;
    this.state = createMatchState(this.cfg);
    this._lastKillShotKey = '';
    this.getStepTs('ui', { update: false });
    this.syncSoundState();
    this.renderer?.setEffectsSuppressed?.(this.isMaxSpeedMode());
    this.renderer?.clearEffects?.();
    this._notifyTensionIfChanged();
    this.render();
    this.hooks.onStatusChange?.();
  }

  _ensureSignal() {
    if (!this.abortController || this.abortController.signal.aborted) {
      this.abortController = new AbortController();
    }
    return this.abortController.signal;
  }

  _kickAiLoopIfNeeded() {
    if (this.aiLoopRunning) return;
    if (!this.state.aiTurnPending && !this._needsBettingCheckpoint()) return;
    this._runAiAndBettingLoop();
  }

  _needsBettingCheckpoint() {
    const s = this.state;
    if (!this.cfg.bettingMode || s.infiniteMode || !s.bettingActive) return false;
    const roundOver = s.slots.S3R3 === RECT.R3E3 || s.slots.S3R3 === RECT.R3E4;
    const matchOver = s.gameEnded;
    return roundOver || matchOver;
  }

  async _runAiAndBettingLoop() {
    if (this.aiLoopRunning) return;
    this.aiLoopRunning = true;
    const signal = this._ensureSignal();

    try {
      while (!signal.aborted) {
        const s = this.state;
        if (s.turnCount >= MAX_TURNS) {
          this.forceReturnToMain();
          break;
        }

        if (this._needsBettingCheckpoint()) {
          s.inputLocked = true;
          this.render();

          const { redScore, blueScore } = this.getTeamScores();
          const isDoubleNext = s.slots.S3R7 === RECT.R7A2;

          if (!s.gameEnded) {
            this.betting.recordRound({
              targetC: s.targetC,
              redScore,
              blueScore,
              isDoubleNext,
              winner: null,
            });
            const accepted = await this.hooks.onRequestBet?.({
              isInitial: false,
              targetC: s.targetC,
              roundNum: this.betting.roundNumber + 1,
              roundLogs: [...this.betting.roundLogs],
            });
            s.inputLocked = false;
            if (!accepted || signal.aborted) break;

            await this.actionC4(signal, false);
            await this.postActionUpdate(signal);
            this.render();
            continue;
          } else {
            const winner = s.slots.S2R3 === RECT.R3C1 ? 'RED' : 'BLUE';
            this.betting.recordRound({
              targetC: s.targetC,
              redScore,
              blueScore,
              isDoubleNext,
              winner,
            });
            const settlement = this.betting.settleMatch(winner);
            s.bettingActive = false;

            const playAgain = await this.hooks.onBettingMatchEnd?.(settlement);
            s.inputLocked = false;
            if (signal.aborted) break;

            await this.actionC3(signal, false, { skipAbort: true });
            if (signal.aborted) break;
            await this.actionC4(signal, false);
            this.render();
            if (playAgain && !signal.aborted) {
              await this.actionC4(signal, false);
              if (signal.aborted || !this.state.bettingActive) break;
              await this.postActionUpdate(signal);
              this.render();
              continue;
            }
            break;
          }
        }

        if (s.aiTurnPending && !s.gameEnded) {
          await executeAiTurn(this, signal);
          if (signal.aborted) break;
          continue;
        }

        break;
      }
    } finally {
      this.aiLoopRunning = false;
      if (this.state) {
        this.state.inputLocked = false;
        this.render();
        this.hooks.onStatusChange?.();
      }
    }
  }
}
