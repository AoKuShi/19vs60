import {
  RECT,
  MIN_Q,
  MAX_Q,
  GOAL_19,
  GOAL_60,
  BONUS_Q,
  UNDO_STACKS_BY_ONES,
} from './constants.js';
import { getProbTables, evaluateMatchWinContext } from '../ai/probAi.js';

export const AUTO_MIN_TS = 56;
export const AUTO_MAX_TS = 232;

const ATTACK_ALPHA = 0.82;  // Fast slowdown when tension spikes
const RELEASE_ALPHA = 0.28; // Gradual speedup after tension subsides

function clamp01(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return x;
}

function clampQ(q) {
  if (q < MIN_Q) return MIN_Q;
  if (q > MAX_Q) return MAX_Q;
  return q;
}

export class SpeedController {
  constructor() {
    this.tension = 0.12;
    this.lastRawTension = 0.12;
    this.currentTs = 80;
    this.tensionLevel = 'calm'; // 'calm' | 'focus' | 'clutch'
    this._prevP19 = 0.5;
    this._prevW19 = 0.5;
    this._hasPrevP19 = false;
    this._lastSnapshot = this._makeDefaultSnapshot();
  }

  _makeDefaultSnapshot() {
    return {
      tension: this.tension,
      rawTension: this.lastRawTension,
      ts: this.currentTs,
      level: this.tensionLevel,
      p19: 0.5,
      deltaP: 0,
      signedDeltaP: 0,
      w19: 0.5,
      deltaW: 0,
      signedDeltaW: 0,
      leverage: 0,
      closeness: 1,
      isInf: false,
      isMatchPoint: false,
      isDoubleMP: false,
      isNearMP: false,
      isInstantPlus3MP: false,
      mult: 1,
      killShotOnDie: false,
      matchKillShotOnDie: false,
    };
  }

  resetMatch() {
    this.tension = 0.12;
    this.lastRawTension = 0.12;
    this.currentTs = this._tensionToTs(this.tension);
    this.tensionLevel = 'calm';
    this._prevP19 = 0.5;
    this._prevW19 = 0.5;
    this._hasPrevP19 = false;
    this._lastSnapshot = this._makeDefaultSnapshot();
  }

  resetRound(state) {
    const stake = state ? this._computeStake(state, 0.5) : { isDoubleMP: false, isMatchPoint: false, isNearMP: false, leverage: 0 };
    const nextT = stake.isDoubleMP
      ? 0.40
      : stake.isMatchPoint
        ? 0.18 + 0.20 * stake.leverage
        : stake.isNearMP
          ? 0.20
          : 0.12;
    this.tension = Math.min(this.tension, nextT);
    this.lastRawTension = this.tension;
    this.currentTs = this._tensionToTs(this.tension);
    this.tensionLevel = this._toLevel(this.tension);
    this._hasPrevP19 = false;
    this._lastSnapshot = {
      ...this._makeDefaultSnapshot(),
      tension: this.tension,
      rawTension: this.lastRawTension,
      ts: this.currentTs,
      level: this.tensionLevel,
      leverage: stake.leverage || 0,
      isMatchPoint: Boolean(stake.isMatchPoint),
      isDoubleMP: Boolean(stake.isDoubleMP),
      isNearMP: Boolean(stake.isNearMP),
    };
  }

  _tensionToTs(t) {
    const clamped = clamp01(t);
    return Math.round(AUTO_MIN_TS + (AUTO_MAX_TS - AUTO_MIN_TS) * Math.pow(clamped, 1.08));
  }

  _toLevel(t) {
    if (t >= 0.72) return 'clutch';
    if (t >= 0.45) return 'focus';
    return 'calm';
  }

  _readP19(tbl, turnIdx, q, u19, u60) {
    if (q === GOAL_19) return 1.0;
    if (q === GOAL_60) return 0.0;
    const cq = clampQ(q);
    return tbl.pMP[(turnIdx * 70 + cq) * 100 + u19 * 10 + u60];
  }

  /**
   * Compute ExactMatch-V2 finite-score match stake using true match leverage (A - B),
   * match closeness 4*W*(1-W), Near-MP deep endgame zone, and Asymmetric vs Double MP.
   */
  _computeStake(state, curP19 = 0.5) {
    const ctx = evaluateMatchWinContext(state);
    const curW19 = ctx.isInf
      ? curP19
      : clamp01(ctx.wIf60Wins + curP19 * ctx.leverage);
    const closeness = clamp01(4 * curW19 * (1 - curW19));

    if (ctx.isInf) {
      return {
        ...ctx,
        curW19,
        closeness,
        stake: 1.0,
      };
    }

    const leverageCurve = Math.pow(ctx.leverage, 0.72);
    const nearBoost = ctx.isNearMP
      ? (ctx.mult === 2 ? 0.34 : 0.26) * (0.45 + 0.55 * closeness)
      : 0;
    const multBoost = ctx.mult === 2 ? 0.14 : 0;

    let stake;
    if (ctx.isDoubleMP) {
      stake = 1.0;
    } else if (ctx.isMatchPoint) {
      // Distinguish tight asymmetric MP (high leverage/closeness) from one-sided blowouts
      const drama = Math.max(leverageCurve, closeness * 0.85);
      stake = clamp01(0.45 + 0.55 * drama);
    } else {
      stake = clamp01(0.10 + 0.78 * leverageCurve + nearBoost + multBoost);
    }

    return {
      ...ctx,
      curW19,
      closeness,
      stake,
    };
  }

  _resolveActiveDie(state) {
    if (state.enabled?.C8 || state.lastDiceType === 20 || state.bcTriggered) return 20;
    if (state.enabled?.C7 || state.lastDiceType === 12) return 12;
    if (state.enabled?.C6 || state.lastDiceType === 8) return 8;
    return 4;
  }

  _computeBestOutcomeP19(tbl, turnIs19, q, step, u19, u60, baseP19) {
    const oppIdx = turnIs19 ? 1 : 0;
    const qm = q - step;
    const qp = q + step;

    const evalTarget = (targetQ) => {
      if (targetQ < MIN_Q || targetQ > MAX_Q) {
        // BC forces d20 + bonus; high-variance pivot toward 50/50
        return baseP19 * 0.65 + 0.5 * 0.35;
      }
      let nU19 = u19;
      let nU60 = u60;
      if (targetQ === BONUS_Q) {
        if (turnIs19) nU19 = (u19 + 1) % 10;
        else nU60 = (u60 + 1) % 10;
      }
      return this._readP19(tbl, oppIdx, targetQ, nU19, nU60);
    };

    const pm = evalTarget(qm);
    const pp = evalTarget(qp);
    return turnIs19 ? (pm >= pp ? pm : pp) : (pm <= pp ? pm : pp);
  }

  /**
   * Evaluate live game tension using ExactMatch-V2 match win probability (WDist + P_MP)
   * and update the smoothed step delay for AUTO speed mode.
   */
  evaluate(state, eventKind = 'step') {
    if (!state || !state.inPlay || state.gameEnded) {
      // Non-gameplay screens use a crisp default pacing
      if (eventKind === 'round_win' || eventKind === 'round_swap' || eventKind === 'match_win') {
        const target = eventKind === 'match_win' ? 0.95 : eventKind === 'round_win' ? 0.85 : 0.65;
        this.tension = this.tension + ATTACK_ALPHA * (target - this.tension);
        this.lastRawTension = target;
        this.currentTs = this._tensionToTs(this.tension);
        this.tensionLevel = this._toLevel(this.tension);
        this._lastSnapshot = {
          ...this._lastSnapshot,
          tension: this.tension,
          rawTension: target,
          ts: this.currentTs,
          level: this.tensionLevel,
        };
        return this.currentTs;
      }
      return 120;
    }

    const tbl = getProbTables();
    const turnIs19 = state.slots?.S0N2 === RECT.GR;
    const isPostMove =
      eventKind === 'operate' ||
      eventKind === 'turn_end' ||
      eventKind === 'bonus_q40' ||
      eventKind === 'round_win' ||
      eventKind === 'round_swap' ||
      eventKind === 'match_win';
    // Right after operate, Q has already moved and the turn is handing over to opponent
    const evalTurnIs19 = eventKind === 'operate' ? !turnIs19 : turnIs19;
    const turnIdx = evalTurnIs19 ? 0 : 1;
    const q = clampQ(state.Q ?? 42);
    const u19 = UNDO_STACKS_BY_ONES[(state.score19 || 0) % 10];
    const u60 = UNDO_STACKS_BY_ONES[(state.score60 || 0) % 10];
    const myGoal = evalTurnIs19 ? GOAL_19 : GOAL_60;

    const baseP19 = this._readP19(tbl, turnIdx, q, u19, u60);

    // Instantaneous post-roll win probability only when a die value (Qn0) is pending operation.
    // On 1st roll (diceSecondRoll=true), player still holds the option to reroll/promote, so a
    // mediocre roll cannot tank win probability below the reroll option (preventing false |ΔW| spikes).
    const hasPendingRoll = !isPostMove && state.canOperate && state.Qn0 > 0;
    let curP19 = baseP19;
    if (hasPendingRoll) {
      const opP19 = this._computeBestOutcomeP19(tbl, evalTurnIs19, q, state.Qn0, u19, u60, baseP19);
      if (state.diceSecondRoll) {
        const optionFloor = baseP19 * 0.90 + opP19 * 0.10;
        curP19 = evalTurnIs19
          ? (opP19 >= optionFloor ? opP19 : optionFloor)
          : (opP19 <= optionFloor ? opP19 : optionFloor);
      } else {
        curP19 = opP19;
      }
    }

    // True ExactMatch-V2 match stake, leverage (A - B), and match win probability W19
    const stakeInfo = this._computeStake(state, curP19);
    const {
      isInf,
      is19MP,
      is60MP,
      isMatchPoint,
      isDoubleMP,
      isNearMP,
      isInstantPlus3MP,
      mult,
      leverage,
      closeness,
      curW19,
      stake,
    } = stakeInfo;

    // 1) Reactive win-probability swing: both round |ΔP| and true match |ΔW|
    const signedDeltaP = this._hasPrevP19 ? curP19 - this._prevP19 : 0;
    const deltaP = Math.abs(signedDeltaP);
    const signedDeltaW = this._hasPrevP19 ? curW19 - this._prevW19 : 0;
    const deltaW = Math.abs(signedDeltaW);
    this._prevP19 = curP19;
    this._prevW19 = curW19;
    this._hasPrevP19 = true;

    const vPostP = clamp01(deltaP / 0.28);
    const vPostW = clamp01(deltaW / 0.10);
    const vPost = Math.max(vPostW, vPostP * (0.42 + 0.58 * leverage));

    // 2) Anticipatory volatility over active die outcomes (O(d), d <= 20)
    const activeDie = isPostMove ? 4 : this._resolveActiveDie(state);
    let minP = 1.0;
    let maxP = 0.0;
    let sumP = 0.0;
    let sumP2 = 0.0;
    let killCount = 0;
    let bcCount = 0;
    let bonusQ40Count = 0;

    for (let r = 1; r <= activeDie; r++) {
      const qm = q - r;
      const qp = q + r;
      if (qm === myGoal || qp === myGoal) killCount++;
      if (qm < MIN_Q || qp > MAX_Q) bcCount++;
      if (qm === BONUS_Q || qp === BONUS_Q) bonusQ40Count++;
      const p = this._computeBestOutcomeP19(tbl, evalTurnIs19, q, r, u19, u60, baseP19);
      if (p < minP) minP = p;
      if (p > maxP) maxP = p;
      sumP += p;
      sumP2 += p * p;
    }

    const meanP = sumP / activeDie;
    const variance = Math.max(0, sumP2 / activeDie - meanP * meanP);
    const stdP = Math.sqrt(variance);
    const spreadNormP = clamp01((maxP - minP) / 0.55);
    const stdNormP = clamp01(stdP / 0.22);
    const spreadNormW = clamp01(((maxP - minP) * leverage) / 0.24);
    const stdNormW = clamp01((stdP * leverage) / 0.10);

    const spreadNorm = Math.max(spreadNormW, spreadNormP * (0.65 + 0.35 * leverage));
    const stdNorm = Math.max(stdNormW, stdNormP * (0.65 + 0.35 * leverage));

    const killBoost = killCount > 0
      ? Math.min(0.64, 0.36 + (killCount / activeDie) * 0.45)
      : 0;
    const bcThreatBoost = bcCount > 0 && (q <= 18 || q >= 61) ? 0.12 : 0;
    const plus3ThreatBoost =
      isInstantPlus3MP && (bonusQ40Count > 0 || bcCount > 0 || activeDie >= 12)
        ? 0.26
        : 0;
    const dieEscalation =
      activeDie === 20 ? 0.42 :
      activeDie === 12 ? 0.22 :
      activeDie === 8 ? 0.10 : 0.0;

    const vPre = clamp01(
      0.45 * spreadNorm +
      0.35 * stdNorm +
      killBoost +
      bcThreatBoost +
      plus3ThreatBoost +
      dieEscalation
    );

    // 3) Event boosts
    let eventBoost = 0;
    if (eventKind === 'd20_20') eventBoost += 0.58;
    else if (eventKind === 'match_win') eventBoost += 0.65;
    else if (eventKind === 'round_win') eventBoost += 0.50;
    else if (eventKind === 'round_swap') eventBoost += 0.32;
    else if (eventKind === 'bc' || state.bcTriggered) eventBoost += 0.42;
    else if (eventKind === 'undo') eventBoost += 0.28;
    else if (eventKind === 'bonus_q40' || eventKind === 'bonus_d12_10' || eventKind === 'bonus_d20_10' || q === BONUS_Q) {
      eventBoost += isInstantPlus3MP ? 0.45 : 0.24;
    } else if (eventKind === 'x2_toggle') {
      eventBoost += 0.22;
    }

    if (
      (state.lastDiceType === 12 && state.dice?.d12?.val === 10) ||
      (state.lastDiceType === 20 && (state.dice?.d20?.val === 10 || state.dice?.d20?.val === 20))
    ) {
      eventBoost += isInstantPlus3MP ? 0.36 : 0.24;
    }

    // Immediate kill-shot currently on the die!
    const killShotOnDie = Boolean(
      hasPendingRoll && (q - state.Qn0 === myGoal || q + state.Qn0 === myGoal)
    );
    const activeSideMP = evalTurnIs19 ? is19MP : is60MP;
    const matchKillShotOnDie = killShotOnDie && activeSideMP;
    if (killShotOnDie) {
      eventBoost += matchKillShotOnDie ? 0.54 : 0.42;
    }

    // 4) ExactMatch-V2 Stake, Near-MP & Asymmetric/Double Match-Point weighting
    const probUnion = 1 - (1 - vPre) * (1 - vPost);
    const actionTension = clamp01(probUnion + eventBoost * (1 - probUnion * 0.45));

    const mpDrama = Math.max(leverage, closeness * 0.85);
    const floorT = isDoubleMP
      ? 0.40
      : isMatchPoint
        ? 0.16 + 0.22 * mpDrama
        : isNearMP
          ? (mult === 2 ? 0.34 : 0.26) * (0.5 + 0.5 * closeness)
          : isInf
            ? 0.25
            : 0.0;
    const mpBonus = isDoubleMP
      ? 0.20
      : isMatchPoint
        ? 0.07 + 0.13 * mpDrama
        : isNearMP
          ? (mult === 2 ? 0.16 : 0.11) * (0.45 + 0.55 * closeness)
          : 0.0;

    const stakeScale = 0.50 + 0.50 * stake;
    const rawTension = clamp01(Math.max(floorT, actionTension * stakeScale + mpBonus));

    // 5) Asymmetric Fast-Attack / Slow-Release smoothing
    const alpha = rawTension > this.tension ? ATTACK_ALPHA : RELEASE_ALPHA;
    this.tension = this.tension + alpha * (rawTension - this.tension);
    this.lastRawTension = rawTension;
    this.currentTs = this._tensionToTs(this.tension);
    this.tensionLevel = this._toLevel(this.tension);

    this._lastSnapshot = {
      tension: this.tension,
      rawTension,
      ts: this.currentTs,
      level: this.tensionLevel,
      p19: curP19,
      deltaP,
      signedDeltaP,
      w19: curW19,
      deltaW,
      signedDeltaW,
      leverage,
      closeness,
      isInf,
      isMatchPoint,
      isDoubleMP,
      isNearMP,
      isInstantPlus3MP,
      mult,
      killShotOnDie,
      matchKillShotOnDie,
    };

    return this.currentTs;
  }

  /**
   * Resolve effective base step delay (ms) for current mode.
   */
  getEffectiveTs(cfg, saveData, state, eventKind = 'step', { update = true } = {}) {
    const unlockedSpeed = (saveData?.progressStage ?? 0) >= 5;
    if (unlockedSpeed && cfg?.speedMode === 'max') {
      return Math.max(0, 40 - (saveData?.aiSpeedBonus || 0));
    }
    if (update) {
      return this.evaluate(state, eventKind);
    }
    return this.currentTs;
  }

  getTensionLevel() {
    return this.tensionLevel;
  }

  getTension() {
    return this.tension;
  }

  getSnapshot() {
    return this._lastSnapshot;
  }
}
