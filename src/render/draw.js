// Procedural characters in a clean cartoon style: bold outlines, two-tone (cel) shading, big eyes.
// Every unit is built from its `look` (body, head, weapon, flags) and its realm palette.
// Space: feet at (0,0), up is -y, the unit faces +x. Enemies are mirrored.
import { paletteFor, tone, mix, alpha } from './color.js';
import { drawGlow, deviceScale } from './sprites.js';

export const DRAW_SCALE = 1.95; // visual size relative to the simulation radius
export const OUTLINE = '#2b1b17';
const TAU = Math.PI * 2;

// Each body is drawn in its own design space; BODY_SCALE maps it to unit radii.
const BODY_SCALE = { round: 1.55, tall: 2.0, block: 1.32, bird: 1.32, serpent: 1.25, beetle: 1.45, bat: 1.4 };
const TOP = { round: 1.55, tall: 1.6, block: 2.1, bird: 2.05, serpent: 1.95, beetle: 1.15, bat: 2.25 };

let C = null; // the context being drawn into
let LW = 0.06; // outline width in design units

// ---------- primitives ----------
const E = (x, y, rx, ry, r = 0) => () => C.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), r, 0, TAU);
const RR = (x, y, w, h, r) => () => {
  if (C.roundRect) C.roundRect(x, y, w, h, r);
  else C.rect(x, y, w, h);
};
const POLY = (pts) => () => {
  C.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) C.lineTo(pts[i], pts[i + 1]);
  C.closePath();
};

// Fill a shape, optionally shade/highlight inside it (clipped), then outline it.
function part(path, fill, shade, light, lw = LW) {
  C.beginPath();
  path();
  C.fillStyle = fill;
  C.fill();
  if (shade || light) {
    C.save();
    C.clip();
    const t = tone(fill);
    if (shade) {
      C.beginPath();
      shade();
      C.fillStyle = t.s;
      C.fill();
    }
    if (light) {
      C.beginPath();
      light();
      C.fillStyle = t.l;
      C.fill();
    }
    C.restore();
    C.beginPath();
    path();
  }
  if (lw) {
    C.lineWidth = lw;
    C.strokeStyle = OUTLINE;
    C.lineJoin = 'round';
    C.stroke();
  }
}

function flat(path, fill) {
  C.beginPath();
  path();
  C.fillStyle = fill;
  C.fill();
}

// A thick outlined stroke (limbs, poles, stalks).
function limb(x1, y1, x2, y2, w, color, cx, cy) {
  for (const [c, ww] of [[OUTLINE, w + LW * 2], [color, w]]) {
    C.beginPath();
    C.moveTo(x1, y1);
    if (cx !== undefined) C.quadraticCurveTo(cx, cy, x2, y2);
    else C.lineTo(x2, y2);
    C.strokeStyle = c;
    C.lineWidth = ww;
    C.lineCap = 'round';
    C.stroke();
  }
}

function glow(x, y, r, color, a = 0.55) {
  drawGlow(C, x, y, r, color, a);
}

function starPath(x, y, r, points = 5, inner = 0.45) {
  return () => {
    for (let i = 0; i < points * 2; i++) {
      const rad = i % 2 ? r * inner : r;
      const a = -Math.PI / 2 + (i * Math.PI) / points;
      C.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    C.closePath();
  };
}

function swing(u) {
  return u.atkAnim > 0 ? Math.sin(((0.22 - u.atkAnim) / 0.22) * Math.PI) : 0;
}

function step(u, amt) {
  return u.state === 'walk' ? Math.sin(u.walkPhase) * amt : 0;
}

// ---------- faces ----------
function eyes(p, x, y, s = 1) {
  if (p.enemy) {
    glow(x + 0.09 * s, y, 0.3 * s, p.eye, 0.35);
    part(E(x, y, 0.075 * s, 0.05 * s, -0.3), p.eye, null, null, LW * 0.6);
    part(E(x + 0.18 * s, y, 0.065 * s, 0.045 * s, 0.3), p.eye, null, null, LW * 0.6);
    C.beginPath();
    C.moveTo(x - 0.1 * s, y - 0.13 * s);
    C.lineTo(x + 0.07 * s, y - 0.07 * s);
    C.moveTo(x + 0.28 * s, y - 0.13 * s);
    C.lineTo(x + 0.12 * s, y - 0.07 * s);
    C.lineWidth = 0.055 * s;
    C.lineCap = 'round';
    C.strokeStyle = OUTLINE;
    C.stroke();
    return;
  }
  for (const [dx, k] of [[0, 1], [0.19, 0.86]]) {
    part(E(x + dx * s, y, 0.085 * s * k, 0.115 * s * k), p.eye, null, null, LW * 0.55);
    flat(E(x + dx * s + 0.03 * s, y + 0.02 * s, 0.05 * s * k, 0.07 * s * k), p.pupil);
    flat(E(x + dx * s + 0.05 * s, y - 0.02 * s, 0.02 * s, 0.024 * s), '#ffffff');
  }
  flat(E(x - 0.05 * s, y + 0.14 * s, 0.06 * s, 0.03 * s), 'rgba(255,110,110,0.4)');
}

function mouth(p, x, y, s = 1) {
  C.beginPath();
  if (p.enemy) {
    C.moveTo(x - 0.07 * s, y + 0.01 * s);
    C.lineTo(x + 0.08 * s, y - 0.01 * s);
  } else {
    C.arc(x, y - 0.04 * s, 0.07 * s, 0.35, Math.PI - 0.35);
  }
  C.lineWidth = 0.035 * s;
  C.lineCap = 'round';
  C.strokeStyle = OUTLINE;
  C.stroke();
}

// Glowing slit eyes for the big units.
function slits(p, x, y, s = 1) {
  glow(x + 0.1 * s, y, 0.28 * s, p.slit, 0.4);
  part(RR(x - 0.05 * s, y - 0.03 * s, 0.1 * s, 0.06 * s, 0.02 * s), p.slit, null, null, LW * 0.5);
  part(RR(x + 0.11 * s, y - 0.03 * s, 0.1 * s, 0.06 * s, 0.02 * s), p.slit, null, null, LW * 0.5);
}

function capShape(p, cx, cy, s) {
  const path = () => {
    C.moveTo(cx - 0.72 * s, cy);
    C.bezierCurveTo(cx - 0.74 * s, cy - 0.95 * s, cx + 0.74 * s, cy - 0.95 * s, cx + 0.72 * s, cy);
    C.quadraticCurveTo(cx, cy + 0.13 * s, cx - 0.72 * s, cy);
  };
  part(path, p.main, E(cx + 0.45 * s, cy - 0.05 * s, 0.55 * s, 0.35 * s), E(cx - 0.28 * s, cy - 0.48 * s, 0.24 * s, 0.11 * s, -0.4));
  const spot = mix(p.second, '#ffffff', 0.35);
  for (const [x, y, r] of [[-0.32, -0.32, 0.12], [0.12, -0.55, 0.1], [0.42, -0.2, 0.09], [-0.05, -0.18, 0.07]]) {
    part(E(cx + x * s, cy + y * s, r * s, r * 0.7 * s), spot, null, null, LW * 0.6);
  }
}

// ---------- head decorations (hx, hy = top-centre of the head, s = head size) ----------
function headDeco(kind, p, hx, hy, s, u, t) {
  switch (kind) {
    case 'horns':
      for (const sg of [-1, 1]) {
        part(() => {
          C.moveTo(hx + sg * 0.12 * s, hy + 0.06 * s);
          C.quadraticCurveTo(hx + sg * 0.42 * s, hy - 0.05 * s, hx + sg * 0.34 * s, hy - 0.36 * s);
          C.quadraticCurveTo(hx + sg * 0.26 * s, hy - 0.12 * s, hx + sg * 0.02 * s, hy + 0.1 * s);
          C.closePath();
        }, p.second, null, null);
      }
      break;
    case 'ears':
      for (const sg of [-1, 1]) {
        part(POLY([hx + sg * 0.26 * s, hy + 0.3 * s, hx + sg * 0.72 * s, hy + 0.02 * s, hx + sg * 0.3 * s, hy + 0.5 * s]), p.skin, null, null);
        flat(POLY([hx + sg * 0.32 * s, hy + 0.33 * s, hx + sg * 0.6 * s, hy + 0.12 * s, hx + sg * 0.33 * s, hy + 0.44 * s]), tone(p.skin).s);
      }
      break;
    case 'cog': {
      const cy = hy - 0.12 * s;
      const r = 0.26 * s;
      const rot = t * (TAU / 5);
      part(() => {
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * TAU + rot;
          const rad = i % 4 < 2 ? r : r * 0.78;
          C.lineTo(hx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
        }
        C.closePath();
      }, p.accent, E(hx + r * 0.5, cy + r * 0.4, r * 0.8, r * 0.7), null);
      part(E(hx, cy, r * 0.32, r * 0.32), p.dark, null, null, LW * 0.6);
      break;
    }
    case 'star': {
      glow(hx, hy - 0.16 * s, 0.4 * s, p.glow, 0.5);
      const wob = Math.sin(t * TAU) * 0.06;
      C.save();
      C.translate(hx, hy - 0.16 * s);
      C.rotate(wob);
      part(starPath(0, 0, 0.22 * s), p.glow, null, null);
      C.restore();
      break;
    }
    case 'lamp':
      part(() => {
        C.moveTo(hx - 0.42 * s, hy + 0.22 * s);
        C.bezierCurveTo(hx - 0.42 * s, hy - 0.3 * s, hx + 0.42 * s, hy - 0.3 * s, hx + 0.42 * s, hy + 0.22 * s);
        C.closePath();
      }, p.main, E(hx + 0.3 * s, hy + 0.1 * s, 0.25 * s, 0.3 * s), E(hx - 0.15 * s, hy - 0.05 * s, 0.1 * s, 0.05 * s));
      part(RR(hx - 0.5 * s, hy + 0.16 * s, 1.0 * s, 0.09 * s, 0.04 * s), tone(p.main).s, null, null, LW * 0.7);
      glow(hx + 0.2 * s, hy - 0.02 * s, 0.35 * s, p.glow, 0.6);
      part(E(hx + 0.2 * s, hy - 0.02 * s, 0.09 * s, 0.09 * s), p.glow, null, null, LW * 0.6);
      break;
    case 'spikes':
      for (let i = 0; i < 3; i++) {
        const sx = hx - 0.22 * s + i * 0.22 * s;
        part(POLY([sx - 0.1 * s, hy + 0.12 * s, sx + 0.01 * s, hy - 0.26 * s, sx + 0.1 * s, hy + 0.12 * s]), p.second, null, null);
      }
      break;
    case 'antenna':
      for (const dx of [-0.08, 0.1]) {
        limb(hx + dx * s, hy + 0.1 * s, hx + dx * s + 0.3 * s, hy - 0.35 * s, 0.035 * s, p.dark, hx + dx * s + 0.05 * s, hy - 0.3 * s);
        glow(hx + dx * s + 0.3 * s, hy - 0.35 * s, 0.16 * s, p.glow, 0.7);
        part(E(hx + dx * s + 0.3 * s, hy - 0.35 * s, 0.06 * s, 0.06 * s), p.glow, null, null, LW * 0.5);
      }
      break;
    default:
      break;
  }
}

// ---------- weapons (drawn at a hand pivot) ----------
function weapon(kind, p, look, x, y, u, t, size = 1) {
  const s = swing(u);
  C.save();
  C.translate(x, y);
  C.scale(size, size);
  switch (kind) {
    case 'club':
      C.rotate(-0.6 - s * 1.4);
      part(RR(-0.045, -0.5, 0.09, 0.54, 0.04), '#7a4b2a');
      part(E(0, -0.56, 0.13, 0.13), '#94603a', E(0.09, -0.5, 0.11, 0.13), E(-0.04, -0.62, 0.04, 0.03));
      break;
    case 'blade': {
      C.rotate(-0.5 - s * 1.5);
      const bright = look.head === 'star' ? p.glow : '#e8eef5';
      if (look.head === 'star') glow(0, -0.4, 0.35, p.glow, 0.35);
      part(POLY([-0.05, -0.15, 0, -0.68, 0.05, -0.15]), bright, POLY([0, -0.7, 0.06, -0.15, 0, -0.15]), null);
      part(RR(-0.13, -0.17, 0.26, 0.06, 0.03), '#d6a83a');
      part(RR(-0.035, -0.12, 0.07, 0.17, 0.03), p.dark);
      break;
    }
    case 'claw': {
      C.rotate(-0.35 + s * 0.5);
      const open = 0.3 + s * 0.45;
      part(E(-0.05, 0.02, 0.1, 0.09), p.accent);
      part(E(0.16, -0.06, 0.2, 0.11, -open), p.accent, E(0.2, 0.02, 0.2, 0.08, -open), E(0.1, -0.12, 0.07, 0.03, -open));
      part(E(0.14, 0.08, 0.17, 0.08, open * 0.6), p.accent, E(0.18, 0.12, 0.16, 0.05, open * 0.6), null);
      break;
    }
    case 'pick':
      C.rotate(-0.7 - s * 1.6);
      part(RR(-0.04, -0.55, 0.08, 0.6, 0.03), '#7a4b2a');
      for (const [c, w] of [[OUTLINE, 0.13 + LW * 2], ['#c9d1da', 0.13]]) {
        C.beginPath();
        C.moveTo(-0.32, -0.42);
        C.quadraticCurveTo(0, -0.7, 0.32, -0.42);
        C.strokeStyle = c;
        C.lineWidth = w;
        C.lineCap = 'round';
        C.stroke();
      }
      break;
    case 'sling': {
      const spin = t * TAU * (s > 0 ? 3 : 1);
      const sx = Math.cos(spin) * 0.26;
      const sy = -0.3 + Math.sin(spin) * 0.12;
      limb(0, 0, sx, sy, 0.025, '#6b4a2b');
      glow(sx, sy, 0.2, '#ffb347', 0.6);
      part(E(sx, sy, 0.08, 0.08), p.second, null, null, LW * 0.7);
      break;
    }
    case 'bow': {
      const pull = s * 0.14;
      for (const [c, w] of [[OUTLINE, 0.07 + LW * 2], ['#8a5a32', 0.07]]) {
        C.beginPath();
        C.arc(-0.12, 0, 0.42, -1.15, 1.15);
        C.strokeStyle = c;
        C.lineWidth = w;
        C.lineCap = 'round';
        C.stroke();
      }
      const tx = -0.12 + Math.cos(-1.15) * 0.42;
      const ty = Math.sin(-1.15) * 0.42;
      C.beginPath();
      C.moveTo(tx, ty);
      C.lineTo(-0.02 - pull, 0);
      C.lineTo(tx, -ty);
      C.strokeStyle = '#f4f0e0';
      C.lineWidth = 0.025;
      C.stroke();
      if (u.atkAnim <= 0 || s < 0.8) {
        limb(-0.04 - pull, 0, 0.42 - pull, 0, 0.03, '#d9c08a');
        part(POLY([0.42 - pull, -0.06, 0.54 - pull, 0, 0.42 - pull, 0.06]), p.accent, null, null, LW * 0.6);
      }
      break;
    }
    case 'gun': {
      const kick = s * 0.06;
      C.translate(-kick, 0);
      part(RR(-0.22, -0.04, 0.26, 0.16, 0.05), '#7a4b2a');
      part(RR(-0.02, -0.08, 0.5, 0.12, 0.04), p.main, RR(-0.02, -0.0, 0.5, 0.05, 0.02), RR(0.02, -0.07, 0.4, 0.025, 0.01));
      part(POLY([0.46, -0.1, 0.58, -0.15, 0.58, 0.09, 0.46, 0.04]), p.main);
      if (s > 0.3) {
        glow(0.66, -0.03, 0.3 * s, '#ffe680', 0.9);
        part(starPath(0.66, -0.03, 0.12 * s, 6, 0.5), '#fff3a0', null, null, LW * 0.6);
      }
      break;
    }
    case 'orb': {
      const bob = Math.sin(t * TAU) * 0.05;
      const ox = 0.12 + s * 0.15;
      glow(ox, -0.28 + bob, 0.38, p.glow, 0.6);
      part(E(ox, -0.28 + bob, 0.13, 0.13), p.glow, null, E(ox - 0.04, -0.32 + bob, 0.05, 0.04), LW * 0.7);
      break;
    }
    case 'lantern': {
      const sway = Math.sin(t * TAU) * 0.15;
      C.rotate(sway);
      limb(0, 0, 0, 0.14, 0.02, p.dark);
      glow(0, 0.3, 0.38, p.glow, 0.6);
      part(RR(-0.11, 0.12, 0.22, 0.3, 0.06), p.dark);
      part(E(0, 0.27, 0.07, 0.09), p.glow, null, null, LW * 0.5);
      break;
    }
    case 'drill': {
      C.translate(s * 0.12, 0);
      part(RR(-0.18, -0.16, 0.22, 0.32, 0.06), p.dark);
      part(POLY([0.02, -0.2, 0.62, 0, 0.02, 0.2]), '#c9d1da', POLY([0.02, 0.0, 0.62, 0, 0.02, 0.2]), null);
      const k = (t * 4) % 1;
      C.strokeStyle = 'rgba(43,27,23,0.6)';
      C.lineWidth = 0.025;
      for (let i = 0; i < 3; i++) {
        const xx = 0.04 + ((i + k) / 3) * 0.5;
        const hh = 0.2 * (1 - xx / 0.62);
        C.beginPath();
        C.moveTo(xx, -hh);
        C.lineTo(xx + 0.06, hh);
        C.stroke();
      }
      break;
    }
    case 'spear':
      C.rotate(-0.08 - s * 0.15);
      C.translate(s * 0.3, 0);
      limb(-0.6, 0, 0.75, 0, 0.05, '#8a5a32');
      part(POLY([0.72, -0.09, 0.98, 0, 0.72, 0.09]), '#e8eef5', POLY([0.72, 0, 0.98, 0, 0.72, 0.09]), null);
      part(POLY([0.66, -0.07, 0.74, -0.02, 0.66, 0.04]), p.accent, null, null, LW * 0.6);
      break;
    default:
      break;
  }
  C.restore();
}

function bodyColor(look, p) {
  if (look.wood) return '#94603a';
  if (look.rock) return tone(p.main).s;
  if (look.cracks) return mix(p.dark, p.accent, 0.4);
  if (look.head === 'lamp' && look.body === 'round') return p.skin;
  if (look.skinBody || look.greenSkin) return p.skin;
  return p.main;
}

function feetPair(p, u, spread, w, h = 0.09) {
  const st = step(u, 0.09);
  part(E(-spread + st, -h * 0.7, w, h), p.dark);
  part(E(spread - st, -h * 0.7, w, h), p.dark);
}

// ---------- bodies ----------
function drawRound(p, look, u, t) {
  feetPair(p, u, 0.17, 0.15);
  if (look.head === 'cap') {
    // Sporeling: cream stem, red spotted cap
    part(RR(-0.32, -0.92, 0.64, 0.88, 0.28), p.second, E(0.36, -0.4, 0.3, 0.6), E(-0.16, -0.68, 0.07, 0.15));
    eyes(p, -0.02, -0.6);
    mouth(p, 0.08, -0.4);
    capShape(p, 0, -0.82, 1);
    weapon(look.weapon, p, look, 0.36, -0.42, u, t);
    return;
  }
  const col = bodyColor(look, p);
  if (look.head === 'star') {
    // comet tail streaming behind
    const wv = Math.sin(t * TAU) * 0.04;
    flat(() => {
      C.moveTo(-0.2, -0.85);
      C.quadraticCurveTo(-0.7, -0.95 + wv, -1.0, -0.7 + wv);
      C.quadraticCurveTo(-0.6, -0.6, -0.3, -0.45);
      C.closePath();
    }, alpha(p.glow, 0.55));
  }
  if (look.greenSkin) {
    // gale scarf trailing in the wind
    const wv = Math.sin(t * TAU * 2) * 0.05;
    part(() => {
      C.moveTo(-0.3, -0.5);
      C.quadraticCurveTo(-0.6, -0.55 + wv, -0.78, -0.42 - wv);
      C.lineTo(-0.66, -0.34);
      C.quadraticCurveTo(-0.5, -0.4, -0.28, -0.38);
      C.closePath();
    }, p.main);
  }
  part(E(0, -0.5, 0.46, 0.48), col, E(0.32, -0.32, 0.36, 0.5), E(-0.2, -0.76, 0.09, 0.13, -0.4));
  if (look.metal) {
    part(RR(-0.46, -0.44, 0.92, 0.12, 0.05), tone(col).s, null, null, LW * 0.7);
    for (const [x, y] of [[-0.3, -0.3], [0.3, -0.3], [-0.36, -0.62]]) flat(E(x, y, 0.035, 0.035), p.dark);
  } else if (look.greenSkin) {
    part(RR(-0.36, -0.52, 0.72, 0.12, 0.05), p.main, null, null, LW * 0.7);
  } else {
    flat(E(0.1, -0.32, 0.22, 0.16), alpha(tone(col).l, 0.6));
  }
  const deco = look.head;
  if (deco === 'stalks') {
    // crab: eyes on stalks
    for (const dx of [-0.12, 0.16]) {
      limb(dx, -0.88, dx * 1.3 + 0.03, -1.18, 0.05, col);
      part(E(dx * 1.3 + 0.03, -1.22, 0.1, 0.11), '#ffffff', null, null, LW * 0.6);
      flat(E(dx * 1.3 + 0.06, -1.21, 0.05, 0.06), p.enemy ? p.eye : p.pupil);
    }
    mouth(p, 0.1, -0.55);
  } else {
    if (deco === 'ears' || deco === 'horns' || deco === 'cog' || deco === 'star') headDeco(deco, p, 0.02, -0.98, 1, u, t);
    if (deco === 'lamp') headDeco('lamp', p, 0.02, -0.98, 1, u, t);
    eyes(p, -0.02, -0.62);
    mouth(p, 0.08, -0.42);
  }
  weapon(look.weapon, p, look, 0.4, -0.42, u, t);
}

function drawTall(p, look, u, t) {
  const st = step(u, 0.06);
  if (look.weapon === 'staff') {
    const lean = swing(u) * 0.15;
    C.save();
    C.translate(0.44, 0);
    C.rotate(lean);
    part(RR(-0.035, -1.38, 0.07, 1.36, 0.03), '#6b4a2b');
    const orb = look.head === 'bowl' ? 'rgba(200,245,255,0.7)' : p.glow;
    glow(0, -1.45, 0.3, p.enemy ? p.glow : look.head === 'bowl' ? '#bff4ff' : p.glow, 0.6);
    part(E(0, -1.45, 0.1, 0.1), orb, null, E(-0.03, -1.48, 0.03, 0.03), LW * 0.7);
    C.restore();
  }
  part(RR(-0.2 + st, -0.2, 0.15, 0.2, 0.05), p.dark);
  part(RR(0.05 - st, -0.2, 0.15, 0.2, 0.05), p.dark);
  const robe = look.head === 'cap' ? p.second : p.main;
  const robePath = () => {
    C.moveTo(-0.38, -0.08);
    C.quadraticCurveTo(-0.28, -0.6, -0.17, -0.82);
    C.lineTo(0.17, -0.82);
    C.quadraticCurveTo(0.28, -0.6, 0.38, -0.08);
    C.quadraticCurveTo(0, -0.02, -0.38, -0.08);
    C.closePath();
  };
  part(robePath, robe, E(0.36, -0.3, 0.25, 0.6), E(-0.18, -0.6, 0.05, 0.16));
  part(RR(-0.27, -0.52, 0.54, 0.08, 0.04), look.head === 'cap' ? p.main : p.accent, null, null, LW * 0.7);
  const skin = look.head === 'cap' ? p.second : p.skin;
  if (look.head === 'hood') {
    part(() => {
      C.moveTo(-0.32, -0.78);
      C.quadraticCurveTo(-0.36, -1.32, 0.0, -1.36);
      C.quadraticCurveTo(0.36, -1.32, 0.32, -0.78);
      C.closePath();
    }, robe, E(0.3, -1.0, 0.2, 0.4), null);
    part(E(0.02, -1.0, 0.2, 0.19), tone(skin).s, null, null, LW * 0.6);
    eyes(p, -0.04, -1.0, 0.7);
  } else {
    part(E(0, -1.0, 0.25, 0.24), skin, E(0.22, -0.92, 0.16, 0.25), null);
    eyes(p, -0.02, -0.98, 0.75);
    if (look.head === 'cap') capShape(p, 0, -1.12, 0.62);
    else if (look.head === 'horns') headDeco('horns', p, 0, -1.18, 0.7, u, t);
    else if (look.head === 'bowl') {
      flat(E(0, -1.02, 0.36, 0.36), 'rgba(200,240,255,0.25)');
      C.beginPath();
      C.arc(0, -1.02, 0.36, 0, TAU);
      C.lineWidth = LW * 0.8;
      C.strokeStyle = OUTLINE;
      C.stroke();
      C.beginPath();
      C.arc(0, -1.02, 0.29, -2.5, -1.7);
      C.strokeStyle = 'rgba(255,255,255,0.9)';
      C.lineWidth = 0.04;
      C.stroke();
    } else if (look.head === 'goggles') {
      part(RR(-0.27, -1.16, 0.54, 0.07, 0.03), p.dark, null, null, LW * 0.6);
      for (const gx of [-0.06, 0.14]) part(E(gx, -1.13, 0.08, 0.08), p.accent, null, E(gx - 0.02, -1.15, 0.025, 0.025), LW * 0.6);
    } else if (look.head === 'halo') {
      glow(0, -1.34, 0.3, p.glow, 0.4);
      C.beginPath();
      C.ellipse(0, -1.34, 0.22, 0.07, 0, 0, TAU);
      C.lineWidth = 0.05 + LW * 2;
      C.strokeStyle = OUTLINE;
      C.stroke();
      C.lineWidth = 0.05;
      C.strokeStyle = p.glow;
      C.stroke();
    }
  }
  // sleeve and hand
  const hx = 0.3;
  const hy = -0.56;
  part(E(hx - 0.06, hy, 0.09, 0.08), robe);
  if (look.weapon !== 'staff') weapon(look.weapon, p, look, hx + 0.04, hy, u, t);
  part(E(hx + 0.02, hy, 0.06, 0.06), skin, null, null, LW * 0.6);
}

function drawBlock(p, look, u, t) {
  const st = step(u, 0.06);
  const sw = swing(u);
  const col = bodyColor(look, p);
  const dark = tone(col).s;
  if (look.head === 'shell') {
    part(E(-0.42, -1.22, 0.6, 0.64), p.second, E(-0.1, -1.0, 0.5, 0.6), E(-0.6, -1.5, 0.15, 0.08, -0.4));
    C.beginPath();
    for (let a = 0; a < 11; a += 0.25) C.lineTo(-0.42 + Math.cos(a) * a * 0.045, -1.22 + Math.sin(a) * a * 0.045);
    C.strokeStyle = tone(p.second).s;
    C.lineWidth = 0.04;
    C.stroke();
  }
  part(RR(-0.4 + st, -0.42, 0.28, 0.42, 0.06), dark);
  part(RR(0.12 - st, -0.42, 0.28, 0.42, 0.06), dark);
  part(E(-0.66, -0.98, 0.22, 0.24), dark);
  part(RR(-0.56, -1.38, 1.12, 1.02, 0.22), col, E(0.55, -0.8, 0.45, 0.7), E(-0.3, -1.2, 0.18, 0.1, -0.3));
  if (look.wood) {
    C.strokeStyle = tone(col).s;
    C.lineWidth = 0.05;
    C.lineCap = 'round';
    for (const x of [-0.3, -0.05, 0.22]) {
      C.beginPath();
      C.moveTo(x, -1.15);
      C.quadraticCurveTo(x + 0.06, -0.85, x - 0.02, -0.5);
      C.stroke();
    }
    part(() => {
      C.moveTo(-0.58, -1.2);
      for (let i = 0; i <= 8; i++) C.quadraticCurveTo(-0.58 + i * 0.145 - 0.07, -1.05 - (i % 2) * 0.1, -0.58 + i * 0.145, -1.2);
      C.lineTo(0.58, -1.32);
      C.quadraticCurveTo(0, -1.48, -0.58, -1.32);
      C.closePath();
    }, p.accent, null, null, LW * 0.8);
  }
  if (look.cracks) {
    const pulse = 0.75 + Math.sin(t * TAU) * 0.25;
    glow(0, -0.9, 0.7, p.main, 0.3 * pulse);
    C.beginPath();
    C.moveTo(-0.35, -1.25);
    C.lineTo(-0.12, -1.0);
    C.lineTo(-0.3, -0.7);
    C.moveTo(0.25, -1.3);
    C.lineTo(0.08, -0.95);
    C.lineTo(0.32, -0.62);
    C.moveTo(-0.12, -1.0);
    C.lineTo(0.08, -0.95);
    C.lineCap = 'round';
    C.lineJoin = 'round';
    C.strokeStyle = p.main;
    C.lineWidth = 0.08;
    C.stroke();
    C.strokeStyle = mix(p.second, '#ffffff', 0.4);
    C.lineWidth = 0.03;
    C.stroke();
  }
  if (look.metal) {
    part(RR(-0.42, -1.25, 0.84, 0.32, 0.08), tone(col).l, null, null, LW * 0.7);
    for (const [x, y] of [[-0.44, -1.3], [0.44, -1.3], [-0.44, -0.5], [0.44, -0.5]]) part(E(x, y, 0.045, 0.045), p.dark, null, null, LW * 0.5);
    if (look.head === 'chimney') {
      part(E(0.05, -0.75, 0.17, 0.17), p.second, null, null, LW * 0.7);
      C.beginPath();
      C.moveTo(0.05, -0.75);
      C.lineTo(0.05 + Math.cos(t * TAU) * 0.12, -0.75 + Math.sin(t * TAU) * 0.12);
      C.strokeStyle = OUTLINE;
      C.lineWidth = 0.035;
      C.stroke();
    } else {
      glow(0.05, -0.75, 0.3, p.glow, 0.5);
      part(E(0.05, -0.75, 0.11, 0.11), p.accent, null, null, LW * 0.7);
    }
  }
  if (look.rock) {
    for (const [x, y, r] of [[-0.3, -1.1, 0.14], [0.25, -0.75, 0.12], [-0.15, -0.6, 0.09], [0.3, -1.15, 0.08]]) part(E(x, y, r, r * 0.8), tone(col).s, null, null, LW * 0.6);
  }
  // head
  if (look.head === 'chimney') {
    const k0 = t;
    for (let i = 0; i < 3; i++) {
      const k = (k0 + i / 3) % 1;
      flat(E(-0.28 - k * 0.3, -2.1 - k * 0.6, 0.08 + k * 0.16, 0.07 + k * 0.14), `rgba(240,240,240,${0.7 * (1 - k)})`);
    }
    part(RR(-0.38, -2.08, 0.16, 0.42, 0.03), p.dark);
  }
  part(RR(-0.22, -1.78, 0.46, 0.42, 0.1), col, E(0.25, -1.55, 0.16, 0.25), null);
  if (look.head === 'lamp') headDeco('lamp', p, 0.0, -1.8, 0.62, u, t);
  slits(p, -0.06, -1.6);
  switch (look.head) {
    case 'leaf':
      part(E(0.12, -1.98, 0.08, 0.2, 0.5), p.accent, null, null, LW * 0.8);
      part(E(-0.06, -1.94, 0.06, 0.14, -0.6), tone(p.accent).l, null, null, LW * 0.8);
      break;
    case 'horns':
      headDeco('horns', p, 0.01, -1.78, 1.1, u, t);
      break;
    case 'spikes':
      headDeco('spikes', p, 0.0, -1.8, 0.9, u, t);
      for (let i = 0; i < 3; i++) part(POLY([-0.5 + i * 0.25, -1.36, -0.42 + i * 0.25, -1.62, -0.32 + i * 0.25, -1.36]), p.second, null, null, LW * 0.7);
      break;
    default:
      break;
  }
  // front arm
  if (look.weapon === 'fists') {
    part(E(0.7 + sw * 0.25, -0.72 - sw * 0.15, 0.27, 0.27), dark, null, E(0.62 + sw * 0.25, -0.82 - sw * 0.15, 0.09, 0.06));
  } else {
    part(E(0.62, -0.78, 0.2, 0.2), dark);
    weapon(look.weapon, p, look, 0.78, -0.78, u, t, 1.1);
  }
}

function drawBird(p, look, u, t) {
  const st = step(u, 0.12);
  const flap = Math.sin(t * TAU * 2) * 0.35;
  for (const [x, d] of [[-0.18, st], [0.2, -st]]) {
    limb(x, -0.7, x + d, -0.06, 0.06, '#e0a030');
    part(E(x + d + 0.05, -0.04, 0.12, 0.05), '#e0a030', null, null, LW * 0.7);
  }
  part(POLY([-0.62, -1.05, -1.12, -1.32, -1.02, -0.98, -1.14, -0.82, -0.62, -0.88]), tone(p.main).s);
  part(E(-0.05, -1.0, 0.72, 0.44), p.main, E(0.2, -0.75, 0.6, 0.3), E(-0.3, -1.25, 0.18, 0.07, -0.2));
  flat(E(0.2, -0.86, 0.38, 0.2), alpha(p.second, 0.85));
  // rider
  const rx = -0.12;
  const ry = -1.42;
  part(E(rx, ry, 0.2, 0.22), p.accent, E(rx + 0.12, ry + 0.06, 0.14, 0.2), null);
  part(E(rx + 0.04, ry - 0.3, 0.17, 0.16), p.skin, E(rx + 0.15, ry - 0.24, 0.1, 0.15), null);
  headDeco('ears', p, rx + 0.04, ry - 0.46, 0.55, u, t);
  eyes(p, rx + 0.01, ry - 0.32, 0.5);
  weapon(look.weapon, p, look, rx + 0.18, ry - 0.06, u, t, 0.9);
  // wing (over the rider's legs)
  part(E(-0.22, -1.0, 0.46, 0.2, -0.25 + flap), tone(p.main).s, null, E(-0.3, -1.08, 0.2, 0.06, -0.25 + flap));
  // head and beak
  part(E(0.62, -1.38, 0.27, 0.25), p.main, E(0.78, -1.28, 0.16, 0.22), null);
  part(POLY([0.82, -1.44, 1.12, -1.36, 0.82, -1.28]), '#f0b030', POLY([0.82, -1.36, 1.12, -1.36, 0.82, -1.28]), null);
  eyes(p, 0.6, -1.44, 0.55);
}

function drawSerpent(p, look, u, t) {
  const bob = Math.sin(t * TAU) * 0.06;
  flat(E(0, 0, 0.9, 0.12), 'rgba(0,0,0,0.18)');
  for (let k = 0; k < 7; k++) {
    const x = -1.2 + k * 0.3;
    const y = -0.95 + Math.sin(t * TAU + k * 0.9) * 0.18 + bob;
    const r = 0.17 + k * 0.035;
    part(E(x, y, r, r), k % 2 ? p.main : tone(p.main).s, null, E(x - r * 0.3, y - r * 0.4, r * 0.35, r * 0.2), LW * 0.85);
  }
  const hx = 0.95;
  const hy = -1.05 + Math.sin(t * TAU + 6.3) * 0.12 + bob;
  const s = swing(u);
  part(() => {
    C.moveTo(hx + 0.18, hy + 0.05);
    C.lineTo(hx + 0.62, hy + 0.08 + s * 0.22);
    C.lineTo(hx + 0.16, hy + 0.26);
    C.closePath();
  }, p.dark, null, null);
  part(E(hx, hy - 0.04, 0.48, 0.32), p.main, E(hx + 0.2, hy + 0.12, 0.4, 0.2), E(hx - 0.15, hy - 0.22, 0.14, 0.05));
  headDeco('star', p, hx - 0.18, hy - 0.26, 1.1, u, t);
  eyes(p, hx + 0.08, hy - 0.08, 0.6);
  for (let i = 0; i < 3; i++) {
    const k = (t + i / 3) % 1;
    flat(starPath(-1.3 - k * 0.4, -1.0 + Math.sin(i * 2 + t * TAU) * 0.3, 0.06 * (1 - k), 4, 0.4), alpha(p.glow, 1 - k));
  }
}

function drawBeetle(p, look, u, t) {
  const st = step(u, 0.12);
  for (let i = 0; i < 3; i++) {
    const x = -0.35 + i * 0.35;
    const d = i % 2 ? st : -st;
    limb(x, -0.25, x + d - 0.12, -0.02, 0.04, p.dark);
  }
  part(() => {
    C.ellipse(0, -0.3, 0.62, 0.48, 0, Math.PI, TAU);
    C.closePath();
  }, p.main, E(0.25, -0.35, 0.45, 0.3), E(-0.25, -0.6, 0.14, 0.06, -0.3));
  C.beginPath();
  C.moveTo(-0.02, -0.78);
  C.lineTo(-0.02, -0.32);
  C.strokeStyle = OUTLINE;
  C.lineWidth = LW * 0.8;
  C.stroke();
  for (const [x, y, r] of [[-0.28, -0.52, 0.07], [0.22, -0.48, 0.06], [-0.1, -0.62, 0.05]]) {
    glow(x, y, r * 3, p.glow, 0.5);
    part(E(x, y, r, r), p.accent, null, null, LW * 0.5);
  }
  part(E(0.62, -0.3, 0.22, 0.2), p.dark, E(0.7, -0.22, 0.14, 0.14), null);
  headDeco('antenna', p, 0.62, -0.46, 1, u, t);
  eyes(p, 0.6, -0.33, 0.5);
}

function drawBat(p, look, u, t) {
  const fy = -1.5 + Math.sin(t * TAU) * 0.12;
  flat(E(0, 0, 0.45, 0.1), 'rgba(0,0,0,0.16)');
  const flap = Math.sin(t * TAU * 3);
  for (const sg of [-1, 1]) {
    part(() => {
      C.moveTo(0, fy);
      C.lineTo(sg * 0.3, fy - 0.55 * flap);
      C.lineTo(sg * 0.95, fy - 0.32 * flap);
      C.quadraticCurveTo(sg * 0.7, fy + 0.05, sg * 0.75, fy + 0.18);
      C.quadraticCurveTo(sg * 0.4, fy + 0.05, 0, fy + 0.15);
      C.closePath();
    }, tone(p.main).s, null, null);
  }
  part(POLY([-0.26, fy - 0.26, -0.18, fy - 0.62, -0.04, fy - 0.32]), p.main);
  part(POLY([0.06, fy - 0.32, 0.2, fy - 0.62, 0.28, fy - 0.26]), p.main);
  part(E(0, fy, 0.36, 0.34), p.main, E(0.18, fy + 0.12, 0.25, 0.25), E(-0.12, fy - 0.15, 0.08, 0.05));
  eyes(p, -0.06, fy - 0.04, 0.75);
  part(POLY([0.02, fy + 0.14, 0.06, fy + 0.24, 0.1, fy + 0.14]), '#ffffff', null, null, LW * 0.5);
}

const BODIES = { round: drawRound, tall: drawTall, block: drawBlock, bird: drawBird, serpent: drawSerpent, beetle: drawBeetle, bat: drawBat };

// Design-space bounds of each body (x0, y0, x1, y1), generous enough for weapons, glows and smoke.
const BOUNDS = {
  round: [-1.2, -1.85, 1.25, 0.2],
  tall: [-0.75, -1.9, 1.15, 0.2],
  block: [-1.2, -3.0, 1.7, 0.2],
  bird: [-1.3, -2.2, 1.4, 0.2],
  serpent: [-1.95, -2.1, 1.8, 0.2],
  beetle: [-0.85, -1.05, 1.1, 0.15],
  bat: [-1.1, -2.4, 1.1, 0.15],
};

// Cache of pre-drawn poses: 8 walk frames, 5 attack frames, 8 idle frames per unit look, size and tint.
const sprites = new Map();
const MAX_SPRITES = 1000;

export function clearSpriteCache() {
  sprites.clear();
}

function poseFor(u, t) {
  if (u.atkAnim > 0) {
    const f = Math.min(4, Math.floor((1 - u.atkAnim / 0.22) * 5));
    return { key: `a${f}`, tq: f / 5, state: u.state, walkPhase: 0, atkAnim: 0.22 * (1 - (f + 0.5) / 5) };
  }
  if (u.state === 'walk') {
    const f = ((Math.floor((u.walkPhase / TAU) * 8) % 8) + 8) % 8;
    return { key: `w${f}`, tq: f / 8, state: 'walk', walkPhase: ((f + 0.5) / 8) * TAU, atkAnim: 0 };
  }
  const f = ((Math.floor(t * 8) % 8) + 8) % 8;
  return { key: `i${f}`, tq: f / 8, state: 'idle', walkPhase: 0, atkAnim: 0 };
}

function spriteFor(u, body, p, px, dev, t) {
  const pose = poseFor(u, t);
  const ppu = px * dev;
  const key = `${u.def.key}|${u.def.shadow ? 1 : 0}|${u.flash > 0 ? 1 : 0}|${ppu.toFixed(1)}|${pose.key}`;
  let sp = sprites.get(key);
  if (sp) {
    // keep recently used images at the end, so the oldest are evicted first
    sprites.delete(key);
    sprites.set(key, sp);
    return sp;
  }
  if (sprites.size >= MAX_SPRITES) {
    let n = Math.ceil(MAX_SPRITES * 0.15);
    for (const k of sprites.keys()) {
      sprites.delete(k);
      if (--n <= 0) break;
    }
  }
  const [x0, y0, x1, y1] = BOUNDS[body];
  const pad = 2 / ppu;
  const w = Math.ceil((x1 - x0 + pad * 2) * ppu);
  const h = Math.ceil((y1 - y0 + pad * 2) * ppu);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  g.setTransform(ppu, 0, 0, ppu, (pad - x0) * ppu, (pad - y0) * ppu);
  C = g;
  LW = Math.max(0.035, Math.min(0.1, 2.1 / Math.max(1, px)));
  const proxy = { def: u.def, side: u.side, tier: u.tier, radius: u.radius, state: pose.state, walkPhase: pose.walkPhase, atkAnim: pose.atkAnim, id: 0 };
  BODIES[body](p, u.def.look, proxy, pose.tq);
  sp = { canvas, x: x0 - pad, y: y0 - pad, w: w / ppu, h: h / ppu };
  sprites.set(key, sp);
  return sp;
}

// Draw a unit at screen position (x, y) = its feet. `s` = world-to-screen scale.
// Battles draw from the sprite cache; pass direct = true to draw the vectors (menus, one-off images).
export function drawUnit(ctx, u, x, y, s, t, direct = false) {
  const def = u.def;
  const look = def.look;
  const body = BODIES[look.body] ? look.body : 'round';
  const p = paletteFor(def, u.flash > 0);
  const R = u.radius * DRAW_SCALE;
  const face = u.side === 0 ? 1 : -1;
  let dyn = 1;
  if (u.age < 0.18) dyn *= 0.4 + (u.age / 0.18) * 0.6;
  if (u.pop > 0) dyn *= 1 + Math.sin(((0.45 - u.pop) / 0.45) * Math.PI) * 0.28;
  const bs = BODY_SCALE[body];
  const px = R * s * bs; // screen pixels per design unit
  const dev = deviceScale(ctx);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face * px * dyn, px * dyn);
  if (body !== 'serpent' && body !== 'bat') {
    if (u.tier > 1) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.75, 0.2, 0, 0, TAU);
      ctx.lineWidth = 0.08;
      ctx.strokeStyle = u.side === 0 ? 'rgba(255,210,63,0.8)' : 'rgba(255,106,138,0.8)';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, body === 'block' || body === 'bird' ? 0.72 : 0.58, 0.13, 0, 0, TAU);
    ctx.fillStyle = 'rgba(30,20,10,0.25)';
    ctx.fill();
  }
  const walking = u.state === 'walk';
  const bob = walking ? Math.abs(Math.sin(u.walkPhase)) * 0.06 : Math.sin(t * 2.2 + u.id) * 0.012;
  const lunge = u.atkAnim > 0 && def.role !== 'ranged' ? Math.sin(((0.22 - u.atkAnim) / 0.22) * Math.PI) * 0.18 : 0;
  ctx.translate(lunge, -bob);
  if (direct) {
    C = ctx;
    LW = Math.max(0.035, Math.min(0.1, 2.1 / Math.max(1, px * dyn)));
    BODIES[body](p, look, u, t);
  } else {
    const sp = spriteFor(u, body, p, px, dev, t);
    ctx.drawImage(sp.canvas, sp.x, sp.y, sp.w, sp.h);
  }
  ctx.restore();
}

// Height of the drawn unit above its feet, in screen pixels (for bars and stars).
export function unitTop(u, s) {
  const body = BODIES[u.def.look.body] ? u.def.look.body : 'round';
  return u.radius * DRAW_SCALE * BODY_SCALE[body] * TOP[body] * s;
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
  const body = BODIES[def.look.body] ? def.look.body : 'round';
  const wide = def.radius * DRAW_SCALE * BODY_SCALE[body] * (body === 'serpent' || body === 'bird' ? 2.4 : body === 'block' ? 1.9 : 1.6);
  const s = Math.min((h * 0.8) / top, (w * 0.86) / wide);
  drawUnit(ctx, fake, w / 2 - (body === 'serpent' ? 0.15 * wide * s : 0), h * 0.92, s, opts.t ?? 0.4, true);
}

// Outlined star, used for tier badges and effects (screen space).
export function drawStar(ctx, x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.28);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
}

export { alpha };
