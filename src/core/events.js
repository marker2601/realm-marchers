// Special events: which one is running, tries, battle setup, scoring and milestone rewards.
import { BALANCE as B } from '../config/balance.js';
import { REALMS } from '../config/realms.js';
import { EVENT_DAYS, EVENT_EPOCH, EVENT_TYPES, EVENT_MILESTONES, EVENT_RULES as E } from '../config/events.js';
import { rosterEntry, realmStat, cardMults, keepScale, equippedSkills } from './economy.js';
import { grantGear } from './actions.js';
import { dayKey, track } from './daily.js';

const DAY = 86400000;
const mod = (a, n) => ((a % n) + n) % n;

export function eventAt(now = Date.now()) {
  const index = Math.floor((now - EVENT_EPOCH) / (EVENT_DAYS * DAY));
  const start = EVENT_EPOCH + index * EVENT_DAYS * DAY;
  return { index, start, end: start + EVENT_DAYS * DAY, type: EVENT_TYPES[mod(index, EVENT_TYPES.length)], realm: mod(index, REALMS.length) };
}

export function defaultEventState() {
  return { index: -1, best: 0, claimed: [], day: '', triesUsed: 0, extra: 0, adTry: false, played: 0 };
}

// New event: reset best and milestones. New day: reset tries. Returns true if anything changed.
export function ensureEvent(state, now = Date.now()) {
  const ev = eventAt(now);
  let changed = false;
  if (state.event.index !== ev.index) {
    state.event = { ...defaultEventState(), index: ev.index };
    changed = true;
  }
  const day = dayKey(new Date(now));
  if (state.event.day !== day) {
    Object.assign(state.event, { day, triesUsed: 0, extra: 0, adTry: false });
    changed = true;
  }
  return changed;
}

export const triesLeft = (state) => Math.max(0, E.triesPerDay + state.event.extra - state.event.triesUsed);

export function useTry(state) {
  if (triesLeft(state) < 1) return false;
  state.event.triesUsed += 1;
  return true;
}

export function buyExtraTry(state) {
  if (state.crystals < E.extraTryCrystals) return false;
  state.crystals -= E.extraTryCrystals;
  state.event.extra += 1;
  return true;
}

export function adExtraTry(state) {
  if (state.event.adTry) return false;
  state.event.adTry = true;
  state.event.extra += 1;
  return true;
}

const share = (x) => 1 + (x - 1) * E.bonusShare;

// Same rules for every player: the featured realm's units at a fixed level; cards and gear help at half strength.
export function eventBattleOpts(state, seed, now = Date.now()) {
  const ev = eventAt(now);
  const realm = REALMS[ev.realm];
  const m = cardMults(state);
  const p = realmStat(ev.realm) * B.levelStat ** (E.unitLevel - 1);
  const player = realm.units.map((u) =>
    rosterEntry(u, u.role, { hp: p * share(m.unitHp), dmg: p * share(m.unitDmg) }, { unlocked: true, level: E.unitLevel, palette: realm.palette, shadow: false }),
  );
  const d = B.enemyBase * p * E.enemyFactor;
  const enemy = realm.units.map((u) => rosterEntry(u, u.role, { hp: d, dmg: d }, { palette: realm.palette, shadow: true }));
  const breaker = ev.type.id === 'breaker';
  const W = B.waves;
  const total = 99;
  return {
    mode: 'event',
    eventType: ev.type.id,
    seed,
    scene: ev.realm,
    player: {
      roster: player,
      manaStart: E.mana.start,
      manaMax: E.mana.max,
      regen: E.mana.regen * share(m.mana),
      keepHp: E.keepHp * share(m.keepHp),
      mergeOn: state.settings.mergeOn,
      mergeBonus: share(m.merge),
    },
    enemy: { roster: enemy, keepHp: breaker ? 1e12 : 0, merge: true },
    keepScale: keepScale(ev.realm),
    waves: {
      total,
      firstAt: 3,
      gap: breaker ? 9 : 8,
      spawnInterval: 0.8,
      budgets: Array.from({ length: total }, (_, i) => (E.budget.base + E.budget.perWave * i + E.budget.square * i * i) * (breaker ? E.breakerBudget : 1)),
      roles: [0, 1, 2],
      weights: [W.weights.melee, W.weights.ranged, W.weights.heavy],
      trickleEvery: 999,
      guardian: 0,
    },
    gold: { mult: 0, keepTotal: 0, winBonus: 0 },
    skills: equippedSkills(state),
    timeLimit: ev.type.timeLimit,
    timeWin: true,
  };
}

export function eventScore(type, sum) {
  if (type === 'siege') return sum.kills * 30 + (sum.result === 'win' ? 1500 : 0);
  if (type === 'merge') return sum.merges * 125 + sum.kills * 25;
  return Math.round((sum.dealt || 0) / E.breakerScoreDiv);
}

export function milestoneRewardText(ms) {
  const parts = [];
  if (ms.crystals) parts.push(`${ms.crystals} crystals`);
  if (ms.scrolls) parts.push(`${ms.scrolls} scrolls`);
  if (ms.gearChests) parts.push(`${ms.gearChests} Gear Chest${ms.gearChests > 1 ? 's' : ''}`);
  return parts.join(' + ');
}

// Record a finished event battle: best score and any milestones reached (rewards are paid at once).
export function finishEvent(state, sum, rng = Math.random) {
  const score = eventScore(sum.eventType, sum);
  const newBest = score > state.event.best;
  if (newBest) state.event.best = score;
  state.event.played += 1;
  state.stats.battles += 1;
  state.stats.kills += sum.kills;
  state.stats.merges += sum.merges;
  track(state, 'kill', sum.kills);
  track(state, 'merge', sum.merges);
  track(state, 'skill', sum.skillsUsed);
  const rewards = [];
  EVENT_MILESTONES.forEach((ms, i) => {
    if (state.event.best >= ms.score && !state.event.claimed.includes(i)) {
      state.event.claimed.push(i);
      if (ms.crystals) state.crystals += ms.crystals;
      if (ms.scrolls) state.scrolls += ms.scrolls;
      if (ms.gearChests) grantGear(state, ms.gearChests, rng);
      rewards.push(milestoneRewardText(ms));
    }
  });
  return { score, best: state.event.best, newBest, rewards };
}

export function upcomingEvents(now = Date.now(), n = 2) {
  const cur = eventAt(now);
  return Array.from({ length: n }, (_, i) => eventAt(cur.end + i * EVENT_DAYS * DAY + 1000));
}
