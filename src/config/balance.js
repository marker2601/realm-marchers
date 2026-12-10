// Every tunable number in the game lives here. Change values, not logic.
export const BALANCE = {
  world: {
    playerKeepX: 0,
    enemyKeepX: 1200,
    playerSpawnX: 0,
    enemySpawnX: 1200,
    dungeonSpawnX: 1240,
    holdX: 1140, // where your units wait when there is no enemy keep (dungeon)
  },
  timeLimit: 180, // seconds; running out counts as a loss

  mana: { start: 20, max: 100, regen: 2.5, regenPerLevel: 0.22 },

  // Tier-1 stats at realm 1, level 1. Ranged units fire projectiles, heavies splash.
  roles: {
    melee: { hp: 60, dmg: 12, atkCd: 0.9, range: 18, speed: 46, cost: 15, radius: 14 },
    ranged: { hp: 34, dmg: 10, atkCd: 1.25, range: 190, speed: 40, cost: 30, radius: 13, projSpeed: 520 },
    heavy: { hp: 240, dmg: 30, atkCd: 1.6, range: 22, speed: 30, cost: 65, radius: 22, splash: 55, splashPct: 0.5 },
  },

  realmPower: 5, // unit and keep stats x5 per realm (both sides): number inflation
  realmEnemy: 1.04, // enemies get a little tougher each realm within a cycle
  enemyBase: 0.95, // enemy units are nearly as strong as yours at equal level (Challenging: ~1 loss in 3)
  levelStat: 1.1, // each unit level: hp and damage x1.10
  stageStat: 1.1, // each stage: enemy hp and damage x1.10 (upgrades needed from about stage 3)
  cycleEnemy: 1.18, // each cycle: enemy x1.18
  cyclePlayer: 1.12, // each cycle: your permanent bonus x1.12

  // Your keep: health only from Keep Walls levels (kept through Portals). Never scales by realm or cycle.
  keep: { playerHp: 450, playerPerLevel: 1.15, enemyHp: 520 },

  merge: {
    tierMult: [1, 2.4, 5.8], // stat multiplier per tier
    heal: 1.2, // merged hp = (hpA + hpB) * heal, capped at new max
    contact: 12, // world units apart to count as touching
    maxTier: 3,
    radiusGrow: 1.22,
    enemyFromCycle: 2,
  },

  gold: {
    realmScale: 6,
    stageScale: 1.08,
    cycleScale: 1.1,
    bounty: { melee: 3, ranged: 5, heavy: 10 },
    keepTotal: 30, // paid across the whole enemy keep's health
    winBonus: 45,
    lossShare: 0.3, // a loss pays up to 30% of the victory bonus...
    lossFullAt: 90, // ...reached after holding out this many seconds (never for a retreat)
  },

  costs: {
    realmScale: 6,
    unitLevel: [18, 28, 42],
    unitLevelGrowth: 1.17,
    unlock: [0, 110, 420],
    manaLevel: 35,
    manaGrowth: 1.3,
    keepLevel: 25,
    keepGrowth: 1.28,
    portal: 700,
  },

  portalReward: { scrolls: 8, scrollsPerRealm: 2, crystals: 60, crystalsPerRealm: 20 },

  waves: {
    firstAt: 4,
    gap: 9,
    spawnInterval: 1.2,
    trickleEvery: 9,
    trickleStageFactor: 0.97, // trickle gets faster each stage
    trickleMin: 4,
    baseBudget: 28,
    budgetPerWave: 10,
    budgetPerStage: 2,
    minWaves: 2,
    maxWaves: 6,
    stagesPerExtraWave: 4,
    rangedFromStage: 3,
    heavyFromStage: 6,
    weights: { melee: 5, ranged: 3, heavy: 1.5 },
  },

  skills: { pull1: 6, pull10: 55, maxLevel: 10 },
  cards: { pull1: 100, pull10: 900, maxLevel: 15 },

  dungeon: {
    keysPerDay: 2,
    mana: { start: 6, max: 24, regen: 1.1 },
    costs: [3, 5, 7],
    keepHp: 320,
    killBase: 14,
    killPerStage: 1,
    enemyGrowth: 1.1,
    rewardBase: 80,
    rewardPerStage: 6,
    waves: {
      firstAt: 3,
      gap: 6,
      spawnInterval: 1.0,
      baseBudget: 7,
      budgetPerWave: 2,
      budgetPerStage: 1,
      weights: { melee: 5, ranged: 3, heavy: 1.5 },
    },
  },

  daily: { tasks: 5, reward: 35, streakDays: 7, chest: { crystals: 400, scrolls: 20 } },

  shop: {
    adsPerDay: 2,
    adCrystals: 60,
    goldSmall: { crystals: 50, battles: 3 },
    goldBig: { crystals: 250, battles: 18 },
    crystalPacks: [
      { id: 'crystals_small', crystals: 500, price: '$1.99' },
      { id: 'crystals_mid', crystals: 1600, price: '$5.99' },
      { id: 'crystals_big', crystals: 5000, price: '$16.99' },
    ],
    goldCharm: { id: 'gold_charm', price: '$9.99', mult: 2 },
  },

  battleBonus: { mana: 40, collectMult: 3 },

  // progress index = (cycle - 1) * 6 + realm (realm counted from 0)
  unlocks: { cards: 1, dungeon: 2, skillSlots: [1, 3, 6] },

  start: { crystals: 150, scrolls: 0 },
};
