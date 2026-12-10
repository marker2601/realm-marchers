// Cards are permanent passive multipliers. Each level adds `bonus` once (1 + bonus * level).
// `unlockAt` is the progress (realms reached, counting across cycles) at which a card joins the draw pool:
// early on only a few cards drop, so repeats level them up; climbing higher adds new ones.
// To add a card later, append it here with a higher unlockAt.
// Stats: unitDmg, unitHp, keepHp, gold, mana, merge (extra stats for merged units).
export const RARITIES = {
  common: { label: 'Common', odds: 0.6, color: '#9aa7b4' },
  rare: { label: 'Rare', odds: 0.28, color: '#4aa3ff' },
  epic: { label: 'Epic', odds: 0.1, color: '#b06cff' },
  legendary: { label: 'Legendary', odds: 0.02, color: '#ffb636' },
};
export const RARITY_ORDER = ['common', 'rare', 'epic', 'legendary'];

export const CARDS = [
  { id: 'mossy_charm', name: 'Mossy Charm', rarity: 'common', bonus: { unitHp: 0.04 }, icon: 'leaf', unlockAt: 1 },
  { id: 'ember_shard', name: 'Ember Shard', rarity: 'common', bonus: { unitDmg: 0.04 }, icon: 'flame', unlockAt: 1 },
  { id: 'stone_ward', name: 'Stone Ward', rarity: 'common', bonus: { keepHp: 0.06 }, icon: 'tower', unlockAt: 1 },
  { id: 'coin_pouch', name: 'Coin Pouch', rarity: 'common', bonus: { gold: 0.05 }, icon: 'coin', unlockAt: 1 },
  { id: 'dew_drop', name: 'Dew Drop', rarity: 'common', bonus: { mana: 0.03 }, icon: 'drop', unlockAt: 2 },
  { id: 'sharp_thorn', name: 'Sharp Thorn', rarity: 'common', bonus: { unitDmg: 0.04 }, icon: 'thorn', unlockAt: 2 },
  { id: 'ironbark_sigil', name: 'Ironbark Sigil', rarity: 'rare', bonus: { unitHp: 0.06 }, icon: 'shield', unlockAt: 2 },
  { id: 'flame_pact', name: 'Flame Pact', rarity: 'rare', bonus: { unitDmg: 0.06 }, icon: 'flame', unlockAt: 3 },
  { id: 'tidal_bulwark', name: 'Tidal Bulwark', rarity: 'rare', bonus: { keepHp: 0.09 }, icon: 'wave', unlockAt: 3 },
  { id: 'merchant_seal', name: "Merchant's Seal", rarity: 'rare', bonus: { gold: 0.08 }, icon: 'coin', unlockAt: 3 },
  { id: 'moonwell', name: 'Moonwell', rarity: 'rare', bonus: { mana: 0.05 }, icon: 'moon', unlockAt: 4 },
  { id: 'fusion_rune', name: 'Fusion Rune', rarity: 'rare', bonus: { merge: 0.08 }, icon: 'merge', unlockAt: 4 },
  { id: 'storm_crown', name: 'Storm Crown', rarity: 'epic', bonus: { unitDmg: 0.09 }, icon: 'bolt', unlockAt: 4 },
  { id: 'titan_heart', name: 'Titan Heart', rarity: 'epic', bonus: { unitHp: 0.09 }, icon: 'heart', unlockAt: 5 },
  { id: 'golden_idol', name: 'Golden Idol', rarity: 'epic', bonus: { gold: 0.12 }, icon: 'coin', unlockAt: 5 },
  { id: 'twin_soul', name: 'Twin Soul', rarity: 'epic', bonus: { merge: 0.12 }, icon: 'merge', unlockAt: 6 },
  { id: 'star_forge', name: 'Star Forge', rarity: 'legendary', bonus: { unitDmg: 0.1, unitHp: 0.1 }, icon: 'star', unlockAt: 6 },
  { id: 'realm_key', name: 'Realm Key', rarity: 'legendary', bonus: { unitDmg: 0.06, unitHp: 0.06, keepHp: 0.06, gold: 0.06 }, icon: 'key', unlockAt: 7 },
];

export const STAT_LABEL = {
  unitDmg: 'Unit damage',
  unitHp: 'Unit health',
  keepHp: 'Keep health',
  gold: 'Gold earned',
  mana: 'Mana regen',
  merge: 'Merged unit stats',
};

// Copies needed to go from level `lv` to `lv + 1`.
export const copiesForNext = (lv) => lv + 1;
