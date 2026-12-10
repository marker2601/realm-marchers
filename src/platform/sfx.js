// Synthesised sound effects with WebAudio: no audio files to license or download.
let ac = null;
let master = null;
let enabled = true;
const last = new Map();
const MIN_GAP = { hit: 0.05, coin: 0.06, spawn: 0.05, death: 0.05, shoot: 0.07 };

export function setSound(on) {
  enabled = !!on;
}

export function unlockAudio() {
  try {
    if (!ac) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.5;
      master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    ac = null;
  }
}

function tone(freq, dur, { type = 'square', vol = 0.06, slide = 0, delay = 0 } = {}) {
  const t0 = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur, { vol = 0.05, freq = 1200, delay = 0 } = {}) {
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const f = ac.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = freq;
  const g = ac.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t0);
}

export function sfx(name) {
  if (!enabled || !ac || ac.state !== 'running') return;
  const now = ac.currentTime;
  const gap = MIN_GAP[name] ?? 0.02;
  if (now - (last.get(name) ?? -1) < gap) return;
  last.set(name, now);
  switch (name) {
    case 'click':
      tone(660, 0.05, { type: 'triangle', vol: 0.05 });
      break;
    case 'spawn':
      tone(320, 0.09, { type: 'triangle', vol: 0.06, slide: 260 });
      break;
    case 'hit':
      noise(0.05, { vol: 0.04, freq: 1800 });
      break;
    case 'shoot':
      tone(900, 0.06, { type: 'sine', vol: 0.03, slide: -500 });
      break;
    case 'death':
      noise(0.14, { vol: 0.06, freq: 700 });
      tone(200, 0.12, { type: 'triangle', vol: 0.04, slide: -120 });
      break;
    case 'coin':
      tone(1320, 0.05, { type: 'square', vol: 0.025 });
      tone(1760, 0.07, { type: 'square', vol: 0.025, delay: 0.04 });
      break;
    case 'merge':
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, { type: 'triangle', vol: 0.06, delay: i * 0.05 }));
      break;
    case 'skill':
      tone(220, 0.35, { type: 'sawtooth', vol: 0.04, slide: 660 });
      noise(0.3, { vol: 0.03, freq: 2400 });
      break;
    case 'wave':
      tone(392, 0.18, { type: 'square', vol: 0.04 });
      tone(523, 0.25, { type: 'square', vol: 0.04, delay: 0.15 });
      break;
    case 'keep':
      noise(0.12, { vol: 0.05, freq: 400 });
      break;
    case 'win':
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.07, delay: i * 0.11 }));
      break;
    case 'lose':
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.06, delay: i * 0.14 }));
      break;
    case 'portal':
      tone(180, 0.9, { type: 'sine', vol: 0.08, slide: 900 });
      [784, 988, 1175].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.05, delay: 0.5 + i * 0.1 }));
      break;
    case 'pull':
      [660, 880, 1100].forEach((f, i) => tone(f, 0.1, { type: 'square', vol: 0.035, delay: i * 0.06 }));
      break;
    case 'buy':
      tone(880, 0.06, { type: 'square', vol: 0.035 });
      tone(1320, 0.08, { type: 'square', vol: 0.035, delay: 0.05 });
      break;
    case 'error':
      tone(160, 0.12, { type: 'square', vol: 0.04 });
      break;
    default:
      break;
  }
}
