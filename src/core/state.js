import { RECT, INITIAL_Q, INITIAL_SCORE } from './constants.js';

export function splitScoreDigits(total) {
  const clamped = Math.max(0, Math.min(9999, Math.floor(total)));
  const d1 = clamped % 10;
  const d10 = clamped >= 10 ? Math.floor((clamped % 100) / 10) : 10;
  const d100 = clamped >= 100 ? Math.floor((clamped % 1000) / 100) : 10;
  const d1000 = clamped >= 1000 ? Math.floor((clamped % 10000) / 1000) : 10;
  return {
    d1,
    d10,
    d100,
    d1000,
    tens: Math.floor(clamped / 10),
    ones: d1,
  };
}

export function createPersistentConfig(saveData) {
  const soundVolume = typeof saveData?.soundVolume === 'number'
    ? Math.max(0, Math.min(100, Math.round(saveData.soundVolume)))
    : 100;
  const unlockedSpeed = (saveData?.progressStage ?? 0) >= 5;
  const speedMode = unlockedSpeed && saveData?.speedMode === 'max' ? 'max' : 'auto';

  return {
    ts: 120,
    speedMode,
    targetC: 3,
    infiniteMode: false,
    isPvP: false,
    aiLv: 0,
    rotateScreen: false,
    twinsWinScreen: false,
    botModeSaved: false,
    bettingMode: false,
    aiSideMemory: 0,
    pendingCreditsReveal: false,
    soundMuted: Boolean(saveData?.soundMuted),
    soundVolume,
    lastNonZeroVolume: soundVolume > 0 ? soundVolume : 100,
  };
}

export function createMatchState(cfg) {
  const isPvP = cfg.isPvP;
  const rotate = cfg.rotateScreen;

  return {
    slots: {
      S1R1: RECT.EMP,

      S1R2: RECT.R2B1,
      S2R2: RECT.R2B2,
      S3R2: RECT.R2B3,
      S4R2: RECT.R2B4,
      S5R2: RECT.EMP,

      S1R3: isPvP ? (rotate ? RECT.R3E1 : RECT.R3E2) : RECT.R3D5,
      S2R3: RECT.R3A4,
      S3R3: isPvP ? RECT.R3D1 : RECT.R3D2,
      S4R3: RECT.R3A9,

      S1R4: RECT.R4A2,
      S2R4: RECT.R4A1,

      S1R5: RECT.R5A4,
      S2R5: RECT.R5A3,

      S1R6: RECT.EMP,
      S2R6: RECT.EMP,
      S3R6: RECT.EMP,
      S4R6: RECT.EMP,
      S5R6: RECT.EMP,
      S6R6: RECT.EMP,
      S7R6: RECT.EMP,
      S8R6: RECT.EMP,
      S9R6: RECT.EMP,

      S1R7: RECT.EMP,
      S2R7: RECT.EMP,
      S3R7: RECT.EMP,
      S4R7: RECT.EMP,

      B1: RECT.EMP,
      S2N0: RECT.EMP,

      S0N1: RECT.EMP,
      S0N2: RECT.EMP,
    },

    enabled: {
      C0: true,
      C1: isPvP,
      C2: true,
      C3: true,
      C4: true,
      C5: true,
      C6: true,
      C7: true,
      C8: true,
      C9: true,
      C10: false,
      C11: false,
    },

    score60: INITIAL_SCORE,
    score19: INITIAL_SCORE,
    showScores: false,
    delta60: { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 },
    delta19: { d0: 10, d1: 10, d2: 10, d3: 10, undoSpent: 0 },

    targetC: cfg.targetC,
    targetDigit: 10,
    targetColor: 'B',

    dice: {
      d4:  { val: 4,  o1: 0, o2: 0, diff: 10, glyph: 4, color: 'W' },
      d8:  { val: 8,  o1: 0, o2: 0, diff: 10, glyph: 8, color: 'W' },
      d12: { val: 12, o1: 0, o2: 0, diff1: 10, diff2: 10, g0: 10, g1: 2, g2: 1, color: 'W' },
      d20: { val: 20, o1: 0, o2: 0, diff1: 10, diff2: 10, g0: 10, g1: 0, g2: 2, color: 'W' },
      d6:  { glyph: 6 },
      d99: { g1: 9, g2: 9 },
      mainBackup: { d20: null, d12: null, d8: null },
      last4Val: 0,
    },

    bonusN: 1,
    bonusDigits: { n1: 10, n2: 10, n3: 10, n4: 10 },
    infDigits: { o1: 10, o2: 10, o3: 10, o4: 10 },
    bonusDelta: { p0: 10, p1: 10, p2: 10 },

    Q: INITIAL_Q,
    Qn0: 0,
    showQ: false,

    isPvP,
    infiniteMode: cfg.infiniteMode,
    rotateScreen: rotate,
    menuOpen: false,
    creditsOpen: false,
    inSetup: false,
    inPlay: false,
    diceSecondRoll: false,
    canOperate: false,
    bcState: 0,
    bcLocked: false,
    bcTriggered: false,
    nextRoundReady: false,
    swapped: false,
    aiSetup: false,
    aiOn19Side: cfg.aiSideMemory === 1,
    aiModeActive: false,
    aiTurnPending: false,
    aiColor: 'B',
    aiLv: cfg.aiLv,
    aiRank: 1,
    turnCount: 0,
    inputLocked: false,
    infiniteWin: 0,
    botMode: false,
    botNextRound: false,
    hideMainDice: false,
    twinsMode: false,
    twinsBlueIdx: 0,
    twinsKeyBuf: 0,
    x2State: 0,
    bettingRound: 0,
    bettingAwaitFirst: false,
    bettingActive: false,
    lastDiceType: 0,
    gameEnded: false,
    justUnlockedBetting: false,

    roundSnapshot: null,
    undoSnapshot: null,
    menuSnapshot: null,
  };
}

export function isRotatedView(state) {
  return state.slots.S0N1 === RECT.GR && state.rotateScreen && state.isPvP;
}
