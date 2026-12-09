// 하야테 그리기: 흰 도복 · 남색 띠 · 손목 붕대 · 뻗친 머리와 상투 / 장풍 / 오류겐 기둥
import { game } from '../game/state.js';
import { ctx } from '../gfx/ctx.js';

const GI = '#f6f4ee', LINE = '#26262a', BELT = '#1c2a5a', WRAP = '#2e4a8a', HAIR = '#141418';

function seg(x0, y0, x1, y1, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
function path(pts, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// 도복: 막대 인간 위에 겹쳐 그린다 (근육질 · 가볍게: 선 수를 예전의 절반 정도로)
const SKIN = '#e9c39c';
function limb(pts, w, col, k) { path(pts, (w + 8) * k, LINE); path(pts, w * k, col); }
export function drawGi(p, k, face, withHead) {
  k = k || 1; face = face || 1;
  const hip = [p[0], p[1]], neck = [p[2], p[3]], head = [p[4], p[5]];
  const e1 = [p[6], p[7]], h1 = [p[8], p[9]], e2 = [p[10], p[11]], h2 = [p[12], p[13]];
  const kA = [p[14], p[15]], fA = [p[16], p[17]], kB = [p[18], p[19]], fB = [p[20], p[21]];
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 바지
  limb([hip, kB, mix(kB, fB, 0.86)], 40, GI, k);
  limb([hip, kA, mix(kA, fA, 0.86)], 40, GI, k);
  // 팔: 소매(어깨~팔꿈치 위) + 굵은 맨팔뚝
  const arm = (e, h) => {
    const dl = Math.hypot(e[0] - neck[0], e[1] - neck[1]) || 1, sh = [neck[0] + (e[0] - neck[0]) / dl * 18 * k, neck[1] + (e[1] - neck[1]) / dl * 10 * k + 18 * k];
    limb([mix(sh, e, 0.3), e, mix(e, h, 0.88)], 30, SKIN, k);
    limb([sh, mix(sh, e, 0.5)], 42, GI, k);
  };
  arm(e2, h2);
  // 몸통 (역삼각형) + 열린 가슴
  const dx = neck[0] - hip[0], dy = neck[1] - hip[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const P = (t, w) => [hip[0] + dx * t + nx * w * k, hip[1] + dy * t + ny * w * k];
  const torso = [P(-0.06, 30), P(0.45, 38), P(0.85, 56), P(1.12, 26), P(1.12, -26), P(0.85, -56), P(0.45, -38), P(-0.06, -30)];
  ctx.fillStyle = GI; ctx.strokeStyle = LINE; ctx.lineWidth = 4.5 * k;
  ctx.beginPath(); ctx.moveTo(torso[0][0], torso[0][1]); torso.forEach((q) => ctx.lineTo(q[0], q[1])); ctx.closePath(); ctx.fill(); ctx.stroke();
  const nk2 = mix(neck, head, 0.55); limb([neck, nk2], 26, SKIN, k);
  const f = face, open = [P(1.1, 34 * f), P(0.4, 2 * f), P(1.1, -28 * f)];
  ctx.fillStyle = SKIN; ctx.beginPath(); ctx.moveTo(open[0][0], open[0][1]); ctx.lineTo(open[1][0], open[1][1]); ctx.lineTo(open[2][0], open[2][1]); ctx.closePath(); ctx.fill();
  path([P(1.11, 38 * f), P(0.38, 2 * f), P(1.11, -32 * f)], 4.5 * k, LINE);
  // 띠 (움직이지 않는 끈)
  const bc = mix(hip, neck, 0.13), fnx = nx * face, fny = ny * face;
  path([P(0.13, -30), P(0.13, 30)], 15 * k, BELT);
  const knot = [bc[0] + fnx * 10 * k, bc[1] + fny * 10 * k];
  path([knot, [knot[0] + fnx * 10 * k - ux * 50 * k, knot[1] - uy * 54 * k]], 8 * k, BELT);
  // 앞팔 + 손목 붕대 + 주먹
  arm(e1, h1);
  [[e1, h1], [e2, h2]].forEach(([e, h]) => { const a = mix(e, h, 0.68), b2 = mix(e, h, 0.9); seg(a[0], a[1], b2[0], b2[1], 22 * k, WRAP); });
  ctx.fillStyle = SKIN; ctx.strokeStyle = LINE; ctx.lineWidth = 3.5 * k;
  [h1, h2].forEach((h) => { ctx.beginPath(); ctx.arc(h[0], h[1], 16 * k, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
  // 머리
  ctx.fillStyle = '#fff'; ctx.lineWidth = 7 * k;
  ctx.beginPath(); ctx.arc(head[0], head[1], 28 * k, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (withHead !== false) drawHayateHead(head[0], head[1], k, face);
  ctx.restore();
}
// 머리: 위로 뻗친 검은 머리 + 상투 + 매서운 눈 (가볍게)
export function drawHayateHead(x, y, k, face) {
  ctx.save(); ctx.translate(x, y); ctx.scale((face || 1) * k, k);
  ctx.fillStyle = HAIR;
  ctx.beginPath();
  ctx.moveTo(-32, 4); ctx.lineTo(-38, -30); ctx.lineTo(-20, -50); ctx.lineTo(-6, -38); ctx.lineTo(4, -54); ctx.lineTo(10, -36); ctx.lineTo(24, -46); ctx.lineTo(30, -14);
  ctx.quadraticCurveTo(10, -24, -14, -14); ctx.lineTo(-24, 6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-34, -30, 9, 7, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = HAIR; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(6, -10); ctx.lineTo(24, -5); ctx.stroke();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(22, 1); ctx.stroke();
  ctx.restore();
}
// 장풍: 파란 기 덩어리
export function drawHadoken(e) {
  const r = e.r, sp = (e.t || 0) * 0.35;
  for (let i = e.trail.length - 1; i >= 0; i--) {
    const q = 1 - i / e.trail.length;
    ctx.globalAlpha = 0.28 * q; ctx.fillStyle = '#4aa8ff';
    ctx.beginPath(); ctx.ellipse(e.trail[i][0] - e.dir * 10, e.trail[i][1], r * (1.1 - i * 0.07) * 1.3, r * (1 - i * 0.08), 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 0.25; ctx.fillStyle = '#7fd0ff'; ctx.beginPath(); ctx.arc(e.x, e.y, r * 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.5; ctx.fillStyle = '#4ab0ff'; ctx.beginPath(); ctx.ellipse(e.x, e.y, r * 1.35, r * 1.15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1; ctx.fillStyle = '#bfeaff'; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(e.x + e.dir * 4, e.y - 2, r * 0.58, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1a6ad8'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let j = 0; j < 3; j++) { const a = sp + j * 2.1; ctx.beginPath(); ctx.arc(e.x, e.y, r * 1.18, a, a + 1.1); ctx.stroke(); }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  for (let j = 0; j < 2; j++) { const a = -sp * 1.4 + j * 3.1; ctx.beginPath(); ctx.arc(e.x, e.y, r * 0.8, a, a + 0.9); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
// 오류겐: 주먹에서 위로 솟는 기 기둥
export function drawOryu(e) {
  if (!e.beam || e.bx == null || e.tx == null) return;
  const t = game.frame || 0, w = 54 + Math.sin(t * 0.8) * 10, top = e.ty - 170;
  ctx.save(); ctx.lineCap = 'round';
  [[w * 2.2, 0.16, '#4aa8ff'], [w * 1.4, 0.3, '#7fd0ff'], [w * 0.8, 0.7, '#cfefff'], [w * 0.35, 1, '#ffffff']].forEach(([lw, a, c]) => {
    ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(e.bx, e.by); ctx.lineTo((e.bx + e.tx) / 2, e.ty); ctx.lineTo(e.tx, top); ctx.stroke();
  });
  ctx.globalAlpha = 0.35; ctx.fillStyle = '#9fe6ff';
  ctx.beginPath(); ctx.arc(e.tx, e.ty, 130 + Math.sin(t * 0.6) * 12, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.8; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
  for (let j = 0; j < 4; j++) { const a = t * 0.25 + j * 1.57; ctx.beginPath(); ctx.arc(e.tx, e.ty, 150, a, a + 0.7); ctx.stroke(); }
  ctx.restore(); ctx.globalAlpha = 1;
}

// 용권선풍각 회오리: 몸을 감싸고 도는 바람 고리 몇 개 (가볍게)
export function drawTornado(e) {
  if (e.top == null) return;
  const a = e.fade ? Math.max(0, 1 - e.fade / 12) : Math.min(1, e.t / 6), h = e.y - e.top, t = e.t;
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const q = i / 4, cy = e.y - 20 - h * q, rx = 70 + q * 90, ry = 16 + q * 10, ph = t * 0.45 + i * 1.3;
    ctx.globalAlpha = a * (0.8 - q * 0.25); ctx.strokeStyle = i % 2 ? '#5aa8e8' : '#9ad0ff'; ctx.lineWidth = 12 - i;
    ctx.beginPath(); ctx.ellipse(e.x + Math.sin(ph) * 10, cy, rx, ry, 0, ph, ph + 4.2); ctx.stroke();
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
