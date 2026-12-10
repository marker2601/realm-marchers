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
    ranged: { hp: 42, dmg: 22, atkCd: 1.2, range: 190, speed: 40, cost: 30, radius: 13, projSpeed: 520 },
    heavy: { hp: 420, dmg: 44, atkCd: 1.5, range: 22, speed: 30, cost: 65, radius: 22, splash: 55, splashPct: 0.5 },
  },

  realmPower: 5, // unit and keep stats x5 per realm (both sides): number inflation
  realmEnemy: 1.0, // every realm plays alike within a cycle; cycles raise the challenge
  enemyBase: 0.95, // enemy units are nearly as strong as yours at equal level (Challenging: ~1 loss in 3)
  levelStat: 1.1, // each unit level: hp and damage x1.10
  stageStat: 1.13, // each level: enemy hp and damage x1.13 (upgrades needed from about level 3)
  levels: { perRealm: 6 }, // clear level 6 to open the Portal
  cycleEnemy: 1.13, // each cycle: enemy x1.13 (and enemies start merging)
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
    stageScale: 1.15,
    cycleScale: 1.1,
    bounty: { melee: 3, ranged: 5, heavy: 10 },
    keepTotal: 30, // paid across the whole enemy keep's health
    winBonus: 75,
    lossShare: 0.3, // a loss pays up to 30% of the victory bonus...
    lossFullAt: 90, // ...reached after holding out this many seconds (never for a retreat)
  },

  costs: {
    realmScale: 6,
    unitLevel: [18, 28, 42],
    unitLevelGrowth: 1.15,
    unlock: [0, 110, 420],
    manaLevel: 35,
    manaGrowth: 1.3,
    keepLevel: 25,
    keepGrowth: 1.28,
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
    budgetPerStage: 3,
    wavesByLevel: [2, 2, 3, 3, 4, 4], // level 6 also brings the Realm Guardian
    rangedFromStage: 2,
    heavyFromStage: 4,
    guardianTier: 2, // the Realm Guardian on level 6 is a merged (two-star) heavy
    weights: { melee: 5, ranged: 3, heavy: 1.5 },
  },

  skills: { pull1: 6, pull10: 55, maxLevel: 10 },
  cards: { pull1: 100, pull10: 900, maxLevel: 15 },
  gear: { pull1: 250, pull10: 2250, maxLevel: 10 },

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

  // Prices are the defaults shown on the web; the App Store shows each player's local price.
  // Product IDs must match the in-app purchases created in App Store Connect (see docs/APP_STORE.md).
  shop: {
    adsPerDay: 2,
    adCrystals: 60,
    goldSmall: { crystals: 50, battles: 3 },
    goldBig: { crystals: 250, battles: 18 },
    boostHours: 4, // a rewarded ad unlocks x1.5 and x2 battle speed for this long
    crystalPacks: [
      { id: 'crystals_500', crystals: 500, price: '$0.99' },
      { id: 'crystals_1200', crystals: 1200, price: '$1.99' },
      { id: 'crystals_3500', crystals: 3500, price: '$4.99', tag: 'Popular' },
      { id: 'crystals_8000', crystals: 8000, price: '$9.99', tag: 'Best value' },
    ],
    speed15: { id: 'speed_15', price: '$0.99', speed: 1.5 },
    speed2: { id: 'speed_2', price: '$1.99', speed: 2 },
    goldCharm: { id: 'gold_charm', price: '$2.99', mult: 2 },
    noAds: { id: 'ad_free', price: '$3.99' },
    starter: { id: 'starter_pack', price: '$0.99', crystals: 600, scrolls: 20, gearChests: 2 },
  },

  battleBonus: { mana: 40, collectMult: 3 },

  // progress index = (cycle - 1) * 6 + realm (realm counted from 0)
  unlocks: { cards: 1, gear: 2, events: 1, dungeon: 2, skillSlots: [1, 3, 6] },

  start: { crystals: 150, scrolls: 0 },
};
