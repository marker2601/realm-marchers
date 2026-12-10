// Active skills cast by hand during battle. `value(lv)` is the main number at a level.
export const SKILLS = {
  rootbind: {
    name: 'Rootbind',
    color: '#6fcf5b',
    icon: 'vine',
    glyph: '\u{1F33F}',
    cooldown: 30,
    value: (lv) => 3 + 0.3 * (lv - 1),
    desc: (v) => `Vines hold every enemy in place for ${v.toFixed(1)}s.`,
  },
  starfall: {
    name: 'Starfall',
    color: '#ffd84d',
    icon: 'star',
    glyph: '\u{1F320}',
    cooldown: 25,
    value: (lv) => 1.2 + 0.15 * (lv - 1),
    count: (lv) => 7 + lv,
    desc: (v, lv) => `${7 + lv} stars strike random enemies for ${Math.round(v * 100)}% of your melee damage each.`,
  },
  rallyhorn: {
    name: 'Rally Horn',
    color: '#ff8a4d',
    icon: 'horn',
    glyph: '\u{1F4EF}',
    cooldown: 35,
    duration: 10,
    value: (lv) => 0.2 + 0.04 * (lv - 1),
    desc: (v) => `Your units gain +${Math.round(v * 100)}% damage and speed for 10s.`,
  },
  manasurge: {
    name: 'Mana Surge',
    color: '#59b8ff',
    icon: 'drop',
    glyph: '\u{1F4A7}',
    cooldown: 40,
    value: (lv) => 30 + 5 * (lv - 1),
    desc: (v) => `Instantly gain ${Math.round(v)} mana.`,
  },
  fusionpulse: {
    name: 'Fusion Pulse',
    color: '#d36bff',
    icon: 'merge',
    glyph: '\u2728',
    cooldown: 45,
    value: (lv) => 0.2 + 0.03 * (lv - 1),
    desc: (v) => `Merge every matching pair on the field, then heal your units ${Math.round(v * 100)}%.`,
  },
  guardiandome: {
    name: 'Guardian Dome',
    color: '#7ff0e0',
    icon: 'dome',
    glyph: '\u{1F6E1}\uFE0F',
    cooldown: 40,
    value: (lv) => 6 + 0.4 * (lv - 1),
    reduce: 0.5,
    desc: (v) => `Your units and keep take 50% less damage for ${v.toFixed(1)}s.`,
  },
};

export const SKILL_IDS = Object.keys(SKILLS);

// Copies needed to go from level `lv` to `lv + 1`.
export const skillCopiesForNext = (lv) => lv;
