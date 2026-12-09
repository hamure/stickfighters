// 봄버 그리기: 폭탄 머리 + 불붙은 심지 · 폭죽 로켓 · 굴러가는 폭탄 · 연쇄 폭발 · 핵폭탄
import { game } from '../game/state.js';
import { ctx, outlinedText } from '../gfx/ctx.js';
import { GROUND, H, W } from '../core/const.js';
import { NUKE_WAIT } from '../game/bomber.js';

const INK = '#161616';
function spark(x, y, s) {
  const f = game.frame || 0, n = 8;
  ctx.fillStyle = f % 4 < 2 ? '#ffd23c' : '#ff6a1e'; ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 + f * 0.4, r = (i % 2 ? 0.4 : 1) * s * (0.8 + 0.3 * Math.sin(f * 0.9 + i)); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, s * 0.3, 0, Math.PI * 2); ctx.fill();
}
// 머리: 검은 폭탄 모양 + 하이라이트 + 눈 + 심지
export function drawBomberLook(pts, k, face) {
  const hx = pts[4], hy = pts[5], f = face || 1;
  ctx.save(); ctx.translate(hx, hy); ctx.scale(f * k, k); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = '#2a2a30'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 29, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-12, -12, 9, 5, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(10, -2, 4, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(21, -2, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a7a86'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-9, -26); ctx.lineTo(7, -26); ctx.lineTo(6, -36); ctx.lineTo(-8, -36); ctx.closePath(); ctx.fill(); ctx.stroke();
  const sw = Math.sin((game.frame || 0) * 0.15) * 4;
  ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-1, -36); ctx.quadraticCurveTo(-4, -60, -22 + sw, -64); ctx.stroke();
  ctx.strokeStyle = '#c8a060'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-1, -36); ctx.quadraticCurveTo(-4, -60, -22 + sw, -64); ctx.stroke();
  spark(-24 + sw, -66, 13);
  ctx.restore();
}
export function drawBRocket(e) {
  const a = Math.atan2(e.vy, e.vx);
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a); ctx.lineJoin = 'round';
  const fl = 14 + Math.min(30, e.sp * 1.2);
  ctx.fillStyle = (game.frame || 0) % 4 < 2 ? '#ffd23c' : '#ff6a1e'; ctx.beginPath(); ctx.moveTo(-18, -6); ctx.lineTo(-18 - fl, 0); ctx.lineTo(-18, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8321e'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-18, -8); ctx.lineTo(14, -8); ctx.lineTo(26, 0); ctx.lineTo(14, 8); ctx.lineTo(-18, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-10, -8, 6, 16); ctx.fillRect(2, -8, 6, 16);
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-34, 3); ctx.stroke();
  ctx.restore();
}
export function drawBBomb(e) {
  const blink = e.fuse < 45 && Math.floor(e.fuse / 5) % 2 === 0;
  ctx.save(); ctx.translate(e.x, e.y); ctx.lineCap = 'round';
  ctx.fillStyle = blink ? '#c82a1e' : '#22222a'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.rotate(e.rot);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-e.r * 0.35, -e.r * 0.35, e.r * 0.3, e.r * 0.18, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(-e.rot);
  ctx.strokeStyle = '#c8a060'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -e.r); ctx.quadraticCurveTo(4, -e.r - 12, -6, -e.r - 18); ctx.stroke();
  spark(-6, -e.r - 20, 9);
  ctx.restore();
}
export function drawBBlast(e) {
  const q = e.t / 22, r = e.r * (0.4 + q * 0.8);
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - q) * 0.8; ctx.fillStyle = '#ff6a1e'; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = Math.max(0, 1 - q * 1.4); ctx.fillStyle = '#ffd23c'; ctx.beginPath(); ctx.arc(e.x, e.y, r * 0.65, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(e.x, e.y, r * 0.3 * Math.max(0, 1 - q * 2), 0, Math.PI * 2); ctx.fill();
  ctx.restore(); ctx.globalAlpha = 1;
}
export function drawBNuke(e) {
  if (e.ph === 'fall') {
    ctx.save(); ctx.translate(e.x, e.y); ctx.lineJoin = 'round';
    ctx.fillStyle = '#5a6a3a'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-40, -150); ctx.lineTo(-70, -200); ctx.lineTo(70, -200); ctx.lineTo(40, -150); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -60, 55, 110, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd23c'; ctx.beginPath(); ctx.arc(0, -60, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 3; ctx.beginPath(); ctx.moveTo(0, -60); ctx.arc(0, -60, 22, a - 0.5, a + 0.5); ctx.closePath(); ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, -60, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (e.ph === 'boom') {
    const q = Math.min(1, e.bt / 40), fade = Math.max(0, 1 - Math.max(0, e.bt - 50) / 40);
    ctx.save(); ctx.globalAlpha = fade;
    ctx.fillStyle = '#8a4a2a'; ctx.beginPath(); ctx.moveTo(e.x - 60 - 30 * q, GROUND); ctx.lineTo(e.x - 40, GROUND - 380 * q); ctx.lineTo(e.x + 40, GROUND - 380 * q); ctx.lineTo(e.x + 60 + 30 * q, GROUND); ctx.closePath(); ctx.fill();
    [[0, -420, 220, '#ff6a1e'], [-150, -380, 140, '#ff8a2a'], [150, -380, 140, '#ff8a2a'], [0, -470, 160, '#ffd23c'], [-80, -500, 100, '#ffe9a0'], [90, -500, 100, '#ffe9a0']].forEach(([dx, dy, r, c]) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(e.x + dx * q, GROUND + dy * q, r * q, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#ffb41e'; ctx.globalAlpha = fade * 0.6; ctx.beginPath(); ctx.ellipse(e.x, GROUND - 10, 600 * q, 60 * q, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1;
  }
}
// 화면 전체: 경보 중엔 붉게 깜빡이고, 터지면 하얗게
export function drawNukeFx() {
  const e = game.ents.find((x) => x.type === 'bnuke' && !x.dead); if (!e) return;
  if (e.ph === 'count' || e.ph === 'fall') {
    const pul = (Math.sin(e.t * 0.25) + 1) / 2;
    ctx.fillStyle = '#ff1e1e'; ctx.globalAlpha = 0.1 + 0.2 * pul; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    const left = Math.max(0, Math.ceil((NUKE_WAIT - e.t) / 60));
    outlinedText('☢ 핵폭탄 ' + left + '초', W / 2, H - 150, 54, '#ffe23c', '#5a0000', 'center');
  } else if (e.bt < 40) {
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = Math.max(0, 1 - e.bt / 40); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  }
}
