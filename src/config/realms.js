// Six mythic realms, three units each: a free melee starter, a ranged unit and a heavy.
// `look` drives the procedural drawing in render/draw.js.
export const REALMS = [
  {
    id: 'grove',
    name: 'Mushroom Grove',
    tagline: 'Where the spores march',
    scenery: 'hills',
    sky: ['#8fd3c4', '#eaf6d2'],
    far: '#79a98a',
    ground: '#5e8a3e',
    groundTop: '#86b553',
    palette: { main: '#e0574b', second: '#f6e6c4', accent: '#6f9a3a', dark: '#4a2f22', glow: '#ffe27a', skin: '#f3dcb4' },
    units: [
      { id: 'sporeling', name: 'Sporeling', role: 'melee', look: { body: 'round', head: 'cap', weapon: 'club' }, blurb: 'Small, brave and free.' },
      { id: 'puffcap', name: 'Puffcap Spitter', role: 'ranged', proj: 'spore', look: { body: 'tall', head: 'cap', weapon: 'staff' }, blurb: 'Lobs spore puffs from afar.' },
      { id: 'barkgolem', name: 'Bark Golem', role: 'heavy', look: { body: 'block', head: 'leaf', weapon: 'fists', wood: true }, blurb: 'Slow wood, heavy blows.' },
    ],
  },
  {
    id: 'ember',
    name: 'Ember Forge',
    tagline: 'Hammered in living fire',
    scenery: 'volcano',
    sky: ['#3a1f2b', '#f08a4b'],
    far: '#5a2b2b',
    ground: '#4a3232',
    groundTop: '#7a4a3a',
    palette: { main: '#ff7a2f', second: '#ffd166', accent: '#c4352b', dark: '#2b1a1a', glow: '#ffe08a', skin: '#ff9a5c' },
    units: [
      { id: 'cinderimp', name: 'Cinder Imp', role: 'melee', look: { body: 'round', head: 'horns', weapon: 'blade' }, blurb: 'Quick, hot-headed, cheap.' },
      { id: 'flameslinger', name: 'Flame Slinger', role: 'ranged', proj: 'fire', look: { body: 'tall', head: 'horns', weapon: 'sling' }, blurb: 'Hurls embers in an arc.' },
      { id: 'magmabrute', name: 'Magma Brute', role: 'heavy', look: { body: 'block', head: 'horns', weapon: 'fists', cracks: true }, blurb: 'A walking furnace.' },
    ],
  },
  {
    id: 'tide',
    name: 'Tide Kingdom',
    tagline: 'The sea sends its knights',
    scenery: 'waves',
    sky: ['#5fb7e8', '#d7f1ff'],
    far: '#3d8fc4',
    ground: '#c9b37a',
    groundTop: '#e8d59b',
    palette: { main: '#2f9fd6', second: '#bdf2ff', accent: '#ff7d6b', dark: '#173b5a', glow: '#c8fbff', skin: '#ff9f8a' },
    units: [
      { id: 'crabsquire', name: 'Crab Squire', role: 'melee', look: { body: 'round', head: 'stalks', weapon: 'claw', skinBody: true }, blurb: 'Pinches first, asks later.' },
      { id: 'bubblemage', name: 'Bubble Mage', role: 'ranged', proj: 'bubble', look: { body: 'tall', head: 'bowl', weapon: 'staff' }, blurb: 'Pops foes from a distance.' },
      { id: 'shelltitan', name: 'Shell Titan', role: 'heavy', look: { body: 'block', head: 'shell', weapon: 'fists' }, blurb: 'Armoured like a reef.' },
    ],
  },
  {
    id: 'storm',
    name: 'Storm Peaks',
    tagline: 'Thunder rolls downhill',
    scenery: 'peaks',
    sky: ['#4b5a7a', '#c4d0e4'],
    far: '#4f5b75',
    ground: '#5d6470',
    groundTop: '#8a93a0',
    palette: { main: '#7fd1ff', second: '#e8f4ff', accent: '#ffd43b', dark: '#2a3550', glow: '#fff3a0', skin: '#a8d48a' },
    units: [
      { id: 'galegoblin', name: 'Gale Goblin', role: 'melee', look: { body: 'round', head: 'ears', weapon: 'blade', greenSkin: true }, blurb: 'Rides the wind into battle.' },
      { id: 'thunderarcher', name: 'Thunder Archer', role: 'ranged', proj: 'bolt', look: { body: 'tall', head: 'hood', weapon: 'bow' }, blurb: 'Arrows that crackle.' },
      { id: 'rocrider', name: 'Roc Rider', role: 'heavy', look: { body: 'bird', head: 'ears', weapon: 'spear', greenSkin: true }, blurb: 'A giant bird and a tiny lance.' },
    ],
  },
  {
    id: 'clock',
    name: 'Clockwork City',
    tagline: 'Tick, tock, attack',
    scenery: 'gears',
    sky: ['#6b4f3a', '#e6c79a'],
    far: '#8a6a4a',
    ground: '#55473a',
    groundTop: '#8c7356',
    palette: { main: '#c99a3e', second: '#f2e3c2', accent: '#3fa7a0', dark: '#3b2a1e', glow: '#ffeaa0', skin: '#d9c3a0' },
    units: [
      { id: 'cogknight', name: 'Cog Knight', role: 'melee', look: { body: 'round', head: 'cog', weapon: 'blade', metal: true }, blurb: 'Wound up and ready.' },
      { id: 'geargunner', name: 'Gear Gunner', role: 'ranged', proj: 'bullet', look: { body: 'tall', head: 'goggles', weapon: 'gun' }, blurb: 'Brass barrels, steady aim.' },
      { id: 'steamcolossus', name: 'Steam Colossus', role: 'heavy', look: { body: 'block', head: 'chimney', weapon: 'fists', metal: true }, blurb: 'Pistons the size of houses.' },
    ],
  },
  {
    id: 'star',
    name: 'Star Citadel',
    tagline: 'The last realm, among the stars',
    scenery: 'stars',
    sky: ['#0d0b26', '#3b2a6e'],
    far: '#2a2160',
    ground: '#2b2550',
    groundTop: '#5a4ea0',
    palette: { main: '#9b7bff', second: '#e9e2ff', accent: '#4de2ff', dark: '#1a1440', glow: '#b8f6ff', skin: '#c9c0ff' },
    units: [
      { id: 'cometsquire', name: 'Comet Squire', role: 'melee', look: { body: 'round', head: 'star', weapon: 'blade' }, blurb: 'Bright, fast, fearless.' },
      { id: 'novacaster', name: 'Nova Caster', role: 'ranged', proj: 'nova', look: { body: 'tall', head: 'halo', weapon: 'orb' }, blurb: 'Throws little suns.' },
      { id: 'voidleviathan', name: 'Void Leviathan', role: 'heavy', look: { body: 'serpent', head: 'star', weapon: 'none' }, blurb: 'A serpent made of night.' },
    ],
  },
];

// Crystal Caverns: fixed rosters, independent of your realm.
export const CAVERN = {
  id: 'cavern',
  name: 'Crystal Caverns',
  scenery: 'cave',
  sky: ['#141a2a', '#2c3a5a'],
  far: '#1f2a44',
  ground: '#2e2a3a',
  groundTop: '#4a4560',
  palette: { main: '#f0b429', second: '#fff1c1', accent: '#62e0ff', dark: '#2a2030', glow: '#9ff4ff', skin: '#f2c9a0' },
  enemyPalette: { main: '#a06ad8', second: '#d4b8f5', accent: '#4dffb8', dark: '#3a2450', glow: '#7dffcf', skin: '#b89ad8' },
  player: [
    { id: 'miner', name: 'Miner', role: 'melee', look: { body: 'round', head: 'lamp', weapon: 'pick' }, blurb: 'Digs in and holds.' },
    { id: 'lanternmage', name: 'Lantern Mage', role: 'ranged', proj: 'glow', look: { body: 'tall', head: 'hood', weapon: 'lantern' }, blurb: 'Light that burns.' },
    { id: 'drillgolem', name: 'Drill Golem', role: 'heavy', look: { body: 'block', head: 'lamp', weapon: 'drill', metal: true }, blurb: 'Bores straight through.' },
  ],
  enemy: [
    { id: 'glowbeetle', name: 'Glow Beetle', role: 'melee', look: { body: 'beetle', head: 'antenna', weapon: 'none' } },
    { id: 'spitbat', name: 'Spit Bat', role: 'ranged', proj: 'acid', look: { body: 'bat', head: 'none', weapon: 'none' } },
    { id: 'rockcrawler', name: 'Rock Crawler', role: 'heavy', look: { body: 'block', head: 'spikes', weapon: 'fists', rock: true } },
  ],
};

export const ROLE_LABEL = { melee: 'Melee', ranged: 'Ranged', heavy: 'Heavy' };
export const ROLES = ['melee', 'ranged', 'heavy'];
