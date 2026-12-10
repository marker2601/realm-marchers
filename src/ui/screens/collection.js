// Cards and Skills screens.
import { BALANCE as B } from '../../config/balance.js';
import { CARDS, RARITIES, RARITY_ORDER, STAT_LABEL, copiesForNext } from '../../config/cards.js';
import { SKILLS, SKILL_IDS, skillCopiesForNext } from '../../config/skills.js';
import { cardMults, skillSlotsUnlocked, skillInfo, progressLabel, progressIndex, cardOdds, skillPool, isUnlocked, unlockLabel, gearOdds } from '../../core/economy.js';
import { pullCards, pullSkills, toggleEquip, pullGear, equipGear } from '../../core/actions.js';
import { GEAR, GEAR_SLOTS, gearCopiesForNext } from '../../config/gear.js';
import { mult } from '../../core/format.js';
import { h, icon, modal, toast, progressBar } from '../ui.js';
import { sfx } from '../../platform/sfx.js';
import { haptic } from '../../platform/haptics.js';

const CARD_GLYPH = { leaf: '🍃', flame: '🔥', tower: '🏰', coin: '🪙', drop: '💧', thorn: '🌵', shield: '🛡️', wave: '🌊', moon: '🌙', merge: '♾️', bolt: '⚡', heart: '❤️', star: '🌟', key: '🗝️' };

function bonusText(card, lv) {
  return Object.entries(card.bonus)
    .map(([k, v]) => `${STAT_LABEL[k]} +${Math.round(v * lv * 100)}%`)
    .join(', ');
}

// Tabs shared by the Cards, Skills and Gear pages.
function tabs(app, active) {
  const s = app.state;
  const items = [
    ['cards', 'Cards', 'cards'],
    ['skills', 'Skills', 'skills'],
    ['gear', 'Gear', 'gear'],
  ];
  return h(
    'div',
    { class: 'tabs', role: 'tablist' },
    items.map(([id, label, feature]) => {
      const locked = !isUnlocked(s, feature);
      return h(
        'button',
        {
          class: `tab${id === active ? ' active' : ''}${locked ? ' locked' : ''}`,
          role: 'tab',
          'aria-selected': String(id === active),
          onClick: () => {
            sfx('click');
            if (locked) toast(`${label} unlock at ${unlockLabel(feature)}`);
            else if (id !== active) app.go(id);
          },
        },
        locked ? icon('lock') : null,
        label,
      );
    }),
  );
}

export function renderCards(el, app) {
  const s = app.state;
  const m = cardMults(s);
  const owned = Object.keys(s.cards).length;
  const p = progressIndex(s);

  const pull = (n) => () => {
    const res = pullCards(s, n, Math.random);
    if (!res) {
      sfx('error');
      toast('Not enough crystals');
      return;
    }
    sfx('pull');
    haptic('medium');
    app.save();
    app.refresh();
    showPulls(res);
  };

  const head = h(
    'div',
    { class: 'section-head' },
    h('h2', null, `Cards ${owned}/${CARDS.length}`),
    h(
      'div',
      { class: 'power' },
      ['unitDmg', 'unitHp', 'keepHp', 'gold', 'mana', 'merge'].map((k) => h('span', null, `${STAT_LABEL[k]} ${mult(m[k] / (k === 'gold' && s.shop.goldCharm ? B.shop.goldCharm.mult : 1))}`)),
    ),
  );
  const actions = h(
    'div',
    { class: 'pull-row' },
    h('button', { class: `btn primary${s.crystals >= B.cards.pull1 ? '' : ' poor'}`, onClick: pull(1) }, 'Draw 1', h('span', { class: 'cost' }, icon('crystal'), String(B.cards.pull1))),
    h('button', { class: `btn primary${s.crystals >= B.cards.pull10 ? '' : ' poor'}`, onClick: pull(10) }, 'Draw 10', h('span', { class: 'cost' }, icon('crystal'), String(B.cards.pull10))),
    h('button', { class: 'btn ghost', onClick: () => showOdds(s) }, 'Odds'),
    h('p', { class: 'muted small' }, 'Cards are permanent and always active. Repeats level them up; new cards join the draws as you reach higher realms.'),
  );

  const grid = h(
    'div',
    { class: 'card-grid' },
    CARDS.map((c) => {
      const own = s.cards[c.id];
      const r = RARITIES[c.rarity];
      if (!own) {
        const later = (c.unlockAt ?? 0) > p;
        return h(
          'div',
          { class: `tcg missing${later ? ' later' : ''}`, style: { '--r': r.color } },
          h('div', { class: 'glyph' }, later ? '🔒' : '?'),
          h('div', { class: 'tcg-name' }, c.name),
          h('div', { class: 'tcg-sub' }, later ? `Drops from ${progressLabel(c.unlockAt)}` : `${r.label} · can drop now`),
        );
      }
      const need = copiesForNext(own.lv);
      const max = own.lv >= B.cards.maxLevel;
      return h(
        'div',
        { class: 'tcg', style: { '--r': r.color }, title: bonusText(c, own.lv) },
        h('div', { class: 'glyph' }, CARD_GLYPH[c.icon] || '✦'),
        h('div', { class: 'tcg-name' }, c.name),
        h('div', { class: 'tcg-sub' }, `Lv ${own.lv} · ${bonusText(c, own.lv)}`),
        max ? h('div', { class: 'tcg-max' }, 'MAX') : h('div', { class: 'tcg-copies' }, progressBar(own.copies / need), `${own.copies}/${need}`),
      );
    }),
  );
  el.replaceChildren(h('div', { class: 'collection' }, tabs(app, 'cards'), head, actions, grid));
}

function showPulls(res) {
  modal({
    title: res.length > 1 ? `You drew ${res.length} cards` : 'You drew a card',
    className: 'pulls',
    body: h(
      'div',
      { class: 'pull-results' },
      res.map((r) => {
        const c = CARDS.find((x) => x.id === r.id);
        return h(
          'div',
          { class: 'tcg small', style: { '--r': RARITIES[c.rarity].color } },
          h('div', { class: 'glyph' }, CARD_GLYPH[c.icon] || '✦'),
          h('div', { class: 'tcg-name' }, c.name),
          h('div', { class: 'tcg-sub' }, r.isNew ? 'NEW' : r.leveled ? 'Level up!' : r.maxed ? 'Max (+10 crystals)' : '+1 copy'),
        );
      }),
    ),
    buttons: [{ label: 'Nice', kind: 'primary' }],
  });
}

export function showOdds(state) {
  const s = state && state.cards ? state : globalThis.realmMarchers?.state;
  const odds = cardOdds(s);
  const skills = skillPool(s);
  modal({
    title: 'Draw odds',
    body: h(
      'div',
      null,
      h('p', null, 'Each draw picks a rarity first, then a card of that rarity at equal chance. Only cards you have reached can drop; the table shows your current odds.'),
      h(
        'table',
        { class: 'odds' },
        h('tr', null, h('th', null, 'Rarity'), h('th', null, 'Chance'), h('th', null, 'Cards'), h('th', null, 'Each card')),
        odds.map((o) =>
          h(
            'tr',
            null,
            h('td', { style: { color: RARITIES[o.rarity].color } }, RARITIES[o.rarity].label),
            h('td', null, `${(o.chance * 100).toFixed(1)}%`),
            h('td', null, String(o.count)),
            h('td', null, o.count ? `${(o.each * 100).toFixed(2)}%` : 'not yet'),
          ),
        ),
      ),
      h('p', { class: 'muted' }, `Skill draws: each of your ${skills.length} available skills has a ${(100 / Math.max(1, skills.length)).toFixed(2)}% chance.`),
    ),
    buttons: [{ label: 'Close', kind: 'primary' }],
  });
}

export function renderSkills(el, app) {
  const s = app.state;
  const slots = skillSlotsUnlocked(s);

  const pull = (n) => () => {
    const res = pullSkills(s, n, Math.random);
    if (!res) {
      sfx('error');
      toast('Not enough scrolls');
      return;
    }
    sfx('pull');
    haptic('medium');
    app.save();
    app.refresh();
    modal({
      title: 'Skills drawn',
      body: h(
        'div',
        { class: 'pull-results' },
        res.map((r) => h('div', { class: 'skill-chip', style: { '--c': SKILLS[r.id].color } }, h('strong', null, SKILLS[r.id].name), h('span', null, r.isNew ? 'NEW' : r.leveled ? 'Level up!' : r.maxed ? 'Max (+2 scrolls)' : '+1 copy'))),
      ),
      buttons: [{ label: 'Great', kind: 'primary' }],
    });
  };

  const loadout = h(
    'div',
    { class: 'loadout' },
    s.loadout.map((id, i) => {
      if (!slots[i]) return h('div', { class: 'slot locked' }, icon('lock'), h('span', null, `Unlocks at ${progressLabel(B.unlocks.skillSlots[i])}`));
      if (!id) return h('div', { class: 'slot empty' }, h('span', null, `Slot ${i + 1}: empty`));
      const info = skillInfo(id, s.skills[id].lv);
      return h('div', { class: 'slot', style: { '--c': info.color } }, h('strong', null, info.name), h('span', null, `Lv ${info.lv} · ${info.cooldown}s cooldown`));
    }),
  );

  const list = h(
    'div',
    { class: 'skill-list' },
    SKILL_IDS.map((id) => {
      const own = s.skills[id];
      const def = SKILLS[id];
      if (!own) {
        const later = (def.unlockAt ?? 0) > progressIndex(s);
        return h('div', { class: 'skill-row missing', style: { '--c': def.color } }, h('div', { class: 'skill-badge' }, later ? '🔒' : '?'), h('div', { class: 'skill-text' }, h('strong', null, def.name), h('span', { class: 'muted' }, later ? `Drops from ${progressLabel(def.unlockAt)}` : 'Can drop now')));
      }
      const info = skillInfo(id, own.lv);
      const equipped = s.loadout.includes(id);
      const need = skillCopiesForNext(own.lv);
      const max = own.lv >= B.skills.maxLevel;
      return h(
        'div',
        { class: `skill-row${equipped ? ' equipped' : ''}`, style: { '--c': def.color } },
        h('div', { class: 'skill-badge' }, def.glyph),
        h('div', { class: 'skill-text' }, h('strong', null, `${def.name} · Lv ${own.lv}`), h('span', null, info.text), max ? h('span', { class: 'muted' }, 'Max level') : h('div', { class: 'tcg-copies' }, progressBar(own.copies / need), `${own.copies}/${need}`)),
        h(
          'button',
          {
            class: `btn small ${equipped ? 'ghost' : 'primary'}`,
            onClick: () => {
              if (toggleEquip(s, id)) {
                sfx('click');
                app.save();
                app.refresh();
              } else toast('No free skill slot');
            },
          },
          equipped ? 'Unequip' : 'Equip',
        ),
      );
    }),
  );

  el.replaceChildren(
    h(
      'div',
      { class: 'collection' },
      tabs(app, 'skills'),
      h('div', { class: 'section-head' }, h('h2', null, 'Skills'), h('p', { class: 'muted small' }, 'Cast skills during battle. Equipped skills appear as buttons.')),
      loadout,
      h(
        'div',
        { class: 'pull-row' },
        h('button', { class: `btn primary${s.scrolls >= B.skills.pull1 ? '' : ' poor'}`, onClick: pull(1) }, 'Draw 1', h('span', { class: 'cost' }, icon('scroll'), String(B.skills.pull1))),
        h('button', { class: `btn primary${s.scrolls >= B.skills.pull10 ? '' : ' poor'}`, onClick: pull(10) }, 'Draw 10', h('span', { class: 'cost' }, icon('scroll'), String(B.skills.pull10))),
        h('p', { class: 'muted small' }, 'Scrolls come from Portals and the 7-day task chest.'),
      ),
      list,
    ),
  );
}

function gearBonusText(def, lv) {
  return Object.entries(def.bonus)
    .map(([k, v]) => `${STAT_LABEL[k]} +${Math.round(v * lv * 100)}%`)
    .join(', ');
}

export function renderGear(el, app) {
  const s = app.state;
  const owned = Object.keys(s.gear.items).length;
  const open = (n) => () => {
    const res = pullGear(s, n, Math.random);
    if (!res) {
      sfx('error');
      toast('Not enough crystals');
      return;
    }
    sfx('pull');
    haptic('medium');
    app.save();
    app.refresh();
    modal({
      title: n > 1 ? `${n} Gear Chests opened` : 'Gear Chest opened',
      className: 'pulls',
      body: h(
        'div',
        { class: 'pull-results' },
        res.map((r) => {
          const g = GEAR.find((x) => x.id === r.id);
          return h(
            'div',
            { class: 'tcg small', style: { '--r': RARITIES[g.rarity].color } },
            h('div', { class: 'glyph' }, g.glyph),
            h('div', { class: 'tcg-name' }, g.name),
            h('div', { class: 'tcg-sub' }, r.isNew ? 'NEW' : r.leveled ? 'Level up!' : r.maxed ? 'Max (+25 crystals)' : '+1 copy'),
          );
        }),
      ),
      buttons: [{ label: 'Nice', kind: 'primary' }],
    });
  };

  const worn = h(
    'div',
    { class: 'gear-slots' },
    GEAR_SLOTS.map((slot) => {
      const id = s.gear.equipped[slot.id];
      const g = id && GEAR.find((x) => x.id === id);
      if (!g) return h('div', { class: 'gear-slot empty' }, h('div', { class: 'glyph' }, '＋'), h('strong', null, slot.name), h('span', { class: 'muted small' }, 'Empty'));
      const lv = s.gear.items[id].lv;
      return h(
        'div',
        { class: 'gear-slot', style: { '--r': RARITIES[g.rarity].color } },
        h('div', { class: 'glyph' }, g.glyph),
        h('strong', null, g.name),
        h('span', { class: 'small' }, `Lv ${lv} · ${gearBonusText(g, lv)}`),
      );
    }),
  );

  const p = progressIndex(s);
  const list = h(
    'div',
    { class: 'card-grid' },
    GEAR.map((g) => {
      const own = s.gear.items[g.id];
      const r = RARITIES[g.rarity];
      if (!own) {
        const later = (g.unlockAt ?? 0) > p;
        return h(
          'div',
          { class: `tcg missing${later ? ' later' : ''}`, style: { '--r': r.color } },
          h('div', { class: 'glyph' }, later ? '🔒' : '?'),
          h('div', { class: 'tcg-name' }, g.name),
          h('div', { class: 'tcg-sub' }, later ? `Drops from ${progressLabel(g.unlockAt)}` : `${r.label} ${GEAR_SLOTS.find((x) => x.id === g.slot).name.toLowerCase()}`),
        );
      }
      const need = gearCopiesForNext(own.lv);
      const max = own.lv >= B.gear.maxLevel;
      const wearing = s.gear.equipped[g.slot] === g.id;
      return h(
        'div',
        { class: `tcg${wearing ? ' worn' : ''}`, style: { '--r': r.color } },
        h('div', { class: 'glyph' }, g.glyph),
        h('div', { class: 'tcg-name' }, g.name),
        h('div', { class: 'tcg-sub' }, `Lv ${own.lv} · ${gearBonusText(g, own.lv)}`),
        max ? h('div', { class: 'tcg-max' }, 'MAX') : h('div', { class: 'tcg-copies' }, progressBar(own.copies / need), `${own.copies}/${need}`),
        h(
          'button',
          {
            class: `btn small ${wearing ? 'ghost' : 'primary'}`,
            onClick: () => {
              equipGear(s, g.id);
              sfx('click');
              app.save();
              app.refresh();
            },
          },
          wearing ? 'Take off' : 'Wear',
        ),
      );
    }),
  );

  const odds = gearOdds(s);
  el.replaceChildren(
    h(
      'div',
      { class: 'collection' },
      tabs(app, 'gear'),
      h('div', { class: 'section-head' }, h('h2', null, `Gear ${owned}/${GEAR.length}`), h('p', { class: 'muted small' }, 'Wear one item in each slot. Its bonus applies to your whole army; repeats level it up.')),
      worn,
      h(
        'div',
        { class: 'pull-row' },
        h('button', { class: `btn primary${s.crystals >= B.gear.pull1 ? '' : ' poor'}`, onClick: open(1) }, 'Open chest', h('span', { class: 'cost' }, icon('crystal'), String(B.gear.pull1))),
        h('button', { class: `btn primary${s.crystals >= B.gear.pull10 ? '' : ' poor'}`, onClick: open(10) }, 'Open 10', h('span', { class: 'cost' }, icon('crystal'), String(B.gear.pull10))),
        h('p', { class: 'muted small' }, odds.filter((o) => o.count).map((o) => `${RARITIES[o.rarity].label} ${(o.chance * 100).toFixed(0)}%`).join(' · ')),
      ),
      list,
    ),
  );
}
