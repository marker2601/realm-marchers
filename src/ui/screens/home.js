import { REALMS } from '../../config/realms.js';
import { fmt } from '../../core/format.js';
import { playerRoster, enemyRoster, portalCost, winGold, progressIndex, campaignBattleOpts } from '../../core/economy.js';
import { bestKey } from '../../core/actions.js';
import { computeView, renderBackground, drawKeep } from '../../render/scene.js';
import { drawUnit } from '../../render/draw.js';
import { h, icon, progressBar } from '../ui.js';
import { sfx, unlockAudio } from '../../platform/sfx.js';

export function renderHome(el, app) {
  const s = app.state;
  const realm = REALMS[s.realm];
  const canvas = h('canvas', { class: 'home-banner', 'aria-label': `${realm.name} battlefield preview` });
  const pc = portalCost(s.realm);
  const best = s.best[bestKey(s)] || 0;
  const opts = campaignBattleOpts(s, 1);

  const battle = h(
    'button',
    {
      class: 'btn primary huge',
      onClick: () => {
        unlockAudio();
        sfx('click');
        app.go('battle', { mode: 'campaign' });
      },
    },
    icon('sword'),
    `Battle · Stage ${s.stage}`,
  );

  const info = h(
    'div',
    { class: 'home-info' },
    h('h1', null, realm.name),
    h('p', { class: 'tagline' }, realm.tagline),
    h(
      'ul',
      { class: 'facts' },
      h('li', null, `Enemy keep: ${fmt(opts.enemy.keepHp)} health`),
      h('li', null, `${opts.waves.total} waves, then a final push`),
      h('li', null, `Win reward: about ${fmt(winGold(s))} gold + kills`),
      best ? h('li', null, `Best stage this realm: ${best}`) : null,
      s.cycle > 1 ? h('li', null, `Cycle ${s.cycle}: enemies stronger, your units too`) : null,
    ),
    battle,
    h(
      'div',
      { class: 'portal-hint' },
      h('div', { class: 'row' }, icon('portal'), h('span', null, `Portal to ${s.realm < 5 ? REALMS[s.realm + 1].name : `Cycle ${s.cycle + 1}`}`), h('span', { class: 'grow' }), h('span', null, `${fmt(Math.min(s.gold, pc))} / ${fmt(pc)}`)),
      progressBar(s.gold / pc, 'gold'),
      s.gold >= pc ? h('button', { class: 'btn small', onClick: () => app.go('upgrades') }, 'Open the Portal') : null,
    ),
  );

  el.replaceChildren(h('div', { class: 'home' }, h('div', { class: 'banner-wrap' }, canvas), info));
  requestAnimationFrame(() => paintBanner(canvas, s));
  if (progressIndex(s) === 0 && s.stats.battles === 0) app.showIntro?.();
}

function paintBanner(canvas, s) {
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
  const theirs = enemyRoster(s.realm, s.stage, s.cycle);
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
    drawUnit(ctx, u, view.x(x), view.y(lane), view.s, 0.5 + x);
  }
}
