import { RECT, GOAL_19, GOAL_60, AI_LV_PROB } from './constants.js';

export function isAllOnesOnMain(state) {
  const { d4, d8, d12, d20, d6, d99 } = state.dice;
  return (
    d99.g1 === 1 &&
    d99.g2 === 1 &&
    d6.glyph === 1 &&
    d20.g0 === 1 &&
    d12.g0 === 1 &&
    d8.glyph === 1 &&
    d4.glyph === 1
  );
}

export function isFiveDiceOnes(state) {
  const { d4, d8, d12, d20, d6 } = state.dice;
  return (
    d6.glyph === 1 &&
    d20.g0 === 1 && d20.g1 === 10 && d20.g2 === 10 &&
    d12.g0 === 1 && d12.g1 === 10 && d12.g2 === 10 &&
    d8.glyph === 1 &&
    d4.glyph === 1
  );
}

export function setAllMainDiceToOne(state) {
  state.dice.d99.g1 = 1;
  state.dice.d99.g2 = 1;
  state.dice.d6.glyph = 1;
  state.dice.d20.g0 = 1;
  state.dice.d20.g1 = 10;
  state.dice.d20.g2 = 10;
  state.dice.d12.g0 = 1;
  state.dice.d12.g1 = 10;
  state.dice.d12.g2 = 10;
  state.dice.d8.glyph = 1;
  state.dice.d4.glyph = 1;
}

export function pushTwinsKeyDigit(state, saveData, digit) {
  const isAiMain =
    saveData.bettingMilestone === 5 &&
    !state.isPvP &&
    state.slots.S3R3 === RECT.R3D2 &&
    state.slots.S1R3 === RECT.R3D5;

  if (!isAiMain) return false;

  state.twinsKeyBuf = (state.twinsKeyBuf * 10 + digit) % 1000000;
  if (saveData.twinsKey !== 0 && state.twinsKeyBuf === saveData.twinsKey) {
    setAllMainDiceToOne(state);
    state.twinsKeyBuf = 0;
    return true;
  }
  return false;
}

export function getTwinsRiggedRoll(state, diceIdx, isAI) {
  if (!state.twinsMode || state.isPvP || state.aiLv !== AI_LV_PROB) return null;
  if (state.twinsBlueIdx !== diceIdx) return null;

  if (!isAI) {
    if (diceIdx === 0) {
      state.dice.d8.glyph = 10;
      state.twinsBlueIdx = 1;
    } else if (diceIdx === 1) {
      state.dice.d12.g0 = 10;
      state.dice.d12.g1 = 10;
      state.dice.d12.g2 = 10;
      state.twinsBlueIdx = 2;
    } else if (diceIdx === 2) {
      state.dice.d20.g0 = 10;
      state.dice.d20.g1 = 10;
      state.dice.d20.g2 = 10;
      state.twinsBlueIdx = 3;
    } else if (diceIdx === 3) {
      state.dice.d4.glyph = 10;
      state.twinsBlueIdx = 0;
    }
    return null;
  }

  if (diceIdx === 3 && state.bcTriggered) {
    state.dice.d4.glyph = 10;
    state.twinsBlueIdx = 0;
    return null;
  }

  const Q = state.Q;
  const target = state.aiOn19Side ? GOAL_19 : GOAL_60;
  const dist = Math.abs(target - Q);

  if (diceIdx === 0) return dist >= 1 && dist <= 4 ? dist : 1;
  if (diceIdx === 1) return dist >= 1 && dist <= 8 ? dist : 1;
  if (diceIdx === 2) return dist >= 1 && dist <= 9 ? dist : 1;
  if (diceIdx === 3) return dist >= 1 && dist <= 9 ? dist : 9;
  return null;
}
