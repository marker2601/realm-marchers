// Every change to the save goes through these functions, so the rules live in one place.
import { BALANCE as B } from '../config/balance.js';
import { REALMS } from '../config/realms.js';
import { CARDS, RARITIES, RARITY_ORDER, copiesForNext } from '../config/cards.js';
import { SKILL_IDS, skillCopiesForNext } from '../config/skills.js';
import { defaultUpgrades } from './state.js';
import { track } from './daily.js';
import {
  unitUpgradeCost, unlockCost, manaUpgradeCost, keepUpgradeCost, portalCost, portalRewards,
  skillSlotsUnlocked, dungeonReward, winGold,
} from './economy.js';

function spend(state, gold) {
  if (state.gold < gold) return false;
  state.gold -= gold;
  track(state, 'upgrade');
  return true;
}

export function buyUnitLevel(state, i) {
  if (!state.up.unlocked[i]) return false;
  if (!spend(state, unitUpgradeCost(state.realm, i, state.up.unitLv[i]))) return false;
  state.up.unitLv[i] += 1;
  return true;
}

export function unlockUnit(state, i) {
  if (state.up.unlocked[i]) return false;
  if (!spend(state, unlockCost(state.realm, i))) return false;
  state.up.unlocked[i] = true;
  return true;
}

export function buyMana(state) {
  if (!spend(state, manaUpgradeCost(state.realm, state.up.manaLv))) return false;
  state.up.manaLv += 1;
  return true;
}

export function buyKeep(state) {
  if (!spend(state, keepUpgradeCost(state.realm, state.keepLv))) return false;
  state.keepLv += 1;
  return true;
}

export const canPortal = (state) => state.gold >= portalCost(state.realm);

// Move to the next realm (or the next cycle after the last realm). Gold, unit/mana upgrades and stage
// reset; Keep Walls, cards and skills stay.
export function doPortal(state) {
  if (!canPortal(state)) return null;
  const rewards = portalRewards(state.realm);
  const from = { realm: state.realm, cycle: state.cycle };
  if (state.realm >= REALMS.length - 1) {
    state.realm = 0;
    state.cycle += 1;
  } else {
    state.realm += 1;
  }
  state.gold = 0;
  state.stage = 1;
  state.up = defaultUpgrades();
  state.scrolls += rewards.scrolls;
  state.crystals += rewards.crystals;
  state.stats.portals += 1;
  autoEquip(state);
  return { ...rewards, from, to: { realm: state.realm, cycle: state.cycle }, newCycle: state.cycle !== from.cycle };
}

export function bestKey(state) {
  return `${state.cycle}-${state.realm}`;
}

// summary comes from the finished battle (see battle.js summarize()).
export function applyBattleResult(state, summary, collectMult = 1) {
  const gold = summary.gold * collectMult;
  state.stats.battles += 1;
  state.stats.kills += summary.kills;
  state.stats.merges += summary.merges;
  state.stats.spawns += summary.spawns;
  track(state, 'kill', summary.kills);
  track(state, 'merge', summary.merges);
  track(state, 'skill', summary.skillsUsed);
  track(state, 'spawn', summary.spawns);
  if (summary.mode === 'dungeon') {
    if (summary.result === 'win') {
      const reward = dungeonReward(summary.stage);
      state.crystals += reward;
      state.dungeon.keys = Math.max(0, state.dungeon.keys - 1);
      if (summary.stage >= state.dungeon.stage) state.dungeon.stage = summary.stage + 1;
      track(state, 'dungeon');
      return { crystals: reward };
    }
    return { crystals: 0 };
  }
  state.gold += gold;
  if (summary.result === 'win') {
    state.stats.wins += 1;
    track(state, 'win');
    const k = bestKey(state);
    state.best[k] = Math.max(state.best[k] || 0, state.stage);
    state.stage += 1;
  } else {
    state.stats.losses += 1;
  }
  return { gold };
}

export function autoCompleteDungeon(state) {
  const stage = state.dungeon.stage - 1;
  if (stage < 1 || state.dungeon.keys < 1) return 0;
  const reward = dungeonReward(stage);
  state.dungeon.keys -= 1;
  state.crystals += reward;
  track(state, 'dungeon');
  return reward;
}

function rollRarity(rng) {
  let roll = rng();
  for (const r of RARITY_ORDER) {
    roll -= RARITIES[r].odds;
    if (roll <= 0) return r;
  }
  return 'common';
}

function addCopy(store, id, maxLv, needFor) {
  const own = store[id];
  if (!own) {
    store[id] = { lv: 1, copies: 0 };
    return { id, isNew: true, leveled: false, maxed: false };
  }
  if (own.lv >= maxLv) return { id, isNew: false, leveled: false, maxed: true };
  own.copies += 1;
  let leveled = false;
  while (own.lv < maxLv && own.copies >= needFor(own.lv)) {
    own.copies -= needFor(own.lv);
    own.lv += 1;
    leveled = true;
  }
  if (own.lv >= maxLv) own.copies = 0;
  return { id, isNew: false, leveled, maxed: false };
}

export function pullCards(state, n, rng) {
  const cost = n >= 10 ? B.cards.pull10 : B.cards.pull1 * n;
  if (state.crystals < cost) return null;
  state.crystals -= cost;
  const out = [];
  for (let i = 0; i < n; i++) {
    const rarity = rollRarity(rng);
    const pool = CARDS.filter((c) => c.rarity === rarity);
    const card = pool[Math.floor(rng() * pool.length)];
    const res = addCopy(state.cards, card.id, B.cards.maxLevel, copiesForNext);
    if (res.maxed) state.crystals += 10;
    out.push({ ...res, rarity });
  }
  track(state, 'pull', n);
  return out;
}

export function pullSkills(state, n, rng) {
  const cost = n >= 10 ? B.skills.pull10 : B.skills.pull1 * n;
  if (state.scrolls < cost) return null;
  state.scrolls -= cost;
  const out = [];
  for (let i = 0; i < n; i++) {
    const id = SKILL_IDS[Math.floor(rng() * SKILL_IDS.length)];
    const res = addCopy(state.skills, id, B.skills.maxLevel, skillCopiesForNext);
    if (res.maxed) state.scrolls += 2;
    out.push(res);
  }
  autoEquip(state);
  return out;
}

// Fill empty unlocked slots with owned skills that are not equipped yet.
export function autoEquip(state) {
  const slots = skillSlotsUnlocked(state);
  const owned = Object.keys(state.skills).filter((id) => !state.loadout.includes(id));
  for (let i = 0; i < state.loadout.length; i++) {
    if (slots[i] && !state.loadout[i] && owned.length) state.loadout[i] = owned.shift();
  }
}

export function toggleEquip(state, id) {
  if (!state.skills[id]) return false;
  const at = state.loadout.indexOf(id);
  if (at >= 0) {
    state.loadout[at] = null;
    return true;
  }
  const slots = skillSlotsUnlocked(state);
  const free = state.loadout.findIndex((x, i) => slots[i] && !x);
  if (free < 0) return false;
  state.loadout[free] = id;
  return true;
}

// Shop
export function goldPackAmount(state, which) {
  return winGold(state) * B.shop[which].battles;
}

export function buyGoldPack(state, which) {
  const pack = B.shop[which];
  if (state.crystals < pack.crystals) return 0;
  state.crystals -= pack.crystals;
  const g = goldPackAmount(state, which);
  state.gold += g;
  return g;
}

export function grantAdCrystals(state) {
  if (state.shop.adsLeft < 1) return 0;
  state.shop.adsLeft -= 1;
  state.crystals += B.shop.adCrystals;
  return B.shop.adCrystals;
}

export function grantProduct(state, productId) {
  const pack = B.shop.crystalPacks.find((p) => p.id === productId);
  if (pack) {
    state.crystals += pack.crystals;
    return true;
  }
  if (productId === B.shop.goldCharm.id && !state.shop.goldCharm) {
    state.shop.goldCharm = true;
    return true;
  }
  return false;
}
