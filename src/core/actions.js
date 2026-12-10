// Every change to the save goes through these functions, so the rules live in one place.
import { BALANCE as B } from '../config/balance.js';
import { REALMS } from '../config/realms.js';
import { CARDS, copiesForNext } from '../config/cards.js';
import { SKILLS, skillCopiesForNext } from '../config/skills.js';
import { GEAR, GEAR_RARITY_RANK, gearCopiesForNext } from '../config/gear.js';
import { defaultUpgrades } from './state.js';
import { track } from './daily.js';
import {
  unitUpgradeCost, unlockCost, manaUpgradeCost, keepUpgradeCost, portalRewards,
  skillSlotsUnlocked, dungeonReward, winGold, LEVELS, levelStars, starKey,
  cardPool, skillPool, cardOdds, progressIndex, gearPool, gearOdds,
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

// The Portal opens once level 6 of the realm is beaten.
export const canPortal = (state) => !!state.cleared;

// Move to the next realm (or the next cycle after the last realm). Gold, unit/mana upgrades and stage
// reset; Keep Walls, cards and skills stay.
export function doPortal(state) {
  if (!canPortal(state)) return null;
  const rewards = portalRewards(state.realm);
  const from = { realm: state.realm, cycle: state.cycle };
  const before = progressIndex(state);
  if (state.realm >= REALMS.length - 1) {
    state.realm = 0;
    state.cycle += 1;
  } else {
    state.realm += 1;
  }
  state.gold = 0;
  state.stage = 1;
  state.cleared = false;
  state.up = defaultUpgrades();
  state.scrolls += rewards.scrolls;
  state.crystals += rewards.crystals;
  state.stats.portals += 1;
  autoEquip(state);
  const after = progressIndex(state);
  const fresh = (x) => (x.unlockAt ?? 0) > before && (x.unlockAt ?? 0) <= after;
  return {
    ...rewards,
    from,
    to: { realm: state.realm, cycle: state.cycle },
    newCycle: state.cycle !== from.cycle,
    newCards: CARDS.filter(fresh).map((c) => c.name),
    newSkills: Object.values(SKILLS).filter(fresh).map((sk) => sk.name),
  };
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
  const level = summary.stage || state.stage;
  if (summary.result === 'win') {
    state.stats.wins += 1;
    track(state, 'win');
    const k = bestKey(state);
    state.best[k] = Math.max(state.best[k] || 0, level);
    const stars = levelStars(summary.keepLeft ?? 1);
    const sk = starKey(state, level);
    state.stars[sk] = Math.max(state.stars[sk] || 0, stars);
    let unlocked = 0;
    let cleared = false;
    if (level >= state.stage) {
      if (level < LEVELS) unlocked = state.stage = level + 1;
      else cleared = state.cleared = true;
    }
    return { gold, stars, unlocked, cleared };
  }
  state.stats.losses += 1;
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

function rollRarity(rng, odds) {
  let roll = rng();
  for (const o of odds) {
    if (!o.count) continue;
    roll -= o.chance;
    if (roll <= 0) return o.rarity;
  }
  return odds.filter((o) => o.count).pop().rarity;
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
  const odds = cardOdds(state);
  const unlocked = cardPool(state);
  for (let i = 0; i < n; i++) {
    const rarity = rollRarity(rng, odds);
    const pool = unlocked.filter((c) => c.rarity === rarity);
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
  const pool = skillPool(state);
  for (let i = 0; i < n; i++) {
    const id = pool[Math.floor(rng() * pool.length)];
    const res = addCopy(state.skills, id, B.skills.maxLevel, skillCopiesForNext);
    if (res.maxed) state.scrolls += 2;
    out.push(res);
  }
  autoEquip(state);
  return out;
}

// Gear Chests: crystals for accessories. A new item is worn at once if its slot is empty or it is rarer.
export function pullGear(state, n, rng) {
  const cost = n >= 10 ? B.gear.pull10 : B.gear.pull1 * n;
  if (state.crystals < cost) return null;
  state.crystals -= cost;
  return grantGear(state, n, rng);
}

export function grantGear(state, n, rng) {
  const odds = gearOdds(state);
  const pool = gearPool(state);
  const out = [];
  for (let i = 0; i < n; i++) {
    const rarity = rollRarity(rng, odds);
    const options = pool.filter((g) => g.rarity === rarity);
    const item = options[Math.floor(rng() * options.length)];
    const res = addCopy(state.gear.items, item.id, B.gear.maxLevel, gearCopiesForNext);
    if (res.maxed) state.crystals += 25;
    const worn = state.gear.equipped[item.slot];
    const wornDef = worn && GEAR.find((g) => g.id === worn);
    if (!wornDef || GEAR_RARITY_RANK[item.rarity] > GEAR_RARITY_RANK[wornDef.rarity]) state.gear.equipped[item.slot] = item.id;
    out.push({ ...res, rarity });
  }
  track(state, 'pull', n);
  return out;
}

export function equipGear(state, id) {
  const def = GEAR.find((g) => g.id === id);
  if (!def || !state.gear.items[id]) return false;
  state.gear.equipped[def.slot] = state.gear.equipped[def.slot] === id ? null : id;
  return true;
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

// Products that are bought once and kept forever (restored on a new device).
export const PERMANENT_PRODUCTS = () => [B.shop.speed15.id, B.shop.speed2.id, B.shop.goldCharm.id, B.shop.noAds.id];

export function ownsProduct(state, productId) {
  const S = B.shop;
  if (productId === S.speed15.id) return state.shop.speedPerm >= 1.5;
  if (productId === S.speed2.id) return state.shop.speedPerm >= 2;
  if (productId === S.goldCharm.id) return state.shop.goldCharm;
  if (productId === S.noAds.id) return state.shop.noAds;
  if (productId === S.starter.id) return state.shop.starter;
  return false;
}

// Give the player what a purchase (or a restore) paid for. Returns false if there is nothing to give.
export function grantProduct(state, productId, rng = Math.random) {
  const S = B.shop;
  const pack = S.crystalPacks.find((p) => p.id === productId);
  if (pack) {
    state.crystals += pack.crystals;
    return true;
  }
  if (ownsProduct(state, productId)) return false;
  switch (productId) {
    case S.speed15.id:
      state.shop.speedPerm = Math.max(state.shop.speedPerm, 1.5);
      return true;
    case S.speed2.id:
      state.shop.speedPerm = 2;
      return true;
    case S.goldCharm.id:
      state.shop.goldCharm = true;
      return true;
    case S.noAds.id:
      state.shop.noAds = true;
      return true;
    case S.starter.id:
      state.shop.starter = true;
      state.crystals += S.starter.crystals;
      state.scrolls += S.starter.scrolls;
      grantGear(state, S.starter.gearChests, rng);
      return true;
    default:
      return false;
  }
}

// Battle speeds the player may use right now: x1 always; x1.5 and x2 when bought or while an ad boost lasts.
export function allowedSpeeds(state, now = Date.now()) {
  const boosted = state.shop.boostUntil > now;
  const top = boosted ? 2 : state.shop.speedPerm;
  return [1, 1.5, 2].filter((v) => v <= Math.max(1, top));
}

export function grantSpeedBoost(state, now = Date.now()) {
  state.shop.boostUntil = Math.max(state.shop.boostUntil, now) + B.shop.boostHours * 3600 * 1000;
  return state.shop.boostUntil;
}
