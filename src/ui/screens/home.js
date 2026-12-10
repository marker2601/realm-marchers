import { REALMS } from '../../config/realms.js';
import { fmt } from '../../core/format.js';
import { playerRoster, enemyRoster, winGold, progressIndex, campaignBattleOpts, LEVELS, starKey } from '../../core/economy.js';
import { canPortal } from '../../core/actions.js';
import { computeView, renderBackground, drawKeep } from '../../render/scene.js';
import { drawUnit } from '../../render/draw.js';
import { h, icon, progressBar } from '../ui.js';
import { sfx, unlockAudio } from '../../platform/sfx.js';

// The level picked on the map. It jumps to your newest level whenever a new one unlocks.
let picked = { key: '', level: 1 };

export function renderHome(el, app) {
  const s = app.state;
  const realm = REALMS[s.realm];
  const key = `${s.cycle}-${s.realm}-${s.stage}`;
  if (picked.key !== key) picked = { key, level: s.stage };
  const level = picked.level;
  const canvas = h('canvas', { class: 'home-banner', 'aria-label': `${realm.name} battlefield preview` });
  const opts = campaignBattleOpts(s, 1, level);
  const stars = s.stars[starKey(s, level)] || 0;

  const map = levelMap(s, level, (l) => {
    picked.level = l;
    sfx('click');
    app.refresh();
  });

  const battle = h(
    'button',
    {
      class: 'btn primary huge',
      onClick: () => {
        unlockAudio();
        sfx('click');
        app.go('battle', { mode: 'campaign', level });
      },
    },
    icon('sword'),
    level === LEVELS ? `Battle · Level ${level} · Guardian` : `Battle · Level ${level}`,
  );

  const nextName = s.realm < REALMS.length - 1 ? REALMS[s.realm + 1].name : `Cycle ${s.cycle + 1}`;
  const cleared = canPortal(s);
  const done = cleared ? LEVELS : s.stage - 1;
  const info = h(
    'div',
    { class: 'home-info' },
    h('h1', null, realm.name),
    h('p', { class: 'tagline' }, realm.tagline),
    map,
    h(
      'ul',
      { class: 'facts' },
      h('li', null, `Enemy keep: ${fmt(opts.enemy.keepHp)} health · ${opts.waves.total} waves`),
      level === LEVELS ? h('li', { class: 'warn' }, 'The Realm Guardian, a two-star giant, joins the final wave.') : null,
      h('li', null, `Win reward: about ${fmt(winGold(s, level))} gold + kills`),
      stars ? h('li', null, `Best: ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`) : h('li', null, 'Win with a healthy keep for 3 stars.'),
      s.cycle > 1 ? h('li', null, `Cycle ${s.cycle}: enemies stronger and they merge too`) : null,
    ),
    battle,
    h(
      'div',
      { class: `portal-hint${cleared ? ' ready' : ''}` },
      h('div', { class: 'row' }, icon('portal'), h('span', null, `Portal to ${nextName}`), h('span', { class: 'grow' }), h('span', null, `${done} / ${LEVELS} levels`)),
      progressBar(done / LEVELS, 'gold'),
      cleared
        ? h('button', { class: 'btn primary small', onClick: () => app.go('upgrades') }, 'Realm cleared! Open the Portal')
        : h('span', { class: 'muted small' }, `Beat Level ${LEVELS} to open the Portal.`),
    ),
  );

  el.replaceChildren(h('div', { class: 'home' }, h('div', { class: 'banner-wrap' }, canvas), info));
  requestAnimationFrame(() => paintBanner(canvas, s, level));
  if (progressIndex(s) === 0 && s.stats.battles === 0) app.showIntro?.();
}

function levelMap(s, selected, onPick) {
  const nodes = [];
  for (let l = 1; l <= LEVELS; l++) {
    const beaten = l < s.stage || (l === LEVELS && s.cleared);
    const open = l <= s.stage;
    const stars = s.stars[starKey(s, l)] || 0;
    if (l > 1) nodes.push(h('i', { class: `lv-link${open ? ' open' : ''}` }));
    nodes.push(
      h(
        'button',
        {
          class: `lv${beaten ? ' done' : ''}${open && !beaten ? ' current' : ''}${open ? '' : ' locked'}${l === selected ? ' picked' : ''}${l === LEVELS ? ' boss' : ''}`,
          disabled: !open,
          'aria-label': `Level ${l}${beaten ? ', beaten' : open ? ', open' : ', locked'}`,
          'aria-pressed': String(l === selected),
          onClick: () => onPick(l),
        },
        h('span', { class: 'lv-num' }, l === LEVELS ? '♛' : String(l)),
        beaten || stars ? h('span', { class: 'lv-stars', 'aria-label': `${stars} stars` }, [0, 1, 2].map((i) => h('i', { class: i < stars ? 'on' : '' }, '★'))) : null,
      ),
    );
  }
  return h('div', { class: 'level-map', role: 'group', 'aria-label': 'Levels' }, nodes);
}

function paintBanner(canvas, s, level) {
  const w = canvas.clientWidth;
  const hgt = canvas.clientHeight;
  if (!w || !hgt) return;
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(hgt * dpr);
  const ctx = canvas.getContext('2d');
  const view = computeView(w, hgt, { top: 6, bottom: 18 });
  const bg = renderBackground(w, hgt, view, s.realm, dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.drawImage(bg, 0, 0, w, hgt);
  const realm = REALMS[s.realm];
  drawKeep(ctx, view, 0, realm, 1, 0.3, false);
  drawKeep(ctx, view, 1, realm, 1, 0.3, false);
  const mine = playerRoster(s);
  const theirs = enemyRoster(s.realm, level, s.cycle);
  const place = [
    [mine[2], 0, 240, -0.6],
    [mine[1], 0, 330, 0.3],
    [mine[0], 0, 430, -0.1],
    [theirs[0], 1, 760, 0.2],
    [theirs[1], 1, 860, -0.4],
    [theirs[2], 1, 960, 0.5],
  ].sort((a, c) => a[3] - c[3]);
  for (const [def, side, x, lane] of place) {
    if (side === 0 && !def.unlocked) continue;
    const u = { def, side, tier: 1, radius: def.radius, state: 'idle', walkPhase: 0, atkAnim: 0, flash: 0, pop: 0, rooted: 0, age: 1, id: x };
    drawUnit(ctx, u, view.x(x), view.y(lane), view.s, 0.5 + x, true);
  }
}
