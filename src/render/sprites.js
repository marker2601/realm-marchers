// Small reusable images that replace per-frame gradients and shadow blurs (much cheaper on phones).
import { alpha } from './color.js';

const glows = new Map();

// A soft round glow in `color`, opaque in the middle and fading to nothing at the edge.
export function glowSprite(color) {
  let c = glows.get(color);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, alpha(color, 1));
    grad.addColorStop(0.45, alpha(color, 0.45));
    grad.addColorStop(1, alpha(color, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    glows.set(color, c);
  }
  return c;
}

// Draw a glow of radius r centred on (x, y) in the current transform.
export function drawGlow(ctx, x, y, r, color, a = 0.55) {
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * a;
  ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = prev;
}

// Device pixels per CSS pixel for the context's current transform.
export function deviceScale(ctx) {
  const m = ctx.getTransform();
  return Math.hypot(m.a, m.b) || 1;
}
