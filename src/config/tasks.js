// Daily task pool. `needs` names a feature that must be unlocked for the task to appear.
export const TASK_POOL = [
  { kind: 'win', target: 3, label: (n) => `Win ${n} battles` },
  { kind: 'kill', target: 60, label: (n) => `Defeat ${n} enemies` },
  { kind: 'merge', target: 8, label: (n) => `Merge units ${n} times` },
  { kind: 'spawn', target: 40, label: (n) => `Summon ${n} units` },
  { kind: 'upgrade', target: 5, label: (n) => `Buy ${n} upgrades` },
  { kind: 'skill', target: 5, label: (n) => `Cast skills ${n} times`, needs: 'skills' },
  { kind: 'dungeon', target: 1, label: (n) => `Clear Crystal Caverns ${n} time${n > 1 ? 's' : ''}`, needs: 'dungeon' },
  { kind: 'pull', target: 1, label: (n) => `Draw ${n} card${n > 1 ? 's' : ''}`, needs: 'cards' },
];
