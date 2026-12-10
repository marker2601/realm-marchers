export function hexToRgb(h) {
  if (h.startsWith('rgb')) {
    const m = h.match(/\d+(\.\d+)?/g).map(Number);
    return [m[0], m[1], m[2]];
  }
  let s = h.slice(1);
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  const n = parseInt(s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mix(a, b, t) {
  const A = hexToRgb(a);
  const C = hexToRgb(b);
  const r = A.map((v, i) => Math.round(v + (C[i] - v) * t));
  return `rgb(${r[0]},${r[1]},${r[2]})`;
}

export const lighten = (c, t) => mix(c, '#ffffff', t);
export const darken = (c, t) => mix(c, '#000000', t);

export function alpha(c, a) {
  const [r, g, b] = hexToRgb(c);
  return `rgba(${r},${g},${b},${a})`;
}

// Cel-shading tones for a fill colour: s = shadow side, l = highlight. Cached, so drawing stays cheap.
const toneCache = new Map();
export function tone(c) {
  let t = toneCache.get(c);
  if (!t) {
    t = { s: mix(c, '#2a1838', 0.3), l: mix(c, '#ffffff', 0.4) };
    toneCache.set(c, t);
  }
  return t;
}

const cache = new Map();

// Palette variants: enemies are shadow-tinted, hit flashes are whitened.
export function paletteFor(def, flash = false) {
  const key = `${def.key}|${def.shadow ? 1 : 0}|${flash ? 1 : 0}`;
  let p = cache.get(key);
  if (p) return p;
  const base = def.palette;
  p = { ...base, enemy: false, eye: '#ffffff', pupil: '#1d1720', slit: '#ffd84d' };
  if (def.shadow) {
    for (const k of ['main', 'second', 'accent', 'skin']) p[k] = mix(base[k], '#3a1d4e', 0.5);
    p.dark = mix(base.dark, '#140a1e', 0.5);
    p.glow = '#ff6a7a';
    p.enemy = true;
    p.eye = '#ff3a52';
    p.slit = '#ff3a52';
  }
  if (flash) for (const k of ['main', 'second', 'accent', 'skin', 'dark']) p[k] = mix(p[k], '#ffffff', 0.65);
  cache.set(key, p);
  return p;
}
