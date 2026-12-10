// Enemy wave director: numbered waves built from a budget, then a steady trickle.
import { pickWeighted } from '../core/rng.js';

const SPAWN_ORDER = [0, 2, 1]; // melee in front, then heavy, ranged at the back
export const GUARDIAN = -1;

export function createWaves(plan) {
  return { plan, idx: 0, nextAt: plan.firstAt, queue: [], spawnT: 0, trickleT: plan.trickleEvery };
}

export function stepWaves(b, dt, spawn, emit) {
  const w = b.waves;
  const p = w.plan;
  if (w.idx < p.total && b.t >= w.nextAt) {
    const roster = b.enemy.roster;
    let budget = p.budgets[w.idx];
    const minCost = Math.min(...p.roles.map((r) => roster[r].cost));
    const q = [];
    let guard = 0;
    while (budget >= minCost && guard++ < 60) {
      const options = p.roles.filter((r) => roster[r].cost <= budget);
      const r = pickWeighted(b.rng, options, (i) => p.weights[i]);
      q.push(r);
      budget -= roster[r].cost;
    }
    q.sort((a, c) => SPAWN_ORDER.indexOf(a) - SPAWN_ORDER.indexOf(c));
    if (p.guardian && w.idx + 1 === p.total) q.push(GUARDIAN); // the Realm Guardian closes the final wave
    w.queue.push(...q);
    w.idx += 1;
    emit(b, { type: 'wave', n: w.idx, total: p.total, final: w.idx === p.total });
    w.nextAt = b.t + p.gap + q.length * p.spawnInterval;
  }
  if (w.queue.length) {
    w.spawnT -= dt;
    if (w.spawnT <= 0) {
      const next = w.queue.shift();
      if (next === GUARDIAN) spawn(b, 2, p.guardian, true);
      else spawn(b, next);
      w.spawnT = p.spawnInterval;
    }
  } else if (w.idx >= p.total) {
    w.trickleT -= dt;
    if (w.trickleT <= 0) {
      w.trickleT = p.trickleEvery;
      spawn(b, pickWeighted(b.rng, p.roles, (i) => p.weights[i]));
    }
  }
}
