// Battle renderer: realm backgrounds, keeps, units, projectiles, bars. World x runs 0 (your keep) to 1200 (enemy keep).
// Clean cartoon style: layered painted backgrounds, outlined foreground, cel-shaded keeps.
import { BALANCE as B } from '../config/balance.js';
import { REALMS, CAVERN } from '../config/realms.js';
import { mulberry32 } from '../core/rng.js';
import { drawUnit, unitTop, drawStar, DRAW_SCALE, OUTLINE } from './draw.js';
import { mix, darken, lighten, alpha, tone } from './color.js';
import { fmt } from '../core/format.js';
import { drawGlow, deviceScale } from './sprites.js';

const TAU = Math.PI * 2;
const OUT = OUTLINE;
export const LANE_SPREAD = 22; // world units of depth jitter between units
const WORLD_LEFT = -135;
const WORLD_RIGHT = 1335;
const WORLD_TALL = 320; // keep, flag and health bar

export function sceneInfo(scene) {
  return scene === 'cavern' ? CAVERN : REALMS[scene];
}

export function computeView(w, h, insets = { top: 56, bottom: 112 }) {
  const sw = w / (WORLD_RIGHT - WORLD_LEFT);
  const minG = insets.top + 6 + WORLD_TALL * sw;
  const maxG = h - insets.bottom - 18;
  const groundY = Math.min(maxG, Math.max(minG, h * 0.7));
  const s = Math.min(sw, (groundY - insets.top - 6) / WORLD_TALL);
  const ox = (w - (WORLD_RIGHT - WORLD_LEFT) * s) / 2 - WORLD_LEFT * s;
  return {
    w,
    h,
    s,
    ox,
    groundY,
    x: (wx) => ox + wx * s,
    y: (lane) => groundY + lane * LANE_SPREAD * s * 0.5,
  };
}

// ---------- themes ----------
const THEMES = {
  hills: { sky: ['#5cb8e6', '#bfe7f2', '#eaf6d8'], sun: [0.8, 0.13, '255,250,220'], clouds: 'rgba(255,255,255,0.92)', field: ['#8ccb5a', '#4f8d2f'], lane: ['#ddb97e', '#c29d62'], tuft: ['#5d9c36', '#79b947'], rock: '#a3a8ae' },
  volcano: { sky: ['#2a1020', '#7a2e2e', '#f08a4b'], sun: [0.62, 0.2, '255,170,90'], field: ['#6e4238', '#2e1a1a'], lane: ['#9a6450', '#74473a'], tuft: ['#5a3430', '#7a4436'], rock: '#463030', embers: true },
  waves: { sky: ['#4fb3e8', '#a9e2f7', '#eaf9ff'], sun: [0.18, 0.15, '255,255,235'], clouds: 'rgba(255,255,255,0.95)', field: ['#f3dfa8', '#d2b574'], lane: ['#e2c890', '#c4a36c'], tuft: ['#3f9a62', '#5fbf80'], rock: '#c4b8a6' },
  peaks: { sky: ['#36425f', '#64759c', '#bccae0'], clouds: 'rgba(90,100,130,0.85)', field: ['#8fa08a', '#4f5c54'], lane: ['#b9bdc2', '#90959b'], tuft: ['#5f7a5a', '#7d9878'], rock: '#9aa0a8', snow: true },
  gears: { sky: ['#4a3426', '#9a6e48', '#efd3a2'], sun: [0.76, 0.18, '255,230,170'], field: ['#8e745a', '#4a3a2c'], lane: ['#c49a6c', '#a07a50'], tuft: ['#6e5e44', '#86744f'], rock: '#8a7a6a', bricks: true },
  stars: { sky: ['#070618', '#1c1446', '#3e2c74'], field: ['#43387e', '#1e1940'], lane: ['#6e5ebc', '#4e3f96'], tuft: ['#7a6ad8', '#a294ff'], rock: '#5a4ea0', crystal: true, glowEdge: '#8ff0ff' },
  cave: { sky: ['#0b0f1c', '#18213a', '#28365a'], field: ['#3e3850', '#1c1826'], lane: ['#615a78', '#48425c'], tuft: ['#3f7d8c', '#5aa8b8'], rock: '#4a4560', crystal: true, glowEdge: '#62e0ff' },
};

// ---------- background (pre-rendered per resize) ----------
export function renderBackground(w, h, view, scene, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  paintBackground(ctx, w, h, view, sceneInfo(scene));
  return c;
}

function outline(ctx, lw = 2) {
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUT;
  ctx.stroke();
}

function paintBackground(ctx, w, h, view, info) {
  const T = THEMES[info.scenery] || THEMES.hills;
  const gY = view.groundY;
  const s = view.s;
  const rng = mulberry32(42);
  const ol = Math.max(1.5, 2.6 * Math.min(1.2, s * 1.4)); // outline width in px

  // sky
  const g = ctx.createLinearGradient(0, 0, 0, gY);
  g.addColorStop(0, T.sky[0]);
  g.addColorStop(0.6, T.sky[1]);
  g.addColorStop(1, T.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  if (T.sun) {
    const [sx, sy, rgb] = T.sun;
    const sun = ctx.createRadialGradient(w * sx, h * sy, 4, w * sx, h * sy, h * 0.55);
    sun.addColorStop(0, `rgba(${rgb},0.95)`);
    sun.addColorStop(0.08, `rgba(${rgb},0.6)`);
    sun.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);
  }
  if (T.clouds) {
    for (let i = 0; i < 5; i++) cloud(ctx, rng() * w, gY * (0.12 + rng() * 0.38), (0.6 + rng() * 0.6) * Math.max(0.5, s), T.clouds);
  }

  const fieldTop = gY - 34 * s;
  SCENERY[info.scenery]?.(ctx, w, h, gY, s, rng, info, T, ol, fieldTop);

  // field
  const field = ctx.createLinearGradient(0, fieldTop, 0, h);
  field.addColorStop(0, T.field[0]);
  field.addColorStop(1, T.field[1]);
  ctx.fillStyle = field;
  ctx.fillRect(0, fieldTop, w, h - fieldTop);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(0, fieldTop, w, Math.max(2, 2 * s));

  // back row of tufts / crystals (behind the lane)
  for (let i = 0; i < 18; i++) foreItem(ctx, T, rng() * w, fieldTop + (4 + rng() * 8) * s, (0.9 + rng() * 0.4) * s, rng, ol * 0.6);

  // the lane
  const top = gY - 20 * s;
  const bot = gY + 22 * s;
  ctx.fillStyle = T.lane[0];
  ctx.fillRect(0, top, w, bot - top);
  ctx.fillStyle = T.lane[1];
  ctx.fillRect(0, bot - 4 * s, w, 4 * s);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, top, w, Math.max(1.5, 2 * s));
  if (T.bricks) {
    ctx.strokeStyle = alpha(darken(T.lane[0], 0.3), 0.5);
    ctx.lineWidth = Math.max(1, 1.2 * s);
    const bh = (bot - top) / 3;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.moveTo(0, top + r * bh);
      ctx.lineTo(w, top + r * bh);
      for (let x = (r % 2) * 14 * s; x < w; x += 28 * s) {
        ctx.moveTo(x, top + r * bh);
        ctx.lineTo(x, top + (r + 1) * bh);
      }
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = alpha(darken(T.lane[0], 0.35), 0.35);
      ctx.beginPath();
      ctx.ellipse(rng() * w, top + 3 * s + rng() * (bot - top - 6 * s), (1.5 + rng() * 3) * s + 0.5, (1 + rng() * 1.5) * s + 0.5, 0, 0, TAU);
      ctx.fill();
    }
  }
  if (T.glowEdge) {
    ctx.save();
    ctx.shadowColor = T.glowEdge;
    ctx.shadowBlur = 10;
    ctx.fillStyle = alpha(T.glowEdge, 0.7);
    ctx.fillRect(0, top - 1, w, 2);
    ctx.fillRect(0, bot - 1, w, 2);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(0, top);
  ctx.lineTo(w, top);
  ctx.moveTo(0, bot);
  ctx.lineTo(w, bot);
  outline(ctx, ol);

  // foreground details below the lane
  for (let i = 0; i < 26; i++) foreItem(ctx, T, rng() * w, bot + (10 + rng() * 70) * s, (1.1 + rng() * 0.7) * s, rng, ol * 0.75);
  for (let i = 0; i < 9; i++) rock(ctx, T.rock, rng() * w, bot + (14 + rng() * 55) * s, (5 + rng() * 7) * s, ol);
}

function cloud(ctx, x, y, k, color) {
  ctx.fillStyle = color;
  for (const [dx, dy, r] of [[0, 0, 26], [24, -10, 30], [52, 0, 24], [26, 8, 22], [-20, 6, 18]]) {
    ctx.beginPath();
    ctx.arc(x + dx * k, y + dy * k, r * k, 0, TAU);
    ctx.fill();
  }
}

function ridge(ctx, w, gY, color, base, amp, freq, phase, sharp = false, stroke = null) {
  ctx.beginPath();
  ctx.moveTo(0, gY);
  for (let x = 0; x <= w + 8; x += 8) {
    let y = Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.7 + phase * 1.3) * amp * 0.35;
    if (sharp) y = Math.abs(Math.sin(x * freq + phase)) * amp * 1.6 + Math.sin(x * freq * 3.1 + phase) * amp * 0.25;
    ctx.lineTo(x, base - y);
  }
  ctx.lineTo(w, gY);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = stroke[1];
    ctx.strokeStyle = stroke[0];
    ctx.stroke();
  }
}

function rock(ctx, color, x, y, r, ol) {
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.3, r, 0, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(x + r * 0.5, y + r * 0.35, r, r * 0.7, 0, 0, TAU);
  ctx.fillStyle = tone(color).s;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - r * 0.45, y - r * 0.4, r * 0.35, r * 0.2, -0.3, 0, TAU);
  ctx.fillStyle = tone(color).l;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.3, r, 0, 0, TAU);
  outline(ctx, ol * 0.8);
}

function foreItem(ctx, T, x, y, k, rng, ol) {
  const c = rng() > 0.5 ? T.tuft[0] : T.tuft[1];
  if (T.crystal) {
    const hh = (8 + rng() * 10) * k;
    ctx.beginPath();
    ctx.moveTo(x - 3 * k, y);
    ctx.lineTo(x - 1.5 * k, y - hh);
    ctx.lineTo(x + 1 * k, y - hh - 3 * k);
    ctx.lineTo(x + 3 * k, y);
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill();
    outline(ctx, ol * 0.7);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(x - 1 * k, y - hh * 0.8, 1 * k, hh * 0.6);
    return;
  }
  if (T.snow && rng() < 0.3) {
    ctx.beginPath();
    ctx.ellipse(x, y, 9 * k, 3 * k, 0, 0, TAU);
    ctx.fillStyle = '#f2f6ff';
    ctx.fill();
    outline(ctx, ol * 0.6);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x - 6 * k, y);
  ctx.lineTo(x - 2.5 * k, y - 10 * k);
  ctx.lineTo(x, y - 3 * k);
  ctx.lineTo(x + 3 * k, y - 12 * k);
  ctx.lineTo(x + 6.5 * k, y);
  ctx.closePath();
  ctx.fillStyle = c;
  ctx.fill();
  outline(ctx, ol * 0.7);
}

// ---------- per-realm landmarks ----------
const SCENERY = {
  hills(ctx, w, h, gY, s, rng, info, T, ol, fieldTop) {
    ridge(ctx, w, gY, '#b6dcc4', gY - 150 * s, 22 * s, 0.004, 1);
    ridge(ctx, w, gY, '#9fcfa8', gY - 105 * s, 16 * s, 0.006, 3);
    for (const [fx, hh, r, c] of [[0.06, 95, 46, '#e88a80'], [0.27, 120, 58, '#f0a070'], [0.52, 80, 38, '#e88a80'], [0.71, 112, 52, '#de8aa6'], [0.93, 88, 44, '#f0a070']]) {
      const X = w * fx;
      const Y = fieldTop + 4 * s;
      ctx.fillStyle = '#efe2c8';
      ctx.fillRect(X - 7 * s, Y - hh * s, 14 * s, hh * s);
      ctx.fillStyle = 'rgba(0,0,0,0.07)';
      ctx.fillRect(X + 1 * s, Y - hh * s, 6 * s, hh * s);
      ctx.beginPath();
      ctx.ellipse(X, Y - hh * s, r * s, r * s * 0.62, 0, Math.PI, TAU);
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
      ctx.lineWidth = ol * 0.6;
      ctx.strokeStyle = alpha(darken(c, 0.4), 0.5);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (const [dx, dy, rr] of [[-0.4, -0.35, 0.18], [0.25, -0.5, 0.14], [0.55, -0.2, 0.12]]) {
        ctx.beginPath();
        ctx.ellipse(X + dx * r * s, Y - hh * s + dy * r * s, rr * r * s, rr * r * s * 0.6, 0, 0, TAU);
        ctx.fill();
      }
    }
    ridge(ctx, w, gY, '#86c06a', fieldTop + 6 * s, 6 * s, 0.01, 2);
  },

  volcano(ctx, w, h, gY, s, rng, info, T, ol, fieldTop) {
    ridge(ctx, w, gY, '#5a2830', gY - 120 * s, 30 * s, 0.006, 2, true);
    // the volcano
    const cx = w * 0.6;
    const top = gY - 250 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 260 * s, fieldTop);
    ctx.lineTo(cx - 34 * s, top);
    ctx.lineTo(cx + 34 * s, top);
    ctx.lineTo(cx + 280 * s, fieldTop);
    ctx.closePath();
    ctx.fillStyle = '#3e1e24';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#2c141a';
    ctx.fillRect(cx + 10 * s, top, 300 * s, gY);
    ctx.restore();
    ctx.lineWidth = ol * 0.7;
    ctx.strokeStyle = 'rgba(20,8,10,0.7)';
    ctx.stroke();
    const lava = ctx.createRadialGradient(cx, top, 2, cx, top, 140 * s);
    lava.addColorStop(0, 'rgba(255,200,80,0.95)');
    lava.addColorStop(0.3, 'rgba(255,110,40,0.5)');
    lava.addColorStop(1, 'rgba(255,80,30,0)');
    ctx.fillStyle = lava;
    ctx.fillRect(cx - 160 * s, top - 140 * s, 320 * s, 300 * s);
    ctx.strokeStyle = '#ff8a2a';
    ctx.lineCap = 'round';
    for (const [dx, len] of [[-18, 120], [12, 160], [26, 90]]) {
      ctx.lineWidth = 5 * s + 1;
      ctx.beginPath();
      ctx.moveTo(cx + dx * s, top + 4 * s);
      ctx.quadraticCurveTo(cx + dx * 2.2 * s, top + len * 0.5 * s, cx + dx * 3.2 * s, top + len * s);
      ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = `rgba(60,40,45,${0.35 - i * 0.06})`;
      ctx.beginPath();
      ctx.arc(cx + (i * 22 - 10) * s, top - (30 + i * 34) * s, (22 + i * 10) * s, 0, TAU);
      ctx.fill();
    }
    ridge(ctx, w, gY, '#4a2a2a', fieldTop + 10 * s, 12 * s, 0.012, 5, true);
    for (let i = 0; i < 50; i++) {
      ctx.fillStyle = `rgba(255,${150 + rng() * 80},70,${0.4 + rng() * 0.5})`;
      const r = (1 + rng() * 1.6) * Math.max(0.6, s);
      ctx.beginPath();
      ctx.arc(rng() * w, rng() * gY * 0.92, r, 0, TAU);
      ctx.fill();
    }
  },

  waves(ctx, w, h, gY, s, rng, info, T, ol, fieldTop) {
    const seaTop = gY - 95 * s;
    const sea = ctx.createLinearGradient(0, seaTop, 0, fieldTop);
    sea.addColorStop(0, '#2f8fd0');
    sea.addColorStop(1, '#4fc0e0');
    ctx.fillStyle = sea;
    ctx.fillRect(0, seaTop, w, fieldTop - seaTop + 2);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(0, seaTop, w, 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = Math.max(1.5, 2 * s);
    ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const x = rng() * w;
      const y = seaTop + 10 * s + rng() * (fieldTop - seaTop - 20 * s);
      ctx.beginPath();
      ctx.arc(x, y, 8 * s, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    // coral castle on an islet
    const cx = w * 0.68;
    const by = seaTop + 6 * s;
    ctx.fillStyle = '#e8d29a';
    ctx.beginPath();
    ctx.ellipse(cx, by, 110 * s, 16 * s, 0, Math.PI, TAU);
    ctx.fill();
    const coral = '#ff9a8a';
    for (const [dx, tw, th] of [[-60, 26, 70], [-20, 34, 110], [24, 30, 86], [62, 22, 58]]) {
      const x = cx + dx * s;
      ctx.beginPath();
      ctx.rect(x - (tw / 2) * s, by - th * s, tw * s, th * s);
      ctx.fillStyle = coral;
      ctx.fill();
      ctx.fillStyle = tone(coral).s;
      ctx.fillRect(x + (tw / 6) * s, by - th * s, (tw / 3) * s, th * s);
      ctx.beginPath();
      ctx.moveTo(x - (tw / 2 + 4) * s, by - th * s);
      ctx.lineTo(x, by - (th + 26) * s);
      ctx.lineTo(x + (tw / 2 + 4) * s, by - th * s);
      ctx.closePath();
      ctx.fillStyle = '#2f9fd6';
      ctx.fill();
      ctx.lineWidth = ol * 0.6;
      ctx.strokeStyle = alpha(OUT, 0.55);
      ctx.stroke();
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(x - 3 * s, by - th * s * 0.65, 6 * s, 10 * s);
    }
    // palms on the beach
    for (const fx of [0.12, 0.33, 0.9]) palm(ctx, w * fx, fieldTop + 4 * s, s, ol);
  },

  peaks(ctx, w, h, gY, s, rng, info, T, ol, fieldTop) {
    // storm clouds and a frozen bolt
    for (let i = 0; i < 6; i++) cloud(ctx, rng() * w, gY * (0.08 + rng() * 0.18), (0.9 + rng() * 0.7) * Math.max(0.5, s), 'rgba(70,80,108,0.9)');
    ctx.save();
    ctx.shadowColor = '#fff3a0';
    ctx.shadowBlur = 16;
    ctx.strokeStyle = '#fff6b8';
    ctx.lineWidth = 3 * s + 1;
    ctx.lineJoin = 'round';
    const bx = w * 0.3;
    ctx.beginPath();
    ctx.moveTo(bx, gY * 0.2);
    ctx.lineTo(bx - 18 * s, gY * 0.32);
    ctx.lineTo(bx + 4 * s, gY * 0.34);
    ctx.lineTo(bx - 14 * s, gY * 0.5);
    ctx.stroke();
    ctx.restore();
    for (let layer = 0; layer < 2; layer++) {
      const col = layer ? '#56627e' : '#6e7c9c';
      let x = -60 * s + layer * 40 * s;
      while (x < w + 100 * s) {
        const pw = (140 + rng() * 150) * s;
        const ph = (150 + rng() * 120) * s * (layer ? 0.72 : 1);
        const base = layer ? fieldTop : gY - 40 * s;
        ctx.beginPath();
        ctx.moveTo(x, base);
        ctx.lineTo(x + pw / 2, base - ph);
        ctx.lineTo(x + pw, base);
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = darken(col, 0.18);
        ctx.fillRect(x + pw / 2, base - ph, pw, ph);
        ctx.beginPath();
        ctx.moveTo(x + pw / 2, base - ph);
        ctx.lineTo(x + pw / 2 - pw * 0.16, base - ph * 0.7);
        ctx.lineTo(x + pw / 2 - pw * 0.05, base - ph * 0.76);
        ctx.lineTo(x + pw / 2 + pw * 0.04, base - ph * 0.68);
        ctx.lineTo(x + pw / 2 + pw * 0.16, base - ph * 0.72);
        ctx.closePath();
        ctx.fillStyle = '#f2f6ff';
        ctx.fill();
        ctx.restore();
        ctx.beginPath();
        ctx.moveTo(x, base);
        ctx.lineTo(x + pw / 2, base - ph);
        ctx.lineTo(x + pw, base);
        ctx.lineWidth = ol * 0.6;
        ctx.strokeStyle = alpha('#1e2436', 0.5);
        ctx.stroke();
        x += pw * (0.6 + rng() * 0.3);
      }
    }
    for (let i = 0; i < 9; i++) pine(ctx, rng() * w, fieldTop + 3 * s, (0.8 + rng() * 0.5) * s, ol);
  },

  gears(ctx, w, h, gY, s, rng, info, T, ol, fieldTop) {
    for (let i = 0; i < 5; i++) gear(ctx, w * (0.1 + i * 0.2) + rng() * 40 * s, gY - (120 + rng() * 120) * s, (40 + rng() * 40) * s, 'rgba(120,86,58,0.55)', rng() * 6);
    // rooftops
    for (let i = 0; i < 9; i++) {
      const x = (i / 9) * w + rng() * 30 * s;
      const bw = (60 + rng() * 40) * s;
      const bh = (60 + rng() * 90) * s;
      ctx.fillStyle = '#6e4c36';
      ctx.fillRect(x, fieldTop - bh, bw, bh + 4 * s);
      ctx.fillStyle = '#5a3c2a';
      ctx.fillRect(x + bw * 0.65, fieldTop - bh, bw * 0.35, bh + 4 * s);
      ctx.beginPath();
      ctx.moveTo(x - 6 * s, fieldTop - bh);
      ctx.lineTo(x + bw / 2, fieldTop - bh - 26 * s);
      ctx.lineTo(x + bw + 6 * s, fieldTop - bh);
      ctx.closePath();
      ctx.fillStyle = '#8a3e2e';
      ctx.fill();
      ctx.fillStyle = 'rgba(255,214,120,0.85)';
      for (let k = 0; k < 3; k++) ctx.fillRect(x + 10 * s + k * 18 * s, fieldTop - bh + 18 * s, 8 * s, 12 * s);
      if (rng() < 0.5) {
        ctx.fillStyle = '#4a3426';
        ctx.fillRect(x + bw * 0.7, fieldTop - bh - 40 * s, 10 * s, 30 * s);
        for (let k = 0; k < 3; k++) {
          ctx.fillStyle = `rgba(240,235,225,${0.5 - k * 0.12})`;
          ctx.beginPath();
          ctx.arc(x + bw * 0.7 + 5 * s - k * 8 * s, fieldTop - bh - (48 + k * 16) * s, (7 + k * 4) * s, 0, TAU);
          ctx.fill();
        }
      }
    }
    // clock tower
    const tx = w * 0.5;
    ctx.fillStyle = '#7a563c';
    ctx.fillRect(tx - 34 * s, fieldTop - 210 * s, 68 * s, 214 * s);
    ctx.fillStyle = '#64462f';
    ctx.fillRect(tx + 8 * s, fieldTop - 210 * s, 26 * s, 214 * s);
    ctx.beginPath();
    ctx.moveTo(tx - 44 * s, fieldTop - 210 * s);
    ctx.lineTo(tx, fieldTop - 268 * s);
    ctx.lineTo(tx + 44 * s, fieldTop - 210 * s);
    ctx.closePath();
    ctx.fillStyle = '#3fa7a0';
    ctx.fill();
    ctx.lineWidth = ol * 0.6;
    ctx.strokeStyle = alpha(OUT, 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(tx, fieldTop - 170 * s, 24 * s, 0, TAU);
    ctx.fillStyle = '#f6ead0';
    ctx.fill();
    ctx.lineWidth = ol * 0.8;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx, fieldTop - 170 * s);
    ctx.lineTo(tx, fieldTop - 186 * s);
    ctx.moveTo(tx, fieldTop - 170 * s);
    ctx.lineTo(tx + 12 * s, fieldTop - 166 * s);
    ctx.lineWidth = 2.5 * s + 0.5;
    ctx.stroke();
  },

  stars(ctx, w, h, gY, s, rng, info, T, ol, fieldTop) {
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.3 + rng() * 0.7})`;
      const r = rng() < 0.12 ? 1.6 : 0.9;
      ctx.beginPath();
      ctx.arc(rng() * w, rng() * gY, r, 0, TAU);
      ctx.fill();
    }
    const neb = ctx.createRadialGradient(w * 0.3, gY * 0.3, 4, w * 0.3, gY * 0.3, gY * 0.6);
    neb.addColorStop(0, 'rgba(255,120,220,0.35)');
    neb.addColorStop(1, 'rgba(120,80,255,0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, w, gY);
    const px = w * 0.76;
    const py = gY * 0.32;
    const pr = 56 * s + 10;
    ctx.save();
    ctx.lineWidth = 4 * s + 1;
    ctx.strokeStyle = 'rgba(200,230,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.7, pr * 0.36, -0.3, Math.PI, TAU);
    ctx.stroke();
    const pg = ctx.createRadialGradient(px - pr * 0.35, py - pr * 0.35, 2, px, py, pr);
    pg.addColorStop(0, '#d3b8ff');
    pg.addColorStop(1, '#5a3a9a');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, TAU);
    ctx.fill();
    ctx.lineWidth = ol * 0.8;
    ctx.strokeStyle = alpha(OUT, 0.6);
    ctx.stroke();
    ctx.lineWidth = 4 * s + 1;
    ctx.strokeStyle = 'rgba(200,230,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.7, pr * 0.36, -0.3, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
    ridge(ctx, w, gY, '#2a2160', gY - 90 * s, 20 * s, 0.005, 1);
    for (let i = 0; i < 7; i++) {
      const x = rng() * w;
      const hh = (70 + rng() * 120) * s;
      const ww = (12 + rng() * 10) * s;
      ctx.save();
      ctx.shadowColor = '#7ff0ff';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(x - ww, fieldTop + 4 * s);
      ctx.lineTo(x - ww * 0.4, fieldTop - hh);
      ctx.lineTo(x + ww * 0.2, fieldTop - hh - 18 * s);
      ctx.lineTo(x + ww, fieldTop + 4 * s);
      ctx.closePath();
      ctx.fillStyle = rng() < 0.5 ? '#5a8aff' : '#9a6aff';
      ctx.fill();
      ctx.restore();
      ctx.lineWidth = ol * 0.6;
      ctx.strokeStyle = alpha(OUT, 0.6);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(x - ww * 0.3, fieldTop - hh * 0.8, ww * 0.25, hh * 0.7);
    }
  },

  cave(ctx, w, h, gY, s, rng, info, T, ol, fieldTop) {
    ridge(ctx, w, gY, '#1c2440', gY - 110 * s, 24 * s, 0.006, 2, true);
    // stalactites
    for (let x = -10; x < w; x += (28 + rng() * 30) * s) {
      const hh = (40 + rng() * 110) * s;
      const ww = (14 + rng() * 16) * s;
      ctx.beginPath();
      ctx.moveTo(x - ww, 0);
      ctx.lineTo(x, hh);
      ctx.lineTo(x + ww, 0);
      ctx.closePath();
      ctx.fillStyle = '#232c48';
      ctx.fill();
      ctx.lineWidth = ol * 0.6;
      ctx.strokeStyle = alpha(OUT, 0.6);
      ctx.stroke();
    }
    for (let i = 0; i < 9; i++) crystalCluster(ctx, rng() * w, fieldTop + 4 * s, (0.8 + rng() * 0.7) * s, rng() < 0.5 ? '#62e0ff' : '#b58aff', ol);
  },
};

function palm(ctx, x, y, s, ol) {
  ctx.strokeStyle = '#8a6a44';
  ctx.lineWidth = 7 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 10 * s, y - 50 * s, x + 4 * s, y - 96 * s);
  ctx.stroke();
  for (const a of [-2.6, -2.0, -1.2, -0.5, 0.1]) {
    ctx.beginPath();
    ctx.ellipse(x + 4 * s + Math.cos(a) * 26 * s, y - 96 * s + Math.sin(a) * 12 * s + 8 * s, 28 * s, 8 * s, a + Math.PI / 2 + 1.5, 0, TAU);
    ctx.fillStyle = '#3f9a52';
    ctx.fill();
    ctx.lineWidth = ol * 0.5;
    ctx.strokeStyle = alpha(OUT, 0.6);
    ctx.stroke();
  }
}

function pine(ctx, x, y, k, ol) {
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(x - 3 * k, y - 10 * k, 6 * k, 10 * k);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x - (20 - i * 5) * k, y - (8 + i * 14) * k);
    ctx.lineTo(x, y - (36 + i * 14) * k);
    ctx.lineTo(x + (20 - i * 5) * k, y - (8 + i * 14) * k);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#3e6a52' : '#467a5c';
    ctx.fill();
    ctx.lineWidth = ol * 0.6;
    ctx.strokeStyle = alpha(OUT, 0.6);
    ctx.stroke();
    ctx.fillStyle = 'rgba(245,248,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(x - 6 * k, y - (28 + i * 14) * k);
    ctx.lineTo(x, y - (36 + i * 14) * k);
    ctx.lineTo(x + 6 * k, y - (28 + i * 14) * k);
    ctx.closePath();
    ctx.fill();
  }
}

function crystalCluster(ctx, x, y, k, color, ol) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  for (const [dx, hh, ww, a] of [[0, 46, 9, 0], [-12, 30, 7, -0.3], [12, 34, 7, 0.3]]) {
    ctx.save();
    ctx.translate(x + dx * k, y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(-ww * k, 0);
    ctx.lineTo(-ww * 0.6 * k, -hh * k);
    ctx.lineTo(0, -(hh + 8) * k);
    ctx.lineTo(ww * 0.6 * k, -hh * k);
    ctx.lineTo(ww * k, 0);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = ol * 0.7;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(-ww * 0.35 * k, -hh * 0.85 * k, ww * 0.3 * k, hh * 0.7 * k);
    ctx.restore();
  }
  ctx.restore();
}

function gear(ctx, x, y, r, color, rot) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU + rot;
    const rad = i % 2 ? r * 0.84 : r;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(60,40,28,0.35)';
  ctx.stroke();
  ctx.fillStyle = 'rgba(60,40,28,0.35)';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.3, 0, TAU);
  ctx.fill();
}

// ---------- keeps (drawn in a 38-world-unit design grid, centred 60 units behind the front) ----------
const KEEP_K = 38;

function kpart(ctx, path, fill, shade, light, lw) {
  ctx.beginPath();
  path();
  ctx.fillStyle = fill;
  ctx.fill();
  if (shade || light) {
    ctx.save();
    ctx.clip();
    if (shade) {
      ctx.beginPath();
      shade();
      ctx.fillStyle = tone(fill).s;
      ctx.fill();
    }
    if (light) {
      ctx.beginPath();
      light();
      ctx.fillStyle = tone(fill).l;
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    path();
  }
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUT;
  ctx.stroke();
}

// Stone, roof, door and damage are drawn once into a cached image; flag, window glow and smoke animate on top.
const keepCache = new Map();
const KEEP_BOUNDS = [-2.4, -6.3, 2.8, 0.3];

function keepStatic(ctx, side, info, dmg, isCavern, lw) {
  const R = (x, y, w, h, r) => () => (ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h));
  if (side === 1 && isCavern) {
    kpart(ctx, () => ctx.ellipse(0.2, 0, 2.4, 4.4, 0, Math.PI, TAU), '#4a4560', () => ctx.ellipse(1.6, -1, 1.6, 4, 0, 0, TAU), null, lw);
    kpart(ctx, () => ctx.ellipse(0.1, 0, 1.6, 3.2, 0, Math.PI, TAU), '#0c0812', null, null, lw);
    return;
  }
  const enemy = side === 1;
  const p = info.palette;
  const stone = enemy ? '#5a4266' : '#ddd2ba';
  const roof = enemy ? '#8a2040' : p.main;
  kpart(ctx, R(-1.45, -3.7, 2.9, 3.7, 0.12), stone, () => ctx.rect(0.55, -3.7, 1, 3.7), () => ctx.rect(-1.45, -3.7, 0.25, 3.7), lw);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-1.45, -3.7, 2.9, 3.7);
  ctx.clip();
  ctx.strokeStyle = alpha(OUT, 0.28);
  ctx.lineWidth = lw * 0.6;
  for (let r = 0; r < 8; r++) {
    for (let c = -1; c < 6; c++) ctx.strokeRect(-1.45 + c * 0.6 + (r % 2) * 0.3, -3.7 + r * 0.48, 0.6, 0.48);
  }
  ctx.restore();
  for (let i = 0; i < 5; i++) {
    const x = -1.6 + i * 0.68;
    kpart(ctx, R(x, -4.15, 0.48, 0.55, 0.06), stone, () => ctx.rect(x + 0.3, -4.2, 0.3, 0.7), null, lw);
    if (enemy) kpart(ctx, () => { ctx.moveTo(x + 0.08, -4.15); ctx.lineTo(x + 0.24, -4.55); ctx.lineTo(x + 0.4, -4.15); ctx.closePath(); }, '#2a1830', null, null, lw * 0.8);
  }
  kpart(ctx, () => { ctx.moveTo(-1.35, -4.15); ctx.lineTo(0, -6.1); ctx.lineTo(1.35, -4.15); ctx.closePath(); }, roof,
    () => { ctx.moveTo(0, -6.1); ctx.lineTo(1.4, -4.1); ctx.lineTo(0.2, -4.1); ctx.closePath(); },
    () => { ctx.moveTo(-0.15, -5.7); ctx.lineTo(-0.9, -4.3); ctx.lineTo(-0.7, -4.3); ctx.closePath(); }, lw);
  kpart(ctx, () => { ctx.moveTo(-0.45, 0); ctx.lineTo(-0.45, -0.95); ctx.arc(0, -0.95, 0.45, Math.PI, 0); ctx.lineTo(0.45, 0); ctx.closePath(); }, enemy ? '#1a0f20' : '#6a4630', null, null, lw);
  if (!enemy) {
    ctx.strokeStyle = alpha(OUT, 0.5);
    ctx.lineWidth = lw * 0.6;
    ctx.beginPath();
    ctx.moveTo(0, -1.4);
    ctx.lineTo(0, 0);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#e8e0d0';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-0.38 + i * 0.22, -0.05);
      ctx.lineTo(-0.3 + i * 0.22, -0.3);
      ctx.lineTo(-0.22 + i * 0.22, -0.05);
      ctx.fill();
    }
  }
  const win = enemy ? '#ff3a52' : '#ffd96a';
  for (const x of [-0.65, 0.35]) kpart(ctx, R(x, -2.75, 0.3, 0.5, 0.14), win, null, null, lw * 0.8);
  if (dmg >= 1) crack(ctx, [[-1.1, -3.3], [-0.85, -2.9], [-1.0, -2.5], [-0.8, -2.1]], lw);
  if (dmg >= 2) crack(ctx, [[0.9, -3.6], [0.7, -3.1], [0.95, -2.6], [0.75, -1.9], [0.9, -1.4]], lw);
}

function keepImage(ctx, side, info, dmg, isCavern, k, lw) {
  const dev = deviceScale(ctx);
  const ppu = k * dev;
  const key = `${info.id}|${side}|${dmg}|${isCavern ? 1 : 0}|${ppu.toFixed(1)}`;
  let img = keepCache.get(key);
  if (img) return img;
  if (keepCache.size > 40) keepCache.clear();
  const [x0, y0, x1, y1] = KEEP_BOUNDS;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((x1 - x0) * ppu);
  canvas.height = Math.ceil((y1 - y0) * ppu);
  const g = canvas.getContext('2d');
  g.setTransform(ppu, 0, 0, ppu, -x0 * ppu, -y0 * ppu);
  keepStatic(g, side, info, dmg, isCavern, lw);
  img = { canvas, x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  keepCache.set(key, img);
  return img;
}

export function drawKeep(ctx, view, side, info, hpFrac, t, isCavern) {
  const s = view.s;
  const frontX = side === 0 ? view.x(B.world.playerKeepX) : view.x(B.world.enemyKeepX);
  const gY = view.groundY;
  const k = s * KEEP_K; // px per design unit
  const lw = Math.max(0.035, Math.min(0.09, 2.4 / k));
  const dmg = hpFrac < 0.33 ? 2 : hpFrac < 0.66 ? 1 : 0;
  const img = keepImage(ctx, side, info, dmg, isCavern, k, lw);
  ctx.save();
  ctx.translate(frontX + (side === 0 ? -60 : 60) * s, gY + 6 * s);
  ctx.scale(k, k);
  ctx.drawImage(img.canvas, img.x, img.y, img.w, img.h);
  if (side === 1 && isCavern) {
    for (const [x, y] of [[-0.6, -1.6], [0.5, -1.9]]) drawGlow(ctx, x, y, 0.45, '#7dffcf', 0.6 + Math.sin(t * 3 + x) * 0.2);
    ctx.restore();
    return;
  }
  const enemy = side === 1;
  const win = enemy ? '#ff3a52' : '#ffd96a';
  const flicker = 0.45 + Math.sin(t * 4 + side) * 0.15;
  for (const x of [-0.5, 0.5]) drawGlow(ctx, x, -2.5, 0.6, win, flicker);
  kpart(ctx, () => (ctx.roundRect ? ctx.roundRect(-0.05, -7.25, 0.1, 1.2, 0.04) : ctx.rect(-0.05, -7.25, 0.1, 1.2)), '#5a4a3a', null, null, lw * 0.8);
  const wv = Math.sin(t * 3) * 0.12;
  const d = enemy ? -1 : 1;
  kpart(ctx, () => { ctx.moveTo(0, -7.2); ctx.quadraticCurveTo(0.5 * d, -7.15 + wv, 1.05 * d, -7.0 + wv); ctx.lineTo(0, -6.68); ctx.closePath(); }, enemy ? '#c02a48' : '#4fa3e0', null, null, lw * 0.8);
  if (dmg >= 2) {
    ctx.fillStyle = 'rgba(60,50,50,0.35)';
    for (let i = 0; i < 3; i++) {
      const kk = (t * 0.5 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(0.6 - kk * 0.6 * d, -4.4 - kk * 1.6, 0.2 + kk * 0.35, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

function crack(ctx, pts, lw) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
  ctx.lineWidth = lw * 1.3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = OUT;
  ctx.stroke();
}

function pill(ctx, x, y, w, h, frac, color) {
  const r = h / 2;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x - 2, y - 2, w + 4, h + 4, r + 2) : ctx.rect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = OUT;
  ctx.fill();
  if (frac > 0) {
    const fw = Math.max(h, w * Math.min(1, frac));
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, fw, h, r) : ctx.rect(x, y, fw, h);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x + r * 0.6, y + h * 0.18, Math.max(0, fw - r * 1.2), h * 0.22);
  }
}

function keepBar(ctx, view, side, frac, label) {
  const s = view.s;
  const cx = side === 0 ? view.x(-60) : view.x(1260);
  const w = Math.max(70, 120 * s);
  const bh = Math.max(8, 10 * s);
  const y = view.groundY - 305 * s;
  pill(ctx, cx - w / 2, y, w, bh, frac, side === 0 ? '#5ee07a' : '#ff5a5a');
  ctx.font = `900 ${Math.round(Math.max(11, 15 * Math.min(1.2, s * 1.3)))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUT;
  ctx.strokeText(label, cx, y - 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, cx, y - 5);
}

// ---------- projectiles ----------
const PROJ = {
  spore: { color: '#f3ffb0', r: 6, arc: 40 },
  fire: { color: '#ff9a3a', r: 6, arc: 36, glow: '#ffcf5a' },
  bubble: { color: 'rgba(210,248,255,0.65)', r: 7, arc: 30 },
  bolt: { color: '#fff07a', r: 4, arc: 6, glow: '#fff07a', streak: true },
  bullet: { color: '#ffd166', r: 3.5, arc: 2, streak: true },
  nova: { color: '#e6fbff', r: 7, arc: 14, glow: '#7ff0ff' },
  glow: { color: '#bff8ff', r: 6, arc: 18, glow: '#62e0ff' },
  acid: { color: '#7dff9a', r: 5, arc: 30, glow: '#4dffb8' },
};

function projPos(view, p, kind, frac) {
  const x = view.x(p.sx + (p.x - p.sx) * (p.frac > 0 ? frac / p.frac : 1));
  const h = p.h0 * DRAW_SCALE * (1 - frac) + 10 * frac + Math.sin(frac * Math.PI) * kind.arc;
  return [x, view.y(p.lane) - h * view.s];
}

function drawProjectile(ctx, view, p) {
  const kind = PROJ[p.kind] || PROJ.spore;
  const s = view.s;
  const [x, y] = projPos(view, p, kind, p.frac);
  const r = kind.r * s * (p.tier > 1 ? 1.35 : 1) + 1.5;
  const color = p.shadow ? '#ff7a9a' : kind.color;
  ctx.save();
  if (kind.streak) {
    const dir = p.side === 0 ? -1 : 1;
    ctx.lineCap = 'round';
    ctx.strokeStyle = OUT;
    ctx.lineWidth = r + 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dir * 16 * s, y);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = r;
    ctx.stroke();
  } else {
    for (let i = 4; i >= 1; i--) {
      const f = Math.max(0, p.frac - i * 0.035);
      const [tx, ty] = projPos(view, p, kind, f);
      ctx.globalAlpha = 0.45 - i * 0.08;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(tx, ty, r * (1 - i * 0.12), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (kind.glow) drawGlow(ctx, x, y, r * 3, p.shadow ? '#ff6a8a' : kind.glow, 0.6);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, 2 * s);
    ctx.strokeStyle = OUT;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.3, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- the frame ----------
export function drawBattle(ctx, view, b, bg, t) {
  const info = sceneInfo(b.scene);
  ctx.drawImage(bg, 0, 0, view.w, view.h);
  const cav = b.scene === 'cavern';
  drawKeep(ctx, view, 0, info, b.player.keepHp / b.player.keepMax, t, cav);
  drawKeep(ctx, view, 1, info, b.hasEnemyKeep ? b.enemy.keepHp / b.enemy.keepMax : 1, t, cav);

  if (b.buffs.dome > 0) {
    const cx = view.x(-40);
    const r = 230 * view.s;
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.buffs.dome) * (0.6 + Math.sin(t * 6) * 0.08);
    const g = ctx.createRadialGradient(cx, view.groundY, r * 0.6, cx, view.groundY, r);
    g.addColorStop(0, 'rgba(127,240,224,0.05)');
    g.addColorStop(1, 'rgba(127,240,224,0.45)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, view.groundY, r, Math.PI, TAU);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(210,255,248,0.9)';
    ctx.stroke();
    ctx.restore();
  }

  const sorted = b.units.slice().sort((a, c) => a.lane - c.lane);
  const s = view.s;
  for (const u of sorted) {
    const x = view.x(u.x);
    const y = view.y(u.lane);
    if (u.side === 0 && b.buffs.rally > 0) {
      ctx.save();
      ctx.globalAlpha = 0.3 + Math.sin(t * 8 + u.id) * 0.08;
      ctx.fillStyle = '#ffb04a';
      ctx.beginPath();
      ctx.ellipse(x, y - unitTop(u, s) * 0.45, u.radius * 1.9 * s, unitTop(u, s) * 0.6, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    drawUnit(ctx, u, x, y, s, t + u.id * 0.37);
    if (u.state === 'rooted') {
      for (const [c, wd] of [[OUT, Math.max(3, 5 * s)], ['#5fcf4a', Math.max(1.5, 3 * s)]]) {
        ctx.strokeStyle = c;
        ctx.lineWidth = wd;
        ctx.lineCap = 'round';
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(x + (k - 1) * 7 * s, y - 5 * s, (9 + k * 2) * s, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        }
      }
    }
  }

  for (const p of b.projectiles) drawProjectile(ctx, view, p);

  // health bars and tier stars on top of everything
  for (const u of sorted) {
    const x = view.x(u.x);
    const top = view.y(u.lane) - unitTop(u, s) - 7;
    const showBar = u.hp < u.maxHp || u.tier > 1;
    const bw = Math.max(18, u.radius * 2.6 * s);
    const bh = Math.max(4, 4.5 * Math.min(1.3, s * 1.2));
    if (showBar) pill(ctx, x - bw / 2, top - bh, bw, bh, u.hp / u.maxHp, u.side === 0 ? '#5ee07a' : '#ff5a5a');
    if (u.tier > 1) {
      const n = u.tier - 1;
      const r = Math.max(5, 6.5 * s);
      for (let i = 0; i < n; i++) {
        drawStar(ctx, x + (i - (n - 1) / 2) * r * 2.1, top - bh - r - 4, r, u.side === 0 ? '#ffd23f' : '#ff8a9a');
      }
    }
  }

  keepBar(ctx, view, 0, b.player.keepHp / b.player.keepMax, fmt(b.player.keepHp));
  if (b.eventType === 'breaker') keepBar(ctx, view, 1, 1, `Damage ${fmt(b.dealt)}`);
  else if (b.hasEnemyKeep) keepBar(ctx, view, 1, b.enemy.keepHp / b.enemy.keepMax, fmt(b.enemy.keepHp));
}

export { lighten, mix };
