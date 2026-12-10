// Cards are permanent passive multipliers. Each level adds `bonus` once (1 + bonus * level).
// Stats: unitDmg, unitHp, keepHp, gold, mana, merge (extra stats for merged units).
export const RARITIES = {
  common: { label: 'Common', odds: 0.6, color: '#9aa7b4' },
  rare: { label: 'Rare', odds: 0.28, color: '#4aa3ff' },
  epic: { label: 'Epic', odds: 0.1, color: '#b06cff' },
  legendary: { label: 'Legendary', odds: 0.02, color: '#ffb636' },
};
export const RARITY_ORDER = ['common', 'rare', 'epic', 'legendary'];

export const CARDS = [
  { id: 'mossy_charm', name: 'Mossy Charm', rarity: 'common', bonus: { unitHp: 0.04 }, icon: 'leaf' },
  { id: 'ember_shard', name: 'Ember Shard', rarity: 'common', bonus: { unitDmg: 0.04 }, icon: 'flame' },
  { id: 'stone_ward', name: 'Stone Ward', rarity: 'common', bonus: { keepHp: 0.06 }, icon: 'tower' },
  { id: 'coin_pouch', name: 'Coin Pouch', rarity: 'common', bonus: { gold: 0.05 }, icon: 'coin' },
  { id: 'dew_drop', name: 'Dew Drop', rarity: 'common', bonus: { mana: 0.03 }, icon: 'drop' },
  { id: 'sharp_thorn', name: 'Sharp Thorn', rarity: 'common', bonus: { unitDmg: 0.04 }, icon: 'thorn' },
  { id: 'ironbark_sigil', name: 'Ironbark Sigil', rarity: 'rare', bonus: { unitHp: 0.06 }, icon: 'shield' },
  { id: 'flame_pact', name: 'Flame Pact', rarity: 'rare', bonus: { unitDmg: 0.06 }, icon: 'flame' },
  { id: 'tidal_bulwark', name: 'Tidal Bulwark', rarity: 'rare', bonus: { keepHp: 0.09 }, icon: 'wave' },
  { id: 'merchant_seal', name: "Merchant's Seal", rarity: 'rare', bonus: { gold: 0.08 }, icon: 'coin' },
  { id: 'moonwell', name: 'Moonwell', rarity: 'rare', bonus: { mana: 0.05 }, icon: 'moon' },
  { id: 'fusion_rune', name: 'Fusion Rune', rarity: 'rare', bonus: { merge: 0.08 }, icon: 'merge' },
  { id: 'storm_crown', name: 'Storm Crown', rarity: 'epic', bonus: { unitDmg: 0.09 }, icon: 'bolt' },
  { id: 'titan_heart', name: 'Titan Heart', rarity: 'epic', bonus: { unitHp: 0.09 }, icon: 'heart' },
  { id: 'golden_idol', name: 'Golden Idol', rarity: 'epic', bonus: { gold: 0.12 }, icon: 'coin' },
  { id: 'twin_soul', name: 'Twin Soul', rarity: 'epic', bonus: { merge: 0.12 }, icon: 'merge' },
  { id: 'star_forge', name: 'Star Forge', rarity: 'legendary', bonus: { unitDmg: 0.1, unitHp: 0.1 }, icon: 'star' },
  { id: 'realm_key', name: 'Realm Key', rarity: 'legendary', bonus: { unitDmg: 0.06, unitHp: 0.06, keepHp: 0.06, gold: 0.06 }, icon: 'key' },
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
