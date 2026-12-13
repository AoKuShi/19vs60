// Logical board dimensions (exact original 102x151 pixel layout)
export const BOARD_W = 102;
export const BOARD_H = 151;

// Game constants
export const MIN_Q = 10;
export const MAX_Q = 69;
export const GOAL_19 = 19;
export const GOAL_60 = 60;
export const BONUS_Q = 40;
export const INITIAL_Q = 42;
export const INITIAL_SCORE = 15;
export const MAX_SCORE = 9999;
export const MAX_BONUS_FINITE = 90;
export const MAX_BONUS_INFINITE = 999;
export const MAX_TURNS = 9999;

// AI level internal values:
// Lv1 -> 0 (legacy Lv1: push <= 1/3/5, no reroll)
// Lv2 -> 1 (former Lv3: push <= 2/4/6, with reroll)
// Lv3 -> 2 (former Lv4: push <= 3/5/7, with reroll)
// Lv4 -> 5 (Exact5D-ProbAI: exact 5D MDP fixed-point + intra-turn Bellman DP)
export const AI_LV_PROB = 5;

export const AI_LV_MAP = {
  1: 0,
  2: 1,
  3: 2,
  4: AI_LV_PROB,
};

export function aiLvToRank(aiLv) {
  if (aiLv === 0) return 1;
  if (aiLv === 1) return 2;
  if (aiLv === 2) return 3;
  return 4; // AI_LV_PROB (5)
}

// Undo remaining stacks before hitting X0 (ones digit -> stacks remaining)
// 0->0, 3->1, 6->2, 9->3, 2->4, 5->5, 8->6, 1->7, 4->8, 7->9
export const UNDO_STACKS_BY_ONES = [0, 7, 4, 1, 8, 5, 2, 9, 6, 3];

// Sprite Atlas Rectangles [x, y, w, h]
export const RECT = {
  EMP: [0, 0, 0, 0],
  BG: [0, 0, 102, 151],

  // Special infinite mode mask patches from original atlas
  INF_BTN_PATCH: [77, 128, 20, 18],
  INF_SIGN_PATCH: [88, 131, 7, 5],
  INF_HIDE_PATCH: [4, 4, 3, 5],

  // R2: Dice & AI Level buttons (43x17)
  R2A1: [111, 51, 43, 17], // 4d black
  R2A2: [111, 34, 43, 17], // 8d black
  R2A3: [111, 17, 43, 17], // 12d black
  R2A4: [111, 0, 43, 17],  // 20d black
  R2B1: [154, 51, 43, 17], // 4d white
  R2B2: [154, 34, 43, 17], // 8d white
  R2B3: [154, 17, 43, 17], // 12d white
  R2B4: [154, 0, 43, 17],  // 20d white
  R2C1: [111, 119, 43, 17], // lv1 selected
  R2C2: [111, 102, 43, 17], // lv2 selected
  R2C3: [111, 85, 43, 17],  // lv3 selected
  R2C4: [111, 68, 43, 17],  // lv4 selected
  R2D1: [154, 119, 43, 17], // lv1
  R2D2: [154, 102, 43, 17], // lv2
  R2D3: [154, 85, 43, 17],  // lv3
  R2D4: [154, 68, 43, 17],  // lv4
  R2E1: [54, 67, 43, 17],   // TWINS blue highlight
  R2E2: [54, 87, 43, 17],   // locked black cover

  // R3: Bottom-right 2x2 buttons (20x18)
  R3A0: [60, 151, 20, 18],  // target score
  R3A00: [140, 151, 20, 18],// target infinite
  R3A1: [40, 151, 20, 18],  // minus
  R3A2: [20, 151, 20, 18],  // plus
  R3A3: [0, 151, 20, 18],   // BC
  R3A4: [100, 169, 20, 18], // menu
  R3A5: [80, 169, 20, 18],  // question (?)
  R3A6: [60, 169, 20, 18],  // back/reset
  R3A7: [40, 169, 20, 18],  // power/settings
  R3A8: [20, 169, 20, 18],  // swap
  R3A9: [0, 169, 20, 18],   // proceed
  R3B0: [100, 187, 20, 18], // target black
  R3B00: [100, 187, 20, 9], // target black infinite
  R3B1: [80, 187, 20, 18],  // minus disabled
  R3B2: [60, 187, 20, 18],  // plus disabled
  R3B3: [40, 187, 20, 18],  // BC disabled
  R3B4: [20, 187, 20, 18],  // menu active gray
  R3B5: [0, 187, 20, 18],   // question active gray
  R3C1: [62, 205, 20, 18],  // RED win
  R3C2: [42, 205, 20, 18],  // BLUE win
  R3D1: [80, 151, 20, 18],  // 2-player
  R3D2: [100, 151, 20, 18], // 1-player (AI)
  R3D3: [120, 151, 20, 18], // AI Blue
  R3D4: [120, 169, 20, 18], // AI Red
  R3D5: [120, 187, 20, 18], // AI silhouette
  R3D6: [140, 169, 20, 18], // Red & Blue (TWINS / Bot)
  R3E1: [140, 187, 20, 18], // rotate ON (gray)
  R3E2: [160, 187, 20, 18], // rotate OFF
  R3E3: [160, 169, 20, 18], // x2 button
  R3E4: [160, 205, 20, 18], // x2 active gray
  R3E5: [180, 205, 20, 18], // proceed green highlight

  // R4: Team panels (21x18)
  R4A1: [21, 205, 21, 18],  // RED
  R4A2: [0, 205, 21, 18],   // BLUE

  // R5: Top buttons (19x16)
  R5A1: [82, 207, 19, 16],  // bonus 900
  R5A2: [101, 207, 19, 16], // bonus infinite
  R5A3: [120, 207, 19, 16], // 99-dice
  R5A4: [139, 207, 19, 16], // 6-dice

  // R6: AI indicators (6x10)
  AIR1: [102, 101, 6, 10],
  AIR2: [102, 91, 6, 10],
  AIR3: [102, 81, 6, 10],
  AIR4: [102, 71, 6, 10],
  AIB1: [102, 141, 6, 10],
  AIB2: [102, 131, 6, 10],
  AIB3: [102, 121, 6, 10],
  AIB4: [102, 111, 6, 10],

  // R7: Overlays
  R7A1: [174, 136, 23, 20], // green undo border
  R7A2: [167, 136, 7, 12],  // x2 signal
  R7A3: [200, 105, 69, 5],  // credit spoiler cover
  R7A4: [207, 204, 86, 19], // AI betting mode unlocked banner
  R7A5: [232, 204, 43, 5],  // betting mode badge

  // B1: Full-panel overlays (96x102)
  S1B1: [197, 0, 96, 102],   // pictogram rulebook
  S2B1: [197, 102, 96, 102], // credits

  // 3x5 Symbols
  GL: [102, 0, 3, 5],   // left arrow (dribble marker)
  GR: [102, 5, 3, 5],   // right arrow (turn marker)
  BN7682: [111, 136, 11, 5], // WIN text
};

// Glyph lookup tables: 0..9 digits, 10 = empty, 11 = '+', 12 = '*', 13 = '-', 7682 = WIN
export const WHITE_GLYPHS = {
  0: [108, 45, 3, 5],
  1: [108, 40, 3, 5],
  2: [108, 35, 3, 5],
  3: [108, 30, 3, 5],
  4: [108, 25, 3, 5],
  5: [108, 20, 3, 5],
  6: [108, 15, 3, 5],
  7: [108, 10, 3, 5],
  8: [108, 5, 3, 5],
  9: [108, 0, 3, 5],
  10: [0, 0, 0, 0],
  11: [102, 15, 3, 5], // +
  12: [102, 25, 3, 5], // *
  13: [102, 35, 3, 5], // -
};

export const BLACK_GLYPHS = {
  0: [105, 45, 3, 5],
  1: [105, 40, 3, 5],
  2: [105, 35, 3, 5],
  3: [105, 30, 3, 5],
  4: [105, 25, 3, 5],
  5: [105, 20, 3, 5],
  6: [105, 15, 3, 5],
  7: [105, 10, 3, 5],
  8: [105, 5, 3, 5],
  9: [105, 0, 3, 5],
  10: [0, 0, 0, 0],
  11: [102, 10, 3, 5], // +
  12: [102, 20, 3, 5], // *
  13: [102, 30, 3, 5], // -
  7682: [111, 136, 11, 5], // WIN
};

export function getGlyph(color, code) {
  const table = color === 'W' ? WHITE_GLYPHS : BLACK_GLYPHS;
  return table[code] || RECT.EMP;
}

export function getAiSprite(color, rank) {
  return RECT[`AI${color}${rank}`] || RECT.EMP;
}

// Logical hitboxes [x, y, w, h]
export const HITBOXES = {
  C0:  [53, 5, 19, 16],
  C1:  [54, 128, 20, 18],
  C2:  [77, 128, 20, 18],
  C3:  [54, 107, 20, 18],
  C4:  [77, 107, 20, 18],
  C5:  [54, 87, 43, 17],
  C6:  [54, 67, 43, 17],
  C7:  [54, 47, 43, 17],
  C8:  [54, 27, 43, 17],
  C9:  [78, 5, 19, 16],
  C10: [27, 128, 21, 18],
  C11: [27, 107, 21, 18],
};
