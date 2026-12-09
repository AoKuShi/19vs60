import { MIN_Q, MAX_Q, GOAL_19, GOAL_60, BONUS_Q, getAiSprite } from '../core/constants.js';

export function evaluateAiBreak(state) {
  const Qn0 = state.Qn0;
  if (Qn0 === 0) return { triggered: false, pickOpposite: false };

  const is19 = state.aiOn19Side;
  const dir = is19 ? -1 : 1;
  const myGoal = is19 ? GOAL_19 : GOAL_60;
  const oppGoal = is19 ? GOAL_60 : GOAL_19;

  const myScore = is19 ? state.score19 : state.score60;
  const myTens = Math.floor(myScore / 10);
  const myOnes = myScore % 10;

  const Q = state.Q;
  const forwardQ = Q + dir * Qn0;
  const backwardQ = Q - dir * Qn0;

  const forwardOut = forwardQ < MIN_Q || forwardQ > MAX_Q;
  const backwardOut = backwardQ < MIN_Q || backwardQ > MAX_Q;
  const aiSprite = getAiSprite(state.aiColor, state.aiRank);
  const onD4 = state.slots.S5R6 === aiSprite;

  const distBefore40 = (BONUS_Q - Q) * dir;
  if (distBefore40 >= 1 && distBefore40 <= 4 && forwardQ === BONUS_Q && onD4 && myOnes !== 7 && Qn0 !== 1) {
    return { triggered: true, pickOpposite: false };
  }

  if (myTens >= state.targetC * 10 - 1 && myOnes > 3 && !state.infiniteMode) {
    if ((forwardQ === BONUS_Q || forwardOut) && backwardQ !== myGoal) {
      return { triggered: true, pickOpposite: false };
    }
    if ((backwardQ === BONUS_Q || backwardOut) && forwardQ !== myGoal) {
      return { triggered: true, pickOpposite: true };
    }
  }

  if (myOnes === 7 && state.lastDiceType === 20) {
    if (forwardQ === BONUS_Q) return { triggered: true, pickOpposite: true };
    if (forwardOut) return { triggered: true, pickOpposite: true };
    if (backwardOut && Math.abs(forwardQ - oppGoal) > 4) {
      return { triggered: true, pickOpposite: false };
    }
  }

  const distPast40 = (Q - BONUS_Q) * dir;
  if (
    distPast40 >= 1 &&
    distPast40 <= 2 &&
    backwardQ === BONUS_Q &&
    myOnes !== 4 &&
    myOnes !== 7 &&
    (!state.diceSecondRoll || state.lastDiceType === 20)
  ) {
    if (state.lastDiceType === 8 && !state.diceSecondRoll && state.dice.d8.o1 <= 3) {
      return { triggered: false, pickOpposite: false };
    }
    if (state.lastDiceType === 12 && !state.diceSecondRoll && state.dice.d12.o1 <= 5) {
      return { triggered: false, pickOpposite: false };
    }
    return { triggered: true, pickOpposite: true };
  }

  return { triggered: false, pickOpposite: false };
}
