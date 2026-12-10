const SUFFIXES = ['', 'k', 'm', 'b', 't', 'aa', 'ab', 'ac', 'ad', 'ae', 'af', 'ag', 'ah'];

// 950 -> "950", 1234 -> "1.23k", 45600000 -> "45.6m"
export function fmt(n) {
  if (!Number.isFinite(n)) return '∞';
  const neg = n < 0;
  let v = Math.abs(n);
  if (v < 1000) return (neg ? '-' : '') + String(Math.floor(v));
  let i = 0;
  while (v >= 1000 && i < SUFFIXES.length - 1) {
    v /= 1000;
    i++;
  }
  let s = v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return (neg ? '-' : '') + s + SUFFIXES[i];
}

export function pct(x) {
  return `${Math.round(x * 100)}%`;
}

export function mult(x) {
  return `x${x >= 100 ? fmt(x) : x.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}`;
}
