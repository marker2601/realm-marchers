// Battle renderer: realm backgrounds, keeps, units, projectiles, bars. World x runs 0 (your keep) to 1200 (enemy keep).
import { BALANCE as B } from '../config/balance.js';
import { REALMS, CAVERN } from '../config/realms.js';
import { mulberry32 } from '../core/rng.js';
import { drawUnit, unitTop, drawStar, DRAW_SCALE } from './draw.js';
import { mix, darken, lighten, alpha } from './color.js';
import { fmt } from '../core/format.js';

const TAU = Math.PI * 2;
export const LANE_SPREAD = 16; // world units of depth jitter between units
const WORLD_LEFT = -130;
const WORLD_RIGHT = 1330;
const WORLD_TALL = 290;

export function sceneInfo(scene) {
  return scene === 'cavern' ? CAVERN : REALMS[scene];
}

export function computeView(w, h, insets = { top: 56, bottom: 112 }) {
  const groundY = h - insets.bottom - 14;
  const s = Math.min(w / (WORLD_RIGHT - WORLD_LEFT), (groundY - insets.top - 6) / WORLD_TALL);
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

function paintBackground(ctx, w, h, view, info) {
  const gY = view.groundY;
  const s = view.s;
  const rng = mulberry32(42);
  const g = ctx.createLinearGradient(0, 0, 0, gY);
  g.addColorStop(0, info.sky[0]);
  g.addColorStop(1, info.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const far = info.far;
  switch (info.scenery) {
    case 'hills': {
      ctx.fillStyle = 'rgba(255,250,210,0.85)';
      ctx.beginPath();
      ctx.arc(w * 0.78, gY * 0.25, 40 * s + 10, 0, TAU);
      ctx.fill();
      hills(ctx, w, gY, far, 0.55, 90 * s, rng);
      for (let i = 0; i < 5; i++) {
        const x = rng() * w;
        const hh = (60 + rng() * 80) * s;
        ctx.fillStyle = mix(far, '#000', 0.15);
        ctx.fillRect(x - 6 * s, gY - hh, 12 * s, hh);
        ctx.beginPath();
        ctx.ellipse(x, gY - hh, (40 + rng() * 25) * s, 28 * s, 0, Math.PI, TAU);
        ctx.fillStyle = mix('#d65a4e', far, 0.45);
        ctx.fill();
      }
      hills(ctx, w, gY, mix(far, info.ground, 0.5), 0.25, 50 * s, rng);
      break;
    }
    case 'volcano': {
      ctx.fillStyle = darken(far, 0.1);
      ctx.beginPath();
      ctx.moveTo(w * 0.35, gY);
      ctx.lineTo(w * 0.55, gY - 220 * s);
      ctx.lineTo(w * 0.62, gY - 220 * s);
      ctx.lineTo(w * 0.85, gY);
      ctx.fill();
      const lava = ctx.createRadialGradient(w * 0.585, gY - 220 * s, 2, w * 0.585, gY - 220 * s, 80 * s);
      lava.addColorStop(0, 'rgba(255,180,60,0.9)');
      lava.addColorStop(1, 'rgba(255,80,30,0)');
      ctx.fillStyle = lava;
      ctx.fillRect(0, 0, w, gY);
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = `rgba(255,${140 + rng() * 80},60,${0.3 + rng() * 0.5})`;
        ctx.fillRect(rng() * w, rng() * gY * 0.9, 2, 2);
      }
      hills(ctx, w, gY, mix(far, '#000', 0.25), 0.2, 40 * s, rng);
      break;
    }
    case 'waves': {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(w * 0.2, gY * 0.22, 30 * s + 8, 0, TAU);
      ctx.fill();
      const seaTop = gY - 70 * s;
      ctx.fillStyle = far;
      ctx.fillRect(0, seaTop, w, gY - seaTop);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      for (let row = 0; row < 4; row++) {
        ctx.beginPath();
        const y = seaTop + 10 * s + row * 14 * s;
        for (let x = 0; x <= w; x += 12) ctx.lineTo(x, y + Math.sin(x * 0.05 + row) * 3);
        ctx.stroke();
      }
      ctx.fillStyle = mix(far, '#fff', 0.35);
      const cx = w * 0.7;
      ctx.fillRect(cx - 30 * s, seaTop - 90 * s, 60 * s, 90 * s);
      ctx.beginPath();
      ctx.moveTo(cx - 40 * s, seaTop - 90 * s);
      ctx.lineTo(cx, seaTop - 140 * s);
      ctx.lineTo(cx + 40 * s, seaTop - 90 * s);
      ctx.fill();
      break;
    }
    case 'peaks': {
      for (let layer = 0; layer < 2; layer++) {
        const col = layer ? mix(far, '#000', 0.2) : far;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, gY);
        let x = -40;
        while (x < w + 80) {
          const pw = (80 + rng() * 120) * s;
          const ph = (120 + rng() * 140) * s * (layer ? 0.7 : 1);
          ctx.lineTo(x + pw / 2, gY - ph);
          ctx.lineTo(x + pw, gY - ph * 0.3);
          if (!layer) {
            ctx.save();
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            ctx.beginPath();
            ctx.moveTo(x + pw / 2, gY - ph);
            ctx.lineTo(x + pw / 2 - pw * 0.12, gY - ph * 0.8);
            ctx.lineTo(x + pw / 2 + pw * 0.12, gY - ph * 0.8);
            ctx.fill();
            ctx.restore();
          }
          x += pw;
        }
        ctx.lineTo(w, gY);
        ctx.fill();
      }
      clouds(ctx, w, gY * 0.45, rng, 'rgba(240,244,255,0.6)', s);
      break;
    }
    case 'gears': {
      for (let i = 0; i < 6; i++) {
        gear(ctx, rng() * w, gY - (40 + rng() * 160) * s, (30 + rng() * 50) * s, alpha(far, 0.7));
      }
      for (let i = 0; i < 7; i++) {
        const x = (i / 7) * w + rng() * 40;
        const hh = (80 + rng() * 120) * s;
        ctx.fillStyle = darken(far, 0.2);
        ctx.fillRect(x, gY - hh, 36 * s, hh);
        ctx.fillRect(x + 10 * s, gY - hh - 30 * s, 10 * s, 30 * s);
      }
      break;
    }
    case 'stars': {
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.3 + rng() * 0.7})`;
        const r = rng() < 0.1 ? 2 : 1;
        ctx.fillRect(rng() * w, rng() * gY, r, r);
      }
      const px = w * 0.75;
      const py = gY * 0.3;
      const pr = 50 * s + 10;
      const pg = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, 2, px, py, pr);
      pg.addColorStop(0, '#c7a6ff');
      pg.addColorStop(1, '#4a2f8a');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(200,230,255,0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.6, pr * 0.35, -0.3, 0, TAU);
      ctx.stroke();
      hills(ctx, w, gY, far, 0.3, 50 * s, rng);
      break;
    }
    case 'cave': {
      ctx.fillStyle = darken(far, 0.3);
      for (let x = 0; x < w; x += 40 * s + 10) {
        const hh = (30 + rng() * 90) * s;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 20 * s, hh);
        ctx.lineTo(x + 40 * s, 0);
        ctx.fill();
      }
      for (let i = 0; i < 10; i++) {
        const x = rng() * w;
        const hh = (20 + rng() * 40) * s;
        ctx.save();
        ctx.shadowColor = '#6ff0ff';
        ctx.shadowBlur = 12;
        ctx.fillStyle = rng() < 0.5 ? '#62e0ff' : '#b58aff';
        ctx.beginPath();
        ctx.moveTo(x - 8 * s, gY);
        ctx.lineTo(x, gY - hh);
        ctx.lineTo(x + 8 * s, gY);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    default:
      break;
  }
  // ground
  ctx.fillStyle = info.ground;
  ctx.fillRect(0, gY - 8 * s, w, h - gY + 8 * s);
  ctx.fillStyle = info.groundTop;
  ctx.fillRect(0, gY - 12 * s, w, 8 * s);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = alpha(darken(info.ground, 0.25), 0.5);
    const y = gY + rng() * (h - gY);
    ctx.beginPath();
    ctx.ellipse(rng() * w, y, (2 + rng() * 5) * s + 1, (1 + rng() * 2) * s + 0.5, 0, 0, TAU);
    ctx.fill();
  }
}

function hills(ctx, w, gY, color, amp, height, rng) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, gY);
  const phase = rng() * 10;
  for (let x = 0; x <= w; x += 8) ctx.lineTo(x, gY - height - Math.sin(x * 0.006 + phase) * height * amp * 2 - Math.sin(x * 0.017 + phase) * height * 0.2);
  ctx.lineTo(w, gY);
  ctx.fill();
}

function clouds(ctx, w, y, rng, color, s) {
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const x = rng() * w;
    const yy = y * (0.4 + rng() * 0.8);
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.arc(x + k * 18 * s, yy + Math.sin(k) * 6 * s, (14 + rng() * 10) * s + 4, 0, TAU);
      ctx.fill();
    }
  }
}

function gear(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    const rad = i % 2 ? r * 0.82 : r;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.3, 0, TAU);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}

// ---------- keeps ----------
export function drawKeep(ctx, view, side, info, hpFrac, t, isCavern) {
  const s = view.s;
  const frontX = side === 0 ? view.x(B.world.playerKeepX) : view.x(B.world.enemyKeepX);
  const gY = view.groundY;
  ctx.save();
  ctx.translate(frontX, gY);
  ctx.scale(side === 0 ? s : -s, s);
  if (side === 1 && isCavern) {
    // cave mouth instead of a keep
    ctx.fillStyle = '#120c18';
    ctx.beginPath();
    ctx.ellipse(-60, 0, 90, 150, 0, Math.PI, TAU);
    ctx.fill();
    ctx.restore();
    return;
  }
  const p = info.palette;
  const stone = side === 0 ? mix(p.second, '#8a8f9c', 0.55) : '#3b2b40';
  const stoneDark = darken(stone, 0.25);
  const roof = side === 0 ? p.main : '#6a1f33';
  // body
  ctx.fillStyle = stone;
  ctx.fillRect(-115, -175, 110, 175);
  ctx.fillStyle = stoneDark;
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 4; col++) {
      const off = row % 2 ? 14 : 0;
      ctx.fillRect(-112 + col * 28 + off, -170 + row * 25, 24, 2);
    }
  }
  // battlements
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = stone;
    ctx.fillRect(-117 + i * 30, -195, 20, 22);
  }
  // roof spire
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(-100, -195);
  ctx.lineTo(-60, -265);
  ctx.lineTo(-20, -195);
  ctx.fill();
  if (side === 1) {
    ctx.fillStyle = '#1d1022';
    for (const x of [-100, -20]) {
      ctx.beginPath();
      ctx.moveTo(x - 6, -195);
      ctx.lineTo(x, -225);
      ctx.lineTo(x + 6, -195);
      ctx.fill();
    }
  }
  // door and windows
  ctx.fillStyle = darken(stone, 0.6);
  ctx.beginPath();
  ctx.moveTo(-40, 0);
  ctx.lineTo(-40, -45);
  ctx.arc(-60, -45, 20, 0, Math.PI, true);
  ctx.lineTo(-80, 0);
  ctx.fill();
  const glow = side === 0 ? p.glow : '#ff4a5a';
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = 12;
  ctx.fillStyle = glow;
  ctx.fillRect(-72, -130, 10, 18);
  ctx.fillRect(-52, -130, 10, 18);
  ctx.restore();
  // flag
  const wave = Math.sin(t * 3) * 6;
  ctx.strokeStyle = '#5a4a3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-60, -265);
  ctx.lineTo(-60, -305);
  ctx.stroke();
  ctx.fillStyle = side === 0 ? p.accent : '#a0203a';
  ctx.beginPath();
  ctx.moveTo(-60, -305);
  ctx.quadraticCurveTo(-35, -300 + wave, -12, -295 + wave * 0.5);
  ctx.lineTo(-60, -285);
  ctx.fill();
  // damage cracks
  ctx.strokeStyle = 'rgba(20,10,10,0.7)';
  ctx.lineWidth = 3;
  if (hpFrac < 0.66) {
    ctx.beginPath();
    ctx.moveTo(-100, -150);
    ctx.lineTo(-85, -120);
    ctx.lineTo(-95, -95);
    ctx.stroke();
  }
  if (hpFrac < 0.33) {
    ctx.beginPath();
    ctx.moveTo(-30, -170);
    ctx.lineTo(-45, -140);
    ctx.lineTo(-30, -110);
    ctx.lineTo(-40, -80);
    ctx.stroke();
  }
  ctx.restore();
}

function keepBar(ctx, view, side, frac, label) {
  const s = view.s;
  const cx = side === 0 ? view.x(-60) : view.x(1260);
  const w = Math.max(70, 130 * s);
  const y = view.groundY - 330 * s;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(cx - w / 2 - 2, y - 2, w + 4, 12);
  ctx.fillStyle = side === 0 ? '#4fd36b' : '#ff5a5a';
  ctx.fillRect(cx - w / 2, y, w * Math.max(0, frac), 8);
  ctx.font = `600 ${Math.max(10, 12 * Math.min(1.2, s * 1.4))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 3;
  ctx.strokeText(label, cx, y - 5);
  ctx.fillText(label, cx, y - 5);
}

// ---------- projectiles ----------
const PROJ = {
  spore: { color: '#f3eed2', r: 6, arc: 40 },
  fire: { color: '#ff8a2a', r: 6, arc: 36, glow: '#ffcf5a' },
  bubble: { color: 'rgba(200,245,255,0.5)', r: 7, arc: 30, ring: '#e8fbff' },
  bolt: { color: '#fff07a', r: 4, arc: 6, glow: '#fff07a', streak: true },
  bullet: { color: '#3b2a1e', r: 3.5, arc: 2, streak: true },
  nova: { color: '#e6fbff', r: 7, arc: 14, glow: '#7ff0ff' },
  glow: { color: '#bff8ff', r: 6, arc: 18, glow: '#62e0ff' },
  acid: { color: '#7dff9a', r: 5, arc: 30, glow: '#4dffb8' },
};

function drawProjectile(ctx, view, p) {
  const kind = PROJ[p.kind] || PROJ.spore;
  const s = view.s;
  const x = view.x(p.x);
  const baseY = view.y(p.lane);
  const h = p.h0 * DRAW_SCALE * (1 - p.frac) + 10 * p.frac + Math.sin(p.frac * Math.PI) * kind.arc;
  const y = baseY - h * s;
  const r = kind.r * s * (p.tier > 1 ? 1.35 : 1) + 1;
  ctx.save();
  if (kind.glow) {
    ctx.shadowColor = p.shadow ? '#ff5a6a' : kind.glow;
    ctx.shadowBlur = 10;
  }
  if (kind.streak) {
    const dir = p.side === 0 ? -1 : 1;
    ctx.strokeStyle = p.shadow ? '#ff7a8a' : kind.color;
    ctx.lineWidth = r;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dir * 14 * s, y);
    ctx.stroke();
  } else {
    ctx.fillStyle = p.shadow ? mix(kind.color.startsWith('rgba') ? '#c8f5ff' : kind.color, '#7a2a6a', 0.4) : kind.color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    if (kind.ring) {
      ctx.strokeStyle = kind.ring;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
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
    const r = 220 * view.s;
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.buffs.dome) * (0.55 + Math.sin(t * 6) * 0.08);
    const g = ctx.createRadialGradient(cx, view.groundY, r * 0.6, cx, view.groundY, r);
    g.addColorStop(0, 'rgba(127,240,224,0.05)');
    g.addColorStop(1, 'rgba(127,240,224,0.45)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, view.groundY, r, Math.PI, TAU);
    ctx.fill();
    ctx.restore();
  }

  const sorted = b.units.slice().sort((a, c) => a.lane - c.lane);
  const s = view.s;
  for (const u of sorted) {
    const x = view.x(u.x);
    const y = view.y(u.lane);
    if (u.side === 0 && b.buffs.rally > 0) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#ffb04a';
      ctx.beginPath();
      ctx.ellipse(x, y - u.radius * s, u.radius * 1.6 * s, u.radius * 1.9 * s, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    drawUnit(ctx, u, x, y, s, t + u.id * 0.37);
    if (u.state === 'rooted') {
      ctx.strokeStyle = '#4fbf4a';
      ctx.lineWidth = Math.max(1.5, 3 * s);
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.arc(x + (k - 1) * 6 * s, y - 6 * s, (8 + k * 2) * s, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }
    }
  }

  for (const p of b.projectiles) drawProjectile(ctx, view, p);

  // health bars and tier stars on top of everything
  ctx.textAlign = 'center';
  for (const u of sorted) {
    const x = view.x(u.x);
    const top = view.y(u.lane) - unitTop(u, s) - 6;
    const showBar = u.hp < u.maxHp || u.tier > 1;
    const bw = Math.max(16, u.radius * 2.4 * s);
    if (showBar) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x - bw / 2 - 1, top - 1, bw + 2, 5);
      ctx.fillStyle = u.side === 0 ? '#5ee07a' : '#ff6565';
      ctx.fillRect(x - bw / 2, top, bw * Math.max(0, u.hp / u.maxHp), 3);
    }
    if (u.tier > 1) {
      const n = u.tier - 1;
      const r = Math.max(4, 5 * s);
      for (let i = 0; i < n; i++) {
        drawStar(ctx, x + (i - (n - 1) / 2) * r * 2.2, top - r - 3, r, u.side === 0 ? '#ffd23f' : '#ff8a9a');
      }
    }
  }

  keepBar(ctx, view, 0, b.player.keepHp / b.player.keepMax, fmt(b.player.keepHp));
  if (b.hasEnemyKeep) keepBar(ctx, view, 1, b.enemy.keepHp / b.enemy.keepMax, fmt(b.enemy.keepHp));
}

export { lighten };
