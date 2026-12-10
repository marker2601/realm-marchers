// Procedural characters: every unit is drawn from its `look` (body, head, weapon) and realm palette.
// Local space: feet at (0,0), up is -y, the unit faces +x. Units are mirrored for the enemy side.
import { paletteFor, darken, lighten, alpha } from './color.js';

export const DRAW_SCALE = 1.3; // visual size relative to the simulation radius
const TAU = Math.PI * 2;

function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

function circle(ctx, x, y, r, fill) {
  ellipse(ctx, x, y, r, r, fill);
}

function rrect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx, x1, y1, x2, y2, color, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function star(ctx, x, y, r, fill, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function eyes(ctx, x, y, r, p, two = true) {
  if (p.eye !== '#ffffff') {
    // shadow units: glowing eyes
    ctx.save();
    ctx.shadowColor = p.eye;
    ctx.shadowBlur = r * 3;
    circle(ctx, x, y, r * 0.8, p.eye);
    if (two) circle(ctx, x - r * 1.9, y, r * 0.7, p.eye);
    ctx.restore();
    return;
  }
  circle(ctx, x, y, r, p.eye);
  circle(ctx, x + r * 0.35, y, r * 0.5, p.pupil);
  if (two) {
    circle(ctx, x - r * 1.9, y, r * 0.85, p.eye);
    circle(ctx, x - r * 1.6, y, r * 0.45, p.pupil);
  }
}

function bodyColor(look, p) {
  if (look.wood) return '#8a5a35';
  if (look.rock) return darken(p.main, 0.15);
  if (look.head === 'cap') return p.second;
  if (look.skinBody || look.greenSkin) return p.skin;
  return p.main;
}

function swing(u) {
  return u.atkAnim > 0 ? Math.sin(((0.22 - u.atkAnim) / 0.22) * Math.PI) : 0;
}

// ---- heads -------------------------------------------------------------
function drawHead(ctx, kind, hx, hy, hr, p, u, t) {
  switch (kind) {
    case 'cap': {
      ctx.beginPath();
      ctx.ellipse(hx, hy - hr * 0.25, hr * 1.45, hr * 1.05, 0, Math.PI, TAU);
      ctx.closePath();
      ctx.fillStyle = p.main;
      ctx.fill();
      circle(ctx, hx - hr * 0.6, hy - hr * 0.75, hr * 0.22, p.second);
      circle(ctx, hx + hr * 0.35, hy - hr * 0.95, hr * 0.28, p.second);
      circle(ctx, hx + hr * 0.95, hy - hr * 0.45, hr * 0.17, p.second);
      break;
    }
    case 'leaf':
      ellipse(ctx, hx - hr * 0.3, hy - hr * 1.0, hr * 0.35, hr * 0.8, p.accent, -0.5);
      ellipse(ctx, hx + hr * 0.4, hy - hr * 1.05, hr * 0.3, hr * 0.7, lighten(p.accent, 0.2), 0.5);
      break;
    case 'horns':
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(hx + sgn * hr * 0.35 - hr * 0.2, hy - hr * 0.6);
        ctx.quadraticCurveTo(hx + sgn * hr * 1.1, hy - hr * 1.2, hx + sgn * hr * 0.8, hy - hr * 1.75);
        ctx.lineTo(hx + sgn * hr * 0.35 + hr * 0.15, hy - hr * 0.7);
        ctx.closePath();
        ctx.fillStyle = p.second;
        ctx.fill();
      }
      break;
    case 'stalks':
      for (const dx of [-0.35, 0.35]) {
        line(ctx, hx + dx * hr, hy - hr * 0.5, hx + dx * hr * 1.4, hy - hr * 1.5, p.skin, hr * 0.18);
        circle(ctx, hx + dx * hr * 1.4, hy - hr * 1.6, hr * 0.32, p.eye);
        circle(ctx, hx + dx * hr * 1.4 + hr * 0.1, hy - hr * 1.6, hr * 0.15, p.pupil);
      }
      break;
    case 'bowl':
      ctx.beginPath();
      ctx.arc(hx, hy, hr * 1.3, 0, TAU);
      ctx.fillStyle = 'rgba(200,240,255,0.18)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(230,250,255,0.75)';
      ctx.lineWidth = hr * 0.12;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx, hy, hr * 1.05, -2.4, -1.6);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.stroke();
      break;
    case 'ears':
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(hx + sgn * hr * 0.6, hy - hr * 0.3);
        ctx.lineTo(hx + sgn * hr * 1.9, hy - hr * 0.9);
        ctx.lineTo(hx + sgn * hr * 0.7, hy + hr * 0.15);
        ctx.closePath();
        ctx.fillStyle = p.skin;
        ctx.fill();
      }
      break;
    case 'hood':
      ctx.beginPath();
      ctx.moveTo(hx - hr * 1.15, hy + hr * 0.5);
      ctx.quadraticCurveTo(hx - hr * 1.2, hy - hr * 1.4, hx - hr * 0.3, hy - hr * 1.9);
      ctx.quadraticCurveTo(hx + hr * 1.3, hy - hr * 1.2, hx + hr * 1.1, hy + hr * 0.4);
      ctx.quadraticCurveTo(hx + hr * 0.4, hy - hr * 0.6, hx - hr * 0.2, hy - hr * 0.6);
      ctx.quadraticCurveTo(hx - hr * 0.7, hy - hr * 0.3, hx - hr * 1.15, hy + hr * 0.5);
      ctx.fillStyle = p.main;
      ctx.fill();
      break;
    case 'cog': {
      const cx = hx;
      const cy = hy - hr * 0.95;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + t * 0.8;
        const rad = i % 2 ? hr * 0.75 : hr * 0.95;
        ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.8);
      }
      ctx.closePath();
      ctx.fillStyle = p.second;
      ctx.fill();
      circle(ctx, cx, cy, hr * 0.3, p.dark);
      break;
    }
    case 'goggles':
      rrect(ctx, hx - hr * 1.0, hy - hr * 0.45, hr * 2.0, hr * 0.35, hr * 0.15, p.dark);
      circle(ctx, hx + hr * 0.45, hy - hr * 0.28, hr * 0.32, p.accent);
      circle(ctx, hx - hr * 0.2, hy - hr * 0.28, hr * 0.28, p.accent);
      break;
    case 'chimney': {
      rrect(ctx, hx - hr * 0.3, hy - hr * 1.9, hr * 0.6, hr * 1.2, hr * 0.1, p.dark);
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.8 + i / 3) % 1;
        circle(ctx, hx - hr * 0.2 - k * hr * 1.2, hy - hr * 2.1 - k * hr * 2.2, hr * (0.25 + k * 0.45), `rgba(235,235,235,${0.55 * (1 - k)})`);
      }
      break;
    }
    case 'star':
      ctx.save();
      ctx.shadowColor = p.glow;
      ctx.shadowBlur = hr;
      star(ctx, hx, hy - hr * 1.15, hr * 0.7, p.glow);
      ctx.restore();
      break;
    case 'halo':
      ctx.beginPath();
      ctx.ellipse(hx, hy - hr * 1.35, hr * 0.85, hr * 0.28, 0, 0, TAU);
      ctx.strokeStyle = p.glow;
      ctx.lineWidth = hr * 0.18;
      ctx.stroke();
      break;
    case 'lamp':
      ctx.beginPath();
      ctx.arc(hx, hy - hr * 0.15, hr * 1.05, Math.PI, TAU);
      ctx.closePath();
      ctx.fillStyle = p.main;
      ctx.fill();
      ctx.save();
      ctx.shadowColor = p.glow;
      ctx.shadowBlur = hr * 2;
      circle(ctx, hx + hr * 0.55, hy - hr * 0.75, hr * 0.28, p.glow);
      ctx.restore();
      break;
    case 'antenna':
      for (const dx of [-0.2, 0.4]) {
        ctx.beginPath();
        ctx.moveTo(hx + dx * hr, hy - hr * 0.5);
        ctx.quadraticCurveTo(hx + dx * hr + hr * 0.8, hy - hr * 1.6, hx + dx * hr + hr * 1.2, hy - hr * 1.5);
        ctx.strokeStyle = p.dark;
        ctx.lineWidth = hr * 0.12;
        ctx.stroke();
        ctx.save();
        ctx.shadowColor = p.glow;
        ctx.shadowBlur = hr;
        circle(ctx, hx + dx * hr + hr * 1.2, hy - hr * 1.5, hr * 0.2, p.glow);
        ctx.restore();
      }
      break;
    case 'spikes':
      for (let i = 0; i < 3; i++) {
        const sx = hx - hr * 0.8 + i * hr * 0.7;
        ctx.beginPath();
        ctx.moveTo(sx - hr * 0.3, hy - hr * 0.4);
        ctx.lineTo(sx, hy - hr * 1.3);
        ctx.lineTo(sx + hr * 0.3, hy - hr * 0.4);
        ctx.closePath();
        ctx.fillStyle = p.second;
        ctx.fill();
      }
      break;
    default:
      break;
  }
}

// ---- weapons -----------------------------------------------------------
function drawWeapon(ctx, kind, wx, wy, R, p, u, t) {
  const s = swing(u);
  ctx.save();
  ctx.translate(wx, wy);
  switch (kind) {
    case 'club':
      ctx.rotate(-0.9 + s * 1.9);
      line(ctx, 0, 0, 0, -R * 1.0, '#7a4b2a', R * 0.2);
      circle(ctx, 0, -R * 1.05, R * 0.28, '#8f5c33');
      break;
    case 'blade':
      ctx.rotate(-0.8 + s * 1.9);
      line(ctx, 0, R * 0.1, 0, -R * 0.15, p.dark, R * 0.22);
      line(ctx, -R * 0.25, -R * 0.15, R * 0.25, -R * 0.15, p.dark, R * 0.12);
      line(ctx, 0, -R * 0.2, 0, -R * 1.25, '#dfe6ee', R * 0.16);
      break;
    case 'staff':
      ctx.rotate(-0.15 + s * 0.5);
      line(ctx, 0, R * 0.9, 0, -R * 1.3, '#6b4a2b', R * 0.14);
      ctx.shadowColor = p.glow;
      ctx.shadowBlur = R * 0.8;
      circle(ctx, 0, -R * 1.4, R * 0.28, p.accent);
      break;
    case 'sling':
      ctx.rotate(t * 10 * (s > 0 ? 2 : 0.4));
      line(ctx, 0, 0, R * 0.6, -R * 0.2, '#6b4a2b', R * 0.08);
      circle(ctx, R * 0.6, -R * 0.2, R * 0.2, p.second);
      break;
    case 'claw': {
      ctx.rotate(-0.3 + s * 0.6);
      const open = 0.35 + s * 0.4;
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.ellipse(R * 0.25, -R * 0.1, R * 0.5, R * 0.3, -open, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(R * 0.25, R * 0.12, R * 0.45, R * 0.22, open * 0.6, 0, TAU);
      ctx.fill();
      break;
    }
    case 'bow':
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.8, -1.2, 1.2);
      ctx.strokeStyle = p.dark;
      ctx.lineWidth = R * 0.12;
      ctx.stroke();
      line(ctx, Math.cos(-1.2) * R * 0.8, Math.sin(-1.2) * R * 0.8, -s * R * 0.4 + Math.cos(1.2) * R * 0.0, 0, p.accent, R * 0.05);
      line(ctx, -s * R * 0.4, 0, Math.cos(1.2) * R * 0.8, Math.sin(1.2) * R * 0.8, p.accent, R * 0.05);
      break;
    case 'spear':
      ctx.rotate(-0.12 - s * 0.2);
      ctx.translate(s * R * 0.6, 0);
      line(ctx, -R * 1.0, 0, R * 1.6, 0, '#7a5232', R * 0.12);
      ctx.beginPath();
      ctx.moveTo(R * 1.6, -R * 0.18);
      ctx.lineTo(R * 2.0, 0);
      ctx.lineTo(R * 1.6, R * 0.18);
      ctx.closePath();
      ctx.fillStyle = '#dfe6ee';
      ctx.fill();
      break;
    case 'gun':
      rrect(ctx, -R * 0.2, -R * 0.2, R * 1.2, R * 0.32, R * 0.08, p.dark);
      rrect(ctx, -R * 0.1, -R * 0.05, R * 0.3, R * 0.4, R * 0.06, p.main);
      if (s > 0.3) circle(ctx, R * 1.15, -R * 0.05, R * 0.25 * s, '#ffe680');
      break;
    case 'orb':
      ctx.shadowColor = p.glow;
      ctx.shadowBlur = R;
      circle(ctx, R * 0.25 + s * R * 0.3, -R * 0.3 + Math.sin(t * 4) * R * 0.08, R * 0.32, p.glow);
      break;
    case 'pick':
      ctx.rotate(-1 + s * 2);
      line(ctx, 0, R * 0.1, 0, -R * 1.0, '#7a4b2a', R * 0.14);
      ctx.beginPath();
      ctx.moveTo(-R * 0.55, -R * 0.85);
      ctx.quadraticCurveTo(0, -R * 1.25, R * 0.55, -R * 0.85);
      ctx.strokeStyle = '#c9d1da';
      ctx.lineWidth = R * 0.16;
      ctx.stroke();
      break;
    case 'lantern':
      line(ctx, 0, 0, 0, R * 0.3, p.dark, R * 0.06);
      rrect(ctx, -R * 0.22, R * 0.3, R * 0.44, R * 0.5, R * 0.08, p.dark);
      ctx.shadowColor = p.glow;
      ctx.shadowBlur = R * 1.5;
      circle(ctx, 0, R * 0.55, R * 0.16, p.glow);
      break;
    case 'drill': {
      ctx.translate(s * R * 0.3, 0);
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.35);
      ctx.lineTo(R * 1.1, 0);
      ctx.lineTo(0, R * 0.35);
      ctx.closePath();
      ctx.fillStyle = '#c9d1da';
      ctx.fill();
      const k = (t * 6) % 1;
      for (let i = 0; i < 3; i++) {
        const x = ((i + k) / 3) * R * 0.9;
        line(ctx, x, -R * 0.35 * (1 - x / (R * 1.1)), x + R * 0.1, R * 0.35 * (1 - x / (R * 1.1)), '#8a929c', R * 0.06);
      }
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

// ---- bodies ------------------------------------------------------------
function feet(ctx, R, u, p, spread = 0.4, y = 0) {
  const step = u.state === 'walk' ? Math.sin(u.walkPhase) * R * 0.3 : 0;
  ellipse(ctx, -R * spread + step, y - R * 0.08, R * 0.32, R * 0.16, p.dark);
  ellipse(ctx, R * spread - step, y - R * 0.08, R * 0.32, R * 0.16, p.dark);
}

function drawRound(ctx, R, p, look, u, t) {
  feet(ctx, R, u, p);
  const col = bodyColor(look, p);
  if (look.head === 'cap') {
    // mushroom stem body with a big cap
    rrect(ctx, -R * 0.7, -R * 1.5, R * 1.4, R * 1.45, R * 0.55, col);
    eyes(ctx, R * 0.38, -R * 0.95, R * 0.17, p);
    drawHead(ctx, 'cap', 0, -R * 1.45, R * 0.9, p, u, t);
  } else {
    ellipse(ctx, 0, -R, R, R * 0.95, col);
    ellipse(ctx, R * 0.1, -R * 0.75, R * 0.6, R * 0.45, lighten(col, 0.18));
    if (look.metal) {
      circle(ctx, -R * 0.55, -R * 1.2, R * 0.08, p.dark);
      circle(ctx, -R * 0.55, -R * 0.8, R * 0.08, p.dark);
    }
    drawHead(ctx, look.head, R * 0.1, -R * 1.5, R * 0.7, p, u, t);
    eyes(ctx, R * 0.48, -R * 1.2, R * 0.18, p);
    if (look.head === 'stalks') ellipse(ctx, R * 0.4, -R * 1.2, R * 0.1, R * 0.06, p.dark);
  }
  drawWeapon(ctx, look.weapon, R * 0.85, -R * 0.85, R, p, u, t);
}

function drawTall(ctx, R, p, look, u, t) {
  const step = u.state === 'walk' ? Math.sin(u.walkPhase) * R * 0.25 : 0;
  line(ctx, -R * 0.25 + step, -R * 0.6, -R * 0.25 + step, -R * 0.05, p.dark, R * 0.22);
  line(ctx, R * 0.25 - step, -R * 0.6, R * 0.25 - step, -R * 0.05, p.dark, R * 0.22);
  const robe = look.head === 'cap' ? p.second : p.main;
  ctx.beginPath();
  ctx.moveTo(-R * 0.75, -R * 0.45);
  ctx.quadraticCurveTo(-R * 0.75, -R * 2.0, 0, -R * 2.05);
  ctx.quadraticCurveTo(R * 0.75, -R * 2.0, R * 0.75, -R * 0.45);
  ctx.closePath();
  ctx.fillStyle = robe;
  ctx.fill();
  line(ctx, -R * 0.7, -R * 1.05, R * 0.7, -R * 1.05, darken(robe, 0.25), R * 0.14);
  const hx = R * 0.1;
  const hy = -R * 2.35;
  const hr = R * 0.6;
  if (look.head === 'hood') {
    circle(ctx, hx, hy, hr, p.skin);
    eyes(ctx, hx + hr * 0.45, hy, hr * 0.26, p);
    drawHead(ctx, 'hood', hx, hy, hr, p, u, t);
  } else {
    circle(ctx, hx, hy, hr, look.head === 'cap' ? p.second : p.skin);
    eyes(ctx, hx + hr * 0.45, hy - hr * 0.05, hr * 0.26, p);
    drawHead(ctx, look.head, hx, hy, hr, p, u, t);
  }
  drawWeapon(ctx, look.weapon, R * 0.7, -R * 1.25, R, p, u, t);
}

function drawBlock(ctx, R, p, look, u, t) {
  const step = u.state === 'walk' ? Math.sin(u.walkPhase) * R * 0.18 : 0;
  const col = bodyColor(look, p);
  const dark = darken(col, 0.3);
  if (look.head === 'shell') {
    // spiral shell on the back
    circle(ctx, -R * 0.6, -R * 1.5, R * 0.95, p.second);
    ctx.beginPath();
    for (let a = 0; a < 9; a += 0.2) ctx.lineTo(-R * 0.6 + Math.cos(a) * a * R * 0.1, -R * 1.5 + Math.sin(a) * a * R * 0.1);
    ctx.strokeStyle = darken(p.second, 0.35);
    ctx.lineWidth = R * 0.08;
    ctx.stroke();
  }
  rrect(ctx, -R * 0.75 + step, -R * 0.65, R * 0.5, R * 0.62, R * 0.12, dark);
  rrect(ctx, R * 0.25 - step, -R * 0.65, R * 0.5, R * 0.62, R * 0.12, dark);
  const swingA = swing(u);
  circle(ctx, -R * 0.95, -R * 1.15, R * 0.38, dark);
  rrect(ctx, -R * 1.0, -R * 2.05, R * 2.0, R * 1.55, R * 0.4, col);
  if (look.wood) {
    for (let i = 0; i < 3; i++) line(ctx, -R * 0.6 + i * R * 0.5, -R * 1.9, -R * 0.7 + i * R * 0.5, -R * 0.7, darken(col, 0.25), R * 0.06);
  }
  if (look.cracks) {
    ctx.save();
    ctx.shadowColor = '#ffb04a';
    ctx.shadowBlur = R * 0.6;
    ctx.beginPath();
    ctx.moveTo(-R * 0.6, -R * 1.8);
    ctx.lineTo(-R * 0.2, -R * 1.3);
    ctx.lineTo(-R * 0.5, -R * 0.9);
    ctx.moveTo(R * 0.3, -R * 1.9);
    ctx.lineTo(R * 0.1, -R * 1.4);
    ctx.lineTo(R * 0.5, -R * 1.0);
    ctx.strokeStyle = '#ffcf5a';
    ctx.lineWidth = R * 0.1;
    ctx.stroke();
    ctx.restore();
  }
  if (look.metal) {
    for (const [x, y] of [[-0.7, -1.8], [0.7, -1.8], [-0.7, -0.75], [0.7, -0.75]]) circle(ctx, x * R, y * R, R * 0.09, p.dark);
  }
  if (look.rock) {
    for (const [x, y, r] of [[-0.4, -1.6, 0.2], [0.3, -1.1, 0.15], [-0.2, -0.9, 0.12]]) circle(ctx, x * R, y * R, r * R, darken(col, 0.2));
  }
  const hx = R * 0.35;
  const hy = -R * 2.15;
  const hr = R * 0.48;
  circle(ctx, hx, hy, hr, col);
  eyes(ctx, hx + hr * 0.45, hy, hr * 0.27, p);
  if (look.head !== 'shell') drawHead(ctx, look.head, hx, hy, hr, p, u, t);
  if (look.weapon === 'fists') {
    circle(ctx, R * 1.0 + swingA * R * 0.7, -R * 1.1 - swingA * R * 0.2, R * 0.42, dark);
  } else {
    circle(ctx, R * 0.9, -R * 1.15, R * 0.32, dark);
    drawWeapon(ctx, look.weapon, R * 1.0, -R * 1.15, R, p, u, t);
  }
}

function drawBird(ctx, R, p, look, u, t) {
  const step = u.state === 'walk' ? Math.sin(u.walkPhase) * R * 0.35 : 0;
  line(ctx, -R * 0.2, -R * 0.75, -R * 0.2 + step, -R * 0.05, '#e0a030', R * 0.1);
  line(ctx, R * 0.25, -R * 0.75, R * 0.25 - step, -R * 0.05, '#e0a030', R * 0.1);
  const bird = p.second;
  ellipse(ctx, -R * 0.1, -R * 1.15, R * 1.15, R * 0.62, bird);
  ctx.beginPath();
  ctx.moveTo(-R * 1.1, -R * 1.2);
  ctx.lineTo(-R * 1.7, -R * 1.5);
  ctx.lineTo(-R * 1.6, -R * 1.0);
  ctx.closePath();
  ctx.fillStyle = darken(bird, 0.15);
  ctx.fill();
  const flap = Math.sin(t * 9) * 0.4;
  ellipse(ctx, -R * 0.3, -R * 1.25, R * 0.7, R * 0.28, darken(bird, 0.2), -0.3 + flap);
  circle(ctx, R * 0.95, -R * 1.55, R * 0.38, bird);
  ctx.beginPath();
  ctx.moveTo(R * 1.25, -R * 1.62);
  ctx.lineTo(R * 1.7, -R * 1.5);
  ctx.lineTo(R * 1.25, -R * 1.42);
  ctx.closePath();
  ctx.fillStyle = '#f0b030';
  ctx.fill();
  eyes(ctx, R * 1.05, -R * 1.62, R * 0.1, p, false);
  // rider
  const rx = -R * 0.1;
  const ry = -R * 1.95;
  ellipse(ctx, rx, ry, R * 0.36, R * 0.42, p.main);
  circle(ctx, rx + R * 0.05, ry - R * 0.55, R * 0.3, p.skin);
  drawHead(ctx, 'ears', rx + R * 0.05, ry - R * 0.55, R * 0.3, p, u, t);
  eyes(ctx, rx + R * 0.18, ry - R * 0.58, R * 0.08, p);
  drawWeapon(ctx, look.weapon, rx + R * 0.3, ry - R * 0.1, R * 0.7, p, u, t);
}

function drawSerpent(ctx, R, p, look, u, t) {
  const bob = Math.sin(t * 2.5 + u.id) * R * 0.15;
  ellipse(ctx, 0, 0, R * 1.2, R * 0.2, 'rgba(0,0,0,0.15)');
  ctx.save();
  ctx.shadowColor = p.glow;
  ctx.shadowBlur = R * 0.8;
  for (let k = 0; k < 7; k++) {
    const x = -R * 1.7 + k * R * 0.45;
    const y = -R * 1.3 + Math.sin(t * 3 + k * 0.9) * R * 0.28 + bob;
    circle(ctx, x, y, R * (0.28 + k * 0.06), k % 2 ? p.main : p.dark);
  }
  ctx.restore();
  const hx = R * 1.35;
  const hy = -R * 1.45 + Math.sin(t * 3 + 7 * 0.9) * R * 0.2 + bob;
  ellipse(ctx, hx, hy, R * 0.75, R * 0.55, p.main);
  const s = swing(u);
  ctx.beginPath();
  ctx.moveTo(hx + R * 0.3, hy + R * 0.1);
  ctx.lineTo(hx + R * 0.95, hy + R * 0.05 + s * R * 0.35);
  ctx.lineTo(hx + R * 0.3, hy + R * 0.35);
  ctx.closePath();
  ctx.fillStyle = p.dark;
  ctx.fill();
  eyes(ctx, hx + R * 0.35, hy - R * 0.2, R * 0.13, p, false);
  drawHead(ctx, 'star', hx - R * 0.1, hy - R * 0.1, R * 0.45, p, u, t);
}

function drawBeetle(ctx, R, p, look, u, t) {
  const step = u.state === 'walk' ? Math.sin(u.walkPhase * 1.5) * R * 0.2 : 0;
  for (let i = 0; i < 3; i++) {
    const x = -R * 0.6 + i * R * 0.6;
    line(ctx, x, -R * 0.4, x + (i % 2 ? step : -step) - R * 0.2, -R * 0.02, p.dark, R * 0.1);
  }
  ctx.beginPath();
  ctx.ellipse(0, -R * 0.45, R * 1.1, R * 0.8, 0, Math.PI, TAU);
  ctx.closePath();
  ctx.fillStyle = p.main;
  ctx.fill();
  line(ctx, 0, -R * 1.2, 0, -R * 0.45, darken(p.main, 0.35), R * 0.06);
  ctx.save();
  ctx.shadowColor = p.glow;
  ctx.shadowBlur = R * 0.8;
  circle(ctx, -R * 0.45, -R * 0.8, R * 0.13, p.accent);
  circle(ctx, R * 0.4, -R * 0.75, R * 0.11, p.accent);
  ctx.restore();
  circle(ctx, R * 1.0, -R * 0.5, R * 0.38, p.dark);
  drawHead(ctx, 'antenna', R * 1.0, -R * 0.5, R * 0.38, p, u, t);
  eyes(ctx, R * 1.15, -R * 0.55, R * 0.1, p, false);
}

function drawBat(ctx, R, p, look, u, t) {
  const fy = -R * 2.1 + Math.sin(t * 6 + u.id) * R * 0.2;
  ellipse(ctx, 0, 0, R * 0.7, R * 0.15, 'rgba(0,0,0,0.15)');
  const flap = Math.sin(t * 14 + u.id);
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, fy);
    ctx.lineTo(sgn * R * 0.4, fy - R * 0.9 * flap);
    ctx.lineTo(sgn * R * 1.5, fy - R * 0.5 * flap);
    ctx.lineTo(sgn * R * 1.1, fy + R * 0.2);
    ctx.closePath();
    ctx.fillStyle = darken(p.main, 0.2);
    ctx.fill();
  }
  circle(ctx, 0, fy, R * 0.6, p.main);
  ctx.beginPath();
  ctx.moveTo(-R * 0.4, fy - R * 0.4);
  ctx.lineTo(-R * 0.25, fy - R * 0.95);
  ctx.lineTo(-R * 0.05, fy - R * 0.5);
  ctx.moveTo(R * 0.1, fy - R * 0.5);
  ctx.lineTo(R * 0.3, fy - R * 0.95);
  ctx.lineTo(R * 0.45, fy - R * 0.4);
  ctx.fillStyle = p.main;
  ctx.fill();
  eyes(ctx, R * 0.3, fy - R * 0.1, R * 0.12, p);
}

const BODIES = { round: drawRound, tall: drawTall, block: drawBlock, bird: drawBird, serpent: drawSerpent, beetle: drawBeetle, bat: drawBat };

// Draw a unit at screen position (x, y) = its feet. `s` = world to screen scale.
export function drawUnit(ctx, u, x, y, s, t) {
  const def = u.def;
  const look = def.look;
  const p = paletteFor(def, u.flash > 0);
  const R = u.radius * DRAW_SCALE;
  const face = u.side === 0 ? 1 : -1;
  let k = s;
  if (u.age < 0.18) k *= 0.4 + (u.age / 0.18) * 0.6;
  if (u.pop > 0) k *= 1 + Math.sin(((0.45 - u.pop) / 0.45) * Math.PI) * 0.28;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face * k, k);
  if (look.body !== 'serpent' && look.body !== 'bat') ellipse(ctx, 0, 0, R * 1.05, R * 0.22, 'rgba(0,0,0,0.22)');
  const walking = u.state === 'walk';
  const bob = walking ? Math.abs(Math.sin(u.walkPhase)) * R * 0.1 : 0;
  const lunge = u.atkAnim > 0 && def.role !== 'ranged' ? Math.sin(((0.22 - u.atkAnim) / 0.22) * Math.PI) * R * 0.35 : 0;
  ctx.translate(lunge, -bob);
  (BODIES[look.body] || drawRound)(ctx, R, p, look, u, t);
  ctx.restore();
}

// Height of the drawn unit above its feet, in screen pixels (for bars and stars).
export function unitTop(u, s) {
  const R = u.radius * DRAW_SCALE;
  const mult = { round: 2.4, tall: 3.2, block: 2.75, bird: 2.9, serpent: 2.4, beetle: 1.6, bat: 3.0 }[u.def.look.body] || 2.4;
  return R * mult * s;
}

// Draw a unit standing still, centred in a canvas element (for menus).
export function drawPortrait(canvas, def, opts = {}) {
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  const w = canvas.clientWidth || canvas.width;
  const h = canvas.clientHeight || canvas.height;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const fake = { def, side: opts.side ?? 0, tier: 1, radius: def.radius, state: 'idle', walkPhase: 0, atkAnim: 0, flash: 0, pop: 0, rooted: 0, age: 1, id: 1 };
  const top = unitTop(fake, 1);
  const s = Math.min((h * 0.78) / top, (w * 0.55) / (def.radius * DRAW_SCALE * 2.2));
  drawUnit(ctx, fake, w / 2, h * 0.9, s, opts.t ?? 0.4);
}

export { star as drawStar, circle as drawCircle, ellipse as drawEllipse, rrect as drawRoundRect, line as drawLine, alpha };
