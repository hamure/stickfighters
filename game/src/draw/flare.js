// 플레어 그리기: 팔의 일본도 칼날 / 검기 / 잔상 선 / 참격 / 원형 참격 / 필살 대시 선
import { game } from '../game/state.js';
import { ctx } from '../gfx/ctx.js';

const STEEL = '#cfdcf2', EDGE = '#ffffff', SPINE = '#0e2a7a', OUT = '#0a1430', GLOW = '#6aa8ff';
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// 손목에서 나와 팔을 따라 어깨 위까지 휘어 올라가는 칼날
function blade(wr, el, sh, k) {
  const side = (el[0] - sh[0]) >= 0 ? 1 : -1;   // 팔이 있는 쪽 어깨 위로
  const tip = [sh[0] + side * 30 * k, sh[1] - 72 * k];
  // 팔꿈치 쪽으로 휘는 방향 (팔의 바깥쪽)
  const mx = (wr[0] + tip[0]) / 2, my = (wr[1] + tip[1]) / 2;
  let nx = -(tip[1] - wr[1]), ny = tip[0] - wr[0]; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
  if ((el[0] - mx) * nx + (el[1] - my) * ny < 0) { nx = -nx; ny = -ny; }
  const c = [el[0] + nx * 34 * k, el[1] + ny * 34 * k];
  const N = 14, spine = [], edge = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, cc = t * t;
    const x = a * wr[0] + b * c[0] + cc * tip[0], y = a * wr[1] + b * c[1] + cc * tip[1];
    const w = (t < 0.82 ? 19 : 19 * (1 - (t - 0.82) / 0.18)) * k;
    spine.push([x + nx * 2 * k, y + ny * 2 * k]); edge.push([x + nx * (w + 2 * k), y + ny * (w + 2 * k)]);
  }
  // 칼날 (바깥이 날)
  ctx.fillStyle = STEEL; ctx.strokeStyle = OUT; ctx.lineWidth = 4.5 * k;
  ctx.beginPath(); ctx.moveTo(spine[0][0], spine[0][1]);
  spine.forEach((q) => ctx.lineTo(q[0], q[1])); for (let i = edge.length - 1; i >= 0; i--) ctx.lineTo(edge[i][0], edge[i][1]);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // 칼등의 파란 줄 + 날의 흰 빛
  ctx.lineCap = 'round';
  ctx.strokeStyle = SPINE; ctx.lineWidth = 6 * k; ctx.beginPath(); spine.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 2 * k; ctx.beginPath(); edge.slice(1, -2).forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
  // 물결 무늬(하몬)
  ctx.strokeStyle = 'rgba(120,160,230,0.7)'; ctx.lineWidth = 1.5 * k; ctx.beginPath();
  for (let i = 1; i < N - 1; i++) { const s = spine[i], e = edge[i], q = 0.55 + 0.12 * Math.sin(i * 1.9); const p = mix(s, e, q); if (i === 1) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); }
  ctx.stroke();
  // 손목 날밑
  ctx.fillStyle = '#1a2a5a'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5 * k;
  ctx.beginPath(); ctx.ellipse(wr[0], wr[1], 15 * k, 15 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c8a040'; ctx.beginPath(); ctx.arc(wr[0], wr[1], 4 * k, 0, Math.PI * 2); ctx.fill();
}
export function drawFlareLook(p, k, face) {
  k = k || 1;
  ctx.save(); ctx.lineJoin = 'round';
  const neck = [p[2], p[3]];
  // 뒤쪽 팔 먼저, 앞쪽 팔 나중
  blade(mix([p[10], p[11]], [p[12], p[13]], 0.85), [p[10], p[11]], neck, k);
  blade(mix([p[6], p[7]], [p[8], p[9]], 0.85), [p[6], p[7]], neck, k);
  // 파란 눈빛
  const hx = p[4], hy = p[5], f = face || 1;
  ctx.strokeStyle = '#1a4ad8'; ctx.lineWidth = 5 * k; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx + f * 6 * k, hy - 4 * k); ctx.lineTo(hx + f * 22 * k, hy - 8 * k); ctx.stroke();
  ctx.restore();
}

// 짧은 검기 (초승달)
export function drawFWave(e) {
  const a = Math.max(0, e.life / e.max), r = e.r, d = e.dir;
  ctx.save(); ctx.translate(e.x, e.y); ctx.scale(d, 1);
  ctx.globalAlpha = 0.35 * a; ctx.fillStyle = GLOW;
  ctx.beginPath(); ctx.arc(-10, 0, r * 1.15, -1.25, 1.25); ctx.arc(-34, 0, r * 0.95, 1.1, -1.1, true); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = a; ctx.fillStyle = '#eaf3ff'; ctx.strokeStyle = '#2a5ad8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, r, -1.15, 1.15); ctx.arc(-22, 0, r * 0.88, 1.0, -1.0, true); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore(); ctx.globalAlpha = 1;
}
// 순간이동 잔상 (일자 선)
export function drawFlLine(e) {
  const a = 1 - e.t / e.max;
  ctx.save(); ctx.lineCap = 'round';
  [[e.w, 0.18], [e.w * 0.45, 0.4], [e.w * 0.12, 0.95]].forEach(([w, al], i) => {
    ctx.globalAlpha = al * a; ctx.strokeStyle = i === 2 ? '#ffffff' : e.c; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(e.x1, e.y1); ctx.lineTo(e.x2, e.y2); ctx.stroke();
  });
  ctx.restore(); ctx.globalAlpha = 1;
}
// 참격 한 줄
export function drawFlCut(e) {
  const q = e.t / e.max, a = 1 - q, L = e.L * (0.6 + 0.6 * Math.min(1, q * 3));
  const dx = Math.cos(e.a) * L / 2, dy = Math.sin(e.a) * L / 2;
  ctx.save(); ctx.lineCap = 'round';
  ctx.globalAlpha = 0.5 * a; ctx.strokeStyle = e.red ? '#ff3a3a' : GLOW; ctx.lineWidth = e.w * 3;
  ctx.beginPath(); ctx.moveTo(e.x - dx, e.y - dy); ctx.lineTo(e.x + dx, e.y + dy); ctx.stroke();
  ctx.globalAlpha = a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = e.w;
  ctx.beginPath(); ctx.moveTo(e.x - dx, e.y - dy); ctx.lineTo(e.x + dx, e.y + dy); ctx.stroke();
  ctx.restore(); ctx.globalAlpha = 1;
}
// 원형 참격: 둘레에서 가운데로 날아드는 칼날
export function drawFlRing(e) {
  const R = e.R, q = Math.min(1, e.t / 10), fade = e.t > 10 ? Math.max(0, 1 - (e.t - 10) / 12) : 1;
  ctx.save(); ctx.lineCap = 'round';
  ctx.globalAlpha = 0.18 * fade; ctx.fillStyle = GLOW; ctx.beginPath(); ctx.arc(e.x, e.y, R, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.8 * fade; ctx.strokeStyle = '#2a5ad8'; ctx.lineWidth = 4; ctx.setLineDash([18, 12]);
  ctx.beginPath(); ctx.arc(e.x, e.y, R, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + (game.frame || 0) * 0.02, r0 = R * (1 - q * 0.85), r1 = r0 + 60;
    const x0 = e.x + Math.cos(a) * r0, y0 = e.y + Math.sin(a) * r0, x1 = e.x + Math.cos(a) * r1, y1 = e.y + Math.sin(a) * r1;
    ctx.globalAlpha = fade; ctx.strokeStyle = GLOW; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
// 필살: 공중 대시 선들
export function drawFlSuper(e) {
  if (!e.lines || !e.lines.length) return;
  ctx.save(); ctx.lineCap = 'round';
  e.lines.forEach((l) => {
    const a = 1 - l.t / 10;
    ctx.globalAlpha = 0.25 * a; ctx.strokeStyle = GLOW; ctx.lineWidth = 50; ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
    ctx.globalAlpha = 0.9 * a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
  });
  ctx.restore(); ctx.globalAlpha = 1;
}
