import { BALANCE as B } from '../config/balance.js';
import { TASK_POOL } from '../config/tasks.js';
import { hashString, mulberry32, shuffle } from './rng.js';
import { isUnlocked } from './economy.js';

export function dayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function pickTasks(state, key) {
  const eligible = TASK_POOL.filter((t) => !t.needs || isUnlocked(state, t.needs));
  const rng = mulberry32(hashString(key));
  return shuffle(rng, eligible)
    .slice(0, B.daily.tasks)
    .map((t) => ({ kind: t.kind, target: t.target, progress: 0, claimed: false }));
}

// Refresh tasks, dungeon keys and free ads when the local day changes. Returns true if it reset.
export function ensureDaily(state, now = new Date()) {
  const key = dayKey(now);
  if (state.daily.day === key) return false;
  state.daily.day = key;
  state.daily.tasks = pickTasks(state, key);
  state.daily.counted = false;
  state.dungeon.keys = Math.max(state.dungeon.keys, B.dungeon.keysPerDay);
  state.shop.adsLeft = B.shop.adsPerDay;
  return true;
}

export function track(state, kind, amount = 1) {
  if (!amount) return;
  for (const t of state.daily.tasks) {
    if (t.kind === kind && !t.claimed) t.progress = Math.min(t.target, t.progress + amount);
  }
}

export function taskLabel(t) {
  const def = TASK_POOL.find((p) => p.kind === t.kind);
  return def ? def.label(t.target) : t.kind;
}

export function claimTask(state, index) {
  const t = state.daily.tasks[index];
  if (!t || t.claimed || t.progress < t.target) return 0;
  t.claimed = true;
  state.crystals += B.daily.reward;
  if (!state.daily.counted && state.daily.tasks.every((x) => x.claimed)) {
    state.daily.counted = true;
    state.daily.streak += 1;
    if (state.daily.streak >= B.daily.streakDays) state.daily.chestReady = true;
  }
  return B.daily.reward;
}

export function claimChest(state) {
  if (!state.daily.chestReady) return null;
  state.daily.chestReady = false;
  state.daily.streak = 0;
  state.crystals += B.daily.chest.crystals;
  state.scrolls += B.daily.chest.scrolls;
  return { ...B.daily.chest };
}
