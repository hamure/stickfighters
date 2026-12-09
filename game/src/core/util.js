// 공용 유틸
export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function ease(t) { return t * t * (3 - 2 * t); }
export function rnd(a, b) { return a + Math.random() * (b - a); }
export function sgn(v) { return v < 0 ? -1 : 1; }
// 깊은 복사 (서로를 가리키는 객체가 있어도 무한 반복하지 않게 seen 으로 기억)
export function clone(o, seen) {
  if (o === null || typeof o !== 'object') return o;
  seen = seen || new Map();
  if (seen.has(o)) return seen.get(o);
  if (Array.isArray(o)) { const a = new Array(o.length); seen.set(o, a); for (let i = 0; i < o.length; i++) a[i] = clone(o[i], seen); return a; }
  const r = {}; seen.set(o, r);
  for (const k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = clone(o[k], seen);
  return r;
}
export function rectHit(a, b) { return a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1]; }
export function seeded(s) { return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }
export function inRect(c, r) { return c && c.x >= r[0] && c.x <= r[0] + r[2] && c.y >= r[1] && c.y <= r[1] + r[3]; }
export function circleRect(cx, cy, r, b) {
  const nx = clamp(cx, b[0], b[0] + b[2]), ny = clamp(cy, b[1], b[1] + b[3]);
  return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) <= r * r;
}

// CSS 색 문자열 → { c: 0xRRGGBB, a: 0..1 }
const colorCache = new Map();
const NAMED = { white: '#ffffff', black: '#000000', red: '#ff0000', transparent: 'rgba(0,0,0,0)' };
export function parseColor(s) {
  if (typeof s === 'number') return { c: s, a: 1 };
  if (!s) return { c: 0, a: 0 };
  let v = colorCache.get(s);
  if (v) return v;
  let str = NAMED[s] || s;
  if (str[0] === '#') {
    let h = str.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    v = { c: parseInt(h.slice(0, 6), 16), a: h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1 };
  } else {
    const m = str.match(/rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(',').map((x) => parseFloat(x));
      v = { c: ((p[0] & 255) << 16) | ((p[1] & 255) << 8) | (p[2] & 255), a: p.length > 3 ? p[3] : 1 };
    } else v = { c: 0xffffff, a: 1 };
  }
  if (colorCache.size > 4000) colorCache.clear();
  colorCache.set(s, v);
  return v;
}
export function lerpColor(a, b, t) {
  const A = parseColor(a).c, B = parseColor(b).c;
  const r = Math.round(lerp(A >> 16, B >> 16, t)), g = Math.round(lerp((A >> 8) & 255, (B >> 8) & 255, t)), bl = Math.round(lerp(A & 255, B & 255, t));
  return 'rgb(' + r + ',' + g + ',' + bl + ')';
}
export function shade(hex, f) {
  const n = parseColor(hex).c, r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  const c = (v) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return 'rgb(' + c(r) + ',' + c(gg) + ',' + c(b) + ')';
}
