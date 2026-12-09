import { RECT, MIN_Q, MAX_Q, GOAL_19, GOAL_60, getAiSprite } from '../core/constants.js';
import { evaluateAiBreak } from './aiBreak.js';

export async function runAiRerollLoop(engine, signal) {
  const state = engine.state;

  if (state.aiLv !== 1 && state.aiLv !== 2) {
    return { breakTriggered: false, pickOpposite: false };
  }

  const is19 = state.aiOn19Side;
  const dir = is19 ? -1 : 1;
  const myGoal = is19 ? GOAL_19 : GOAL_60;
  const oppGoal = is19 ? GOAL_60 : GOAL_19;

  let stageLock = 0;
  let safetyLock = 0;

  for (let guard = 0; guard < 12; guard++) {
    if (signal?.aborted) return { breakTriggered: false, pickOpposite: false };

    const myScore = is19 ? state.score19 : state.score60;
    const oppScore = is19 ? state.score60 : state.score19;
    const myTens = Math.floor(myScore / 10);
    const myOnes = myScore % 10;
    const oppTens = Math.floor(oppScore / 10);

    if (myOnes === 0) {
      return { breakTriggered: false, pickOpposite: false };
    }

    const mult = state.slots.S3R7 === RECT.R7A2 ? 2 : 1;
    const nearFinishBoth =
      state.bonusN * mult + myTens >= state.targetC * 10 - 1 ||
      state.bonusN * mult + oppTens >= state.targetC * 10 - 1 ||
      state.infiniteMode;
    const oppNearFinish =
      oppTens + state.bonusN * mult >= state.targetC * 10 - 1 ||
      state.infiniteMode;

    const aiSprite = getAiSprite(state.aiColor, state.aiRank);
    const onD4 = state.slots.S5R6 === aiSprite;
    const onD8 = state.slots.S6R6 === aiSprite;
    const onD12 = state.slots.S7R6 === aiSprite;

    const Q = state.Q;
    const d4 = state.dice.d4;
    const d8 = state.dice.d8;
    const d12 = state.dice.d12;

    const doRerollStep = async () => {
      if (!state.enabled.C10 && !state.enabled.C11) return null;
      await engine.aiPerformUndoAndReroll(signal);
      const brk = evaluateAiBreak(state);
      if (brk.triggered) {
        return { stop: true, breakTriggered: true, pickOpposite: brk.pickOpposite };
      }
      return { stop: false };
    };

    let shouldReroll = false;

    if (onD4 || stageLock === 1 || safetyLock === 1) {
      const backOut4 = (Q - dir * d4.o1) < MIN_Q || (Q - dir * d4.o1) > MAX_Q;
      if (backOut4 && myOnes === 7 && state.diceSecondRoll && d4.o1 === 4) {
        stageLock = 1;
        shouldReroll = true;
      } else if (Math.abs(Q - myGoal) <= 4) {
        if (state.diceSecondRoll) {
          if (Q - d4.o1 === myGoal || Q + d4.o1 === myGoal) {
            return { breakTriggered: false, pickOpposite: false };
          }
          if (nearFinishBoth) {
            let canHitWithSecond = false;
            for (let sub = 1; sub < d4.o1; sub++) {
              const diff = d4.o1 - sub;
              if (Q - diff === myGoal || Q + diff === myGoal) {
                canHitWithSecond = true;
                break;
              }
            }
            if (canHitWithSecond) {
              stageLock = 1;
              return { breakTriggered: false, pickOpposite: false };
            }
            shouldReroll = true;
          } else {
            return { breakTriggered: false, pickOpposite: false };
          }
        } else if (!state.diceSecondRoll && stageLock === 1) {
          if (d4.o2 >= d4.o1) {
            shouldReroll = true;
          } else {
            const diff = d4.o1 - d4.o2;
            if (Q - diff === myGoal || Q + diff === myGoal) {
              return { breakTriggered: false, pickOpposite: false };
            }
            shouldReroll = true;
          }
        } else {
          return { breakTriggered: false, pickOpposite: false };
        }
      } else if (Math.abs(Q - oppGoal) <= 4) {
        if (
          oppNearFinish &&
          !state.diceSecondRoll &&
          d4.o2 < d4.o1 &&
          Math.abs(Q - (d4.o1 - d4.o2) - oppGoal) <= 4 &&
          Math.abs(Q + (d4.o1 - d4.o2) - oppGoal) <= 4
        ) {
          safetyLock = 1;
          shouldReroll = true;
        } else {
          return { breakTriggered: false, pickOpposite: false };
        }
      } else {
        if (d4.o2 < d4.o1 && !state.diceSecondRoll) {
          if ((myOnes === 1 || myOnes === 4 || myOnes === 7) && d4.o1 <= 3) {
            stageLock = 1;
            shouldReroll = true;
          } else if ((myOnes === 5 || myOnes === 8) && d4.o1 <= 2) {
            stageLock = 1;
            shouldReroll = true;
          } else {
            return { breakTriggered: false, pickOpposite: false };
          }
        } else if ((myOnes === 4 || myOnes === 7) && state.diceSecondRoll && d4.o1 === 4) {
          stageLock = 1;
          shouldReroll = true;
        } else {
          return { breakTriggered: false, pickOpposite: false };
        }
      }
    } else if (onD8 || stageLock === 2 || safetyLock === 2) {
      const backOut8 = (Q - dir * d8.o1) < MIN_Q || (Q - dir * d8.o1) > MAX_Q;
      if (backOut8 && myOnes === 7 && state.diceSecondRoll && d8.o1 >= 6 && d8.o1 <= 8) {
        stageLock = 2;
        shouldReroll = true;
      } else if ((myGoal - Q) * dir > 3 && !state.diceSecondRoll && d8.o1 > d8.o2) {
        const diff = d8.o1 - d8.o2;
        const stepAwayQ = Q - dir * diff;
        if ((stepAwayQ < MIN_Q || stepAwayQ > MAX_Q) && myOnes !== 7) {
          return { breakTriggered: false, pickOpposite: false };
        }
        if (
          oppNearFinish &&
          Math.abs(Q - oppGoal) <= 4 &&
          Math.abs(Q - diff - oppGoal) <= 4 &&
          Math.abs(Q + diff - oppGoal) <= 4
        ) {
          safetyLock = 2;
          shouldReroll = true;
        } else {
          const threshold =
            myOnes === 1 || myOnes === 4 || myOnes === 7 ? 5 :
            myOnes === 2 || myOnes === 5 || myOnes === 8 ? 4 : 3;
          if (d8.o1 <= threshold) {
            stageLock = 2;
            shouldReroll = true;
          } else {
            return { breakTriggered: false, pickOpposite: false };
          }
        }
      } else {
        return { breakTriggered: false, pickOpposite: false };
      }
    } else if (onD12 || stageLock === 3 || safetyLock === 3) {
      const backOut12 = (Q - dir * d12.o1) < MIN_Q || (Q - dir * d12.o1) > MAX_Q;
      if (backOut12 && myOnes === 7 && state.diceSecondRoll && d12.o1 >= 8 && d12.o1 <= 12) {
        stageLock = 3;
        shouldReroll = true;
      } else if ((myGoal - Q) * dir > 5 && !state.diceSecondRoll && d12.o1 > d12.o2) {
        const diff = d12.o1 - d12.o2;
        const stepAwayQ = Q - dir * diff;
        if ((stepAwayQ < MIN_Q || stepAwayQ > MAX_Q) && myOnes !== 7) {
          return { breakTriggered: false, pickOpposite: false };
        }
        if (
          oppNearFinish &&
          Math.abs(Q - oppGoal) <= 4 &&
          Math.abs(Q - diff - oppGoal) <= 4 &&
          Math.abs(Q + diff - oppGoal) <= 4
        ) {
          safetyLock = 3;
          shouldReroll = true;
        } else {
          const threshold =
            myOnes === 1 || myOnes === 4 || myOnes === 7 ? 7 :
            myOnes === 2 || myOnes === 5 || myOnes === 8 ? 6 : 5;
          if (d12.o1 <= threshold) {
            stageLock = 3;
            shouldReroll = true;
          } else {
            return { breakTriggered: false, pickOpposite: false };
          }
        }
      } else {
        return { breakTriggered: false, pickOpposite: false };
      }
    } else {
      return { breakTriggered: false, pickOpposite: false };
    }

    if (!shouldReroll) {
      return { breakTriggered: false, pickOpposite: false };
    }

    const res = await doRerollStep();
    if (!res) return { breakTriggered: false, pickOpposite: false };
    if (res.stop) {
      return { breakTriggered: res.breakTriggered, pickOpposite: res.pickOpposite };
    }
    if (engine.isMatchScoreReached()) {
      return { breakTriggered: true, pickOpposite: false };
    }
  }

  return { breakTriggered: false, pickOpposite: false };
}
