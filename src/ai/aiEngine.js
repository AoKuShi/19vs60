import { MIN_Q, MAX_Q, GOAL_19, GOAL_60, AI_LV_PROB } from '../core/constants.js';
import { evaluateAiBreak } from './aiBreak.js';
import { runAiRerollLoop } from './aiReroll.js';
import { executeProbAiTurn } from './probAi.js';

export async function executeAiTurn(engine, signal) {
  if (engine.state.aiLv === AI_LV_PROB) {
    return executeProbAiTurn(engine, signal);
  }
  const state = engine.state;

  state.inputLocked = true;
  engine.render();
  await engine.delay(Math.floor((engine.getStepTs('turn_start') * 3) / 2), signal);
  if (signal.aborted) return;

  const is19 = state.aiOn19Side;
  const dir = is19 ? -1 : 1;
  const myGoal = is19 ? GOAL_19 : GOAL_60;
  const oppGoal = is19 ? GOAL_60 : GOAL_19;
  const oppScore = is19 ? state.score60 : state.score19;
  const oppTens = Math.floor(oppScore / 10);
  const oppOnes = oppScore % 10;
  const myOnes = (is19 ? state.score19 : state.score60) % 10;

  const Q = state.Q;
  const aiLv = state.aiLv;
  let pickOpposite = false;

  const rollStep = async (diceFn, aiSlotIdx) => {
    await diceFn(true);
    engine.setAiSlot(aiSlotIdx);
    await engine.postActionUpdate(signal);
    engine.render();
    const brk1 = evaluateAiBreak(state);
    await engine.delay(engine.getStepTs('roll'), signal);
    if (signal.aborted) return { abort: true };
    if (engine.isMatchScoreReached()) return { stop: true };
    if (brk1.triggered) {
      pickOpposite = brk1.pickOpposite;
      return { stop: true };
    }

    const rerollRes = await runAiRerollLoop(engine, signal);
    if (signal.aborted) return { abort: true };
    if (engine.isMatchScoreReached()) return { stop: true };
    if (rerollRes.breakTriggered) {
      pickOpposite = rerollRes.pickOpposite;
      return { stop: true };
    }
    return { stop: false };
  };

  const chooseDangerZoneDir = (stepVal) => {
    const distForward = (Q + dir * stepVal - oppGoal) * dir;
    const distBackward = (oppGoal - (Q - dir * stepVal)) * dir;
    if (distForward < distBackward) {
      pickOpposite = distForward <= 9;
    } else {
      pickOpposite = false;
    }
  };

  const chooseOvershootDir = (stepVal) => {
    const afterBack = Q - dir * stepVal;
    const rel = (afterBack - myGoal) * dir;
    if (rel >= -1 && rel <= 6) {
      pickOpposite = !(oppTens === state.targetC * 10 - 1 && oppOnes > 3);
    } else {
      pickOpposite = false;
    }
  };

  const distFromOpp = (Q - oppGoal) * dir;
  const distToMyGoal = (myGoal - Q) * dir;

  let zone = 'B';
  if (distFromOpp <= 2) zone = 'A';
  else if (distToMyGoal >= 1 && distToMyGoal <= 20) zone = 'C';
  else if (distToMyGoal < 0) zone = 'D';

  const runDiceChain = async () => {
    let r = await rollStep((ai) => engine.actionC5(ai), 5);
    if (r.abort || r.stop) return r;

    const g1 = state.dice.d4.o1;
    if (zone === 'A' && ((Q - dir * g1) < MIN_Q || (Q - dir * g1) > MAX_Q) && myOnes !== 7) {
      pickOpposite = true;
      return { stop: false };
    }

    let push4 = false;
    if (zone === 'C') {
      if (Q + dir * g1 === myGoal) return { stop: false };
      const over = (Q + dir * g1 - myGoal) * dir;
      push4 = (over >= 1 && over <= 3) || g1 <= 1 + aiLv;
    } else if (zone === 'D') {
      if (Q - dir * g1 === myGoal) {
        pickOpposite = true;
        return { stop: false };
      }
      const under = (myGoal - (Q - dir * g1)) * dir;
      push4 = (under >= 1 && under <= 3) || g1 <= 1 + aiLv;
    } else {
      push4 = g1 <= 1 + aiLv;
    }

    if (!push4) {
      if (zone === 'A') chooseDangerZoneDir(g1);
      else if (zone === 'D') chooseOvershootDir(g1);
      return { stop: false };
    }

    r = await rollStep((ai) => engine.actionC5(ai), 5);
    if (r.abort || r.stop) return r;

    const g2 = state.dice.d4.o2;
    if (g2 < g1) {
      const diff = g1 - g2;
      if (zone === 'A') chooseDangerZoneDir(diff);
      else if (zone === 'D') chooseOvershootDir(diff);
      return { stop: false };
    }

    r = await rollStep((ai) => engine.actionC6(ai), 6);
    if (r.abort || r.stop) return r;

    const i1 = state.dice.d8.o1;
    if (zone === 'A' && ((Q - dir * i1) < MIN_Q || (Q - dir * i1) > MAX_Q) && myOnes !== 7) {
      pickOpposite = true;
      return { stop: false };
    }

    let push8 = false;
    if (zone === 'C') {
      if (Q + dir * i1 === myGoal) return { stop: false };
      const over = (Q + dir * i1 - myGoal) * dir;
      push8 = (over >= 4 && over <= 7) || i1 <= 3 + aiLv;
    } else if (zone === 'D') {
      if (Q - dir * i1 === myGoal) {
        pickOpposite = true;
        return { stop: false };
      }
      const under = (myGoal - (Q - dir * i1)) * dir;
      push8 = (under >= 1 && under <= 7) || i1 <= 3 + aiLv;
    } else {
      push8 = i1 <= 3 + aiLv;
    }

    if (!push8) {
      if (zone === 'A') chooseDangerZoneDir(i1);
      else if (zone === 'D') chooseOvershootDir(i1);
      return { stop: false };
    }

    r = await rollStep((ai) => engine.actionC6(ai), 6);
    if (r.abort || r.stop) return r;

    const i2 = state.dice.d8.o2;
    if (i2 < i1) {
      const diff = i1 - i2;
      if (zone === 'A') chooseDangerZoneDir(diff);
      else if (zone === 'D') chooseOvershootDir(diff);
      return { stop: false };
    }

    r = await rollStep((ai) => engine.actionC7(ai), 7);
    if (r.abort || r.stop) return r;

    const k1 = state.dice.d12.o1;
    if (zone === 'A' && ((Q - dir * k1) < MIN_Q || (Q - dir * k1) > MAX_Q) && myOnes !== 7) {
      pickOpposite = true;
      const forwardDist = (Q + dir * k1 - oppGoal) * dir;
      if (forwardDist > 10) pickOpposite = false;
      return { stop: false };
    }

    let push12 = false;
    if (zone === 'C') {
      if (Q + dir * k1 === myGoal) return { stop: false };
      const over = (Q + dir * k1 - myGoal) * dir;
      push12 = (over >= 4 && over <= 11) || k1 <= 5 + aiLv;
    } else if (zone === 'D') {
      if (Q - dir * k1 === myGoal) {
        pickOpposite = true;
        return { stop: false };
      }
      const under = (myGoal - (Q - dir * k1)) * dir;
      push12 = (under >= 1 && under <= 11) || k1 <= 5 + aiLv;
    } else {
      push12 = k1 <= 5 + aiLv;
    }

    if (!push12) {
      if (zone === 'A') chooseDangerZoneDir(k1);
      else if (zone === 'D') chooseOvershootDir(k1);
      return { stop: false };
    }

    r = await rollStep((ai) => engine.actionC7(ai), 7);
    if (r.abort || r.stop) return r;

    const k2 = state.dice.d12.o2;
    if (k2 < k1) {
      const diff = k1 - k2;
      if (zone === 'A') chooseDangerZoneDir(diff);
      else if (zone === 'D') chooseOvershootDir(diff);
      return { stop: false };
    }

    r = await rollStep((ai) => engine.actionC8(ai, signal), 8);
    if (r.abort || r.stop) return r;

    const m1 = state.dice.d20.o1;
    if (zone === 'A') chooseDangerZoneDir(m1);
    else if (zone === 'D') chooseOvershootDir(m1);
    return { stop: false };
  };

  const chainRes = await runDiceChain();
  if (chainRes?.abort || signal.aborted) return;

  if (!engine.isMatchScoreReached()) {
    const chosenDeltaDir = pickOpposite ? -dir : dir;
    const executeOp = async (opDir) => {
      if (opDir > 0) {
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
    };

    const prevQ = state.Q;
    const prevQn0 = state.Qn0;
    const willBeBC = (prevQ + chosenDeltaDir * prevQn0) < MIN_Q || (prevQ + chosenDeltaDir * prevQn0) > MAX_Q;

    await executeOp(chosenDeltaDir);
    if (signal.aborted) return;

    if (!engine.isMatchScoreReached() && willBeBC) {
      await engine.delay(engine.getStepTs('bc'), signal);
      if (signal.aborted) return;

      await engine.actionC8(true, signal);
      engine.setAiSlot(8);
      await engine.postActionUpdate(signal);
      engine.render();
      await engine.delay(engine.getStepTs('roll'), signal);
      if (signal.aborted || engine.isMatchScoreReached()) return;

      const m1 = state.dice.d20.o1;
      let followDir;
      if (!pickOpposite) {
        const fwd = state.Q + dir * m1;
        const bwd = state.Q - dir * m1;
        followDir = (fwd < MIN_Q || fwd > MAX_Q || bwd === myGoal) ? -dir : dir;
      } else {
        const bwd = state.Q - dir * m1;
        if (bwd < MIN_Q || bwd > MAX_Q) {
          followDir = dir;
        } else {
          const distFwd = (state.Q + dir * m1 - oppGoal) * dir;
          const distBwd = (oppGoal - (state.Q - dir * m1)) * dir;
          followDir = distFwd < distBwd ? -dir : dir;
        }
      }

      await executeOp(followDir);
      if (signal.aborted) return;
    }
  }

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
