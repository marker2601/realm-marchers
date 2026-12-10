// A simple scripted player used by the balance tests (and handy for demos).
import { canSpawn, spawnPlayerUnit, castSkill } from './battle.js';

const PATTERN = [0, 0, 1, 0, 2, 1, 0, 1, 2];

export function createAutoplayer() {
  return { k: 0 };
}

export function autoplayStep(b, ap) {
  const roster = b.player.roster;
  const order = PATTERN.filter((i) => roster[i] && roster[i].unlocked);
  if (order.length) {
    const next = order[ap.k % order.length];
    if (canSpawn(b, next) && spawnPlayerUnit(b, next)) ap.k += 1;
  }
  const foes = b.units.some((u) => u.side === 1);
  if (foes) for (let i = 0; i < b.skills.length; i++) castSkill(b, i);
}
