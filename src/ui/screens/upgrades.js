import { BALANCE as B } from '../../config/balance.js';
import { REALMS, ROLE_LABEL } from '../../config/realms.js';
import { fmt, mult } from '../../core/format.js';
import {
  playerRoster, unitUpgradeCost, unlockCost, manaUpgradeCost, keepUpgradeCost, portalRewards, LEVELS,
  manaRegen, playerKeepHp, powerSummary, cardMults,
} from '../../core/economy.js';
import { buyUnitLevel, unlockUnit, buyMana, buyKeep, doPortal, canPortal } from '../../core/actions.js';
import { drawPortrait } from '../../render/draw.js';
import { h, icon, modal, toast, portraitCanvas } from '../ui.js';
import { sfx } from '../../platform/sfx.js';
import { haptic } from '../../platform/haptics.js';

export function renderUpgrades(el, app) {
  const s = app.state;
  const roster = playerRoster(s);
  const m = cardMults(s);

  const act = (fn, ok = 'buy') => () => {
    if (fn(s)) {
      sfx(ok);
      haptic('light');
      app.save();
      app.refresh();
    } else {
      sfx('error');
      toast('Not enough gold');
    }
  };

  const units = roster.map((def, i) => {
    const locked = !def.unlocked;
    const price = locked ? unlockCost(s.realm, i) : unitUpgradeCost(s.realm, i, s.up.unitLv[i]);
    return h(
      'div',
      { class: `up-card${locked ? ' locked' : ''}` },
      portraitCanvas(def, drawPortrait, 'portrait'),
      h(
        'div',
        { class: 'up-body' },
        h('div', { class: 'up-title' }, h('strong', null, def.name), h('span', { class: 'tag' }, ROLE_LABEL[def.role])),
        h('div', { class: 'up-stats' }, locked ? REALMS[s.realm].units[i].blurb : `Lv ${def.level} · ${fmt(def.dmg)} dmg · ${fmt(def.hp)} hp · ${def.cost} mana`),
        h(
          'button',
          { class: `btn buy${s.gold >= price ? '' : ' poor'}`, onClick: act(locked ? (st) => unlockUnit(st, i) : (st) => buyUnitLevel(st, i)) },
          locked ? 'Unlock' : 'Level up',
          h('span', { class: 'cost' }, icon('gold'), fmt(price)),
        ),
      ),
    );
  });

  const manaPrice = manaUpgradeCost(s.realm, s.up.manaLv);
  const keepPrice = keepUpgradeCost(s.realm, s.keepLv);
  const mana = h(
    'div',
    { class: 'up-card' },
    h('div', { class: 'up-icon mana' }, icon('mana')),
    h(
      'div',
      { class: 'up-body' },
      h('div', { class: 'up-title' }, h('strong', null, 'Mana Well'), h('span', { class: 'tag' }, `Lv ${s.up.manaLv}`)),
      h('div', { class: 'up-stats' }, `${(manaRegen(s.up.manaLv) * m.mana).toFixed(2)} mana / second`),
      h('button', { class: `btn buy${s.gold >= manaPrice ? '' : ' poor'}`, onClick: act(buyMana) }, 'Upgrade', h('span', { class: 'cost' }, icon('gold'), fmt(manaPrice))),
    ),
  );
  const keep = h(
    'div',
    { class: 'up-card' },
    h('div', { class: 'up-icon keep' }, icon('portal')),
    h(
      'div',
      { class: 'up-body' },
      h('div', { class: 'up-title' }, h('strong', null, 'Keep Walls'), h('span', { class: 'tag' }, `Lv ${s.keepLv}`)),
      h('div', { class: 'up-stats' }, `${fmt(playerKeepHp(s))} keep health · kept through Portals`),
      h('button', { class: `btn buy${s.gold >= keepPrice ? '' : ' poor'}`, onClick: act(buyKeep) }, 'Upgrade', h('span', { class: 'cost' }, icon('gold'), fmt(keepPrice))),
    ),
  );

  const rw = portalRewards(s.realm);
  const nextName = s.realm < REALMS.length - 1 ? REALMS[s.realm + 1].name : `Cycle ${s.cycle + 1} · ${REALMS[0].name}`;
  const portal = h(
    'div',
    { class: 'portal-card' },
    h('div', { class: 'portal-art' }, icon('portal')),
    h(
      'div',
      { class: 'up-body' },
      h('div', { class: 'up-title' }, h('strong', null, `Portal to ${nextName}`)),
      h('div', { class: 'up-stats' }, `New units, bigger numbers. Rewards: ${rw.scrolls} scrolls, ${rw.crystals} crystals.`),
      h('div', { class: 'warn' }, 'Gold, unit levels, Mana Well and stage reset. Keep Walls, cards and skills stay.'),
      h(
        'button',
        {
          class: `btn primary${canPortal(s) ? '' : ' poor'}`,
          onClick: () => {
            if (!canPortal(s)) {
              sfx('error');
              toast(`Beat Level ${LEVELS} of ${REALMS[s.realm].name} first`);
              return;
            }
            confirmPortal(app, nextName, rw);
          },
        },
        canPortal(s) ? 'Open Portal' : `Beat Level ${LEVELS} to open`,
      ),
    ),
  );

  const p = powerSummary(s);
  const summary = h(
    'div',
    { class: 'power' },
    h('span', null, `Damage ${mult(p.dmg)}`),
    h('span', null, `Health ${mult(p.hp)}`),
    h('span', null, `Keep ${mult(p.keep)}`),
    h('span', null, `Gold ${mult(p.gold)}`),
    p.merge > 1 ? h('span', null, `Merge ${mult(p.merge)}`) : null,
  );

  el.replaceChildren(
    h('div', { class: 'upgrades' }, h('div', { class: 'section-head' }, h('h2', null, 'Upgrades'), summary), h('div', { class: 'up-grid' }, units, mana, keep), portal),
  );
}

function confirmPortal(app, nextName, rw) {
  modal({
    title: 'Open the Portal?',
    body: h(
      'div',
      null,
      h('p', null, `You will travel to ${nextName}.`),
      h('p', { class: 'warn' }, 'Your gold, unit levels, Mana Well and stage reset to the start.'),
      h('p', null, `You receive ${rw.scrolls} scrolls and ${rw.crystals} crystals. Keep Walls, cards and skills are kept.`),
    ),
    buttons: [
      { label: 'Not yet', kind: 'ghost' },
      {
        label: 'Travel',
        kind: 'primary',
        onClick: () => {
          const res = doPortal(app.state);
          if (!res) return;
          sfx('portal');
          haptic('heavy');
          app.save();
          app.go('home');
          modal({
            title: res.newCycle ? `Cycle ${app.state.cycle} begins` : `Welcome to ${REALMS[app.state.realm].name}`,
            body: h(
              'div',
              null,
              h('p', null, res.newCycle ? 'The realms start over, tougher than before. Your permanent bonus grows too.' : REALMS[app.state.realm].tagline + '.'),
              h('p', { class: 'big-reward' }, icon('scroll'), `+${res.scrolls}`, ' ', icon('crystal'), `+${res.crystals}`),
              app.state.loadout.some(Boolean) || app.state.scrolls < B.skills.pull1 ? null : h('p', null, 'You can now draw skills in the Skills tab.'),
              res.newCards.length ? h('p', null, h('strong', null, 'New cards can drop: '), res.newCards.join(', ')) : null,
              res.newSkills.length ? h('p', null, h('strong', null, 'New skills can drop: '), res.newSkills.join(', ')) : null,
            ),
            buttons: [{ label: 'Onward', kind: 'primary' }],
          });
        },
      },
    ],
  });
}
