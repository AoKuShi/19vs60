import {
  RECT,
  MIN_Q,
  MAX_Q,
  GOAL_19,
  GOAL_60,
  BONUS_Q,
  MAX_BONUS_FINITE,
  UNDO_STACKS_BY_ONES,
} from '../core/constants.js';
import { PROB_SLICES, PROB_SLICE_COUNT, PROB_VARINT_B64 } from './probTableData.js';
import { MATCH_W_GRID, MATCH_VARINT_B64 } from './matchTableData.js';
import {
  ENDGAME_R1,
  ENDGAME_ACT1,
  ENDGAME_S1,
  ENDGAME_R2,
  ENDGAME_ACT2,
  ENDGAME_S2,
  ENDGAME_RANK,
  ENDGAME_VARINT_B64,
} from './endgameTableData.js';

let cachedTables = null;
let cachedMatchTables = null;
let cachedEndgameTables = null;

function decodeBase64ToBytes(b64) {
  const bin = atob(b64);
  const len = bin.length;
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function getProbTables() {
  if (cachedTables) return cachedTables;

  const bytes = decodeBase64ToBytes(PROB_VARINT_B64);
  let pos = 0;

  const readZigZagInt16 = () => {
    let zz = 0;
    let shift = 0;
    while (true) {
      const b = bytes[pos++];
      zz |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7;
    }
    return ((zz >>> 1) ^ -(zz & 1)) | 0;
  };

  // 1) CarryNormal[u19*10 + u60] and CarryX2[u19*10 + u60] (quantized * 20)
  const carryNormal = new Float32Array(100);
  const carryX2 = new Float32Array(100);
  for (let i = 0; i < 100; i++) carryNormal[i] = readZigZagInt16() / 20;
  for (let i = 0; i < 100; i++) carryX2[i] = readZigZagInt16() / 20;

  // 2) P_MP[t][q][u19][u60] -> flat index: ((t * 70 + q) * 100) + u19 * 10 + u60
  const pMP = new Float32Array(2 * 70 * 100);
  for (let t = 0; t < 2; t++) {
    for (let u = 0; u < 100; u++) {
      pMP[(t * 70 + GOAL_19) * 100 + u] = 1.0;
      pMP[(t * 70 + GOAL_60) * 100 + u] = 0.0;
    }
    for (let q = MIN_Q; q <= MAX_Q; q++) {
      if (q === GOAL_19 || q === GOAL_60) continue;
      const base = (t * 70 + q) * 100;
      let prev = 0;
      for (let u = 0; u < 100; u++) {
        prev += readZigZagInt16();
        pMP[base + u] = prev / 10000;
      }
    }
  }

  // 3) J slices for N in PROB_SLICES ([1, 2, 3, 4, 6, 10])
  const sliceStride = 2 * 70 * 100;
  const jSlices = new Float32Array(PROB_SLICE_COUNT * sliceStride);
  for (let si = 0; si < PROB_SLICE_COUNT; si++) {
    const sOff = si * sliceStride;
    for (let t = 0; t < 2; t++) {
      for (let q = MIN_Q; q <= MAX_Q; q++) {
        if (q === GOAL_19 || q === GOAL_60) continue;
        const base = sOff + (t * 70 + q) * 100;
        let prev = 0;
        for (let u = 0; u < 100; u++) {
          prev += readZigZagInt16();
          jSlices[base + u] = prev / 10;
        }
      }
    }
  }

  cachedTables = {
    carryNormal,
    carryX2,
    pMP,
    jSlices,
    sliceStride,
  };
  return cachedTables;
}

/**
 * Decode ExactMatch-ProbAI finite-score universal match tables:
 * - WDist[m][51][51] (true heavy-tail win probability across 0..900 x 0..900 x mult 1..2)
 * - Undiscounted (gamma=1.000) CarryNormal100, CarryX2_100, and J100 slices [1,2,3,4,6,10]
 */
export function getMatchTables() {
  if (cachedMatchTables) return cachedMatchTables;

  const base90 = getProbTables();
  const bytes = decodeBase64ToBytes(MATCH_VARINT_B64);
  let pos = 0;

  const readZigZag = () => {
    let zz = 0;
    let shift = 0;
    while (true) {
      const b = bytes[pos++];
      zz |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7;
    }
    return ((zz >>> 1) ^ -(zz & 1)) | 0;
  };

  const G = MATCH_W_GRID.length; // 51
  const wGrid = new Float32Array(2 * G * G);
  const qm = new Int32Array(G * G);

  for (let m = 0; m < 2; m++) {
    const mOff = m * G * G;
    for (let i = 0; i < G; i++) {
      const row = i * G;
      const prevRow = (i - 1) * G;
      for (let j = 0; j < G; j++) {
        let pred;
        if (i === 0 && j === 0) pred = 0;
        else if (i === 0) pred = qm[j - 1];
        else if (j === 0) pred = qm[prevRow];
        else pred = qm[row + j - 1] + qm[prevRow + j] - qm[prevRow + j - 1];
        const qv = pred + readZigZag();
        qm[row + j] = qv;
        wGrid[mOff + row + j] = qv / 10000;
      }
    }
  }

  const carryNormal100 = new Float32Array(100);
  const carryX2_100 = new Float32Array(100);
  for (let i = 0; i < 100; i++) carryNormal100[i] = readZigZag() / 20;
  for (let i = 0; i < 100; i++) carryX2_100[i] = readZigZag() / 20;

  const sliceStride = base90.sliceStride;
  const j100Slices = new Float32Array(PROB_SLICE_COUNT * sliceStride);
  for (let si = 0; si < PROB_SLICE_COUNT; si++) {
    const sOff = si * sliceStride;
    for (let t = 0; t < 2; t++) {
      for (let q = MIN_Q; q <= MAX_Q; q++) {
        if (q === GOAL_19 || q === GOAL_60) continue;
        const base = sOff + (t * 70 + q) * 100;
        let prev = 0;
        for (let u = 0; u < 100; u++) {
          prev += readZigZag();
          j100Slices[base + u] = base90.jSlices[base + u] + prev / 10;
        }
      }
    }
  }

  cachedMatchTables = {
    wGrid,
    wGridLen: G,
    carryNormal100,
    carryX2_100,
    j100Slices,
    base90,
  };
  return cachedMatchTables;
}

/**
 * Decode ExactMatch-V2 (Approach A) 65 Deep 5D W-Bellman Endgame Anchors:
 * - 33 mult=1 anchors (R1=[15,30,55,90,170,340,750], min<=55, N=[1,2,3,4,6,9,12,16])
 * - 32 mult=2 anchors (R2=[25,65,135,260,500,850], min<=260, rawN=[1,2,3,4,6,9,12])
 * - Rank-5 OLS residuals (c0, c19, c60, z19[u19==0], z60[u60==0]) over anchor VBase_a (98.42% variance)
 */
export function getEndgameTables() {
  if (cachedEndgameTables) return cachedEndgameTables;

  const bytes = decodeBase64ToBytes(ENDGAME_VARINT_B64);
  let pos = 0;
  const readZZ = () => {
    let zz = 0;
    let shift = 0;
    while (true) {
      const b = bytes[pos++];
      zz |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7;
    }
    return ((zz >>> 1) ^ -(zz & 1)) | 0;
  };

  const G1 = ENDGAME_R1.length; // 7
  const G2 = ENDGAME_R2.length; // 6
  const K = ENDGAME_RANK; // 5

  const map1 = new Int8Array(G1 * G1);
  let cnt1 = 0;
  for (let i = 0; i < G1; i++) {
    for (let j = 0; j < G1; j++) {
      map1[i * G1 + j] = i <= ENDGAME_ACT1 || j <= ENDGAME_ACT1 ? cnt1++ : -1;
    }
  }

  const map2 = new Int8Array(G2 * G2);
  let cnt2 = 0;
  for (let i = 0; i < G2; i++) {
    for (let j = 0; j < G2; j++) {
      map2[i * G2 + j] = i <= ENDGAME_ACT2 || j <= ENDGAME_ACT2 ? cnt2++ : -1;
    }
  }

  const s1Len = ENDGAME_S1.length; // 8
  const s2Len = ENDGAME_S2.length; // 7
  const coeff1 = new Int16Array(cnt1 * s1Len * 2 * 70 * K);
  const coeff2 = new Int16Array(cnt2 * s2Len * 2 * 70 * K);
  const prev = new Int32Array(K);

  const decodeGrid = (G, map, sLen, dst) => {
    const aStride = sLen * 2 * 70 * K;
    for (let ai = 0; ai < G; ai++) {
      for (let aj = 0; aj < G; aj++) {
        const aIdx = map[ai * G + aj];
        if (aIdx < 0) continue;
        const aOff = aIdx * aStride;
        for (let si = 0; si < sLen; si++) {
          for (let t = 0; t < 2; t++) {
            for (let c = 0; c < K; c++) prev[c] = 0;
            for (let q = MIN_Q; q <= MAX_Q; q++) {
              if (q === GOAL_19 || q === GOAL_60) continue;
              const off = aOff + ((si * 2 + t) * 70 + q) * K;
              for (let c = 0; c < K; c++) {
                prev[c] += readZZ();
                dst[off + c] = prev[c];
              }
            }
          }
        }
      }
    }
  };

  decodeGrid(G1, map1, s1Len, coeff1);
  decodeGrid(G2, map2, s2Len, coeff2);

  cachedEndgameTables = {
    map1,
    map2,
    coeff1,
    coeff2,
    s1Len,
    s2Len,
    K,
  };
  return cachedEndgameTables;
}

function computePerSideSlopes(mt, r19, r60, effN, out) {
  const pot = effN * 10;
  const s19Win =
    r19 <= pot
      ? 0.0
      : (getMatchDist(mt, Math.max(1, r19 - pot - 3), r60, 1) - getMatchDist(mt, r19 - pot + 3, r60, 1)) / 6.0;
  const s19Lose =
    r60 <= pot
      ? 0.0
      : (getMatchDist(mt, Math.max(1, r19 - 3), Math.max(1, r60 - pot), 1) -
          getMatchDist(mt, r19 + 3, Math.max(1, r60 - pot), 1)) /
        6.0;
  const s60Lose =
    r60 <= pot
      ? 0.0
      : (getMatchDist(mt, r19, Math.max(1, r60 - pot + 3), 1) -
          getMatchDist(mt, r19, Math.max(1, r60 - pot - 3), 1)) /
        6.0;
  const s60Win =
    r19 <= pot
      ? 0.0
      : (getMatchDist(mt, Math.max(1, r19 - pot), r60 + 3, 1) -
          getMatchDist(mt, Math.max(1, r19 - pot), Math.max(1, r60 - 3), 1)) /
        6.0;
  out[0] = 1.5 * ((s19Win > 0 ? s19Win : 0) + (s19Lose > 0 ? s19Lose : 0));
  out[1] = 1.5 * ((s60Lose > 0 ? s60Lose : 0) + (s60Win > 0 ? s60Win : 0));
}

function findAnchorBracket(grid, r, out) {
  const n = grid.length;
  if (r <= grid[0]) {
    out[0] = 0;
    out[1] = 0;
    out[2] = 0;
    return;
  }
  if (r >= grid[n - 1]) {
    out[0] = n - 1;
    out[1] = n - 1;
    out[2] = 0;
    return;
  }
  for (let i = 0; i < n - 1; i++) {
    if (r <= grid[i + 1]) {
      out[0] = i;
      out[1] = i + 1;
      out[2] = (r - grid[i]) / (grid[i + 1] - grid[i]);
      return;
    }
  }
  out[0] = n - 1;
  out[1] = n - 1;
  out[2] = 0;
}

function getHorizonWeight(r19, r60) {
  const rMin = r19 < r60 ? r19 : r60;
  if (rMin <= 300) return 0.0;
  if (rMin >= 500) return 1.0;
  return (rMin - 300) * 0.005;
}

function getMatchDist(mt, d19, d60, mult) {
  if (d19 <= 0) return 1.0;
  if (d60 <= 0) return 0.0;
  if (d19 >= 900) d19 = 900;
  if (d60 >= 900) d60 = 900;

  let i0;
  let ax;
  if (d19 <= 50) {
    i0 = (d19 * 0.2) | 0;
    if (i0 >= 10) { i0 = 10; ax = 0; } else ax = (d19 - i0 * 5) * 0.2;
  } else if (d19 <= 200) {
    const k = ((d19 - 50) * 0.1) | 0;
    i0 = 10 + k;
    if (i0 >= 25) { i0 = 25; ax = 0; } else ax = (d19 - (50 + k * 10)) * 0.1;
  } else if (d19 <= 500) {
    const k = ((d19 - 200) * 0.05) | 0;
    i0 = 25 + k;
    if (i0 >= 40) { i0 = 40; ax = 0; } else ax = (d19 - (200 + k * 20)) * 0.05;
  } else {
    const k = ((d19 - 500) * 0.025) | 0;
    i0 = 40 + k;
    if (i0 >= 50) { i0 = 49; ax = 1; } else ax = (d19 - (500 + k * 40)) * 0.025;
  }

  let j0;
  let ay;
  if (d60 <= 50) {
    j0 = (d60 * 0.2) | 0;
    if (j0 >= 10) { j0 = 10; ay = 0; } else ay = (d60 - j0 * 5) * 0.2;
  } else if (d60 <= 200) {
    const k = ((d60 - 50) * 0.1) | 0;
    j0 = 10 + k;
    if (j0 >= 25) { j0 = 25; ay = 0; } else ay = (d60 - (50 + k * 10)) * 0.1;
  } else if (d60 <= 500) {
    const k = ((d60 - 200) * 0.05) | 0;
    j0 = 25 + k;
    if (j0 >= 40) { j0 = 40; ay = 0; } else ay = (d60 - (200 + k * 20)) * 0.05;
  } else {
    const k = ((d60 - 500) * 0.025) | 0;
    j0 = 40 + k;
    if (j0 >= 50) { j0 = 49; ay = 1; } else ay = (d60 - (500 + k * 40)) * 0.025;
  }

  const G = mt.wGridLen;
  const mb = (mult === 2 ? 1 : 0) * G;
  const wg = mt.wGrid;
  const idx0 = (mb + i0) * G + j0;
  const idx1 = (mb + i0 + 1) * G + j0;
  const v00 = wg[idx0];
  const v10 = wg[idx1];
  const v01 = wg[idx0 + 1];
  const v11 = wg[idx1 + 1];
  return (v00 + ax * (v10 - v00)) * (1 - ay) + (v01 + ax * (v11 - v01)) * ay;
}

function getMatchFullW(mt, r19, r60, u19, u60, mult) {
  if (r19 <= 0) return 1.0;
  if (r60 <= 0) return 0.0;
  const base90 = mt.base90;
  const minPot = 10 * mult;
  if (r19 <= minPot && r60 <= minPot) {
    return base90.pMP[42 * 100 + u19 * 10 + u60];
  }

  // CarryNormal[u_old19, u_old60] is from NEW 60-side perspective -> negate swapped index for NEW 19-side
  const swapIdx = u60 * 10 + u19;
  const c90 = -(mult === 2 ? base90.carryX2[swapIdx] : base90.carryNormal[swapIdx]);
  const b90 = -(mult === 2 ? base90.carryX2[55] : base90.carryNormal[55]);
  const w100 = getHorizonWeight(r19, r60);
  let relCarry;
  if (w100 <= 0) {
    relCarry = c90 - b90;
  } else {
    const c100 = -(mult === 2 ? mt.carryX2_100[swapIdx] : mt.carryNormal100[swapIdx]);
    const b100 = -(mult === 2 ? mt.carryX2_100[55] : mt.carryNormal100[55]);
    relCarry = (1 - w100) * (c90 - b90) + w100 * (c100 - b100);
  }

  const wBase = getMatchDist(mt, r19, r60, mult);
  const r19Lo = r19 - 5 > 5 ? r19 - 5 : 5;
  const r19Hi = r19 + 5 < 900 ? r19 + 5 : 900;
  const r60Lo = r60 - 5 > 5 ? r60 - 5 : 5;
  const r60Hi = r60 + 5 < 900 ? r60 + 5 : 900;
  const d19Span = r19Hi - r19Lo > 1 ? r19Hi - r19Lo : 1;
  const d60Span = r60Hi - r60Lo > 1 ? r60Hi - r60Lo : 1;
  const s19 = (getMatchDist(mt, r19Lo, r60, mult) - getMatchDist(mt, r19Hi, r60, mult)) / d19Span;
  const s60 = (getMatchDist(mt, r19, r60Hi, mult) - getMatchDist(mt, r19, r60Lo, mult)) / d60Span;
  const slope = 0.5 * (s19 + s60);

  let wOut = wBase + slope * relCarry;
  if (wOut < 0.001) wOut = 0.001;
  else if (wOut > 0.999) wOut = 0.999;

  if (r19 <= 20 * mult && r60 <= 20 * mult) {
    const pmp = base90.pMP[42 * 100 + u19 * 10 + u60];
    const maxR = r19 > r60 ? r19 : r60;
    let mpW = (20 * mult - maxR) / (10 * mult);
    if (mpW < 0) mpW = 0;
    else if (mpW > 1) mpW = 1;
    wOut = wOut * (1 - mpW) + pmp * mpW;
  }
  return wOut;
}

function win19MatchValue(mt, r19, r60, u19, u60, effN) {
  const rTake = r19 - effN * 10;
  if (rTake <= 0) return 1.0;
  const wTake = 1.0 - getMatchFullW(mt, r60, rTake, u60, u19, 1);
  const rX2 = r19 - 9;
  const u19X2 = (u19 + 3) % 10;
  const wX2 = rX2 <= 0 ? 1.0 : 1.0 - getMatchFullW(mt, r60, rX2, u60, u19X2, 2);
  return wTake >= wX2 ? wTake : wX2;
}

function win60MatchValue(mt, r19, r60, u19, u60, effN) {
  const rTake = r60 - effN * 10;
  if (rTake <= 0) return 0.0;
  const wTake = 1.0 - getMatchFullW(mt, rTake, r19, u60, u19, 1);
  const rX2 = r60 - 9;
  const u60X2 = (u60 + 3) % 10;
  const wX2 = rX2 <= 0 ? 0.0 : 1.0 - getMatchFullW(mt, rX2, r19, u60X2, u19, 2);
  return wTake <= wX2 ? wTake : wX2;
}

/**
 * Evaluate exact finite-score match win-probability context using ExactMatch-V2 tables.
 * Used by SpeedController and VFX importance detection to measure true match leverage (A - B),
 * Near-MP deep-endgame cliffs (mult=1: rMin<=65, mult=2: rMin<=260), and Asymmetric vs Double MP.
 */
export function evaluateMatchWinContext(state) {
  const isInf = Boolean(state?.infiniteMode);
  const mult = state?.slots?.S3R7 === RECT.R7A2 ? 2 : 1;
  const bonusN = Math.max(1, state?.bonusN || 1);
  const effN = bonusN * mult;
  const effPot = effN * 10;

  if (isInf) {
    return {
      isInf: true,
      mult,
      effN,
      effPot,
      r19: 999,
      r60: 999,
      wIf19Wins: 1.0,
      wIf60Wins: 0.0,
      leverage: 1.0,
      is19MP: true,
      is60MP: true,
      isMatchPoint: true,
      isDoubleMP: true,
      isNearMP: false,
      isInstantPlus3MP: false,
    };
  }

  const mt = getMatchTables();
  const rawLimit = (state?.targetC || 3) * 100;
  const limit = rawLimit < 1000 ? rawLimit : 1000;
  const s19 = state?.score19 || 0;
  const s60 = state?.score60 || 0;
  const r19 = Math.max(0, limit - s19);
  const r60 = Math.max(0, limit - s60);
  const u19 = UNDO_STACKS_BY_ONES[s19 % 10];
  const u60 = UNDO_STACKS_BY_ONES[s60 % 10];

  const is19MP = r19 <= effPot || r19 <= 3;
  const is60MP = r60 <= effPot || r60 <= 3;
  const isMatchPoint = is19MP || is60MP;
  const isDoubleMP = is19MP && is60MP;
  const isInstantPlus3MP = r19 <= 3 || r60 <= 3;
  const rMin = r19 < r60 ? r19 : r60;
  const isNearMP = !isMatchPoint && (mult === 2 ? rMin <= 260 : rMin <= 65);

  const wIf19Wins = r19 <= 0 ? 1.0 : win19MatchValue(mt, r19, r60, u19, u60, effN);
  const wIf60Wins = r60 <= 0 ? 0.0 : win60MatchValue(mt, r19, r60, u19, u60, effN);
  const rawLev = wIf19Wins - wIf60Wins;
  const leverage = rawLev <= 0 ? 0 : rawLev >= 1 ? 1 : rawLev;

  return {
    isInf: false,
    mult,
    effN,
    effPot,
    r19,
    r60,
    wIf19Wins,
    wIf60Wins,
    leverage,
    is19MP,
    is60MP,
    isMatchPoint,
    isDoubleMP,
    isNearMP,
    isInstantPlus3MP,
  };
}

function smoothPointSlope(mt, r19, r60, effN) {
  const pot = effN * 10;
  const s19 =
    r19 <= pot
      ? 0.0
      : (getMatchDist(mt, r19 - pot - 5 > 5 ? r19 - pot - 5 : 5, r60, 1) -
          getMatchDist(mt, r19 - pot + 5, r60, 1)) *
        0.1;
  const s60 =
    r60 <= pot
      ? 0.0
      : (getMatchDist(mt, r19, r60 - pot + 5, 1) -
          getMatchDist(mt, r19, r60 - pot - 5 > 5 ? r60 - pot - 5 : 5, 1)) *
        0.1;
  const s19Base =
    (getMatchDist(mt, r19 - 5 > 5 ? r19 - 5 : 5, r60, 1) - getMatchDist(mt, r19 + 5, r60, 1)) * 0.1;
  const s60Base =
    (getMatchDist(mt, r19, r60 + 5, 1) - getMatchDist(mt, r19, r60 - 5 > 5 ? r60 - 5 : 5, 1)) * 0.1;
  return 0.25 * (s19 + s60 + s19Base + s60Base);
}

function readJFromSlices(carryNormal, carryX2, pMP, jSlices, sliceStride, N, is19, oppIdx, q, myU, oppU) {
  const u19 = is19 ? myU : oppU;
  const u60 = is19 ? oppU : myU;
  const uIdx = u19 * 10 + u60;

  let v19;
  if (q === GOAL_19) {
    const vTake = 10 * N + carryNormal[uIdx];
    const vX2 = 9 + carryX2[((u19 + 3) % 10) * 10 + u60];
    v19 = vTake > vX2 ? vTake : vX2;
  } else if (q === GOAL_60) {
    const vTake = -10 * N + carryNormal[uIdx];
    const vX2 = -9 + carryX2[u19 * 10 + ((u60 + 3) % 10)];
    v19 = vTake < vX2 ? vTake : vX2;
  } else {
    const tqOff = (oppIdx * 70 + q) * 100 + uIdx;
    const lastIdx = PROB_SLICE_COUNT - 1;
    const lastN = PROB_SLICES[lastIdx];

    if (N <= 1) {
      v19 = jSlices[tqOff];
    } else if (N >= lastN) {
      const baseV = jSlices[lastIdx * sliceStride + tqOff];
      const p19 = pMP[tqOff];
      v19 = baseV + (N - lastN) * 10 * (2 * p19 - 1);
    } else {
      let hi = 1;
      while (hi < lastIdx && PROB_SLICES[hi] < N) hi++;
      const lo = hi - 1;
      const nLo = PROB_SLICES[lo];
      const nHi = PROB_SLICES[hi];
      if (nHi === N) {
        v19 = jSlices[hi * sliceStride + tqOff];
      } else if (nLo === N) {
        v19 = jSlices[lo * sliceStride + tqOff];
      } else {
        const f = (N - nLo) / (nHi - nLo);
        const vLo = jSlices[lo * sliceStride + tqOff];
        const vHi = jSlices[hi * sliceStride + tqOff];
        v19 = vLo + f * (vHi - vLo);
      }
    }
  }
  return is19 ? v19 : -v19;
}

// Reusable intra-turn DP buffers (zero per-turn GC churn)
class TurnSolver {
  constructor() {
    this.d12Pre1 = new Float64Array(10);
    this.d12Post1No = new Float64Array(13 * 10);
    this.d12Pre2 = new Float64Array(13 * 10);

    this.d8Pre1 = new Float64Array(10);
    this.d8Post1No = new Float64Array(9 * 10);
    this.d8Pre2 = new Float64Array(9 * 10);

    this.d4Pre1 = new Float64Array(10);
    this.d4Post1No = new Float64Array(5 * 10);
    this.d4Pre2 = new Float64Array(5 * 10);

    this.vD20Open = new Float64Array(10);
    this.vD20OpenNext = new Float64Array(10);
    this.vBC = new Float64Array(10);
    this.opStep = new Float64Array(10 * 13);
    this.opStepNext = new Float64Array(10 * 13);

    this.tbl = null;
    this.mt = null;
    this.eg = null;
    this.isMP = false;
    this.useWMode = false;
    this.useDeepMode = false;
    this.isInfinite = false;
    this.activeEffN = 1;
    this.activeMult = 1;
    this.oppInstantPlus3 = false;
    this.limit = 300;
    this.initScoreOpp = 15;
    this.turnW100 = 0.0;

    // Deep 5D Endgame on-the-fly 4-corner cache (zero per-turn GC!)
    this.turnR19 = 285;
    this.turnR60 = 285;
    this.turnIs19 = true;
    this.turnOppU = 5;
    this.curDeepP3 = 0.0;
    this.curDeepUC = 1e-5;
    this.cCount = 0;
    this.cIdx = new Int32Array(4);
    this.cR19 = new Int32Array(4);
    this.cR60 = new Int32Array(4);
    this.cW = new Float64Array(4);
    this.cW100 = new Float64Array(4);
    this.cA = new Float64Array(4 * 8 * 10);
    this.cB = new Float64Array(4 * 8 * 10);
    this.cAlpha = new Float64Array(4 * 8);
    this.cSliceReady = new Uint8Array(8);
    this._br19 = [0, 0, 0];
    this._br60 = [0, 0, 0];
    this._slTmp = [0, 0];
  }

  _readJBlend(effN, w100, oppIdx, q, u19, u60) {
    const tbl = this.tbl;
    const j90 = readJFromSlices(
      tbl.carryNormal,
      tbl.carryX2,
      tbl.pMP,
      tbl.jSlices,
      tbl.sliceStride,
      effN,
      true,
      oppIdx,
      q,
      u19,
      u60
    );
    if (w100 <= 0) return j90;
    const mt = this.mt;
    const j100 = readJFromSlices(
      mt.carryNormal100,
      mt.carryX2_100,
      tbl.pMP,
      mt.j100Slices,
      tbl.sliceStride,
      effN,
      true,
      oppIdx,
      q,
      u19,
      u60
    );
    if (w100 >= 1) return j100;
    return j90 + w100 * (j100 - j90);
  }

  _setupDeepCorners(r19, r60, mult, is19, oppU) {
    this.turnR19 = r19;
    this.turnR60 = r60;
    this.turnIs19 = is19;
    this.turnOppU = oppU;

    const G = mult === 1 ? ENDGAME_R1.length : ENDGAME_R2.length;
    const act = mult === 1 ? ENDGAME_ACT1 : ENDGAME_ACT2;
    const R = mult === 1 ? ENDGAME_R1 : ENDGAME_R2;
    const map = mult === 1 ? this.eg.map1 : this.eg.map2;

    findAnchorBracket(R, r19, this._br19);
    findAnchorBracket(R, r60, this._br60);
    let i0 = this._br19[0];
    let i1 = this._br19[1];
    let ax = this._br19[2];
    let j0 = this._br60[0];
    let j1 = this._br60[1];
    let ay = this._br60[2];
    if (i1 > act && j1 > act) {
      if (i0 <= j0) {
        i0 = act;
        i1 = act;
        ax = 0;
      } else {
        j0 = act;
        j1 = act;
        ay = 0;
      }
    }

    this.cCount = 0;
    const addCorner = (ii, jj, w) => {
      if (w <= 1e-9) return;
      const aIdx = map[ii * G + jj];
      for (let c = 0; c < this.cCount; c++) {
        if (this.cIdx[c] === aIdx) {
          this.cW[c] += w;
          return;
        }
      }
      const c = this.cCount++;
      this.cIdx[c] = aIdx;
      this.cR19[c] = R[ii];
      this.cR60[c] = R[jj];
      this.cW[c] = w;
      this.cW100[c] = getHorizonWeight(R[ii], R[jj]);
    };
    addCorner(i0, j0, (1 - ax) * (1 - ay));
    addCorner(i1, j0, ax * (1 - ay));
    addCorner(i0, j1, (1 - ax) * ay);
    addCorner(i1, j1, ax * ay);
    for (let si = 0; si < 8; si++) this.cSliceReady[si] = 0;
  }

  _ensureDeepSlice(si) {
    if (this.cSliceReady[si]) return;
    this.cSliceReady[si] = 1;
    const mult = this.activeMult;
    const rawN = mult === 1 ? ENDGAME_S1[si] : ENDGAME_S2[si];
    const effN = rawN * mult;
    const mt = this.mt;
    const is19 = this.turnIs19;
    const oppU = this.turnOppU;
    for (let c = 0; c < this.cCount; c++) {
      const r19a = this.cR19[c];
      const r60a = this.cR60[c];
      this.cAlpha[c * 8 + si] = smoothPointSlope(mt, r19a, r60a, effN);
      const bOff = (c * 8 + si) * 10;
      for (let myU = 0; myU < 10; myU++) {
        const u19 = is19 ? myU : oppU;
        const u60 = is19 ? oppU : myU;
        this.cA[bOff + myU] = win19MatchValue(mt, r19a, r60a, u19, u60, effN);
        this.cB[bOff + myU] = win60MatchValue(mt, r19a, r60a, u19, u60, effN);
      }
    }
  }

  _queryDeepSlice(si, oppIdx, q, myU, u19, u60) {
    this._ensureDeepSlice(si);
    const mult = this.activeMult;
    const rawN = mult === 1 ? ENDGAME_S1[si] : ENDGAME_S2[si];
    const effN = rawN * mult;
    const eg = this.eg;
    const sLen = mult === 1 ? eg.s1Len : eg.s2Len;
    const src = mult === 1 ? eg.coeff1 : eg.coeff2;
    const K = eg.K;
    const p = this.tbl.pMP[(oppIdx * 70 + q) * 100 + u19 * 10 + u60];
    const du19 = u19 - 4.5;
    const du60 = u60 - 4.5;

    let sum = 0;
    for (let c = 0; c < this.cCount; c++) {
      const cs = c * 8 + si;
      const A = this.cA[cs * 10 + myU];
      const B = this.cB[cs * 10 + myU];
      const alpha = this.cAlpha[cs];
      let vb;
      if (alpha > 1e-6 && (A < 0.9999 || B > 0.0001)) {
        const w100a = this.cW100[c];
        const j19 = this._readJBlend(effN, w100a, oppIdx, GOAL_19, u19, u60);
        const j60 = this._readJBlend(effN, w100a, oppIdx, GOAL_60, u19, u60);
        const j = this._readJBlend(effN, w100a, oppIdx, q, u19, u60);
        vb = B + p * (A - B) + alpha * (j - (j60 + p * (j19 - j60)));
      } else {
        vb = B + p * (A - B);
      }
      if (vb < 0) vb = 0;
      else if (vb > 1) vb = 1;

      const off = (this.cIdx[c] * sLen * 2 * 70 + (si * 2 + oppIdx) * 70 + q) * K;
      let rHat = src[off] * 0.001 + src[off + 1] * 0.0001 * du19 + src[off + 2] * 0.0001 * du60;
      if (u19 === 0) rHat += src[off + 3] * 0.001;
      if (u60 === 0) rHat += src[off + 4] * 0.001;
      let v = vb + rHat;
      if (v < 0) v = 0;
      else if (v > 1) v = 1;
      sum += this.cW[c] * v;
    }
    return sum;
  }

  _queryDeep(rawN, oppIdx, q, myU, u19, u60) {
    const mult = this.activeMult;
    const sl = mult === 1 ? ENDGAME_S1 : ENDGAME_S2;
    const last = sl.length - 1;
    if (rawN > sl[last]) {
      const p = this.tbl.pMP[(oppIdx * 70 + q) * 100 + u19 * 10 + u60];
      const effN = Math.min(MAX_BONUS_FINITE, rawN * mult);
      const mt = this.mt;
      return (
        p * win19MatchValue(mt, this.turnR19, this.turnR60, u19, u60, effN) +
        (1 - p) * win60MatchValue(mt, this.turnR19, this.turnR60, u19, u60, effN)
      );
    }
    if (rawN <= sl[0]) return this._queryDeepSlice(0, oppIdx, q, myU, u19, u60);
    if (rawN === sl[last]) return this._queryDeepSlice(last, oppIdx, q, myU, u19, u60);
    let hi = 1;
    while (hi < last && sl[hi] < rawN) hi++;
    const lo = hi - 1;
    if (sl[hi] === rawN) return this._queryDeepSlice(hi, oppIdx, q, myU, u19, u60);
    if (sl[lo] === rawN) return this._queryDeepSlice(lo, oppIdx, q, myU, u19, u60);
    const f = (rawN - sl[lo]) / (sl[hi] - sl[lo]);
    const vLo = this._queryDeepSlice(lo, oppIdx, q, myU, u19, u60);
    const vHi = this._queryDeepSlice(hi, oppIdx, q, myU, u19, u60);
    return vLo + f * (vHi - vLo);
  }

  _hitsInstantWin(scoreAfterBonus) {
    if (this.isInfinite) return false;
    return scoreAfterBonus >= this.limit || scoreAfterBonus >= 1000;
  }

  _readJHorizon(N, is19, oppIdx, q, myU, oppU) {
    const tbl = this.tbl;
    const j90 = readJFromSlices(
      tbl.carryNormal,
      tbl.carryX2,
      tbl.pMP,
      tbl.jSlices,
      tbl.sliceStride,
      N,
      is19,
      oppIdx,
      q,
      myU,
      oppU
    );
    if (this.turnW100 <= 0) return j90;
    const mt = this.mt;
    const j100 = readJFromSlices(
      mt.carryNormal100,
      mt.carryX2_100,
      tbl.pMP,
      mt.j100Slices,
      tbl.sliceStride,
      N,
      is19,
      oppIdx,
      q,
      myU,
      oppU
    );
    if (this.turnW100 >= 1) return j100;
    return j90 + this.turnW100 * (j100 - j90);
  }

  readVal(effN, is19, oppIdx, newQ, myU, oppU, curScoreMe) {
    const tbl = this.tbl;

    // ExactMatch-V2 (Approach A) Deep 5D W-Bellman Endgame & Asymmetric-MP mode
    if (this.useDeepMode) {
      let rawN = this.activeMult === 2 ? Math.max(1, effN >> 1) : effN;
      let scMe = curScoreMe;
      let uMe = myU;
      let bW = 0;
      if (newQ === BONUS_Q) {
        scMe += 3;
        if (this._hitsInstantWin(scMe)) return 1.0;
        uMe = (myU + 1) % 10;
        computePerSideSlopes(
          this.mt,
          this.turnR19,
          this.turnR60,
          Math.min(MAX_BONUS_FINITE, rawN * this.activeMult),
          this._slTmp
        );
        bW = is19 ? this._slTmp[0] : this._slTmp[1];
        rawN = Math.min(45, rawN + 1);
      }
      const u19 = is19 ? uMe : oppU;
      const u60 = is19 ? oppU : uMe;
      const effNA = Math.min(MAX_BONUS_FINITE, rawN * this.activeMult);
      let v19;
      if (newQ === GOAL_19) {
        const r19L = this.limit - (is19 ? scMe : this.initScoreOpp);
        const r60L = this.limit - (is19 ? this.initScoreOpp : scMe);
        v19 = win19MatchValue(this.mt, r19L, r60L, u19, u60, effNA);
        bW = 0;
      } else if (newQ === GOAL_60) {
        const r19L = this.limit - (is19 ? scMe : this.initScoreOpp);
        const r60L = this.limit - (is19 ? this.initScoreOpp : scMe);
        v19 = win60MatchValue(this.mt, r19L, r60L, u19, u60, effNA);
        bW = 0;
      } else {
        v19 = this._queryDeep(rawN, oppIdx, newQ, uMe, u19, u60);
      }
      let valMe = (is19 ? v19 : 1.0 - v19) + bW;
      if (valMe < 0) valMe = 0;
      else if (valMe > 1) valMe = 1;
      if (this.oppInstantPlus3 && newQ !== GOAL_19 && newQ !== GOAL_60) {
        const d40 = Math.abs(newQ - BONUS_Q);
        if (d40 >= 1 && d40 <= 4) valMe -= 0.35;
        if (newQ <= 14 || newQ >= 65) valMe -= 0.30;
      }
      return valMe;
    }

    // Finite-score Double Match-Point mode:
    // Evaluates exact universal match win probability W(r19, r60, u19, u60, effN)
    if (this.useWMode) {
      let nA = effN;
      let sMe = curScoreMe;
      let uMe = myU;
      if (newQ === BONUS_Q) {
        sMe += 3;
        if (this._hitsInstantWin(sMe)) return 1.0;
        uMe = (myU + 1) % 10;
        nA = Math.min(MAX_BONUS_FINITE, effN + this.activeMult);
      }
      const s19 = is19 ? sMe : this.initScoreOpp;
      const s60 = is19 ? this.initScoreOpp : sMe;
      const r19 = this.limit - s19;
      const r60 = this.limit - s60;
      const u19 = is19 ? uMe : oppU;
      const u60 = is19 ? oppU : uMe;
      if (r19 <= 0) return is19 ? 1.0 : 0.0;
      if (r60 <= 0) return is19 ? 0.0 : 1.0;

      const mt = this.mt;
      let w19;
      if (newQ === GOAL_19) {
        w19 = win19MatchValue(mt, r19, r60, u19, u60, nA);
      } else if (newQ === GOAL_60) {
        w19 = win60MatchValue(mt, r19, r60, u19, u60, nA);
      } else {
        const A = win19MatchValue(mt, r19, r60, u19, u60, nA);
        const B = win60MatchValue(mt, r19, r60, u19, u60, nA);
        const p = tbl.pMP[(oppIdx * 70 + newQ) * 100 + u19 * 10 + u60];
        const alpha = smoothPointSlope(mt, r19, r60, nA);
        if (alpha > 1e-6 && (A < 0.9999 || B > 0.0001)) {
          const j19 = this._readJHorizon(nA, true, oppIdx, GOAL_19, u19, u60);
          const j60 = this._readJHorizon(nA, true, oppIdx, GOAL_60, u19, u60);
          const j = this._readJHorizon(nA, true, oppIdx, newQ, u19, u60);
          const jEx = j - (j60 + p * (j19 - j60));
          w19 = B + p * (A - B) + alpha * jEx;
        } else {
          w19 = B + p * (A - B);
        }
        if (w19 < 0) w19 = 0;
        else if (w19 > 1) w19 = 1;
      }

      let valMe = is19 ? w19 : 1.0 - w19;
      if (this.oppInstantPlus3 && newQ !== GOAL_19 && newQ !== GOAL_60) {
        const d40 = Math.abs(newQ - BONUS_Q);
        if (d40 >= 1 && d40 <= 4) valMe -= 0.35;
        if (newQ <= 14 || newQ >= 65) valMe -= 0.30;
      }
      return valMe;
    }

    // Infinite mode (exact single-round minimax win probability P_MP)
    if (this.isMP) {
      let u = myU;
      let bonus = 0;
      if (newQ === BONUS_Q) {
        if (this._hitsInstantWin(curScoreMe + 3)) return 10.0;
        u = (myU + 1) % 10;
      }
      const u19 = is19 ? u : oppU;
      const u60 = is19 ? oppU : u;
      const p19 = tbl.pMP[(oppIdx * 70 + newQ) * 100 + u19 * 10 + u60];
      const v = is19 ? p19 : 1.0 - p19;
      if (this.oppInstantPlus3 && newQ !== GOAL_19 && newQ !== GOAL_60) {
        const d40 = Math.abs(newQ - BONUS_Q);
        if (d40 >= 1 && d40 <= 4) bonus -= 0.35;
        if (newQ <= 14 || newQ >= 65) bonus -= 0.30;
      }
      return v + bonus;
    }

    // Finite-score non-MP mode: horizon-adaptive 5D multi-round J (gamma=0.90 <-> undiscounted gamma=1.000)
    let nA = effN;
    let u = myU;
    let pts = 0;
    if (newQ === BONUS_Q) {
      if (this._hitsInstantWin(curScoreMe + 3)) return 5000.0;
      pts = 3.0;
      u = (myU + 1) % 10;
      nA = Math.min(MAX_BONUS_FINITE, effN + this.activeMult);
    }
    let v = this._readJHorizon(nA, is19, oppIdx, newQ, u, oppU) + pts;
    if (this.oppInstantPlus3 && newQ !== GOAL_19 && newQ !== GOAL_60) {
      const d40 = Math.abs(newQ - BONUS_Q);
      if (d40 >= 1 && d40 <= 4) v -= 120.0;
      if (newQ <= 14 || newQ >= 65) v -= 100.0;
    }
    return v;
  }

  evalD20Locked(effN, is19, oppIdx, q, myU, oppU, sU) {
    const winConst = this.useDeepMode || this.useWMode ? 1.0 : this.isMP ? 10.0 : 5000.0;
    let bcPts;
    if (this.useDeepMode) {
      computePerSideSlopes(this.mt, this.turnR19, this.turnR60, Math.min(MAX_BONUS_FINITE, effN), this._slTmp);
      bcPts = is19 ? this._slTmp[0] : this._slTmp[1];
    } else {
      bcPts = this.useWMode || this.isMP ? 0.0 : 3.0;
    }
    let sum = 0;
    for (let v = 1; v <= 20; v++) {
      const isBon = v === 10 || v === 20;
      if (isBon && this._hitsInstantWin(sU + 3)) {
        sum += winConst;
        continue;
      }
      let nA = effN;
      let uA = myU;
      let sA = sU;
      let pts = 0;
      if (v === 10) {
        nA = Math.min(MAX_BONUS_FINITE, effN + this.activeMult);
        uA = (myU + 1) % 10;
        pts = bcPts;
        sA = sU + 3;
      } else if (v === 20) {
        nA = Math.min(MAX_BONUS_FINITE, (effN + this.activeMult) * 2);
        uA = (myU + 1) % 10;
        pts = bcPts;
        sA = sU + 3;
      }
      let best = -1e12;
      const qm = q - v;
      if (qm >= MIN_Q) {
        const vm = this.readVal(nA, is19, oppIdx, qm, uA, oppU, sA) + pts;
        if (vm > best) best = vm;
      }
      const qp = q + v;
      if (qp <= MAX_Q) {
        const vp = this.readVal(nA, is19, oppIdx, qp, uA, oppU, sA) + pts;
        if (vp > best) best = vp;
      }
      if (this.useDeepMode && best > 1.0) best = 1.0;
      sum += best;
    }
    return sum * 0.05;
  }

  evalD20Open(effN, is19, oppIdx, q, myU, oppU, sU) {
    const winConst = this.useDeepMode || this.useWMode ? 1.0 : this.isMP ? 10.0 : 5000.0;
    let bcPts;
    if (this.useDeepMode) {
      computePerSideSlopes(this.mt, this.turnR19, this.turnR60, Math.min(MAX_BONUS_FINITE, effN), this._slTmp);
      bcPts = is19 ? this._slTmp[0] : this._slTmp[1];
    } else {
      bcPts = this.useWMode || this.isMP ? 0.0 : 3.0;
    }
    let cachedBC = 0;
    let hasBC = false;
    let sum = 0;

    for (let v = 1; v <= 20; v++) {
      const isBon = v === 10 || v === 20;
      if (isBon && this._hitsInstantWin(sU + 3)) {
        sum += winConst;
        continue;
      }
      let nA = effN;
      let uA = myU;
      let sA = sU;
      let pts = 0;
      if (v === 10) {
        nA = Math.min(MAX_BONUS_FINITE, effN + this.activeMult);
        uA = (myU + 1) % 10;
        pts = bcPts;
        sA = sU + 3;
      } else if (v === 20) {
        nA = Math.min(MAX_BONUS_FINITE, (effN + this.activeMult) * 2);
        uA = (myU + 1) % 10;
        pts = bcPts;
        sA = sU + 3;
      }

      const qm = q - v;
      let vm;
      if (qm < MIN_Q) {
        if (this._hitsInstantWin(sA + 3)) vm = winConst;
        else if (nA === effN) {
          if (!hasBC) {
            cachedBC =
              bcPts +
              this.evalD20Locked(
                Math.min(MAX_BONUS_FINITE, effN + this.activeMult),
                is19,
                oppIdx,
                q,
                (myU + 1) % 10,
                oppU,
                sU + 3
              );
            if (this.useDeepMode && cachedBC > 1.0) cachedBC = 1.0;
            hasBC = true;
          }
          vm = cachedBC;
        } else {
          vm =
            bcPts +
            this.evalD20Locked(
              Math.min(MAX_BONUS_FINITE, nA + this.activeMult),
              is19,
              oppIdx,
              q,
              (uA + 1) % 10,
              oppU,
              sA + 3
            );
          if (this.useDeepMode && vm > 1.0) vm = 1.0;
        }
      } else {
        vm = this.readVal(nA, is19, oppIdx, qm, uA, oppU, sA);
      }

      const qp = q + v;
      let vp;
      if (qp > MAX_Q) {
        if (this._hitsInstantWin(sA + 3)) vp = winConst;
        else if (nA === effN) {
          if (!hasBC) {
            cachedBC =
              bcPts +
              this.evalD20Locked(
                Math.min(MAX_BONUS_FINITE, effN + this.activeMult),
                is19,
                oppIdx,
                q,
                (myU + 1) % 10,
                oppU,
                sU + 3
              );
            if (this.useDeepMode && cachedBC > 1.0) cachedBC = 1.0;
            hasBC = true;
          }
          vp = cachedBC;
        } else {
          vp =
            bcPts +
            this.evalD20Locked(
              Math.min(MAX_BONUS_FINITE, nA + this.activeMult),
              is19,
              oppIdx,
              q,
              (uA + 1) % 10,
              oppU,
              sA + 3
            );
          if (this.useDeepMode && vp > 1.0) vp = 1.0;
        }
      } else {
        vp = this.readVal(nA, is19, oppIdx, qp, uA, oppU, sA);
      }

      let bst = (vm > vp ? vm : vp) + pts;
      if (this.useDeepMode && bst > 1.0) bst = 1.0;
      sum += bst;
    }
    return sum * 0.05;
  }

  solveTurn(is19, q, curScoreMe, oppU) {
    const oppIdx = is19 ? 1 : 0;
    const curU = UNDO_STACKS_BY_ONES[curScoreMe % 10];
    const winConst = this.useDeepMode || this.useWMode ? 1.0 : this.isMP ? 10.0 : 5000.0;
    const bcPts = this.useDeepMode ? this.curDeepP3 : this.useWMode || this.isMP ? 0.0 : 3.0;
    const nextN = Math.min(MAX_BONUS_FINITE, this.activeEffN + this.activeMult);
    const next2N = Math.min(MAX_BONUS_FINITE, nextN + this.activeMult);

    for (let u = 0; u < 10; u++) {
      const sU = curScoreMe - 3 * Math.max(0, curU - u);
      const uPrev = (u + 9) % 10;
      const sUNext = curScoreMe - 3 * Math.max(0, curU - uPrev) + 3;
      let vbc = this._hitsInstantWin(sU + 3)
        ? winConst
        : bcPts + this.evalD20Locked(nextN, is19, oppIdx, q, (u + 1) % 10, oppU, sU + 3);
      if (this.useDeepMode && vbc > 1.0) vbc = 1.0;
      this.vBC[u] = vbc;

      let vBCNext = this._hitsInstantWin(sUNext + 3)
        ? winConst
        : bcPts + this.evalD20Locked(next2N, is19, oppIdx, q, (u + 1) % 10, oppU, sUNext + 3);
      if (this.useDeepMode && vBCNext > 1.0) vBCNext = 1.0;

      this.vD20Open[u] = this.evalD20Open(this.activeEffN, is19, oppIdx, q, u, oppU, sU);
      this.vD20OpenNext[u] = this.evalD20Open(nextN, is19, oppIdx, q, u, oppU, sUNext);

      const row = u * 13;
      for (let step = 1; step <= 12; step++) {
        const qm = q - step;
        const qp = q + step;
        const vm = qm < MIN_Q ? this.vBC[u] : this.readVal(this.activeEffN, is19, oppIdx, qm, u, oppU, sU);
        const vp = qp > MAX_Q ? this.vBC[u] : this.readVal(this.activeEffN, is19, oppIdx, qp, u, oppU, sU);
        this.opStep[row + step] = vp >= vm ? vp : vm;

        const vm1 = qm < MIN_Q ? vBCNext : this.readVal(nextN, is19, oppIdx, qm, u, oppU, sUNext);
        const vp1 = qp > MAX_Q ? vBCNext : this.readVal(nextN, is19, oppIdx, qp, u, oppU, sUNext);
        this.opStepNext[row + step] = vp1 >= vm1 ? vp1 : vm1;
      }
    }

    this._solveDie(12, this.vD20Open, this.d12Pre1, this.d12Post1No, this.d12Pre2, curScoreMe, curU);
    this._solveDie(8, this.d12Pre1, this.d8Pre1, this.d8Post1No, this.d8Pre2, curScoreMe, curU);
    this._solveDie(4, this.d8Pre1, this.d4Pre1, this.d4Post1No, this.d4Pre2, curScoreMe, curU);
  }

  _solveDie(d, nextPre1, pre1, post1No, pre2, curScoreMe, curU) {
    const invD = 1 / d;
    const undoCost = this.useDeepMode ? this.curDeepUC : this.useWMode ? 1e-5 : this.isMP ? 0.002 : 3.0;
    const pts3 = this.useDeepMode ? this.curDeepP3 : this.useWMode || this.isMP ? 0.0 : 3.0;
    const winConst = this.useDeepMode || this.useWMode ? 1.0 : this.isMP ? 10.0 : 5000.0;
    const clamp1 = this.useDeepMode;

    for (let u = 0; u < 10; u++) {
      const sU = curScoreMe - 3 * Math.max(0, curU - u);
      const undoPre1 = u > 0 ? pre1[u - 1] - undoCost : -1e12;
      let sum1 = 0;

      for (let o1 = 1; o1 <= d; o1++) {
        const idx = o1 * 10 + u;
        if (d === 12 && o1 === 10) {
          if (this._hitsInstantWin(sU + 3)) {
            pre2[idx] = winConst;
            post1No[idx] = winConst;
            sum1 += winConst;
            continue;
          }
          const u10 = (u + 1) % 10;
          let op10 = pts3 + this.opStepNext[u10 * 13 + 10];
          if (clamp1 && op10 > 1.0) op10 = 1.0;
          const d20_10 = this.vD20OpenNext[u10];
          let sum2 = 0;
          for (let o2 = 1; o2 <= 12; o2++) {
            const s2 = o2 === 10 ? sU + 6 : sU + 3;
            if (this._hitsInstantWin(s2)) {
              sum2 += winConst;
              continue;
            }
            const u2 = o2 === 10 ? (u10 + 1) % 10 : u10;
            const p2 = o2 === 10 ? 2 * pts3 : pts3;
            let v2 =
              o2 >= 10
                ? (o2 === 10 ? this.vD20OpenNext[u2] : d20_10) + p2
                : this.opStepNext[u2 * 13 + (10 - o2)] + p2;
            if (clamp1 && v2 > 1.0) v2 = 1.0;
            if (u2 > 0) {
              let vbBase = this.opStepNext[(u2 - 1) * 13 + 10] + p2;
              if (clamp1 && vbBase > 1.0) vbBase = 1.0;
              const vb = vbBase - undoCost;
              if (vb > v2) v2 = vb;
            }
            sum2 += v2;
          }
          const vp2 = sum2 * invD;
          pre2[idx] = vp2;
          const vNo = op10 > vp2 ? op10 : vp2;
          post1No[idx] = vNo;
          sum1 += u10 > 0 && u > 0 && pre1[u - 1] > vNo ? pre1[u - 1] : vNo;
          continue;
        }

        const undoPost1 = u > 0 ? post1No[o1 * 10 + (u - 1)] - undoCost : -1e12;
        let sum2b = 0;
        for (let o2 = 1; o2 < o1; o2++) {
          let v2;
          if (d === 12 && o2 === 10) {
            if (this._hitsInstantWin(sU + 3)) v2 = winConst;
            else {
              const u10 = (u + 1) % 10;
              v2 = pts3 + this.opStepNext[u10 * 13 + (o1 - 10)];
              if (clamp1 && v2 > 1.0) v2 = 1.0;
              if (u10 > 0 && undoPost1 > v2) v2 = undoPost1;
            }
          } else {
            v2 = this.opStep[u * 13 + (o1 - o2)];
            if (undoPost1 > v2) v2 = undoPost1;
          }
          sum2b += v2;
        }

        const promoCnt = d - o1 + 1;
        const promoV = nextPre1[u] > undoPost1 ? nextPre1[u] : undoPost1;
        if (d === 12 && o1 <= 10) {
          sum2b += (promoCnt - 1) * promoV;
          if (this._hitsInstantWin(sU + 3)) sum2b += winConst;
          else {
            const u10 = (u + 1) % 10;
            let v10 = pts3 + this.vD20OpenNext[u10];
            if (clamp1 && v10 > 1.0) v10 = 1.0;
            if (u10 > 0 && undoPost1 > v10) v10 = undoPost1;
            sum2b += v10;
          }
        } else {
          sum2b += promoCnt * promoV;
        }

        const vp2b = sum2b * invD;
        pre2[idx] = vp2b;
        const vOp1 = this.opStep[u * 13 + o1];
        const vNoB = vOp1 > vp2b ? vOp1 : vp2b;
        post1No[idx] = vNoB;
        sum1 += vNoB > undoPre1 ? vNoB : undoPre1;
      }
      pre1[u] = sum1 * invD;
    }
  }

  /**
   * Exact 2nd-roll EV on d12 AFTER o1 = 10 has already been rolled and its +3/+1 bonus applied.
   */
  evalD12Roll2From10(u, curScoreMe) {
    const undoCost = this.useDeepMode ? this.curDeepUC : this.useWMode ? 1e-5 : this.isMP ? 0.002 : 3.0;
    const pts3 = this.useDeepMode ? this.curDeepP3 : this.useWMode || this.isMP ? 0.0 : 3.0;
    const winConst = this.useDeepMode || this.useWMode ? 1.0 : this.isMP ? 10.0 : 5000.0;
    const clamp1 = this.useDeepMode;
    const undoOp10 = u > 0 ? this.opStep[(u - 1) * 13 + 10] - undoCost : -1e12;
    let sum2 = 0;
    for (let o2 = 1; o2 <= 12; o2++) {
      if (o2 === 10) {
        if (this._hitsInstantWin(curScoreMe + 3)) {
          sum2 += winConst;
        } else {
          const u10 = (u + 1) % 10;
          let v10 = pts3 + this.vD20OpenNext[u10];
          if (clamp1 && v10 > 1.0) v10 = 1.0;
          if (u10 > 0) {
            let vbBase = pts3 + this.opStepNext[(u10 - 1) * 13 + 10];
            if (clamp1 && vbBase > 1.0) vbBase = 1.0;
            const vb = vbBase - undoCost;
            if (vb > v10) v10 = vb;
          }
          sum2 += v10;
        }
      } else if (o2 > 10) {
        const vp = this.vD20Open[u];
        sum2 += vp > undoOp10 ? vp : undoOp10;
      } else {
        const vo = this.opStep[u * 13 + (10 - o2)];
        sum2 += vo > undoOp10 ? vo : undoOp10;
      }
    }
    return sum2 / 12;
  }

  evalD12Post1From10(u, curScoreMe) {
    const vOp = this.opStep[u * 13 + 10];
    const vR2 = this.evalD12Roll2From10(u, curScoreMe);
    return vOp > vR2 ? vOp : vR2;
  }
}

const sharedSolver = new TurnSolver();

/**
 * ExactMatch-ProbAI between-round x2 decision.
 * Uses exact universal match win probability W(r19, r60, u19, u60, mult) across 300/600/900.
 * Called AFTER _swapSides(true), so winnerIs19Now indicates the winner's side for the NEXT round.
 */
export function decideProbAiX2(state, winnerIs19Now) {
  if (state.infiniteMode) return false;
  const mt = getMatchTables();
  const snap = state.roundSnapshot;
  const myPostScore = winnerIs19Now ? state.score19 : state.score60;
  const oppScore = winnerIs19Now ? state.score60 : state.score19;
  const preWinScore = snap ? snap.preWinScore : Math.max(0, myPostScore - state.bonusN * 10);
  const limit = state.targetC * 100;

  const rTake = limit - myPostScore;
  if (rTake <= 0) return false;
  const rX2 = limit - (preWinScore + 9);
  const rOpp = limit - oppScore;

  const myU = UNDO_STACKS_BY_ONES[preWinScore % 10];
  const myUX2 = (myU + 3) % 10;
  const oppU = UNDO_STACKS_BY_ONES[oppScore % 10];

  const wTake = winnerIs19Now
    ? getMatchFullW(mt, rTake, rOpp, myU, oppU, 1)
    : 1.0 - getMatchFullW(mt, rOpp, rTake, oppU, myU, 1);
  const wX2 =
    rX2 <= 0
      ? 1.0
      : winnerIs19Now
        ? getMatchFullW(mt, rX2, rOpp, myUX2, oppU, 2)
        : 1.0 - getMatchFullW(mt, rOpp, rX2, oppU, myUX2, 2);

  return wX2 > wTake;
}

/**
 * Execute one full turn of ExactMatch-ProbAI (Lv4).
 * Uses universal finite-score win table W(r19, r60, mult) + horizon-adaptive 5D Markov Game tables
 * (gamma=0.90 <-> undiscounted gamma=1.000) + exact ALL-MP & intra-turn Bellman DP (< 0.2ms/turn).
 */
export async function executeProbAiTurn(engine, signal) {
  const state = engine.state;

  state.inputLocked = true;
  engine.render();
  await engine.delay(Math.floor((engine.getStepTs('turn_start') * 3) / 2), signal);
  if (signal.aborted) return;

  const tbl = getProbTables();
  const mt = getMatchTables();
  const eg = getEndgameTables();
  const solver = sharedSolver;
  solver.tbl = tbl;
  solver.mt = mt;
  solver.eg = eg;

  const is19 = state.aiOn19Side;
  const oppIdx = is19 ? 1 : 0;
  const initScoreMe = is19 ? state.score19 : state.score60;
  const initScoreOpp = is19 ? state.score60 : state.score19;
  const oppU = UNDO_STACKS_BY_ONES[initScoreOpp % 10];
  const isInfinite = Boolean(state.infiniteMode);
  const limit = isInfinite ? 999999 : state.targetC * 100;
  const activeMult = state.slots.S3R7 === RECT.R7A2 ? 2 : 1;

  const refreshContext = (scoreMe) => {
    const effN = Math.min(MAX_BONUS_FINITE, state.bonusN * activeMult);
    const effPot = effN * 10;
    const meMP = scoreMe + effPot >= limit || scoreMe + effPot >= 1000;
    const oppMP = initScoreOpp + effPot >= limit || initScoreOpp + effPot >= 1000;
    const r19 = limit - (is19 ? scoreMe : initScoreOpp);
    const r60 = limit - (is19 ? initScoreOpp : scoreMe);
    const rMin = r19 < r60 ? r19 : r60;

    // ExactMatch-V2 (Approach A) Deep 5D W-Bellman zone:
    // All Asymmetric-MP (meMP != oppMP) + Near-MP Endgame (mult=1: rMin<=65, mult=2: rMin<=260)
    // Double-MP stays on exact ALL-MP live W; Far Non-MP uses J90<->J100; Infinite uses P_MP.
    const useDeep =
      !isInfinite &&
      !(meMP && oppMP) &&
      (meMP || oppMP || (activeMult === 2 ? rMin <= 260 : rMin <= 65));

    solver.isInfinite = isInfinite;
    solver.limit = limit;
    solver.initScoreOpp = initScoreOpp;
    solver.activeMult = activeMult;
    solver.activeEffN = effN;
    solver.oppInstantPlus3 = !isInfinite && (initScoreOpp + 3 >= limit || initScoreOpp + 3 >= 1000);
    solver.useDeepMode = useDeep;
    solver.isMP = isInfinite || meMP || oppMP;
    solver.useWMode = !isInfinite && !useDeep && (meMP || oppMP);
    solver.turnW100 = isInfinite ? 0.0 : getHorizonWeight(r19, r60);

    if (useDeep) {
      solver._setupDeepCorners(r19, r60, activeMult, is19, oppU);
      computePerSideSlopes(mt, r19, r60, effN, solver._slTmp);
      const p3 = is19 ? solver._slTmp[0] : solver._slTmp[1];
      solver.curDeepP3 = p3;
      solver.curDeepUC = p3 > 1e-5 ? p3 : 1e-5;
    }

    solver.solveTurn(is19, state.Q, scoreMe, oppU);
  };

  refreshContext(initScoreMe);
  let curBonusRef = state.bonusN;

  for (let guard = 0; guard < 40; guard++) {
    if (signal.aborted || state.gameEnded || engine.isMatchScoreReached()) break;

    const scoreMe = is19 ? state.score19 : state.score60;
    const u = UNDO_STACKS_BY_ONES[scoreMe % 10];
    const canUndo = (state.enabled.C10 || state.enabled.C11) && scoreMe % 10 > 0;
    const isOnRiggedBlueDie =
      state.twinsMode &&
      ((state.lastDiceType === 4 && state.twinsBlueIdx === 0) ||
        (state.lastDiceType === 8 && state.twinsBlueIdx === 1) ||
        (state.lastDiceType === 12 && state.twinsBlueIdx === 2));

    if (state.bonusN !== curBonusRef) {
      curBonusRef = state.bonusN;
      refreshContext(scoreMe);
    }

    let undoCost;
    if (solver.useDeepMode) {
      const effPotNow = solver.activeEffN * 10;
      undoCost =
        scoreMe + effPotNow >= limit && scoreMe - 3 + effPotNow < limit ? 0.5 : solver.curDeepUC;
    } else {
      undoCost = solver.useWMode ? 1e-5 : solver.isMP ? 0.002 : 3.0;
    }

    // Case 1: Neither '-' (C3) nor '+' (C4) enabled (start of turn, promotion, or BC -> d20)
    if (!state.enabled.C3 && !state.enabled.C4) {
      // Check if undoing an unwanted promotion back to POST_1(o1, u-1) is strictly superior
      if (canUndo && !isOnRiggedBlueDie && state.lastDiceType > 0 && !state.bcTriggered && u > 0) {
        let vPromo = 0;
        let vUndo = -1e12;
        if (state.enabled.C6 && state.lastDiceType === 4) {
          vPromo = solver.d8Pre1[u];
          vUndo = solver.d4Post1No[state.dice.d4.o1 * 10 + (u - 1)] - undoCost;
        } else if (state.enabled.C7 && state.lastDiceType === 8) {
          vPromo = solver.d12Pre1[u];
          vUndo = solver.d8Post1No[state.dice.d8.o1 * 10 + (u - 1)] - undoCost;
        } else if (state.enabled.C8 && state.lastDiceType === 12) {
          vPromo = solver.vD20Open[u];
          const o1 = state.dice.d12.o1;
          vUndo =
            (o1 === 10
              ? solver.evalD12Post1From10(u - 1, scoreMe - 3)
              : solver.d12Post1No[o1 * 10 + (u - 1)]) - undoCost;
        }
        if (vUndo > vPromo + 1e-7) {
          engine.actionUndoActive();
          engine.setAiSlot(9);
          await engine.postActionUpdate(signal);
          engine.render();
          await engine.delay(engine.getStepTs('undo'), signal);
          continue;
        }
      }

      // Roll the enabled die
      if (state.enabled.C5) {
        engine.actionC5(true);
        engine.setAiSlot(5);
      } else if (state.enabled.C6) {
        engine.actionC6(true);
        engine.setAiSlot(6);
      } else if (state.enabled.C7) {
        engine.actionC7(true);
        engine.setAiSlot(7);
      } else if (state.enabled.C8) {
        await engine.actionC8(true, signal);
        engine.setAiSlot(8);
      } else {
        break;
      }

      await engine.postActionUpdate(signal);
      engine.render();
      await engine.delay(engine.getStepTs('roll'), signal);
      continue;
    }

    // Case 2: d20 active (must pick legal '-' or '+')
    if (state.lastDiceType === 20) {
      const step = state.Qn0;
      let vm = -1e12;
      let vp = -1e12;
      if (state.enabled.C3) {
        const qm = state.Q - step;
        vm = qm < MIN_Q ? solver.vBC[u] : solver.readVal(solver.activeEffN, is19, oppIdx, qm, u, oppU, scoreMe);
      }
      if (state.enabled.C4) {
        const qp = state.Q + step;
        vp = qp > MAX_Q ? solver.vBC[u] : solver.readVal(solver.activeEffN, is19, oppIdx, qp, u, oppU, scoreMe);
      }
      const choosePlus = state.enabled.C4 && (!state.enabled.C3 || vp >= vm);
      if (choosePlus) {
        engine.setAiSlot(4);
        engine.render();
        await engine.actionC4(signal, true);
      } else {
        engine.setAiSlot(3);
        engine.render();
        await engine.actionC3(signal, true);
      }
      await engine.postActionUpdate(signal);
      engine.render();
      if (signal.aborted || state.gameEnded || engine.isMatchScoreReached()) break;
      if (state.bcTriggered) {
        await engine.delay(engine.getStepTs('bc'), signal);
        continue;
      }
      break;
    }

    // Case 3: d4, d8, or d12 with usable Qn0 -> compare Op(-/+), Roll2 (if diceSecondRoll), Undo
    const stp = state.Qn0;
    const vM =
      state.Q - stp < MIN_Q
        ? solver.vBC[u]
        : solver.readVal(solver.activeEffN, is19, oppIdx, state.Q - stp, u, oppU, scoreMe);
    const vP =
      state.Q + stp > MAX_Q
        ? solver.vBC[u]
        : solver.readVal(solver.activeEffN, is19, oppIdx, state.Q + stp, u, oppU, scoreMe);
    const choosePlus = vP >= vM;
    const vOp = choosePlus ? vP : vM;

    let vRoll2 = -1e12;
    let vUndoAct = -1e12;

    if (state.diceSecondRoll) {
      const o1 = stp;
      if (state.lastDiceType === 4) {
        vRoll2 = solver.d4Pre2[o1 * 10 + u];
        if (canUndo && !isOnRiggedBlueDie && u > 0) vUndoAct = solver.d4Pre1[u - 1] - undoCost;
      } else if (state.lastDiceType === 8) {
        vRoll2 = solver.d8Pre2[o1 * 10 + u];
        if (canUndo && !isOnRiggedBlueDie && u > 0) vUndoAct = solver.d8Pre1[u - 1] - undoCost;
      } else if (state.lastDiceType === 12) {
        vRoll2 = o1 === 10 ? solver.evalD12Roll2From10(u, scoreMe) : solver.d12Pre2[o1 * 10 + u];
        if (canUndo && !isOnRiggedBlueDie && u > 0 && o1 !== 10) vUndoAct = solver.d12Pre1[u - 1] - undoCost;
      }
    } else if (canUndo && !isOnRiggedBlueDie && u > 0) {
      if (state.lastDiceType === 4) vUndoAct = solver.d4Post1No[state.dice.d4.o1 * 10 + (u - 1)] - undoCost;
      else if (state.lastDiceType === 8) vUndoAct = solver.d8Post1No[state.dice.d8.o1 * 10 + (u - 1)] - undoCost;
      else if (state.lastDiceType === 12) {
        const o1 = state.dice.d12.o1;
        vUndoAct =
          (o1 === 10
            ? solver.evalD12Post1From10(u - 1, scoreMe - 3)
            : solver.d12Post1No[o1 * 10 + (u - 1)]) - undoCost;
      }
    }

    if (vUndoAct > vOp + 1e-7 && vUndoAct > vRoll2 + 1e-7) {
      engine.actionUndoActive();
      engine.setAiSlot(9);
      await engine.postActionUpdate(signal);
      engine.render();
      await engine.delay(engine.getStepTs('undo'), signal);
      continue;
    }

    if (vRoll2 > vOp + 1e-7) {
      if (state.enabled.C5) {
        engine.actionC5(true);
        engine.setAiSlot(5);
      } else if (state.enabled.C6) {
        engine.actionC6(true);
        engine.setAiSlot(6);
      } else if (state.enabled.C7) {
        engine.actionC7(true);
        engine.setAiSlot(7);
      } else {
        break;
      }
      await engine.postActionUpdate(signal);
      engine.render();
      await engine.delay(engine.getStepTs('roll'), signal);
      continue;
    }

    // Execute optimal operation (- or +, which may trigger BC -> d20)
    if (choosePlus) {
      engine.setAiSlot(4);
      engine.render();
      await engine.actionC4(signal, true);
    } else {
      engine.setAiSlot(3);
      engine.render();
      await engine.actionC3(signal, true);
    }
    await engine.postActionUpdate(signal);
    engine.render();
    if (signal.aborted || state.gameEnded || engine.isMatchScoreReached()) break;

    if (state.bcTriggered) {
      await engine.delay(engine.getStepTs('bc'), signal);
      continue;
    }
    break;
  }

  if (signal.aborted) return;

  if (state.gameEnded) {
    state.inputLocked = false;
    state.aiTurnPending = false;
    engine.render();
    return;
  }

  if (state.aiColor === 'B') engine.setAiSlot(2);
  else engine.setAiSlot(1);

  await engine.delay(engine.getStepTs('turn_end'), signal);
  if (signal.aborted) return;

  state.inputLocked = false;
  await engine.postActionUpdate(signal);
  engine.render();

  state.aiTurnPending = false;

  if (state.botMode && !state.gameEnded && !state.nextRoundReady) {
    engine.setBothAiIdle();
    state.aiColor = state.aiColor === 'R' ? 'B' : 'R';
    state.aiOn19Side = !state.aiOn19Side;
    state.aiTurnPending = true;
  }
}
