// 그래비터 그리기: 중력 고리(머리) · 중력석 · 중력장 · 반중력 · 중력 붕괴 · 바닥 금
import { game } from '../game/state.js';
import { ctx } from '../gfx/ctx.js';
import { GROUND, H, WALL_L, WALL_R } from '../core/const.js';
import { seeded } from '../core/util.js';
import { CRUSH_T } from '../game/gravity.js';

const INK = '#1a0a2e', P1 = '#8a4ae0', P2 = '#b07aff', P3 = '#d8b8ff';
const fr = () => game.frame || 0;

// 머리: 기울어진 중력 고리 + 고리를 따라 도는 작은 돌 2개 (앞쪽은 머리 위에, 뒤쪽은 머리 뒤에)
export function drawGravityLook(pts, k, face, back) {
  const hx = pts[4], hy = pts[5], f = face || 1, t = fr();
  ctx.save(); ctx.translate(hx, hy - 2); ctx.scale(f * k, k); ctx.rotate(-0.25);
  const rx = 44, ry = 12;
  ctx.lineWidth = 4; ctx.strokeStyle = back ? 'rgba(138,74,224,0.55)' : P2;
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, back ? Math.PI : 0, back ? Math.PI * 2 : Math.PI); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.strokeStyle = back ? 'rgba(216,184,255,0.4)' : P3;
  ctx.beginPath(); ctx.ellipse(0, 0, rx - 5, ry - 2, 0, back ? Math.PI : 0, back ? Math.PI * 2 : Math.PI); ctx.stroke();
  for (let i = 0; i < 2; i++) {
    const a = t * 0.06 + i * Math.PI, sx = Math.cos(a) * rx, sy = Math.sin(a) * ry, front = Math.sin(a) > 0;
    if (front === !!back) continue;
    ctx.fillStyle = i ? '#6a4a8a' : '#5a3a7a'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx - 6, sy - 2); ctx.lineTo(sx - 1, sy - 7); ctx.lineTo(sx + 6, sy - 3); ctx.lineTo(sx + 4, sy + 5); ctx.lineTo(sx - 4, sy + 5); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  if (!back) { ctx.save(); ctx.translate(hx, hy); ctx.scale(f * k, k); ctx.fillStyle = P3; ctx.beginPath(); ctx.arc(10, -6, 3, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }   // 빛나는 눈
}

function rock(x, y, r, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = '#5a4a6a'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-r, -r * 0.2); ctx.lineTo(-r * 0.5, -r); ctx.lineTo(r * 0.4, -r * 0.9); ctx.lineTo(r, -r * 0.1); ctx.lineTo(r * 0.7, r * 0.8); ctx.lineTo(-r * 0.4, r * 0.9); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7a6a8a'; ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.8); ctx.lineTo(r * 0.3, -r * 0.7); ctx.lineTo(0, -r * 0.1); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// 중력석: 돌 + 감겨 도는 보라 연기 띠
export function drawGStone(e) {
  const t = fr(), r = e.r;
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(138,74,224,0.35)'; ctx.lineWidth = 16; ctx.beginPath(); ctx.ellipse(e.x, e.y, r * 1.5, r * 0.7, t * 0.15, Math.PI, Math.PI * 2); ctx.stroke();
  rock(e.x, e.y, r, e.rot);
  ctx.strokeStyle = 'rgba(176,122,255,0.75)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(e.x, e.y, r * 1.45, r * 0.65, t * 0.15, 0, Math.PI); ctx.stroke();
  ctx.strokeStyle = 'rgba(216,184,255,0.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(e.x, e.y, r * 1.25, r * 0.5, -t * 0.2 + 1, 0, Math.PI * 1.2); ctx.stroke();
  if (e.ph === 'rise' || e.ph === 'drop') {
    // 떨어질 자리 표시
    const d = game.f[e.tgt]; if (d) { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 0.5); ctx.strokeStyle = P2; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(e.x, d.y - 4, 60, 14, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
    if (e.ph === 'drop') { ctx.strokeStyle = 'rgba(176,122,255,0.5)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(e.x, e.y - r); ctx.lineTo(e.x, e.y - r - 120); ctx.stroke(); }
  }
  ctx.restore();
}
// 중력장: 반투명 보라 반구 + 안으로 조여드는 고리 + 아래로 흐르는 줄
export function drawGField(e) {
  const t = fr(), a = Math.min(1, e.t / 6) * Math.min(1, e.life / 8), r = e.r, cx = e.x, by = e.y;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(90,42,160,0.18)'; ctx.beginPath(); ctx.ellipse(cx, by, r, r * 0.95, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(176,122,255,0.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx, by, r, r * 0.95, 0, Math.PI, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 3; i++) { const q = 1 - ((t * 0.03 + i / 3) % 1); ctx.strokeStyle = 'rgba(216,184,255,' + (0.7 * (1 - q)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, by, r * q, r * q * 0.95, 0, Math.PI, Math.PI * 2); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(176,122,255,0.45)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) { const x = cx - r * 0.85 + (r * 1.7) * i / 8, h = Math.sqrt(Math.max(0, 1 - Math.pow((x - cx) / r, 2))) * r * 0.9, y0 = by - h + ((t * 9 + i * 37) % Math.max(40, h)); ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, Math.min(by, y0 + 50)); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 6, Math.min(by, y0 + 40)); ctx.lineTo(x, Math.min(by, y0 + 50)); ctx.lineTo(x + 6, Math.min(by, y0 + 40)); ctx.stroke(); }
  ctx.fillStyle = 'rgba(90,42,160,0.35)'; ctx.beginPath(); ctx.ellipse(cx, by - 2, r, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// 반중력: 경고 고리 → 위로 솟는 보라 기둥 (붙잡은 동안)
export function drawGLift(e) {
  const t = fr();
  ctx.save();
  if (e.ph === 'warn' || e.ph === 'miss') {
    const q = e.ph === 'warn' ? e.t / e.warn : 1 - e.t / 18;
    ctx.globalAlpha = Math.max(0, q);
    ctx.strokeStyle = P2; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(e.x, e.y - 4, e.r, e.r * 0.25, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = P3; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y - 4, e.r * (1 - (t % 15) / 15), e.r * 0.25 * (1 - (t % 15) / 15), 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(138,74,224,0.25)'; ctx.beginPath(); ctx.ellipse(e.x, e.y - 4, e.r, e.r * 0.25, 0, 0, Math.PI * 2); ctx.fill();
  } else if (e.ph === 'pull') {
    const d = game.f[e.vi], top = d ? d.y - 420 * (d.sc || 1) : e.y - 500;
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = 'rgba(138,74,224,0.22)'; ctx.beginPath(); ctx.moveTo(e.x - e.r, e.y); ctx.lineTo(e.x - e.r * 0.6, top); ctx.lineTo(e.x + e.r * 0.6, top); ctx.lineTo(e.x + e.r, e.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(216,184,255,0.7)'; ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) { const x = e.x - e.r * 0.7 + e.r * 1.4 * i / 6, y = e.y - ((t * 8 + i * 47) % (e.y - top)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 40); ctx.moveTo(x - 6, y - 30); ctx.lineTo(x, y - 40); ctx.lineTo(x + 6, y - 30); ctx.stroke(); }
    ctx.strokeStyle = P2; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(e.x, e.y - 4, e.r, e.r * 0.25, 0, 0, Math.PI * 2); ctx.stroke();
    if (d) { ctx.strokeStyle = 'rgba(176,122,255,0.8)'; ctx.lineWidth = 4; for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.ellipse(d.x, d.y - 170 * (d.sc || 1), 120 + i * 30, 26 + i * 8, Math.sin(t * 0.1 + i) * 0.2, 0, Math.PI * 2); ctx.stroke(); } }
  }
  ctx.restore();
}
// 바닥 금
export function drawGCrack(e) {
  const r = seeded(e.seed), a = Math.min(1, e.life / 60), s = e.s * Math.min(1, e.t / 4);
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#1a1020'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let k = 0; k < 2; k++) {
    const dir = k ? 1 : -1; let x = e.x, y = e.y - 3; ctx.beginPath(); ctx.moveTo(x, y);
    for (let i = 0; i < 5; i++) { x += dir * (14 + r() * 20) * s; y = e.y - 3 + (r() - 0.5) * 8; ctx.lineTo(x, y); if (r() < 0.4) { ctx.moveTo(x, y); ctx.lineTo(x + dir * 12 * s, y - 8 * s); ctx.moveTo(x, y); } }
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(176,122,255,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x - 30 * s, e.y - 2); ctx.lineTo(e.x + 30 * s, e.y - 2); ctx.stroke();
  ctx.restore();
}
// 중력 붕괴: 맵 전체가 보랏빛으로 눌림 (내리꽂히는 줄 · 가로 압력선 · 땅 쪽이 진해짐)
export function drawGCrush(e) {
  const t = fr(), q = e.t < 12 ? e.t / 12 : e.t > CRUSH_T ? Math.max(0, 1 - (e.t - CRUSH_T) / 24) : 1;
  ctx.save();
  ctx.globalAlpha = q * 0.32; ctx.fillStyle = '#3a1070'; ctx.fillRect(WALL_L - 400, 0, WALL_R - WALL_L + 800, H);
  ctx.globalAlpha = q * 0.3; ctx.fillStyle = '#1a0838'; ctx.fillRect(WALL_L - 400, GROUND - 160, WALL_R - WALL_L + 800, 200);
  ctx.globalAlpha = q * 0.7; ctx.strokeStyle = P3; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const x = WALL_L - 100 + ((i * 113) % (WALL_R - WALL_L + 200)), y = ((t * 26 + i * 97) % (GROUND + 100)) - 60;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 70); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 7, y + 58); ctx.lineTo(x, y + 70); ctx.lineTo(x + 7, y + 58); ctx.stroke();
  }
  ctx.globalAlpha = q * 0.45; ctx.strokeStyle = P2; ctx.lineWidth = 5;
  for (let j = 0; j < 4; j++) { const y = 140 + j * ((GROUND - 160) / 4) + ((t * 3) % ((GROUND - 160) / 4)); ctx.beginPath(); ctx.moveTo(WALL_L - 300, y); ctx.lineTo(WALL_R + 300, y); ctx.stroke(); }
  if (e.t >= CRUSH_T && e.t < CRUSH_T + 12) { ctx.globalAlpha = 1 - (e.t - CRUSH_T) / 12; ctx.fillStyle = '#e8d8ff'; ctx.fillRect(WALL_L - 400, GROUND - 40, WALL_R - WALL_L + 800, 60); }
  ctx.restore();
}
