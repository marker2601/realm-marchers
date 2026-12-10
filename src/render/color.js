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

const cache = new Map();

// Palette variants: enemies are shadow-tinted, hit flashes are whitened.
export function paletteFor(def, flash = false) {
  const key = `${def.key}|${def.shadow ? 1 : 0}|${flash ? 1 : 0}`;
  let p = cache.get(key);
  if (p) return p;
  const base = def.palette;
  p = { ...base, eye: '#ffffff', pupil: '#1b1b24' };
  if (def.shadow) {
    for (const k of ['main', 'second', 'accent', 'skin']) p[k] = mix(base[k], '#2a1436', 0.55);
    p.dark = mix(base.dark, '#100818', 0.5);
    p.glow = '#ff5a6a';
    p.eye = '#ff4d5e';
    p.pupil = '#ffd6da';
  }
  if (flash) for (const k of ['main', 'second', 'accent', 'skin', 'dark']) p[k] = mix(p[k], '#ffffff', 0.65);
  cache.set(key, p);
  return p;
}
