// Battle simulation. Pure logic, fixed time step, no DOM: runs in the browser and headless in Node.
import { BALANCE as B } from '../config/balance.js';
import { SKILLS } from '../config/skills.js';
import { mulberry32 } from '../core/rng.js';
import { createWaves, stepWaves } from './waves.js';

const W = B.world;
const M = B.merge;
export const FIXED_DT = 1 / 60;

export function createBattle(o) {
  return {
    mode: o.mode,
    eventType: o.eventType ?? null,
    timeWin: !!o.timeWin,
    dealt: 0,
    scene: o.scene,
    stage: o.stage ?? null,
    t: 0,
    over: false,
    result: null,
    reason: null,
    rng: mulberry32(o.seed ?? 1),
    record: o.record !== false,
    nextId: 1,
    units: [],
    projectiles: [],
    pending: [],
    events: [],
    player: {
      roster: o.player.roster,
      mana: o.player.manaStart,
      manaMax: o.player.manaMax,
      regen: o.player.regen,
      keepHp: o.player.keepHp,
      keepMax: o.player.keepHp,
      mergeOn: !!o.player.mergeOn,
      mergeBonus: o.player.mergeBonus ?? 1,
    },
    enemy: {
      roster: o.enemy.roster,
      keepHp: o.enemy.keepHp,
      keepMax: o.enemy.keepHp,
      merge: !!o.enemy.merge,
    },
    hasEnemyKeep: o.enemy.keepHp > 0,
    keepScale: o.keepScale ?? 1, // unit damage -> keep damage (keeps ignore realm number inflation)
    goldMult: o.gold.mult,
    keepGoldTotal: o.gold.keepTotal,
    winBonus: o.gold.winBonus,
    gold: 0,
    winGold: 0,
    kills: 0,
    merges: 0,
    spawns: 0,
    skillsUsed: 0,
    killTarget: o.killTarget ?? 0,
    timeLimit: o.timeLimit ?? B.timeLimit,
    skills: (o.skills || []).map((s) => ({ id: s.id, lv: s.lv, cd: 0, max: SKILLS[s.id].cooldown })),
    buffs: { rally: 0, rallyPct: 0, dome: 0, domePct: 0 },
    bonusUsed: false,
    waves: createWaves(o.waves),
  };
}

export function emit(b, e) {
  if (b.record) b.events.push(e);
}

function makeUnit(b, side, idx, x) {
  const def = (side === 0 ? b.player.roster : b.enemy.roster)[idx];
  const u = {
    id: b.nextId++,
    side,
    idx,
    def,
    tier: 1,
    count: 1,
    x,
    lane: b.rng() * 2 - 1,
    hp: def.hp,
    maxHp: def.hp,
    dmg: def.dmg,
    radius: def.radius,
    atkTimer: 0.3,
    rooted: 0,
    dead: false,
    state: 'walk',
    walkPhase: b.rng() * Math.PI * 2,
    atkAnim: 0,
    flash: 0,
    pop: 0,
    age: 0,
  };
  b.units.push(u);
  return u;
}

export function canSpawn(b, idx) {
  const def = b.player.roster[idx];
  return !b.over && !!def && def.unlocked && b.player.mana >= def.cost;
}

export function spawnPlayerUnit(b, idx) {
  if (!canSpawn(b, idx)) return false;
  b.player.mana -= b.player.roster[idx].cost;
  const u = makeUnit(b, 0, idx, W.playerSpawnX);
  b.spawns += 1;
  emit(b, { type: 'spawn', side: 0, id: u.id, x: u.x });
  return true;
}

function spawnEnemyUnit(b, idx, tier = 1, guardian = false) {
  const x = b.hasEnemyKeep ? W.enemySpawnX : W.dungeonSpawnX;
  const u = makeUnit(b, 1, idx, x);
  if (tier > 1) {
    const mult = M.tierMult[tier - 1];
    u.tier = tier;
    u.count = 2 ** (tier - 1);
    u.maxHp = u.hp = u.def.hp * mult;
    u.dmg = u.def.dmg * mult;
    u.radius = u.def.radius * M.radiusGrow ** (tier - 1);
    u.guardian = guardian;
  }
  emit(b, { type: 'spawn', side: 1, id: u.id, x, guardian });
}

export function setMerge(b, on) {
  b.player.mergeOn = !!on;
}

export function addBonusMana(b, amount) {
  if (b.bonusUsed || b.over) return false;
  b.bonusUsed = true;
  b.player.mana = Math.min(b.player.manaMax, b.player.mana + amount);
  emit(b, { type: 'bonusMana' });
  return true;
}

export function stepBattle(b, dt = FIXED_DT) {
  if (b.over) return;
  b.t += dt;
  const P = b.player;
  P.mana = Math.min(P.manaMax, P.mana + P.regen * dt);
  for (const s of b.skills) s.cd = Math.max(0, s.cd - dt);
  b.buffs.rally = Math.max(0, b.buffs.rally - dt);
  b.buffs.dome = Math.max(0, b.buffs.dome - dt);
  stepWaves(b, dt, spawnEnemyUnit, emit);
  stepPending(b);
  for (const u of b.units) if (!u.dead) updateUnit(b, u, dt);
  stepProjectiles(b, dt);
  if (P.mergeOn) doMerges(b, 0, false);
  if (b.enemy.merge) doMerges(b, 1, false);
  if (b.units.some((u) => u.dead)) b.units = b.units.filter((u) => !u.dead);
  checkEnd(b);
}

function keepGapFor(b, u) {
  if (u.side === 1) return u.x - u.radius - W.playerKeepX;
  return b.hasEnemyKeep ? W.enemyKeepX - u.x - u.radius : Infinity;
}

function updateUnit(b, u, dt) {
  u.age += dt;
  u.flash = Math.max(0, u.flash - dt);
  u.atkAnim = Math.max(0, u.atkAnim - dt);
  u.pop = Math.max(0, u.pop - dt);
  if (u.rooted > 0) {
    u.rooted -= dt;
    u.state = 'rooted';
    return;
  }
  const dir = u.side === 0 ? 1 : -1;
  const def = u.def;
  const rally = u.side === 0 && b.buffs.rally > 0 ? 1 + b.buffs.rallyPct : 1;

  let target = null;
  let bestGap = Infinity;
  for (const e of b.units) {
    if (e.dead || e.side === u.side) continue;
    const d = (e.x - u.x) * dir;
    if (d < -u.radius) continue;
    const gap = d - u.radius - e.radius;
    if (gap < bestGap) {
      bestGap = gap;
      target = e;
    }
  }
  const keepGap = keepGapFor(b, u);
  let attack = null;
  if (target && bestGap <= def.range) attack = target;
  else if (keepGap <= def.range) attack = 'keep';

  u.atkTimer -= dt;
  if (attack) {
    u.state = 'attack';
    if (u.atkTimer <= 0) {
      u.atkTimer = def.atkCd;
      u.atkAnim = 0.22;
      performAttack(b, u, attack, rally);
    }
    return;
  }
  u.state = 'walk';
  if (u.atkTimer < 0.15) u.atkTimer = 0.15;
  let move = def.speed * rally * dt;
  if (target) move = Math.min(move, Math.max(0, bestGap - def.range + 0.5));
  if (keepGap !== Infinity) move = Math.min(move, Math.max(0, keepGap - def.range + 0.5));
  if (u.side === 0 && !b.hasEnemyKeep) move = Math.min(move, Math.max(0, W.holdX - u.x));
  u.x += move * dir;
  u.walkPhase += move * 0.22;
}

function performAttack(b, u, tgt, rally) {
  const dmg = u.dmg * rally;
  const dir = u.side === 0 ? 1 : -1;
  if (u.def.role === 'ranged') {
    b.projectiles.push({
      side: u.side,
      x: u.x + dir * u.radius,
      sx: u.x + dir * u.radius,
      lane: u.lane,
      target: tgt === 'keep' ? null : tgt.id,
      keep: tgt === 'keep',
      dmg,
      speed: u.def.projSpeed,
      kind: u.def.proj,
      palette: u.def.palette,
      shadow: u.def.shadow,
      tier: u.tier,
      h0: u.radius * 1.7,
      frac: 0,
      done: false,
    });
    emit(b, { type: 'shoot', side: u.side, x: u.x, id: u.id });
    return;
  }
  if (tgt === 'keep') {
    damageKeep(b, u.side === 0 ? 1 : 0, dmg);
  } else {
    damageUnit(b, tgt, dmg);
    if (u.def.splash) {
      for (const e of b.units) {
        if (!e.dead && e !== tgt && e.side !== u.side && Math.abs(e.x - tgt.x) <= u.def.splash) damageUnit(b, e, dmg * u.def.splashPct);
      }
    }
  }
  emit(b, { type: 'attack', side: u.side, role: u.def.role, x: u.x + dir * u.radius, lane: u.lane, id: u.id });
}

function findUnit(b, id) {
  for (const u of b.units) if (u.id === id && !u.dead) return u;
  return null;
}

function stepProjectiles(b, dt) {
  if (!b.projectiles.length) return;
  for (const p of b.projectiles) {
    let tx;
    let tu = null;
    if (p.keep) {
      tx = p.side === 0 ? W.enemyKeepX + 12 : W.playerKeepX - 12;
    } else {
      tu = findUnit(b, p.target);
      if (!tu) {
        p.done = true;
        emit(b, { type: 'fizzle', x: p.x, lane: p.lane, kind: p.kind });
        continue;
      }
      tx = tu.x;
      p.lane += (tu.lane - p.lane) * Math.min(1, dt * 6);
    }
    const dx = tx - p.x;
    const step = p.speed * dt;
    const span = Math.max(1, Math.abs(tx - p.sx));
    if (Math.abs(dx) <= step) {
      p.x = tx;
      p.done = true;
      if (p.keep) damageKeep(b, p.side === 0 ? 1 : 0, p.dmg);
      else damageUnit(b, tu, p.dmg);
      emit(b, { type: 'impact', x: tx, lane: p.lane, kind: p.kind, side: p.side });
    } else {
      p.x += Math.sign(dx) * step;
    }
    p.frac = Math.min(1, Math.abs(p.x - p.sx) / span);
  }
  b.projectiles = b.projectiles.filter((p) => !p.done);
}

function damageUnit(b, t, amount) {
  if (!t || t.dead) return;
  if (t.side === 0 && b.buffs.dome > 0) amount *= 1 - b.buffs.domePct;
  t.hp -= amount;
  t.flash = 0.12;
  emit(b, { type: 'hit', side: t.side, x: t.x, lane: t.lane, amount, id: t.id });
  if (t.hp <= 0) killUnit(b, t);
}

function killUnit(b, t) {
  t.dead = true;
  t.hp = 0;
  emit(b, { type: 'death', side: t.side, x: t.x, lane: t.lane, def: t.def, tier: t.tier, radius: t.radius });
  if (t.side === 1) {
    b.kills += t.count;
    const g = t.def.bounty * t.count * b.goldMult;
    if (g > 0) {
      b.gold += g;
      emit(b, { type: 'gold', x: t.x, lane: t.lane, amount: g });
    }
  }
}

function damageKeep(b, owner, amount) {
  amount *= b.keepScale;
  if (owner === 0) {
    if (b.buffs.dome > 0) amount *= 1 - b.buffs.domePct;
    b.player.keepHp = Math.max(0, b.player.keepHp - amount);
    emit(b, { type: 'keepHit', side: 0, amount });
    return;
  }
  if (!b.hasEnemyKeep) return;
  const before = b.enemy.keepHp;
  b.enemy.keepHp = Math.max(0, before - amount);
  const dealt = before - b.enemy.keepHp;
  b.dealt += dealt;
  const g = b.keepGoldTotal * (dealt / b.enemy.keepMax) * b.goldMult;
  if (g > 0) b.gold += g;
  emit(b, { type: 'keepHit', side: 1, amount: dealt, gold: g });
}

function tierMult(b, side, tier) {
  const base = M.tierMult[tier - 1];
  return side === 0 && tier > 1 ? base * b.player.mergeBonus : base;
}

// Merge touching pairs of the same unit type and tier. `force` ignores distance (Fusion Pulse).
export function doMerges(b, side, force) {
  let merged = 0;
  const list = b.units.filter((u) => !u.dead && u.side === side && u.tier < M.maxTier);
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.dead || a.tier >= M.maxTier) continue;
    for (let j = i + 1; j < list.length; j++) {
      const c = list[j];
      if (c.dead || c.idx !== a.idx || c.tier !== a.tier) continue;
      if (!force && Math.abs(c.x - a.x) > M.contact) continue;
      mergePair(b, a, c);
      merged += 1;
      break;
    }
  }
  return merged;
}

function mergePair(b, a, c) {
  const dir = a.side === 0 ? 1 : -1;
  const keep = (a.x - c.x) * dir >= 0 ? a : c;
  const gone = keep === a ? c : a;
  const tier = keep.tier + 1;
  const mult = tierMult(b, keep.side, tier);
  const newMax = keep.def.hp * mult;
  keep.hp = Math.min(newMax, (a.hp + c.hp) * M.heal);
  keep.maxHp = newMax;
  keep.dmg = keep.def.dmg * mult;
  keep.tier = tier;
  keep.count = a.count + c.count;
  keep.radius = keep.def.radius * M.radiusGrow ** (tier - 1);
  keep.pop = 0.45;
  gone.dead = true;
  gone.merged = true;
  if (keep.side === 0) b.merges += 1;
  emit(b, { type: 'merge', side: keep.side, x: keep.x, lane: keep.lane, tier, id: keep.id, fromX: gone.x, fromLane: gone.lane });
}

export function castSkill(b, i) {
  const s = b.skills[i];
  if (!s || s.cd > 0 || b.over) return false;
  const def = SKILLS[s.id];
  const v = def.value(s.lv);
  s.cd = def.cooldown;
  b.skillsUsed += 1;
  switch (s.id) {
    case 'rootbind':
      for (const u of b.units) if (!u.dead && u.side === 1) u.rooted = Math.max(u.rooted, v);
      break;
    case 'starfall': {
      const n = def.count(s.lv);
      const ref = b.player.roster[0].dmg;
      for (let k = 0; k < n; k++) b.pending.push({ at: b.t + 0.2 + k * 0.12, kind: 'star', dmg: ref * v });
      break;
    }
    case 'rallyhorn':
      b.buffs.rally = def.duration;
      b.buffs.rallyPct = v;
      break;
    case 'manasurge':
      b.player.mana = Math.min(b.player.manaMax, b.player.mana + v);
      break;
    case 'fusionpulse': {
      let pass = 0;
      while (doMerges(b, 0, true) > 0 && ++pass < 3);
      for (const u of b.units) if (!u.dead && u.side === 0) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * v);
      break;
    }
    case 'guardiandome':
      b.buffs.dome = v;
      b.buffs.domePct = def.reduce;
      break;
    default:
      break;
  }
  emit(b, { type: 'skill', id: s.id, slot: i });
  return true;
}

function stepPending(b) {
  if (!b.pending.length) return;
  const keep = [];
  for (const p of b.pending) {
    if (p.at > b.t) {
      keep.push(p);
      continue;
    }
    if (p.kind === 'star') {
      const foes = b.units.filter((u) => !u.dead && u.side === 1);
      if (foes.length) {
        const t = foes[Math.floor(b.rng() * foes.length)];
        emit(b, { type: 'star', x: t.x, lane: t.lane });
        damageUnit(b, t, p.dmg);
      } else if (b.hasEnemyKeep) {
        emit(b, { type: 'star', x: W.enemyKeepX + 30, lane: 0 });
        damageKeep(b, 1, p.dmg * 0.5);
      }
    }
  }
  b.pending = keep;
}

function checkEnd(b) {
  if (b.over) return;
  if (b.player.keepHp <= 0) finish(b, 'lose', 'keep');
  else if (b.hasEnemyKeep && b.enemy.keepHp <= 0) finish(b, 'win', 'keep');
  else if (b.killTarget && b.kills >= b.killTarget) finish(b, 'win', 'kills');
  else if (b.t >= b.timeLimit) finish(b, b.timeWin ? 'win' : 'lose', 'time');
}

export function finish(b, result, reason) {
  if (b.over) return;
  b.over = true;
  b.result = result;
  b.reason = reason;
  if (result === 'win' && b.winBonus > 0) {
    b.winGold = b.winBonus * b.goldMult;
    b.gold += b.winGold;
  } else if (result === 'lose' && reason !== 'retreat' && b.winBonus > 0) {
    // losing still pays: a share of the victory bonus that grows with how long you held out
    b.lossGold = b.winBonus * B.gold.lossShare * Math.min(1, b.t / B.gold.lossFullAt) * b.goldMult;
    b.gold += b.lossGold;
  }
  emit(b, { type: 'end', result, reason });
}

export function summarize(b) {
  return {
    mode: b.mode,
    stage: b.stage,
    result: b.result,
    reason: b.reason,
    gold: b.gold,
    winGold: b.winGold,
    lossGold: b.lossGold || 0,
    keepLeft: b.player.keepMax ? b.player.keepHp / b.player.keepMax : 0,
    dealt: b.dealt,
    eventType: b.eventType,
    kills: b.kills,
    merges: b.merges,
    skillsUsed: b.skillsUsed,
    spawns: b.spawns,
    time: b.t,
  };
}
