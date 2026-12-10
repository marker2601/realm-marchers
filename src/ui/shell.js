// Menu frame: left navigation rail, top bar with currencies, and a content area.
import { REALMS } from '../config/realms.js';
import { BALANCE as B } from '../config/balance.js';
import { fmt } from '../core/format.js';
import { isUnlocked, unlockLabel, LEVELS } from '../core/economy.js';
import { h, icon, toast } from './ui.js';
import { triesLeft, ensureEvent } from '../core/events.js';
import { sfx } from '../platform/sfx.js';

export const NAV = [
  { id: 'home', label: 'Battle', icon: 'sword' },
  { id: 'upgrades', label: 'Upgrade', icon: 'up' },
  { id: 'cards', label: 'Collect', icon: 'card', feature: 'cards', also: ['skills', 'gear'] },
  { id: 'events', label: 'Events', icon: 'trophy', feature: 'events' },
  { id: 'dungeon', label: 'Caverns', icon: 'cave', feature: 'dungeon' },
  { id: 'tasks', label: 'Tasks', icon: 'list' },
  { id: 'shop', label: 'Shop', icon: 'shop' },
];

function badge(app, id) {
  const s = app.state;
  switch (id) {
    case 'upgrades':
      return !!s.cleared;
    case 'cards':
      return s.crystals >= B.cards.pull1 || s.scrolls >= B.skills.pull1;
    case 'dungeon':
      return s.dungeon.keys > 0;
    case 'events':
      return triesLeft(s) > 0;
    case 'tasks':
      return s.daily.chestReady || s.daily.tasks.some((t) => !t.claimed && t.progress >= t.target);
    case 'shop':
      return s.shop.adsLeft > 0;
    default:
      return false;
  }
}

export function renderShell(root, app, active) {
  const s = app.state;
  ensureEvent(s);
  const realm = REALMS[s.realm];
  const rail = h(
    'nav',
    { class: 'rail', 'aria-label': 'Main' },
    NAV.map((n) => {
      const locked = n.feature && !isUnlocked(s, n.feature);
      const here = n.id === active || (n.also || []).includes(active);
      return h(
        'button',
        {
          class: `rail-btn${here ? ' active' : ''}${locked ? ' locked' : ''}`,
          'aria-current': here ? 'page' : null,
          onClick: () => {
            sfx('click');
            if (locked) {
              toast(`${n.label} unlock at ${unlockLabel(n.feature)}`);
              return;
            }
            app.go(n.id);
          },
        },
        icon(locked ? 'lock' : n.icon),
        h('span', null, n.label),
        !locked && badge(app, n.id) ? h('i', { class: 'dot' }) : null,
      );
    }),
  );
  const topbar = h(
    'header',
    { class: 'topbar' },
    h(
      'div',
      { class: 'where' },
      h('strong', null, realm.name),
      h('span', null, `Cycle ${s.cycle} · Realm ${s.realm + 1}/6 · ${s.cleared ? 'Realm cleared' : `Level ${s.stage}/${LEVELS}`}`),
    ),
    h(
      'div',
      { class: 'wallet' },
      h('span', { class: 'coin', title: 'Gold' }, icon('gold'), fmt(s.gold)),
      h('span', { class: 'coin', title: 'Crystals' }, icon('crystal'), fmt(s.crystals)),
      h('span', { class: 'coin', title: 'Scrolls' }, icon('scroll'), fmt(s.scrolls)),
      h('button', { class: 'icon-btn', 'aria-label': 'Settings', onClick: () => app.openSettings() }, icon('gear')),
    ),
  );
  const content = h('main', { class: 'content', id: 'content' });
  root.replaceChildren(h('div', { class: `shell realm-${realm.id}` }, rail, h('div', { class: 'main-col' }, topbar, content)));
  return content;
}
