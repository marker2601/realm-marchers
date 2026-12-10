// Accessories (gear): one item per slot is worn at a time and adds its bonus x level to the whole army.
// Items come from Gear Chests (crystals) and event rewards; repeats level them up.
// To add an item later, append it here; `unlockAt` works like for cards (progress needed before it can drop).
export const GEAR_SLOTS = [
  { id: 'weapon', name: 'Weapon' },
  { id: 'armor', name: 'Armor' },
  { id: 'ring', name: 'Ring' },
  { id: 'amulet', name: 'Amulet' },
];

// Chest odds per rarity (labels and colours come from the card rarities).
export const GEAR_ODDS = { common: 0.6, rare: 0.3, epic: 0.09, legendary: 0.01 };

export const GEAR = [
  { id: 'bronze_blade', name: 'Bronze Blade', slot: 'weapon', rarity: 'common', bonus: { unitDmg: 0.05 }, glyph: '🗡️', unlockAt: 0 },
  { id: 'ember_saber', name: 'Ember Saber', slot: 'weapon', rarity: 'rare', bonus: { unitDmg: 0.08 }, glyph: '⚔️', unlockAt: 0 },
  { id: 'starsteel_edge', name: 'Starsteel Edge', slot: 'weapon', rarity: 'epic', bonus: { unitDmg: 0.12 }, glyph: '🌠', unlockAt: 3 },
  { id: 'leather_vest', name: 'Leather Vest', slot: 'armor', rarity: 'common', bonus: { unitHp: 0.05 }, glyph: '🦺', unlockAt: 0 },
  { id: 'coral_mail', name: 'Coral Mail', slot: 'armor', rarity: 'rare', bonus: { unitHp: 0.08 }, glyph: '🐚', unlockAt: 0 },
  { id: 'titan_plate', name: 'Titan Plate', slot: 'armor', rarity: 'epic', bonus: { unitHp: 0.12 }, glyph: '🛡️', unlockAt: 3 },
  { id: 'copper_ring', name: 'Copper Ring', slot: 'ring', rarity: 'common', bonus: { gold: 0.06 }, glyph: '💍', unlockAt: 0 },
  { id: 'mana_band', name: 'Mana Band', slot: 'ring', rarity: 'rare', bonus: { mana: 0.06 }, glyph: '🔷', unlockAt: 0 },
  { id: 'fusion_loop', name: 'Fusion Loop', slot: 'ring', rarity: 'epic', bonus: { merge: 0.12 }, glyph: '♾️', unlockAt: 4 },
  { id: 'pebble_charm', name: 'Pebble Charm', slot: 'amulet', rarity: 'common', bonus: { keepHp: 0.08 }, glyph: '🪨', unlockAt: 0 },
  { id: 'storm_pendant', name: 'Storm Pendant', slot: 'amulet', rarity: 'rare', bonus: { unitDmg: 0.05, unitHp: 0.05 }, glyph: '⚡', unlockAt: 0 },
  { id: 'phoenix_amulet', name: 'Phoenix Amulet', slot: 'amulet', rarity: 'legendary', bonus: { unitDmg: 0.08, unitHp: 0.08, keepHp: 0.08, gold: 0.08 }, glyph: '🔥', unlockAt: 0 },
];

export const GEAR_RARITY_RANK = { common: 0, rare: 1, epic: 2, legendary: 3 };

// Copies needed to go from level `lv` to `lv + 1`.
export const gearCopiesForNext = (lv) => lv + 1;
