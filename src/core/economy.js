// Pure formulas: stats, costs, rewards and battle setup. No DOM access.
import { BALANCE as B } from '../config/balance.js';
import { REALMS, CAVERN } from '../config/realms.js';
import { CARDS } from '../config/cards.js';
import { SKILLS } from '../config/skills.js';

export const realmStat = (r) => B.realmPower ** r;
export const costScale = (r) => B.costs.realmScale ** r;
export const goldScale = (r, s, c) => B.gold.realmScale ** r * B.gold.stageScale ** (s - 1) * B.gold.cycleScale ** (c - 1);
export const enemyDifficulty = (r, s, c) => B.stageStat ** (s - 1) * B.cycleEnemy ** (c - 1) * B.realmEnemy ** r;
export const playerCycleBonus = (c) => B.cyclePlayer ** (c - 1);
export const progressIndex = (state) => (state.cycle - 1) * REALMS.length + state.realm;

export function isUnlocked(state, feature) {
  const p = progressIndex(state);
  if (feature === 'cards') return p >= B.unlocks.cards;
  if (feature === 'dungeon') return p >= B.unlocks.dungeon;
  if (feature === 'skills') return p >= B.unlocks.skillSlots[0];
  return true;
}

export function unlockLabel(feature) {
  const p = feature === 'skills' ? B.unlocks.skillSlots[0] : B.unlocks[feature];
  return progressLabel(p);
}

export function progressLabel(p) {
  const cycle = Math.floor(p / REALMS.length) + 1;
  const realm = p % REALMS.length;
  return cycle > 1 ? `Cycle ${cycle}` : `Realm ${realm + 1} (${REALMS[realm].name})`;
}

export function skillSlotsUnlocked(state) {
  const p = progressIndex(state);
  return B.unlocks.skillSlots.map((need) => p >= need);
}

export function cardMults(state) {
  const m = { unitDmg: 1, unitHp: 1, keepHp: 1, gold: 1, mana: 1, merge: 1 };
  for (const card of CARDS) {
    const own = state.cards[card.id];
    if (!own) continue;
    for (const [stat, per] of Object.entries(card.bonus)) m[stat] *= 1 + per * own.lv;
  }
  if (state.shop.goldCharm) m.gold *= B.shop.goldCharm.mult;
  return m;
}

// Account-wide multipliers shown on the Upgrades screen.
export function powerSummary(state) {
  const m = cardMults(state);
  const cb = playerCycleBonus(state.cycle);
  return { dmg: m.unitDmg * cb, hp: m.unitHp * cb, keep: m.keepHp, gold: m.gold, mana: m.mana, merge: m.merge };
}

export const unitUpgradeCost = (r, i, lv) => Math.round(B.costs.unitLevel[i] * costScale(r) * B.costs.unitLevelGrowth ** (lv - 1));
export const unlockCost = (r, i) => Math.round(B.costs.unlock[i] * costScale(r));
export const manaUpgradeCost = (r, lv) => Math.round(B.costs.manaLevel * costScale(r) * B.costs.manaGrowth ** (lv - 1));
export const keepUpgradeCost = (r, lv) => Math.round(B.costs.keepLevel * costScale(r) * B.costs.keepGrowth ** (lv - 1));
export const portalCost = (r) => Math.round(B.costs.portal * costScale(r));
export const manaRegen = (lv) => B.mana.regen + B.mana.regenPerLevel * (lv - 1);

export function portalRewards(r) {
  return {
    scrolls: B.portalReward.scrolls + B.portalReward.scrollsPerRealm * r,
    crystals: B.portalReward.crystals + B.portalReward.crystalsPerRealm * r,
  };
}

export function winGold(state) {
  return B.gold.winBonus * goldScale(state.realm, state.stage, state.cycle) * cardMults(state).gold;
}

function rosterEntry(u, role, statMult, extra) {
  const R = B.roles[role];
  return {
    key: u.id,
    name: u.name,
    role,
    look: u.look,
    proj: u.proj || null,
    hp: R.hp * statMult.hp,
    dmg: R.dmg * statMult.dmg,
    atkCd: R.atkCd,
    range: R.range,
    speed: R.speed,
    radius: R.radius,
    cost: R.cost,
    projSpeed: R.projSpeed || 0,
    splash: R.splash || 0,
    splashPct: R.splashPct || 0,
    bounty: 0,
    unlocked: true,
    ...extra,
  };
}

export function playerRoster(state) {
  const m = cardMults(state);
  const cb = playerCycleBonus(state.cycle);
  const realm = REALMS[state.realm];
  return realm.units.map((u, i) => {
    const lv = state.up.unitLv[i];
    const p = realmStat(state.realm) * B.levelStat ** (lv - 1) * cb;
    return rosterEntry(u, u.role, { hp: p * m.unitHp, dmg: p * m.unitDmg }, {
      unlocked: state.up.unlocked[i],
      level: lv,
      palette: realm.palette,
      shadow: false,
    });
  });
}

export function enemyRoster(r, s, c) {
  const d = B.enemyBase * realmStat(r) * enemyDifficulty(r, s, c);
  const gs = goldScale(r, s, c);
  const realm = REALMS[r];
  return realm.units.map((u) =>
    rosterEntry(u, u.role, { hp: d, dmg: d }, { bounty: B.gold.bounty[u.role] * gs, palette: realm.palette, shadow: true }),
  );
}

// Your keep's health comes only from Keep Walls (and keep cards). Realms and cycles never raise it.
export const keepHpAt = (lv, cardMult = 1) => B.keep.playerHp * B.keep.playerPerLevel ** (lv - 1) * cardMult;
export const playerKeepHp = (state) => keepHpAt(state.keepLv, cardMults(state).keepHp);

// Keeps live outside the realm number inflation: unit damage against a keep is scaled back by
// keepScale, so a keep's health means the same thing in every realm.
export const keepScale = (r) => 1 / realmStat(r);
export const enemyKeepHp = (r, s, c) => B.keep.enemyHp * enemyDifficulty(r, s, c);

export function wavePlan(stage) {
  const W = B.waves;
  const total = Math.min(W.maxWaves, W.minWaves + Math.floor((stage - 1) / W.stagesPerExtraWave));
  const roles = [0];
  if (stage >= W.rangedFromStage) roles.push(1);
  if (stage >= W.heavyFromStage) roles.push(2);
  return {
    total,
    firstAt: W.firstAt,
    gap: W.gap,
    spawnInterval: W.spawnInterval,
    budgets: Array.from({ length: total }, (_, i) => W.baseBudget + W.budgetPerWave * i + W.budgetPerStage * (stage - 1)),
    roles,
    weights: [W.weights.melee, W.weights.ranged, W.weights.heavy],
    trickleEvery: Math.max(W.trickleMin, W.trickleEvery * W.trickleStageFactor ** (stage - 1)),
  };
}

export function equippedSkills(state) {
  const slots = skillSlotsUnlocked(state);
  return state.loadout
    .map((id, i) => (id && slots[i] && state.skills[id] ? { id, lv: state.skills[id].lv } : null))
    .filter(Boolean);
}

export function campaignBattleOpts(state, seed) {
  const m = cardMults(state);
  const { realm: r, stage: s, cycle: c } = state;
  const gs = goldScale(r, s, c);
  return {
    mode: 'campaign',
    seed,
    scene: r,
    player: {
      roster: playerRoster(state),
      manaStart: B.mana.start,
      manaMax: B.mana.max,
      regen: manaRegen(state.up.manaLv) * m.mana,
      keepHp: playerKeepHp(state),
      mergeOn: state.settings.mergeOn,
      mergeBonus: m.merge,
    },
    enemy: {
      roster: enemyRoster(r, s, c),
      keepHp: enemyKeepHp(r, s, c),
      merge: c >= B.merge.enemyFromCycle,
    },
    keepScale: keepScale(r),
    waves: wavePlan(s),
    gold: { mult: m.gold, keepTotal: B.gold.keepTotal * gs, winBonus: B.gold.winBonus * gs },
    skills: equippedSkills(state),
    timeLimit: B.timeLimit,
  };
}

export const dungeonKillTarget = (s) => B.dungeon.killBase + B.dungeon.killPerStage * (s - 1);
export const dungeonReward = (s) => B.dungeon.rewardBase + B.dungeon.rewardPerStage * (s - 1);

export function dungeonBattleOpts(state, seed, stage = state.dungeon.stage) {
  const m = cardMults(state);
  const D = B.dungeon;
  const growth = D.enemyGrowth ** (stage - 1);
  const player = CAVERN.player.map((u, i) =>
    rosterEntry(u, u.role, { hp: m.unitHp, dmg: m.unitDmg }, { cost: D.costs[i], palette: CAVERN.palette, shadow: false, level: 1 }),
  );
  const enemy = CAVERN.enemy.map((u, i) =>
    rosterEntry(u, u.role, { hp: B.enemyBase * growth, dmg: B.enemyBase * growth }, { cost: D.costs[i], palette: CAVERN.enemyPalette, shadow: false, critter: true }),
  );
  const W = D.waves;
  const roles = stage >= 3 ? [0, 1, 2] : [0, 1];
  const total = 60;
  return {
    mode: 'dungeon',
    seed,
    scene: 'cavern',
    stage,
    player: {
      roster: player,
      manaStart: D.mana.start,
      manaMax: D.mana.max,
      regen: D.mana.regen * m.mana,
      keepHp: D.keepHp * m.keepHp,
      mergeOn: state.settings.mergeOn,
      mergeBonus: m.merge,
    },
    enemy: { roster: enemy, keepHp: 0, merge: false },
    waves: {
      total,
      firstAt: W.firstAt,
      gap: W.gap,
      spawnInterval: W.spawnInterval,
      budgets: Array.from({ length: total }, (_, i) => W.baseBudget + W.budgetPerWave * Math.min(i, 8) + W.budgetPerStage * (stage - 1)),
      roles,
      weights: [W.weights.melee, W.weights.ranged, W.weights.heavy],
      trickleEvery: 999,
    },
    gold: { mult: 0, keepTotal: 0, winBonus: 0 },
    killTarget: dungeonKillTarget(stage),
    skills: equippedSkills(state),
    timeLimit: B.timeLimit,
  };
}

export function skillInfo(id, lv) {
  const def = SKILLS[id];
  const v = def.value(lv);
  return { ...def, id, lv, v, text: def.desc(v, lv) };
}
