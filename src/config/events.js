// Special events: a new one every EVENT_DAYS days (UTC, so every player worldwide shares the same event),
// rotating through EVENT_TYPES and the six realms. Same rules for everyone; your cards and gear help a little.
export const EVENT_DAYS = 3;
export const EVENT_EPOCH = Date.UTC(2026, 0, 1); // event 0 starts here

export const EVENT_TYPES = [
  {
    id: 'siege',
    name: 'Endless Siege',
    glyph: '🏰',
    rules: 'Waves never stop and keep growing. Hold out for 4 minutes.',
    scoring: '30 points per enemy defeated, +1500 if your keep survives.',
    timeLimit: 240,
  },
  {
    id: 'merge',
    name: 'Merge Mania',
    glyph: '✨',
    rules: 'Endless waves. Merging is everything: build stars fast.',
    scoring: '125 points per merge, 25 per enemy defeated.',
    timeLimit: 210,
  },
  {
    id: 'breaker',
    name: 'Keep Breaker',
    glyph: '💥',
    rules: '90 seconds against a giant enemy keep that cannot fall.',
    scoring: '1 point per 13 damage dealt to the giant keep.',
    timeLimit: 90,
  },
];

// Rewards for reaching a score during the event (each once per event).
export const EVENT_MILESTONES = [
  { score: 300, crystals: 40 },
  { score: 900, scrolls: 8 },
  { score: 1800, gearChests: 1 },
  { score: 3200, crystals: 150 },
  { score: 5000, gearChests: 2 },
  { score: 8000, crystals: 300, scrolls: 20 },
];

export const EVENT_RULES = {
  triesPerDay: 3,
  extraTryCrystals: 40,
  unitLevel: 8, // everyone plays the featured realm's units at this level
  bonusShare: 0.5, // your card and gear multipliers count at half strength in events
  keepHp: 2000,
  enemyFactor: 0.72, // event enemies vs your fixed-level units
  budget: { base: 22, perWave: 12, square: 1.0 }, // enemy wave size grows each wave
  breakerBudget: 0.55, // Keep Breaker sends smaller waves so you can reach the keep
  breakerScoreDiv: 13,
  mana: { start: 40, max: 100, regen: 3.4 },
};
