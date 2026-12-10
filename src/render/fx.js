// Particles, floating text, rings and streaks driven by battle events. Positions are in world units.
import { fmt } from '../core/format.js';
import { paletteFor } from './color.js';
import { DRAW_SCALE, OUTLINE, drawStar } from './draw.js';

const TAU = Math.PI * 2;
const MAX_PARTS = 500;

export function createFx() {
  return { parts: [], texts: [], rings: [], streaks: [], pows: [], flash: null, shake: 0 };
}

function burst(fx, x, lane, h, n, colors, speed = 120, size = 4, life = 0.6, grav = 300) {
  for (let i = 0; i < n && fx.parts.length < MAX_PARTS; i++) {
    const a = Math.random() * Math.PI;
    const v = speed * (0.4 + Math.random() * 0.8);
    fx.parts.push({
      x,
      lane,
      h,
      vx: Math.cos(a) * v,
      vh: Math.sin(a) * v,
      life,
      max: life,
      size: size * (0.6 + Math.random() * 0.8),
      color: colors[i % colors.length],
      grav,
    });
  }
}

function text(fx, x, lane, h, str, color, size = 14, life = 0.9) {
  if (fx.texts.length > 60) fx.texts.shift();
  fx.texts.push({ x, lane, h, str, color, size, life, max: life });
}

export function fxHandle(fx, e) {
  switch (e.type) {
    case 'hit':
      burst(fx, e.x, e.lane, 22, 2, e.side === 0 ? ['#ffffff', '#ffd6a0'] : ['#ffffff', '#ffb0b0'], 90, 2.5, 0.3);
      if (fx.pows.length < 24) fx.pows.push({ x: e.x + (e.side === 0 ? 6 : -6), lane: e.lane, h: 18 + Math.random() * 16, life: 0.16, max: 0.16, rot: Math.random() * 6 });
      break;
    case 'death': {
      const p = paletteFor(e.def);
      burst(fx, e.x, e.lane, 18, 10 + e.tier * 4, [p.main, p.second, p.dark, '#ffffff'], 150, 4 + e.tier, 0.7);
      break;
    }
    case 'gold':
      text(fx, e.x, e.lane, 46, `+${fmt(e.amount)}`, '#ffd84d', 13, 0.9);
      break;
    case 'merge':
      fx.rings.push({ x: e.x, lane: e.lane, h: 20, r: 6, maxR: 46 + e.tier * 10, life: 0.5, max: 0.5, color: e.side === 0 ? '#ffd23f' : '#ff6a8a' });
      burst(fx, e.x, e.lane, 26, 16, e.side === 0 ? ['#ffd23f', '#fff6c0', '#ffffff'] : ['#ff6a8a', '#ffc0cc'], 170, 3.5, 0.7, 120);
      if (Math.abs(e.fromX - e.x) > 30) fx.streaks.push({ x1: e.fromX, x2: e.x, lane: e.lane, life: 0.35, max: 0.35, color: '#e9a8ff', kind: 'link' });
      if (e.side === 0) text(fx, e.x, e.lane, 70, `MERGE ${'★'.repeat(e.tier - 1)}`, '#ffe066', 16, 1.1);
      break;
    case 'keepHit':
      if (e.side === 1) burst(fx, 1205, (Math.random() - 0.5) * 1.5, 40 + Math.random() * 80, 2, ['#9a8a9e', '#5a4a5e'], 100, 3, 0.5);
      else {
        burst(fx, -5, (Math.random() - 0.5) * 1.5, 40 + Math.random() * 80, 2, ['#c9c4b8', '#8a8478'], 100, 3, 0.5);
        fx.shake = Math.max(fx.shake, 0.12);
      }
      break;
    case 'star':
      fx.streaks.push({ x1: e.x - 120, x2: e.x, lane: e.lane, life: 0.22, max: 0.22, color: '#fff3a0', kind: 'fall' });
      burst(fx, e.x, e.lane, 10, 10, ['#fff3a0', '#ffd84d', '#ffffff'], 160, 3.5, 0.5);
      break;
    case 'impact':
      burst(fx, e.x, e.lane, 22, 4, impactColors(e.kind), 80, 2.5, 0.35, 150);
      break;
    case 'skill':
      fx.flash = { color: skillFlash(e.id), life: 0.35, max: 0.35 };
      break;
    case 'bonusMana':
      fx.flash = { color: '#59b8ff', life: 0.3, max: 0.3 };
      break;
    case 'end':
      if (e.result === 'win') {
        for (let i = 0; i < 6; i++) burst(fx, 1150 + Math.random() * 100, 0, 120 + Math.random() * 120, 14, ['#ffd23f', '#ff6a8a', '#6fe3ff', '#8aff7a', '#ffffff'], 260, 4, 1.6, 200);
      }
      break;
    default:
      break;
  }
}

function impactColors(kind) {
  return { fire: ['#ffcf5a', '#ff7a2a'], bubble: ['#e8fbff', '#9ae6ff'], bolt: ['#fff07a', '#ffffff'], nova: ['#bff8ff', '#ffffff'], acid: ['#7dff9a', '#2fbf6a'], glow: ['#bff8ff', '#62e0ff'], bullet: ['#ffe680', '#c9a24a'] }[kind] || ['#f3eed2', '#d9d0a8'];
}

function skillFlash(id) {
  return { rootbind: '#6fcf5b', starfall: '#ffd84d', rallyhorn: '#ff8a4d', manasurge: '#59b8ff', fusionpulse: '#d36bff', guardiandome: '#7ff0e0' }[id] || '#ffffff';
}

export function fxUpdate(fx, dt) {
  for (const p of fx.parts) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.h += p.vh * dt;
    p.vh -= p.grav * dt;
    if (p.h < 0) {
      p.h = 0;
      p.vh *= -0.3;
      p.vx *= 0.6;
    }
  }
  fx.parts = fx.parts.filter((p) => p.life > 0);
  for (const t of fx.texts) {
    t.life -= dt;
    t.h += 40 * dt;
  }
  fx.texts = fx.texts.filter((t) => t.life > 0);
  for (const r of fx.rings) {
    r.life -= dt;
    r.r = r.maxR * (1 - r.life / r.max);
  }
  fx.rings = fx.rings.filter((r) => r.life > 0);
  for (const s of fx.streaks) s.life -= dt;
  fx.streaks = fx.streaks.filter((s) => s.life > 0);
  for (const p of fx.pows) p.life -= dt;
  fx.pows = fx.pows.filter((p) => p.life > 0);
  if (fx.flash) {
    fx.flash.life -= dt;
    if (fx.flash.life <= 0) fx.flash = null;
  }
  fx.shake = Math.max(0, fx.shake - dt);
}

export function fxDraw(ctx, fx, view) {
  const s = view.s;
  for (const st of fx.streaks) {
    const k = st.life / st.max;
    ctx.save();
    ctx.globalAlpha = k;
    ctx.strokeStyle = st.color;
    ctx.lineCap = 'round';
    if (st.kind === 'fall') {
      const x = view.x(st.x2);
      const y = view.y(st.lane);
      const prog = 1 - k;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - 80 * s * (1 - prog), y - 260 * s * (1 - prog));
      ctx.lineTo(x - 80 * s * (1 - prog) - 30 * s, y - 260 * s * (1 - prog) - 90 * s);
      ctx.stroke();
    } else {
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(view.x(st.x1), view.y(st.lane) - 20 * s);
      ctx.lineTo(view.x(st.x2), view.y(st.lane) - 20 * s);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const r of fx.rings) {
    ctx.save();
    ctx.globalAlpha = r.life / r.max;
    ctx.beginPath();
    ctx.ellipse(view.x(r.x), view.y(r.lane) - r.h * s * DRAW_SCALE, r.r * s * DRAW_SCALE, r.r * s * DRAW_SCALE * 0.7, 0, 0, TAU);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }
  for (const p of fx.pows) {
    const k = 1 - p.life / p.max;
    ctx.save();
    ctx.globalAlpha = 1 - k * 0.6;
    ctx.translate(view.x(p.x), view.y(p.lane) - p.h * s * DRAW_SCALE);
    ctx.rotate(p.rot);
    drawStar(ctx, 0, 0, Math.max(5, 9 * s) * (0.6 + k * 0.7), '#fff3a0');
    ctx.restore();
  }
  for (const p of fx.parts) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    const sz = Math.max(1.2, p.size * s * 0.75);
    ctx.beginPath();
    ctx.arc(view.x(p.x), view.y(p.lane) - p.h * s, sz, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  for (const t of fx.texts) {
    const k = t.life / t.max;
    ctx.globalAlpha = Math.min(1, k * 2);
    const pop = k > 0.85 ? 1 + (k - 0.85) * 2.5 : 1;
    ctx.font = `900 ${Math.round(t.size * pop * Math.max(0.9, Math.min(1.45, s * 1.8)))}px system-ui, sans-serif`;
    const x = view.x(t.x);
    const y = view.y(t.lane) - t.h * s;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4.5;
    ctx.strokeText(t.str, x, y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.str, x, y);
  }
  ctx.globalAlpha = 1;
  if (fx.flash) {
    ctx.save();
    ctx.globalAlpha = (fx.flash.life / fx.flash.max) * 0.25;
    ctx.fillStyle = fx.flash.color;
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.restore();
  }
}
