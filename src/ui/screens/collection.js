// Cards and Skills screens.
import { BALANCE as B } from '../../config/balance.js';
import { CARDS, RARITIES, RARITY_ORDER, STAT_LABEL, copiesForNext } from '../../config/cards.js';
import { SKILLS, SKILL_IDS, skillCopiesForNext } from '../../config/skills.js';
import { cardMults, skillSlotsUnlocked, skillInfo, progressLabel } from '../../core/economy.js';
import { pullCards, pullSkills, toggleEquip } from '../../core/actions.js';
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

export function renderCards(el, app) {
  const s = app.state;
  const m = cardMults(s);
  const owned = Object.keys(s.cards).length;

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
    h('button', { class: 'btn ghost', onClick: showOdds }, 'Odds'),
    h('p', { class: 'muted small' }, 'Cards are permanent and always active. Duplicates level them up.'),
  );

  const grid = h(
    'div',
    { class: 'card-grid' },
    CARDS.map((c) => {
      const own = s.cards[c.id];
      const r = RARITIES[c.rarity];
      if (!own) {
        return h('div', { class: 'tcg missing', style: { '--r': r.color } }, h('div', { class: 'glyph' }, '?'), h('div', { class: 'tcg-name' }, c.name), h('div', { class: 'tcg-sub' }, r.label));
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
  el.replaceChildren(h('div', { class: 'collection' }, head, actions, grid));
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

export function showOdds() {
  modal({
    title: 'Draw odds',
    body: h(
      'div',
      null,
      h('p', null, 'Each draw picks a rarity first, then a card of that rarity at equal chance.'),
      h(
        'table',
        { class: 'odds' },
        h('tr', null, h('th', null, 'Rarity'), h('th', null, 'Chance'), h('th', null, 'Cards'), h('th', null, 'Each card')),
        RARITY_ORDER.map((r) => {
          const n = CARDS.filter((c) => c.rarity === r).length;
          return h(
            'tr',
            null,
            h('td', { style: { color: RARITIES[r].color } }, RARITIES[r].label),
            h('td', null, `${(RARITIES[r].odds * 100).toFixed(0)}%`),
            h('td', null, String(n)),
            h('td', null, `${((RARITIES[r].odds / n) * 100).toFixed(2)}%`),
          );
        }),
      ),
      h('p', { class: 'muted' }, `Skill draws: each of the ${SKILL_IDS.length} skills has a ${(100 / SKILL_IDS.length).toFixed(2)}% chance.`),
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
      if (!own) return h('div', { class: 'skill-row missing', style: { '--c': def.color } }, h('div', { class: 'skill-badge' }, '?'), h('div', { class: 'skill-text' }, h('strong', null, def.name), h('span', { class: 'muted' }, 'Not found yet')));
      const info = skillInfo(id, own.lv);
      const equipped = s.loadout.includes(id);
      const need = skillCopiesForNext(own.lv);
      const max = own.lv >= B.skills.maxLevel;
      return h(
        'div',
        { class: `skill-row${equipped ? ' equipped' : ''}`, style: { '--c': def.color } },
        h('div', { class: 'skill-badge' }, def.name.split(' ').map((w) => w[0]).join('')),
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
