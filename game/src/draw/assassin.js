// 어쌔신 그리기: 귀 무전기 · 칼 · 권총 · 소총 · 미니건 · 던진 칼 · 박힌 칼 · 총알 · 떨어지는 칼(표시) · 베기 · 총알 궤적
import { game } from '../game/state.js';
import { ctx } from '../gfx/ctx.js';
import { floorAtX } from '../game/fighter.js';

const INK = '#0c0c10', STEEL = '#c8ccd6', DARK = '#2a2c34', GUNM = '#3a3d46';
const fr = () => game.frame || 0;

// 머리: 귀에 건 작은 무전기 (깜빡이는 불빛 · 짧은 안테나 · 입가로 오는 마이크)
export function drawAssassinLook(pts, k, face) {
  const hx = pts[4], hy = pts[5], f = face || 1, t = fr();
  ctx.save(); ctx.translate(hx, hy); ctx.scale(f * k, k); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 귀 뒤쪽(얼굴 반대편)에 무전기
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-4, -2); ctx.quadraticCurveTo(4, 14, 16, 16); ctx.stroke();      // 마이크 선
  ctx.fillStyle = '#5a5e6a'; ctx.beginPath(); ctx.arc(17, 16, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = DARK; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.rect(-14, -12, 13, 20); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4a4e5a'; ctx.fillRect(-12, -9, 9, 3);
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-11, -12); ctx.lineTo(-15, -30); ctx.stroke();                    // 안테나
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-15, -31, 2.5, 0, Math.PI * 2); ctx.fill();
  const on = t % 50 < 6;
  ctx.fillStyle = on ? '#ff3a3a' : '#5a1010'; ctx.beginPath(); ctx.arc(-7.5, 3, 2.6, 0, Math.PI * 2); ctx.fill();
  if (on) { ctx.fillStyle = 'rgba(255,60,60,0.35)'; ctx.beginPath(); ctx.arc(-7.5, 3, 6, 0, Math.PI * 2); ctx.fill(); }
  // 눈: 가늘게 빛나는 붉은 눈
  ctx.strokeStyle = '#ff3a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(22, -8); ctx.stroke();
  ctx.restore();
}

// 무기 (drawWeapon 에서 부름): hx,hy = 손 · dx,dy = 팔 방향 · 아래쪽 방향(qx,qy)
export function drawAWeapon(w, hx, hy, dx, dy) {
  let qx = -dy, qy = dx; if (qy < 0) { qx = -qx; qy = -qy; }   // 화면 아래쪽을 향하는 수직 방향
  const P = (a, b) => [hx + dx * a + qx * b, hy + dy * a + qy * b];
  const poly = (arr, fill, lw) => { ctx.beginPath(); arr.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw || 3; ctx.strokeStyle = INK; ctx.stroke(); };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (w === 'knife') {
    poly([P(-16, -5), P(8, -5), P(8, 5), P(-16, 5)], DARK, 3);                          // 손잡이
    poly([P(8, -11), P(12, -11), P(12, 11), P(8, 11)], '#5a5e6a', 2);                   // 코등이
    poly([P(12, -7), P(74, -3), P(90, 4), P(12, 7)], STEEL, 3);                         // 칼날
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); const a = P(18, -3), b = P(70, -1); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  } else if (w === 'pistol') {
    poly([P(-6, -12), P(44, -12), P(44, 0), P(-6, 0)], GUNM, 3);                        // 몸통
    poly([P(0, 0), P(12, 0), P(6, 20), P(-6, 18)], '#1e1e24', 3);                       // 손잡이
    poly([P(44, -9), P(56, -9), P(56, -3), P(44, -3)], '#1e1e24', 2);                   // 소음기 끝
    ctx.fillStyle = '#9aa0ac'; const s1 = P(10, -10); ctx.fillRect(s1[0] - 2, s1[1] - 2, 4, 4);
  } else if (w === 'rifle') {
    poly([P(-70, -8), P(-20, -10), P(-20, 8), P(-74, 14)], '#3a2a1e', 3);               // 개머리판
    poly([P(-20, -12), P(80, -10), P(80, 2), P(-20, 4)], GUNM, 3);                      // 몸통
    poly([P(80, -8), P(170, -7), P(170, -2), P(80, -2)], '#1e1e24', 2.5);               // 총열
    poly([P(10, -14), P(60, -14), P(60, -24), P(10, -24)], '#1e1e24', 2.5);             // 조준경
    ctx.fillStyle = '#7ad0ff'; const l = P(58, -19); ctx.beginPath(); ctx.arc(l[0], l[1], 3.5, 0, Math.PI * 2); ctx.fill();
    poly([P(18, 4), P(30, 4), P(26, 24), P(14, 22)], '#1e1e24', 2.5);                   // 탄창
  } else if (w === 'minigun') {
    const sp = fr() * 0.9;
    poly([P(-40, -26), P(40, -26), P(40, 26), P(-40, 26)], '#4a4e58', 3.5);             // 몸통
    poly([P(-30, 26), P(-6, 26), P(-14, 46), P(-34, 44)], '#1e1e24', 3);                // 손잡이
    poly([P(40, -18), P(200, -16), P(200, 16), P(40, 18)], '#2a2c34', 3);               // 총열 묶음
    ctx.strokeStyle = '#8a909c'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) { const o = Math.sin(sp + i * 2.1) * 12; const a = P(44, o), b = P(198, o); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    poly([P(196, -20), P(206, -20), P(206, 20), P(196, 20)], '#5a5e6a', 2.5);           // 총구 고리
    poly([P(120, -20), P(130, -20), P(130, 20), P(120, 20)], '#5a5e6a', 2.5);
    ctx.strokeStyle = '#c8962a'; ctx.lineWidth = 5;                                     // 탄띠
    ctx.beginPath(); const c0 = P(-20, 26), c1 = P(-60, 70), c2 = P(-90, 50); ctx.moveTo(c0[0], c0[1]); ctx.quadraticCurveTo(c1[0], c1[1], c2[0], c2[1]); ctx.stroke();
    ctx.fillStyle = '#ffd23c'; for (let i = 0; i < 4; i++) { const q = P(-30 - i * 14, 40 + i * 6); ctx.fillRect(q[0] - 3, q[1] - 3, 6, 6); }
  }
}

function knifeShape(len) {
  ctx.fillStyle = DARK; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.rect(-len * 0.5, -5, len * 0.32, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = STEEL; ctx.beginPath(); ctx.moveTo(-len * 0.16, -7); ctx.lineTo(len * 0.38, -3); ctx.lineTo(len * 0.5, 4); ctx.lineTo(-len * 0.16, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
}
export function drawAKnife(e) {
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot); knifeShape(90); ctx.restore();
  ctx.strokeStyle = 'rgba(200,204,214,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, 34, e.rot - 0.8, e.rot); ctx.stroke();
}
export function drawAKStuck(e) {
  ctx.save(); ctx.globalAlpha = Math.min(1, (90 - e.t) / 20); ctx.translate(e.x, e.y + 6); ctx.rotate(Math.PI / 2 + (e.dir || 0) * 0.5); knifeShape(90); ctx.restore(); ctx.globalAlpha = 1;
}
export function drawABullet(e) {
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,220,120,0.4)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - e.vx * 1.6, e.y); ctx.stroke();
  ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - e.vx * 1.1, e.y); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(e.x, e.y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
export function drawAKFall(e) {
  if (e.ph === 'up') { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot); knifeShape(80); ctx.restore(); return; }
  // 떨어질 자리 표시 (빨간 X · 점점 진해짐)
  const q = e.ph === 'wait' ? Math.min(1, e.t / e.wait) : 1;
  drawMark(e.tx, q);
  if (e.ph === 'fall') { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(Math.PI / 2); knifeShape(90); ctx.restore(); ctx.strokeStyle = 'rgba(200,204,214,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x, e.y - 60); ctx.lineTo(e.x, e.y - 180); ctx.stroke(); }
}
function drawMark(x, q) {
  const y = floorAtX(x), s = 18 + 8 * q, t = fr();
  ctx.save(); ctx.globalAlpha = 0.4 + 0.5 * q * (0.7 + 0.3 * Math.sin(t * 0.5));
  ctx.strokeStyle = '#ff2a2a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - s, y - 4 - s * 0.3); ctx.lineTo(x + s, y - 4 + s * 0.3); ctx.moveTo(x + s, y - 4 - s * 0.3); ctx.lineTo(x - s, y - 4 + s * 0.3); ctx.stroke();
  ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y - 4, s * 1.5, s * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
export function drawASlashFx(e) {
  const q = e.t / 12, a = e.a, r = e.r;
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a); ctx.lineCap = 'round';
  ctx.globalAlpha = 1 - q;
  ctx.strokeStyle = 'rgba(255,60,60,0.6)'; ctx.lineWidth = 22 * (1 - q * 0.5); ctx.beginPath(); ctx.moveTo(-r, -6); ctx.quadraticCurveTo(0, -30, r, -6); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8 * (1 - q * 0.5); ctx.beginPath(); ctx.moveTo(-r, -6); ctx.quadraticCurveTo(0, -30, r, -6); ctx.stroke();
  ctx.restore(); ctx.globalAlpha = 1;
}
export function drawATracer(e) {
  const q = e.t / e.max;
  ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha = 1 - q;
  if (e.big) { ctx.strokeStyle = 'rgba(255,220,120,0.5)'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(e.x0, e.y0); ctx.lineTo(e.x1, e.y1); ctx.stroke(); }
  ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = e.big ? 6 : 3; ctx.beginPath(); ctx.moveTo(e.x0, e.y0); ctx.lineTo(e.x1, e.y1); ctx.stroke();
  ctx.restore(); ctx.globalAlpha = 1;
}
