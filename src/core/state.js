import { BALANCE as B } from '../config/balance.js';
import { CARDS } from '../config/cards.js';
import { SKILLS } from '../config/skills.js';
import { REALMS } from '../config/realms.js';

export const SAVE_KEY = 'realm-marchers-save';
export const SAVE_VERSION = 2;

export function defaultUpgrades() {
  return { unitLv: [1, 1, 1], unlocked: [true, false, false], manaLv: 1 };
}

export function defaultState() {
  return {
    v: SAVE_VERSION,
    realm: 0,
    cycle: 1,
    stage: 1,
    best: {},
    gold: 0,
    crystals: B.start.crystals,
    scrolls: B.start.scrolls,
    up: defaultUpgrades(),
    keepLv: 1, // Keep Walls: the only thing that raises your keep's health. Kept through Portals.
    cards: {},
    skills: {},
    loadout: [null, null, null],
    dungeon: { stage: 1, keys: B.dungeon.keysPerDay },
    daily: { day: '', tasks: [], streak: 0, counted: false, chestReady: false },
    shop: { adsLeft: B.shop.adsPerDay, goldCharm: false },
    settings: { sound: true, mergeOn: true, speed: 1 },
    stats: { wins: 0, losses: 0, kills: 0, merges: 0, portals: 0, battles: 0, spawns: 0 },
    seenIntro: false,
  };
}

// Copy `raw` onto the shape of `def`, keeping only known keys with the right types.
function fill(def, raw) {
  if (raw === undefined || raw === null) return clone(def);
  if (Array.isArray(def)) {
    if (!Array.isArray(raw)) return clone(def);
    if (def.length === 0) return clone(raw);
    return def.map((d, i) => (i < raw.length ? fill(d, raw[i]) : clone(d)));
  }
  if (def !== null && typeof def === 'object') {
    if (typeof raw !== 'object' || Array.isArray(raw)) return clone(def);
    const keys = Object.keys(def);
    if (keys.length === 0) return clone(raw);
    const out = {};
    for (const k of keys) out[k] = fill(def[k], raw[k]);
    return out;
  }
  if (def === null) return typeof raw === 'string' ? raw : null;
  if (typeof raw !== typeof def) return def;
  if (typeof def === 'number' && !Number.isFinite(raw)) return def;
  return raw;
}

function clone(x) {
  return x === undefined ? undefined : JSON.parse(JSON.stringify(x));
}

const int = (n, min, max = Infinity) => Math.min(max, Math.max(min, Math.floor(n)));

export function migrate(raw) {
  const obj = raw && typeof raw === 'object' ? raw : null;
  const s = fill(defaultState(), obj);
  // v1 saves kept Keep Walls inside the per-realm upgrades
  if (obj && obj.keepLv === undefined && obj.up && Number.isFinite(obj.up.keepLv)) s.keepLv = obj.up.keepLv;
  s.v = SAVE_VERSION;
  s.realm = int(s.realm, 0, REALMS.length - 1);
  s.cycle = int(s.cycle, 1);
  s.stage = int(s.stage, 1);
  s.gold = Math.max(0, s.gold);
  s.crystals = Math.max(0, Math.floor(s.crystals));
  s.scrolls = Math.max(0, Math.floor(s.scrolls));
  s.up.unitLv = s.up.unitLv.map((l) => int(l, 1));
  s.up.unlocked[0] = true;
  s.up.manaLv = int(s.up.manaLv, 1);
  s.keepLv = int(s.keepLv, 1);

  const cards = {};
  for (const c of CARDS) {
    const o = s.cards[c.id];
    if (o && typeof o === 'object') cards[c.id] = { lv: int(o.lv ?? 1, 1, B.cards.maxLevel), copies: int(o.copies ?? 0, 0) };
  }
  s.cards = cards;

  const skills = {};
  for (const id of Object.keys(SKILLS)) {
    const o = s.skills[id];
    if (o && typeof o === 'object') skills[id] = { lv: int(o.lv ?? 1, 1, B.skills.maxLevel), copies: int(o.copies ?? 0, 0) };
  }
  s.skills = skills;

  const seen = new Set();
  s.loadout = s.loadout.map((id) => {
    if (!id || !skills[id] || seen.has(id)) return null;
    seen.add(id);
    return id;
  });

  s.dungeon.stage = int(s.dungeon.stage, 1);
  s.dungeon.keys = int(s.dungeon.keys, 0, 99);
  if (!Array.isArray(s.daily.tasks)) s.daily.tasks = [];
  s.daily.tasks = s.daily.tasks.filter((t) => t && typeof t.kind === 'string' && Number.isFinite(t.target));
  s.daily.streak = int(s.daily.streak, 0);
  s.shop.adsLeft = int(s.shop.adsLeft, 0, 99);
  if (![1, 2].includes(s.settings.speed)) s.settings.speed = 1;

  const best = {};
  for (const [k, v] of Object.entries(s.best || {})) if (Number.isFinite(v)) best[k] = int(v, 1);
  s.best = best;
  return s;
}

// Storage that never throws: localStorage when available, otherwise memory only.
export function safeStorage() {
  try {
    const ls = globalThis.localStorage;
    const probe = '__rm_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch {
    const mem = new Map();
    return {
      getItem: (k) => (mem.has(k) ? mem.get(k) : null),
      setItem: (k, v) => mem.set(k, String(v)),
      removeItem: (k) => mem.delete(k),
    };
  }
}

export function loadState(storage) {
  try {
    const raw = storage.getItem(SAVE_KEY);
    return migrate(raw ? JSON.parse(raw) : null);
  } catch {
    return defaultState();
  }
}

export function saveState(state, storage) {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
