// 캐릭터 편집기 확장 그리기: 부위별 색·굵기 몸 · 옷(뼈에 붙는 그림) · 얼굴 · 머리카락
//  · 새 기술(덫·반사막·필살 빔·메테오) · 집중 연출 · 훈련장 히트박스/안내
import { DEFS } from '../data/characters.js';
import { BONES } from '../chars/charx.js';
import { game } from '../game/state.js';
import { ctx, outlinedText } from '../gfx/ctx.js';
import { W, H } from '../core/const.js';

const lookX = (key) => { const d = DEFS[key]; return d && d.look; };
function seg(p, idx, col, lw) {
  ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(p[idx[0]], p[idx[0] + 1]); for (let i = 1; i < idx.length; i++) ctx.lineTo(p[idx[i]], p[idx[i] + 1]); ctx.stroke();
}
// 몸 (편집한 캐릭터는 부위별 색 · 굵기) — 아니면 null 을 돌려줘서 원래 그리기
export function drawBodyLook(key, p, col, lw, k, flashing, hm) {
  const L = lookX(key); if (!L) return false;
  const P = L.parts || {}, any = P.body || P.arms || P.legs || P.head || P.skin;
  if (!any && (L.thick || 7) === 7) return false;
  const w = lw * (L.thick || 7) / 7, c = (x) => (flashing ? col : x || col);
  seg(p, [0, 14, 16], c(P.legs), w); seg(p, [0, 18, 20], c(P.legs), w);
  seg(p, [0, 2], c(P.body), w);
  seg(p, [2, 6, 8], c(P.arms), w); seg(p, [2, 10, 12], c(P.arms), w);
  ctx.strokeStyle = c(P.head); ctx.lineWidth = w;
  ctx.beginPath(); ctx.arc(p[4], p[5], 28 * (k || 1) * (hm || 1), 0, Math.PI * 2); ctx.fillStyle = P.skin || '#fff'; ctx.fill(); ctx.stroke();
  return true;
}
export function lineWidthFor(key, lw) { const L = lookX(key); return lw * ((L && L.thick) || 7) / 7; }
export function ghostColor(key, def) { const L = lookX(key); return (L && L.ghost) || def; }
// 옷: 그림 하나하나가 가장 가까운 뼈에 붙어서 같이 움직임 (u = 뼈 길이 비율, v = 뼈에서 떨어진 거리)
export function drawClothes(key, p, k, face) {
  const L = lookX(key), sh = L && L.clothes && L.clothes.shapes; if (!sh || !sh.length) return;
  drawBoneShapes(sh, p, k, face);
}
export function drawBoneShapes(sh, p, k, face) {
  const a0 = ctx.globalAlpha;
  for (const s of sh) {
    const b = BONES[s.b] || BONES[0], ox = p[b[0]], oy = p[b[0] + 1], dx = p[b[1]] - ox, dy = p[b[1] + 1] - oy, Lb = Math.hypot(dx, dy) || 1;
    const ux = dx / Lb, uy = dy / Lb, nx = -uy * (face || 1), ny = ux * (face || 1), kk = k || 1;
    ctx.globalAlpha = a0 * (s.a == null ? 1 : s.a);
    ctx.beginPath();
    for (let i = 0; i < s.p.length; i += 2) {
      const u = s.p[i] * Lb, v = s.p[i + 1] * kk, x = ox + ux * u + nx * v, y = oy + uy * u + ny * v;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    if (s.c) ctx.closePath();
    if (s.f && s.c) { ctx.fillStyle = s.f; ctx.fill(); }
    if (s.s && s.w > 0) { ctx.strokeStyle = s.s; ctx.lineWidth = s.w * kk; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  ctx.globalAlpha = a0;
}
// 얼굴 · 머리카락 (머리 반지름 28)
export function drawFaceHair(key, p, k, face) {
  const L = lookX(key); if (!L || (L.face === 'none' && L.hair === 'none')) return;
  const hx = p[4], hy = p[5], f = face || 1;
  ctx.save(); ctx.translate(hx, hy); ctx.scale(f * (k || 1), k || 1); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  drawHair(L.hair, L.hairColor || '#222');
  drawFace(L.face);
  ctx.restore();
}
function dot(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function line(pts, w, c) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); }
function drawFace(kind) {
  const K = '#161616';
  if (kind === 'dots') { dot(8, -4, 3.5, K); dot(20, -4, 3.5, K); }
  else if (kind === 'angry') { dot(9, -2, 3, K); dot(20, -2, 3, K); line([[3, -12], [13, -7]], 3, K); line([[25, -11], [16, -7]], 3, K); line([[10, 12], [20, 10]], 2.5, K); }
  else if (kind === 'happy') { line([[5, -2], [9, -7], [13, -2]], 3, K); line([[16, -2], [20, -7], [24, -2]], 3, K); ctx.strokeStyle = K; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(15, 6, 7, 0.2, Math.PI - 0.2); ctx.stroke(); }
  else if (kind === 'cool') { ctx.fillStyle = K; ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(28, -10); ctx.lineTo(26, 0); ctx.lineTo(16, 2); ctx.lineTo(13, -4); ctx.lineTo(10, 2); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); line([[-6, -9], [-26, -6]], 3, K); }
  else if (kind === 'mask') { ctx.fillStyle = '#2a2a32'; ctx.beginPath(); ctx.moveTo(-27, 2); ctx.lineTo(27, 2); ctx.lineTo(24, 18); ctx.quadraticCurveTo(0, 30, -24, 18); ctx.closePath(); ctx.fill(); dot(10, -6, 3, K); dot(21, -6, 3, K); }
  else if (kind === 'cyclops') { dot(14, -4, 9, '#ffffff'); ctx.strokeStyle = K; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(14, -4, 9, 0, Math.PI * 2); ctx.stroke(); dot(17, -4, 4, K); }
  else if (kind === 'visor') { ctx.fillStyle = '#22d0f0'; ctx.strokeStyle = K; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-4, -12); ctx.lineTo(28, -12); ctx.lineTo(27, 0); ctx.lineTo(-4, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); line([[2, -8], [14, -8]], 2, 'rgba(255,255,255,0.8)'); }
}
function drawHair(kind, c) {
  const K = '#161616';
  ctx.fillStyle = c; ctx.strokeStyle = K; ctx.lineWidth = 2.5;
  if (kind === 'spiky') { ctx.beginPath(); ctx.moveTo(-28, -6); [[-34, -26], [-20, -24], [-22, -46], [-6, -32], [0, -54], [8, -32], [22, -46], [18, -24], [32, -24], [28, -6]].forEach((q) => ctx.lineTo(q[0], q[1])); ctx.quadraticCurveTo(0, -24, -28, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (kind === 'long') { ctx.beginPath(); ctx.moveTo(26, -10); ctx.quadraticCurveTo(10, -40, -20, -28); ctx.quadraticCurveTo(-40, -10, -36, 40); ctx.lineTo(-22, 46); ctx.quadraticCurveTo(-24, 0, -10, -14); ctx.quadraticCurveTo(10, -22, 26, -10); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (kind === 'mohawk') { ctx.beginPath(); ctx.moveTo(-18, -22); [[-24, -50], [-10, -40], [-6, -62], [4, -42], [12, -58], [16, -36], [26, -44], [20, -22]].forEach((q) => ctx.lineTo(q[0], q[1])); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (kind === 'bun') { ctx.beginPath(); ctx.arc(-6, -30, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-28, -6); ctx.quadraticCurveTo(-4, -40, 28, -8); ctx.quadraticCurveTo(0, -20, -28, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (kind === 'cap') { ctx.beginPath(); ctx.moveTo(-29, -6); ctx.quadraticCurveTo(-26, -38, 4, -36); ctx.quadraticCurveTo(28, -34, 30, -8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(24, -10); ctx.lineTo(54, -6); ctx.lineTo(50, 0); ctx.lineTo(22, -2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (kind === 'afro') { for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI, r = 30; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.95, -6 + Math.sin(a) * r * 0.9, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.arc(0, -14, 26, Math.PI, 0); ctx.fill(); }
  else if (kind === 'pony') { ctx.beginPath(); ctx.moveTo(-28, -6); ctx.quadraticCurveTo(-4, -40, 28, -8); ctx.quadraticCurveTo(0, -20, -28, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); const sw = Math.sin((game.frame || 0) * 0.2) * 6; ctx.beginPath(); ctx.moveTo(-26, -16); ctx.quadraticCurveTo(-56, -10 + sw, -50, 34 + sw); ctx.quadraticCurveTo(-40, 6, -22, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
}

// ---------------------------------------------------------------- 새 기술 그리기
export function drawCTrap(e) {
  const sk = e.sk, armed = e.t >= 24, bl = armed && Math.floor((game.frame || 0) / 12) % 2 === 0;
  ctx.globalAlpha = armed ? 0.9 : 0.5; ctx.fillStyle = sk.color; ctx.strokeStyle = '#161616'; ctx.lineWidth = 4;
  ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI + i / 7 * Math.PI, r = e.r * (i % 2 ? 0.6 : 1); ctx.lineTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.7); } ctx.closePath(); ctx.fill(); ctx.stroke();
  if (bl) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(e.x, e.y - e.r * 0.3, 5, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;
}
export function drawCReflect(e) {
  const a = Math.min(1, e.t / 5) * Math.max(0, 1 - Math.max(0, e.t - e.max + 10) / 10);
  ctx.save(); ctx.globalAlpha = 0.22 * a; ctx.fillStyle = e.sk.color; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.8 * a; ctx.strokeStyle = e.sk.color; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 0.85, (game.frame || 0) * 0.1, (game.frame || 0) * 0.1 + 1.6); ctx.stroke();
  ctx.restore(); ctx.globalAlpha = 1;
}
export function drawCSuper(e) {
  if (e.sx.kind !== 'beam' || e.bx == null || e.t < 1) return;
  const o = game.f[e.owner], dir = o ? o.facing : 1, h = 150 * (o ? o.sc : 1), pul = 1 + 0.12 * Math.sin(e.t * 0.8), x1 = dir > 0 ? W + 50 : -50;
  const fade = Math.max(0, Math.min(1, (110 - e.t) / 10)) * Math.min(1, e.t / 4);
  ctx.save(); ctx.globalAlpha = fade;
  [[h * pul, e.sx.color, 0.45], [h * 0.62 * pul, e.sx.color, 0.9], [h * 0.3, '#ffffff', 1]].forEach(([hh, c, a]) => {
    ctx.globalAlpha = fade * a; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(e.bx, e.by - hh / 2); ctx.lineTo(x1, e.by - hh / 2); ctx.lineTo(x1, e.by + hh / 2); ctx.lineTo(e.bx, e.by + hh / 2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(e.bx, e.by, hh * 0.6, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore(); ctx.globalAlpha = 1;
}
export function drawCMeteor(e) {
  if (e.delay > 0) return;
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
  ctx.fillStyle = e.c; ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.arc(0, 0, e.r * 1.5, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#5a3a2a'; ctx.strokeStyle = '#161616'; ctx.lineWidth = 5; ctx.beginPath();
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = e.r * (i % 2 ? 0.8 : 1); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = e.c; ctx.beginPath(); ctx.arc(-8, -6, e.r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// 필살기 집중 연출: 검은 띠 + 집중선 (화면 좌표)
export function drawFocusFx() {
  const F = game.focus; if (!F) return;
  if (!game.ents.some((e) => e.type === 'csuper' && !e.dead)) { game.focus = null; return; }
  const a = Math.min(1, F.t / 8), bar = 90 * a;
  ctx.fillStyle = '#000'; ctx.globalAlpha = 0.85; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
  ctx.globalAlpha = 0.35 * a; ctx.strokeStyle = F.c || '#ffffff'; ctx.lineWidth = 6;
  const fr = game.frame || 0;
  for (let i = 0; i < 26; i++) {
    const an = i / 26 * Math.PI * 2 + (fr % 7) * 0.04, r0 = 420 + ((i * 53 + fr * 11) % 120), r1 = 1600;
    ctx.beginPath(); ctx.moveTo(F.x + Math.cos(an) * r0, F.y + Math.sin(an) * r0); ctx.lineTo(F.x + Math.cos(an) * r1, F.y + Math.sin(an) * r1); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
// 훈련장: 히트박스(파랑 = 맞는 곳, 빨강 = 공격 판정)
export function drawTrainingWorld(hurtbox, moveBox) {
  const tr = game.training; if (!tr || !tr.boxes) return;
  game.f.forEach((f) => {
    if (!f) return;
    const hb = hurtbox(f);
    if (hb) { ctx.globalAlpha = 0.25; ctx.fillStyle = '#3a8aff'; ctx.fillRect(hb[0], hb[1], hb[2], hb[3]); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#3a8aff'; ctx.lineWidth = 3; ctx.strokeRect(hb[0], hb[1], hb[2], hb[3]); }
    const mv = f.move;
    if (f.state === 'attack' && mv && mv.box && mv.hit && f.mf >= mv.hit[0] && f.mf < mv.hit[1]) {
      const ab = moveBox(f); ctx.globalAlpha = 0.3; ctx.fillStyle = '#ff3a2a'; ctx.fillRect(ab[0], ab[1], ab[2], ab[3]); ctx.globalAlpha = 1; ctx.strokeStyle = '#ff3a2a'; ctx.lineWidth = 4; ctx.strokeRect(ab[0], ab[1], ab[2], ab[3]);
    }
  });
  ctx.globalAlpha = 1;
}
export function drawTrainingHud() {
  const tr = game.training; if (!tr) return;
  ctx.fillStyle = 'rgba(10,12,20,0.72)'; ctx.fillRect(W / 2 - 430, 150, 860, 118);
  outlinedText(tr.veh ? '시험 주행' : '훈련장', W / 2, 186, 46, '#ffe23c', '#161616', 'center');
  outlinedText('데미지 ' + (tr.last || 0) + '  ·  연속 ' + (game.frame - (tr.lastT || -999) < 60 ? tr.combo : 0) + '  ·  최고 연속 ' + (tr.max || 0), W / 2, 228, 32, '#ffffff', '#161616', 'center');
  outlinedText('B: 히트박스 ' + (tr.boxes ? '끄기' : '보기') + '  ·  기 무한  ·  Esc: 편집기로 돌아가기', W / 2, 258, 24, '#c8ccd8', '#161616', 'center');
}
