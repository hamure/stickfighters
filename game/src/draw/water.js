// 워터 그리기: 보석 머리 · 물대포 · 물방울 · 거품 · 물기둥 · 파도 · 물웅덩이 · 쓰나미 · 쓰나미 탈출 화면
// (그라데이션 대신 반투명 색을 여러 겹 겹쳐서 물 느낌을 냄)
import { game } from '../game/state.js';
import { ctx, rrect, outlinedText } from '../gfx/ctx.js';
import { FONT, GROUND, H, W } from '../core/const.js';
import { BIND, keyLabel } from '../core/controls.js';
import { floorAtX } from '../game/fighter.js';
import { DEFS } from '../data/characters.js';
import { viewColor } from '../game/rules.js';
import { TS_WIPE_IN, TS_OUT_SHOW, TS_OUT_END, tsHuman } from '../game/water.js';
import { drawFigureAt } from './hud.js';

const INK = '#0a1a3a', WATER = '#3a9cff', LIGHT = '#9adcff', DEEP = '#0e4a9a', FOAM = '#f4fbff';
const IRIS = ['rgba(255,120,200,0.8)', 'rgba(255,230,120,0.8)', 'rgba(120,255,200,0.8)', 'rgba(120,180,255,0.8)'];
const fr = () => game.frame || 0;

// 머리: 정수리 물방울 + 이마에 박힌 노란 보석 (빛이 돌며 반짝임)
export function drawWaterLook(pts, k, face) {
  const hx = pts[4], hy = pts[5], f = face || 1, t = fr();
  ctx.save(); ctx.translate(hx, hy); ctx.scale(f * k, k); ctx.lineJoin = 'round';
  const bob = Math.sin(t * 0.08) * 1.5;
  ctx.fillStyle = WATER; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-5, -30); ctx.quadraticCurveTo(-15, -44 + bob, -2, -60 + bob); ctx.quadraticCurveTo(11, -44 + bob, 3, -30); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(-3, -44 + bob, 2.5, 5, 0.3, 0, Math.PI * 2); ctx.fill();
  // 보석: 바깥 금테 → 노란 면 → 밝은 면 → 하이라이트
  ctx.fillStyle = '#b07a00'; ctx.beginPath(); ctx.moveTo(8, -27); ctx.lineTo(20, -13); ctx.lineTo(8, 1); ctx.lineTo(-4, -13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd21e'; ctx.beginPath(); ctx.moveTo(8, -24); ctx.lineTo(17, -13); ctx.lineTo(8, -2); ctx.lineTo(-1, -13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe97a'; ctx.beginPath(); ctx.moveTo(8, -24); ctx.lineTo(17, -13); ctx.lineTo(8, -13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8a800'; ctx.beginPath(); ctx.moveTo(8, -2); ctx.lineTo(-1, -13); ctx.lineTo(8, -13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.moveTo(6, -20); ctx.lineTo(9, -16); ctx.lineTo(5, -15); ctx.closePath(); ctx.fill();
  const tw = (t % 100) / 100;
  if (tw < 0.22) { const s = Math.sin(tw / 0.22 * Math.PI) * 8; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(15 - s, -21); ctx.lineTo(15 + s, -21); ctx.moveTo(15, -21 - s); ctx.lineTo(15, -21 + s); ctx.stroke(); }
  ctx.restore();
}

// 물대포: 바깥 물결 → 몸통 → 밝은 심 → 흐르는 하이라이트 → 손 앞 고리 · 끝 물보라
export function drawWJet(e) {
  const d = e.dir, L = e.len, t = fr(), w = e.w, x0 = e.x, y0 = e.y, tip = x0 + d * L;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const N = 16;
  const edge = (side, amp) => { for (let i = 0; i <= N; i++) { const q = i / N, x = x0 + d * L * q, ww = w * (0.45 + 0.55 * q) * (1 + Math.sin(q * 9 - t * 0.9) * amp); ctx.lineTo(x, y0 + side * ww * 0.5); } };
  ctx.fillStyle = 'rgba(58,156,255,0.35)'; ctx.beginPath(); ctx.moveTo(x0, y0); edge(-1.35, 0.12); for (let i = N; i >= 0; i--) { const q = i / N; ctx.lineTo(x0 + d * L * q, y0 + 1.35 * w * (0.45 + 0.55 * q) * (1 + Math.sin(q * 7 + t * 0.8) * 0.12) * 0.5); } ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(58,156,255,0.9)'; ctx.beginPath(); ctx.moveTo(x0, y0); edge(-1, 0.06); for (let i = N; i >= 0; i--) { const q = i / N; ctx.lineTo(x0 + d * L * q, y0 + w * (0.45 + 0.55 * q) * (1 + Math.sin(q * 8 + t * 0.7) * 0.06) * 0.5); } ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(154,220,255,0.95)'; ctx.lineWidth = w * 0.32; ctx.beginPath(); ctx.moveTo(x0, y0);
  for (let i = 1; i <= N; i++) { const q = i / N; ctx.lineTo(x0 + d * L * q, y0 + Math.sin(q * 10 + t * 0.6) * w * 0.08); } ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 4;
  for (let j = 0; j < 4; j++) { const q0 = ((t * 0.07 + j * 0.27) % 1), q1 = Math.min(1, q0 + 0.12); ctx.beginPath(); ctx.moveTo(x0 + d * L * q0, y0 - w * 0.18); ctx.lineTo(x0 + d * L * q1, y0 - w * 0.18); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(220,245,255,0.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x0 + d * 8, y0, 10, w * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + t * 0.4, r = w * (0.35 + 0.2 * Math.sin(t * 0.5 + i)); ctx.fillStyle = i % 2 ? FOAM : LIGHT; ctx.beginPath(); ctx.arc(tip + d * Math.abs(Math.cos(a)) * w * 0.4, y0 + Math.sin(a) * w * 0.45, r * 0.55, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
// 물방울 탄: 물방울 모양 + 안쪽 밝은 면 + 하이라이트
export function drawWDrop(e) {
  const r = e.r;
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(Math.atan2(e.vy, e.vx) - Math.PI / 2);
  ctx.fillStyle = 'rgba(58,156,255,0.35)'; ctx.beginPath(); ctx.moveTo(0, r * 2.1); ctx.quadraticCurveTo(r * 1.3, 0, 0, -r * 1.25); ctx.quadraticCurveTo(-r * 1.3, 0, 0, r * 2.1); ctx.fill();
  ctx.fillStyle = WATER; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, r * 1.7); ctx.quadraticCurveTo(r, 0, 0, -r); ctx.quadraticCurveTo(-r, 0, 0, r * 1.7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = LIGHT; ctx.beginPath(); ctx.ellipse(r * 0.15, -r * 0.1, r * 0.45, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.2, r * 0.18, r * 0.32, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// 거품: 투명한 막 + 무지갯빛 테두리(빙글빙글) + 하이라이트
function bubbleAt(x, y, r, a, wob) {
  const t = fr(), sx = 1 + Math.sin(t * 0.21 + (wob || 0)) * 0.04, sy = 1 - Math.sin(t * 0.21 + (wob || 0)) * 0.04;
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a; ctx.translate(x, y); ctx.scale(sx, sy);
  ctx.fillStyle = 'rgba(154,220,255,0.22)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(200,240,255,0.18)'; ctx.beginPath(); ctx.arc(r * 0.12, r * 0.15, r * 0.8, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = Math.max(3, r * 0.06);
  for (let i = 0; i < 4; i++) { const a0 = t * 0.04 + i * Math.PI / 2; ctx.strokeStyle = IRIS[i]; ctx.beginPath(); ctx.arc(0, 0, r - ctx.lineWidth * 0.5, a0, a0 + Math.PI / 2.2); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(235,250,255,0.95)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(4, r * 0.09); ctx.beginPath(); ctx.arc(0, 0, r * 0.72, Math.PI * 1.1, Math.PI * 1.42); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(r * 0.45, -r * 0.42, r * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-r * 0.3, r * 0.55, r * 0.05, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
export function drawWBubble(e) { bubbleAt(e.x, e.y, e.r * (1 + Math.sin(e.t * 0.3) * 0.05), 1, e.t * 0.1); }
// 거품 감옥에 갇힌 사람 (fighters.js 에서 부름)
export function drawBubbleTrap(v) {
  const k = v.sc || 1, t = fr();
  bubbleAt(v.fx, v.fy - 175 * k + Math.sin(t * 0.15) * 8, 180 * k, 0.95, t * 0.05);
}
// 바닥 물웅덩이 (사라지며 옅어짐 · 가끔 물결)
export function drawWPuddle(e) {
  const a = Math.min(1, e.life / 60) * Math.min(1, e.t / 6), w = e.w * (0.7 + 0.3 * Math.min(1, e.t / 10)), t = fr();
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(58,156,255,0.35)'; ctx.beginPath(); ctx.ellipse(e.x, e.y - 2, w * 0.5, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(58,156,255,0.4)'; ctx.beginPath(); ctx.ellipse(e.x + w * 0.08, e.y - 2, w * 0.32, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x - w * 0.25, e.y - 5); ctx.lineTo(e.x - w * 0.05, e.y - 6); ctx.stroke();
  const q = ((t + e.x) % 70) / 70; ctx.globalAlpha = a * (1 - q) * 0.7; ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(e.x + Math.sin(e.x) * w * 0.2, e.y - 2, 6 + q * w * 0.3, 2 + q * 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
// 물기둥: 경고(부글부글 웅덩이) → 3겹 물기둥 + 위로 흐르는 줄기 + 꼭대기 거품 왕관
export function drawWGeyser(e) {
  const t = fr();
  ctx.save();
  if (e.t <= e.warn) {
    const q = e.t / e.warn, rw = 50 + 50 * q;
    ctx.fillStyle = 'rgba(14,74,154,' + (0.25 + 0.35 * q) + ')'; ctx.beginPath(); ctx.ellipse(e.x, e.y - 3, rw, 12 + 6 * q, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(58,156,255,' + (0.35 + 0.4 * q) + ')'; ctx.beginPath(); ctx.ellipse(e.x, e.y - 4, rw * 0.7, 8 + 4 * q, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 3; i++) { const p = ((t * 0.06 + i / 3) % 1); ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 * (1 - p)) + ')'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(e.x, e.y - 4, rw * p, 3 + 8 * p, 0, 0, Math.PI * 2); ctx.stroke(); }
    if (q > 0.6 && t % 6 < 3) { ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x - 30, e.y - 10); ctx.lineTo(e.x - 24, e.y - 30); ctx.moveTo(e.x + 26, e.y - 10); ctx.lineTo(e.x + 20, e.y - 34); ctx.stroke(); }
  } else {
    const k = e.t - e.warn, top = e.y - Math.min(560, k * 70) * e.sc, a = k > 24 ? Math.max(0, 1 - (k - 24) / 10) : 1, w = 74 * e.sc;
    ctx.globalAlpha = a;
    const col = (ww, c, ph) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(e.x - ww * 1.4, e.y);
      for (let y = e.y; y >= top; y -= 24) ctx.lineTo(e.x - ww * (0.85 + 0.15 * Math.sin(y * 0.045 + t * 0.8 + ph)), y);
      ctx.quadraticCurveTo(e.x, top - 50, e.x + ww * 0.9, top);
      for (let y = top; y <= e.y; y += 24) ctx.lineTo(e.x + ww * (0.85 + 0.15 * Math.sin(y * 0.05 - t * 0.8 + ph)), y);
      ctx.lineTo(e.x + ww * 1.4, e.y); ctx.closePath(); ctx.fill();
    };
    col(w * 1.25, 'rgba(58,156,255,0.35)', 1); col(w, 'rgba(58,156,255,0.85)', 0); col(w * 0.5, 'rgba(154,220,255,0.85)', 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 5;
    for (let j = 0; j < 5; j++) { const q0 = (t * 0.09 + j * 0.2) % 1, y1 = e.y - (e.y - top) * q0, y2 = Math.max(top, y1 - 60); ctx.beginPath(); ctx.moveTo(e.x + (j - 2) * w * 0.25, y1); ctx.lineTo(e.x + (j - 2) * w * 0.25, y2); ctx.stroke(); }
    for (let i = 0; i < 9; i++) { const ang = i / 9 * Math.PI * 2 + t * 0.25; ctx.fillStyle = i % 3 ? FOAM : LIGHT; ctx.beginPath(); ctx.arc(e.x + Math.cos(ang) * w * 0.9, top + Math.sin(ang) * 18 - 10, 12 + (i % 3) * 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(e.x, e.y - 4, w * 1.6, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
// 파도: 말려 있는 물마루(안쪽 빈 공간) + 몸통 띠 + 거품 테두리
export function drawWWave(e, floorY) {
  const fl = floorY != null ? floorY : floorAtX(e.x), h = e.h * e.sc, d = e.dir, t = fr(), x = e.x;
  ctx.save(); ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(58,156,255,0.35)'; ctx.beginPath(); ctx.moveTo(x - d * 260, fl); ctx.quadraticCurveTo(x - d * 140, fl - h * 0.35, x - d * 30, fl - h * 0.9); ctx.lineTo(x + d * 30, fl); ctx.closePath(); ctx.fill();
  ctx.fillStyle = WATER; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - d * 190, fl);
  ctx.quadraticCurveTo(x - d * 100, fl - h * 0.45, x - d * 15, fl - h);
  ctx.quadraticCurveTo(x + d * 65, fl - h * 1.08, x + d * 80, fl - h * 0.62);
  ctx.quadraticCurveTo(x + d * 70, fl - h * 0.42, x + d * 48, fl - h * 0.5);
  ctx.quadraticCurveTo(x + d * 30, fl - h * 0.25, x + d * 46, fl);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = DEEP; ctx.beginPath(); ctx.moveTo(x + d * 46, fl - h * 0.5); ctx.quadraticCurveTo(x + d * 18, fl - h * 0.62, x + d * 4, fl - h * 0.35); ctx.quadraticCurveTo(x + d * 26, fl - h * 0.3, x + d * 40, fl); ctx.lineTo(x + d * 46, fl); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(154,220,255,0.9)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - d * 150, fl - h * 0.15); ctx.quadraticCurveTo(x - d * 80, fl - h * 0.45, x - d * 20, fl - h * 0.72); ctx.stroke();
  ctx.fillStyle = FOAM;
  for (let i = 0; i < 7; i++) { const q = i / 6, px = x - d * 15 + d * 90 * q, py = fl - h * (1.02 - q * 0.42) + Math.sin(t * 0.5 + i) * 3; ctx.beginPath(); ctx.arc(px, py, 10 - i * 0.8, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
// 맵을 휩쓰는 쓰나미 (앞머리가 둥글게 말림 · 살짝 비쳐서 안의 사람이 어렴풋이 보임)
export function drawWTsunami(e) {
  const d = e.dir, x = e.x, t = fr(), top = GROUND - 780;
  ctx.save(); ctx.lineJoin = 'round'; ctx.globalAlpha = 0.93;
  const back = x - d * 4200;
  ctx.fillStyle = DEEP; ctx.beginPath(); ctx.moveTo(back, GROUND + 60); ctx.lineTo(back, top + 60);
  for (let i = 0; i <= 20; i++) { const px = back + (x - d * 140 - back) * i / 20; ctx.lineTo(px, top + 40 + Math.sin(i * 0.9 + t * 0.2) * 22); }
  ctx.quadraticCurveTo(x + d * 80, top - 60, x + d * 180, top + 140);
  ctx.quadraticCurveTo(x + d * 70, top + 120, x + d * 30, top + 260);
  ctx.quadraticCurveTo(x + d * 70, GROUND - 260, x + d * 30, GROUND + 60);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1a62c0'; ctx.beginPath(); ctx.moveTo(back, GROUND + 60); ctx.lineTo(back, top + 120);
  for (let i = 0; i <= 18; i++) { const px = back + (x - d * 60 - back) * i / 18; ctx.lineTo(px, top + 110 + Math.sin(i * 1.0 - t * 0.22) * 24); }
  ctx.quadraticCurveTo(x + d * 90, GROUND - 380, x + d * 20, GROUND + 60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = WATER; ctx.beginPath(); ctx.moveTo(back, GROUND + 60); ctx.lineTo(back, top + 230);
  for (let i = 0; i <= 16; i++) { const px = back + (x - back) * i / 16; ctx.lineTo(px, top + 220 + Math.sin(i * 1.1 - t * 0.25) * 26); }
  ctx.quadraticCurveTo(x + d * 60, GROUND - 300, x + d * 10, GROUND + 60); ctx.closePath(); ctx.fill();
  // 말린 앞머리 안쪽 그늘
  ctx.fillStyle = '#082e66'; ctx.beginPath(); ctx.moveTo(x + d * 150, top + 130); ctx.quadraticCurveTo(x + d * 60, top + 90, x + d * 40, top + 240); ctx.quadraticCurveTo(x + d * 90, top + 150, x + d * 150, top + 130); ctx.fill();
  ctx.strokeStyle = 'rgba(154,220,255,0.7)'; ctx.lineWidth = 8;
  for (let j = 0; j < 5; j++) { const yy = top + 320 + j * 90, sh = (t * 6 + j * 140) % 600; ctx.beginPath(); ctx.moveTo(x - d * (900 + sh), yy); ctx.quadraticCurveTo(x - d * (450 + sh * 0.5), yy - 40 + Math.sin(t * 0.2 + j) * 20, x - d * 30, yy + 10); ctx.stroke(); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = FOAM;
  for (let i = 0; i < 30; i++) {
    const px = x - d * (i * 36 - 70) + Math.sin(i * 7 + t * 0.4) * 10, py = top + 30 + Math.sin(i * 1.7 + t * 0.3) * 26 + (i < 6 ? i * 24 : 0);
    ctx.beginPath(); ctx.arc(px, py, 12 + (i % 4) * 5, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.arc(x + d * (30 + Math.sin(i + t * 0.5) * 30), GROUND - i * 60, 14 + (i % 3) * 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// ---------------------------------------------------------------- 쓰나미 탈출 화면 (상대만 보임)
const ARROW = { left: '←', right: '→', up: '↑', down: '↓' };
const PADDIR = { left: '십자 ←', right: '십자 →', up: '십자 ↑', down: '십자 ↓' };
function arrowBox(x, y, s, dir, state, alpha) {
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  ctx.fillStyle = state === 'cur' ? '#ffe23c' : state === 'miss' ? '#ff4a3a' : state === 'pop' ? '#7ee08a' : 'rgba(10,26,58,0.88)';
  rrect(x - s / 2, y - s / 2, s, s, s * 0.18); ctx.fill();
  ctx.lineWidth = state === 'cur' ? 6 : 3; ctx.strokeStyle = state === 'cur' || state === 'pop' ? '#ffffff' : '#6ac8ff'; ctx.stroke();
  ctx.font = '900 ' + Math.round(s * 0.66) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = state === 'cur' || state === 'pop' ? '#0a1a3a' : '#ffffff'; ctx.fillText(ARROW[dir], x, y + 2);
  ctx.globalAlpha = 1;
}
// 물이 차오르거나 빠지는 화면 전환 (q: 0 = 물 없음, 1 = 화면 가득)
function wipe(q) {
  const t = fr(), top = H - (H + 120) * q;
  ctx.fillStyle = 'rgba(14,74,154,0.55)'; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, top - 40 + Math.sin(x * 0.012 + t * 0.2) * 30); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = WATER; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, top + Math.sin(x * 0.01 - t * 0.25) * 34); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = FOAM; for (let x = 0; x <= W; x += 70) { ctx.beginPath(); ctx.arc(x + (t * 5) % 70, top + Math.sin((x + (t * 5) % 70) * 0.01 - t * 0.25) * 34, 14, 0, Math.PI * 2); ctx.fill(); }
}
export function drawTsunamiView() {
  const T = game.tsunami; if (!T) return;
  if (T.t < TS_WIPE_IN && !T.done) { const q = T.t / TS_WIPE_IN; wipe(q * q * (3 - 2 * q)); return; }
  if (T.done && T.outT >= TS_OUT_SHOW) { const q = 1 - (T.outT - TS_OUT_SHOW) / (TS_OUT_END - TS_OUT_SHOW); wipe(q * q * (3 - 2 * q)); return; }
  const t = fr(), v = game.f[T.v]; if (!v) return;
  const shake = T.fb === 'miss' && T.fbT > 0 ? Math.sin(T.fbT * 2.3) * 14 : 0;
  ctx.save(); ctx.translate(shake, 0);
  // 하늘 (폭풍) · 번개
  ctx.fillStyle = '#081a3a'; ctx.fillRect(-40, 0, W + 80, H);
  if (t % 170 < 4) { ctx.fillStyle = 'rgba(200,230,255,0.25)'; ctx.fillRect(-40, 0, W + 80, H); }
  ctx.fillStyle = '#0e2a5a'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(((i * 470 - t * 3) % (W + 600)) - 200, 140 + (i % 2) * 60, 320, 70, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = 'rgba(154,220,255,0.25)'; ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) { const rx = (i * 97 + t * 22) % (W + 200) - 100, ry = (i * 211 + t * 30) % H; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 18, ry + 40); ctx.stroke(); }
  // 뒤쪽 파도 층
  [['#0e3a7a', 640, 0.6, 60], ['#14529e', 720, 1.1, 50], ['#1e6ac8', 800, 1.8, 44]].forEach(([c, y0, spd, amp], li) => {
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-40, H);
    for (let x = -40; x <= W + 40; x += 40) ctx.lineTo(x, y0 + Math.sin(x * 0.006 + t * 0.05 * spd + li) * amp);
    ctx.lineTo(W + 40, H); ctx.closePath(); ctx.fill();
  });
  // 휩쓸리는 상대 (가운데 · 빙글빙글 · 맞히면 허우적)
  const cx = W / 2 + Math.sin(t * 0.05) * 140, cy = 600 + Math.sin(t * 0.09) * 40 - (T.kick > 0 ? T.kick * 3 : 0);
  const pose = T.done ? 'JUMP' : T.kick > 0 ? (T.kick % 6 < 3 ? 'SKY' : 'ARMS_OUT') : 'AIRHIT';
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(T.done ? 0 : Math.sin(t * 0.07) * 0.9 + t * 0.02 - (T.kick > 0 ? 0.4 : 0));
  drawFigureAt(pose, 0, 160, 1.25, viewColor(v), 1, null, true, v.key);
  ctx.restore();
  for (let i = 0; i < 6; i++) { const bx = cx + Math.sin(t * 0.1 + i * 2) * 120, by = cy - ((t * 3 + i * 60) % 360) + 100; ctx.strokeStyle = 'rgba(220,245,255,0.7)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(bx, by, 6 + i % 3 * 3, 0, Math.PI * 2); ctx.stroke(); }
  // 앞쪽 큰 물마루 + 거품
  ctx.fillStyle = WATER; ctx.beginPath(); ctx.moveTo(-40, H);
  for (let x = -40; x <= W + 40; x += 30) ctx.lineTo(x, 790 + Math.sin(x * 0.009 - t * 0.12) * 46);
  ctx.lineTo(W + 40, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = FOAM;
  for (let i = 0; i < 34; i++) { const fx = (i * 61 - t * 6) % (W + 120) - 60, fy = 790 + Math.sin(fx * 0.009 - t * 0.12) * 46 - 6; ctx.beginPath(); ctx.arc(fx, fy, 10 + (i % 3) * 6, 0, Math.PI * 2); ctx.fill(); }
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + t * 0.03; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 260, cy + Math.sin(a) * 200, 8 + (i % 3) * 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.restore();

  // 안내
  const name = (DEFS[v.key] && DEFS[v.key].name) || '';
  outlinedText('🌊 쓰나미에 휩쓸렸다!', W / 2, 262, 74, '#ffffff', '#06224a', 'center');
  ctx.font = '900 32px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#9adcff';
  ctx.fillText('플레이어' + (T.v + 1) + (name ? ' (' + name + ')' : '') + ' · 화살표를 순서대로 눌러 탈출! · 틀리면 문제가 하나 늘어나요', W / 2, 330);

  if (!T.done) {
    // 탈출 게이지
    const tot = T.ok + T.seq.length, pr = tot ? T.ok / tot : 0, bw = 700, bx = W / 2 - bw / 2, by = 372;
    ctx.fillStyle = 'rgba(4,14,34,0.7)'; rrect(bx - 6, by - 6, bw + 12, 30, 15); ctx.fill();
    ctx.fillStyle = '#2a8a4a'; rrect(bx, by, Math.max(18, bw * pr), 18, 9); ctx.fill();
    ctx.fillStyle = '#7ee08a'; rrect(bx, by, Math.max(18, bw * pr), 8, 4); ctx.fill();
    // 문제 (방향 화살표 줄 · 개수에 맞춰 크기 조절)
    const n = T.seq.length, gap = 12, s = Math.max(66, Math.min(116, Math.floor((W - 240 - (n - 1) * gap) / Math.max(1, n)))), tw = n * s + (n - 1) * gap, x0 = W / 2 - tw / 2 + s / 2, y = 852;
    ctx.fillStyle = 'rgba(4,14,34,0.6)'; rrect(W / 2 - tw / 2 - 30, y - s / 2 - 56, tw + 60, s + 100, 22); ctx.fill();
    ctx.font = '900 30px ' + FONT; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.fillText('남은 문제 ' + n + '개' + (T.miss ? '  ·  틀림 ' + T.miss : ''), W / 2, y - s / 2 - 28);
    for (let i = 0; i < n; i++) {
      const pul = i === 0 ? Math.sin(t * 0.3) * 6 : 0, last = i === n - 1 && T.addT > 0;
      const ox = last ? T.addT * 40 : 0;
      arrowBox(x0 + i * (s + gap) + ox, y, s + pul, T.seq[i], i === 0 ? (T.fb === 'miss' && T.fbT > 0 ? 'miss' : 'cur') : last ? 'miss' : 'n', last ? 1 - T.addT / 14 : 1);
    }
    // 맞힌 칸은 위로 튀어 오르며 사라짐
    T.pops.forEach((p) => { const q = p.t / 18; arrowBox(x0 - s - gap * 0.5 + 20 * q, y - 120 * q - 30 * Math.sin(q * Math.PI), s * (1 + 0.3 * q), p.dir, 'pop', 1 - q); });
    if (tsHuman(T)) {
      const dir = T.seq[0], kb = keyLabel(BIND[T.v][dir], true);
      ctx.font = '700 26px ' + FONT; ctx.fillStyle = '#ffe23c'; ctx.textAlign = 'center';
      ctx.fillText('키보드 ' + kb + '  ·  패드 스틱/' + PADDIR[dir], Math.max(260, x0), y + s / 2 + 30);
    }
  }
  if (T.fbT > 0) {
    if (T.fb === 'miss') { ctx.fillStyle = 'rgba(255,40,30,' + (T.fbT / 14 * 0.35) + ')'; ctx.fillRect(0, 0, W, H); outlinedText('틀렸다! 문제 +1', W / 2, 690, 70, '#ff4a3a', '#2a0000', 'center'); }
    else if (T.fb === 'ok') { ctx.strokeStyle = 'rgba(126,224,138,' + (T.fbT / 10) + ')'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(cx, cy, 300 - T.fbT * 10, 0, Math.PI * 2); ctx.stroke(); }
  }
  if (T.done) { const q = Math.min(1, T.outT / 8); outlinedText(T.timeout ? '겨우 빠져나왔다…' : '탈출!', W / 2, 600, Math.round(90 + 60 * q), '#ffe23c', '#06224a', 'center'); }
}
