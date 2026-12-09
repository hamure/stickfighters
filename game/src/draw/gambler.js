// 겜블러 그리기: 팔다리 금팔찌 · 각성 오라 · 권총 · 동전 · 코인 저격
import { game } from '../game/state.js';
import { ctx } from '../gfx/ctx.js';

const GOLD = '#ffd23c', GOLD_D = '#a8780a', INK = '#2a1a08';
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function band(a, b, t, k, w) {
  const c = mix(a, b, t), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, h = 7 * k;
  ctx.lineCap = 'butt';
  ctx.strokeStyle = INK; ctx.lineWidth = (w + 6) * k; ctx.beginPath(); ctx.moveTo(c[0] - ux * (h + 2 * k), c[1] - uy * (h + 2 * k)); ctx.lineTo(c[0] + ux * (h + 2 * k), c[1] + uy * (h + 2 * k)); ctx.stroke();
  ctx.strokeStyle = GOLD; ctx.lineWidth = w * k; ctx.beginPath(); ctx.moveTo(c[0] - ux * h, c[1] - uy * h); ctx.lineTo(c[0] + ux * h, c[1] + uy * h); ctx.stroke();
  ctx.strokeStyle = '#fff4b0'; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.moveTo(c[0] - ux * h * 0.6 - uy * w * 0.25 * k, c[1] - uy * h * 0.6 + ux * w * 0.25 * k); ctx.lineTo(c[0] + ux * h * 0.6 - uy * w * 0.25 * k, c[1] + uy * h * 0.6 + ux * w * 0.25 * k); ctx.stroke();
}
// 팔다리 금팔찌 + 앞손의 권총
export function drawGamblerLook(p, k, face) {
  k = k || 1;
  const P = (i) => [p[i], p[i + 1]];
  const neck = P(2), e1 = P(6), h1 = P(8), e2 = P(10), h2 = P(12), hip = P(0), kA = P(14), fA = P(16), kB = P(18), fB = P(20);
  ctx.save();
  [[neck, e1], [neck, e2]].forEach(([a, b]) => band(a, b, 0.6, k, 16));      // 윗팔
  [[e1, h1], [e2, h2]].forEach(([a, b]) => band(a, b, 0.78, k, 18));         // 손목
  [[hip, kA], [hip, kB]].forEach(([a, b]) => band(a, b, 0.62, k, 18));       // 허벅지
  [[kA, fA], [kB, fB]].forEach(([a, b]) => band(a, b, 0.8, k, 18));          // 발목
  // 권총 (앞손)
  const dx = h1[0] - e1[0], dy = h1[1] - e1[1], a = Math.atan2(dy, dx);
  ctx.translate(h1[0], h1[1]); ctx.rotate(a); ctx.scale(k, k);
  ctx.fillStyle = '#3a3a42'; ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.rect(0, -10, 40, 12); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(14, 0); ctx.lineTo(8, 18); ctx.lineTo(-2, 16); ctx.closePath(); ctx.fillStyle = '#7a4a22'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = GOLD; ctx.fillRect(28, -9, 8, 3);
  ctx.restore();
}
// 각성 오라: 몸 뒤로 황금빛
export function drawGoldAura(p, k) {
  const t = game.frame || 0, pul = 0.5 + 0.5 * Math.sin(t * 0.25);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const segs = [[0, 2], [2, 6], [6, 8], [2, 10], [10, 12], [0, 14], [14, 16], [0, 18], [18, 20]];
  [[44, 0.16 + 0.08 * pul], [26, 0.32]].forEach(([w, a]) => {
    ctx.globalAlpha = a; ctx.strokeStyle = GOLD; ctx.lineWidth = w * k;
    segs.forEach(([i, j]) => { ctx.beginPath(); ctx.moveTo(p[i], p[i + 1]); ctx.lineTo(p[j], p[j + 1]); ctx.stroke(); });
    ctx.beginPath(); ctx.arc(p[4], p[5], (36 + w * 0.4) * k, 0, Math.PI * 2); ctx.fillStyle = GOLD; ctx.fill();
  });
  ctx.restore(); ctx.globalAlpha = 1;
}
function coin(x, y, r, spin) {
  const sx = Math.max(0.15, Math.abs(Math.cos(spin)));
  ctx.save(); ctx.translate(x, y); ctx.scale(sx, 1);
  ctx.fillStyle = GOLD; ctx.strokeStyle = GOLD_D; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#c8960a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff4b0'; ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.35, r * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
export function drawGShot(e) {
  // 빨간 총알: 굵은 빨간 꼬리 + 흰 테두리 탄두
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,40,30,0.35)'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - e.vx * 1.4, e.y - e.vy * 1.4); ctx.stroke();
  ctx.strokeStyle = '#ff2a1e'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - e.vx * 1.1, e.y - e.vy * 1.1); ctx.stroke();
  ctx.fillStyle = '#ff2a1e'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}
export function drawGCoin(e) { coin(e.x, e.y, e.r, e.spin); }
export function drawGRico(e) { if (!e.shot || e.t < 20) coin(e.x, e.y, e.r, e.spin); }
export function drawGMine(e) {
  const blink = e.land && e.life < 60 && Math.floor(e.life / 5) % 2 === 0;
  if (blink) return;
  if (!e.land) { coin(e.x, e.y, e.r, (game.frame || 0) * 0.5); return; }
  ctx.save(); ctx.fillStyle = GOLD; ctx.strokeStyle = GOLD_D; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r, e.r * 0.35, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (Math.floor((game.frame || 0) / 12) % 3 === 0) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e.x - e.r * 0.3, e.y - 3, 3, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
export function drawGUlt(e) {
  if (e.x == null) return;
  for (let i = e.trail.length - 1; i >= 0; i--) { ctx.globalAlpha = 0.4 * (1 - i / e.trail.length); coin(e.trail[i][0], e.trail[i][1], 30, e.spin - i * 0.3); }
  ctx.globalAlpha = 1;
  if (e.ph === 'fall') { ctx.globalAlpha = 0.35; ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(e.x, e.y, 60, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
  coin(e.x, e.y, 34, e.spin);
}
// 부활: 동전이 쏟아지며 일어남
export function drawCoinRain(t, cx, ground) {
  let s = 77; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 46; i++) {
    const x = cx + (rnd() - 0.5) * 760, t0 = rnd() * 70, sp = 18 + rnd() * 14, age = t - t0;
    if (age < 0) continue;
    const y = -40 + age * sp;
    if (y > ground - 10) { if (age * sp < ground + 200) { ctx.globalAlpha = 0.9; coin(x, ground - 8 - (i % 3) * 6, 14, 1.4); ctx.globalAlpha = 1; } continue; }
    coin(x, y, 18, age * 0.4 + i);
  }
}
