// 캐릭터 편집기에서 그린 그림(Fabric → 다각형 목록)을 게임 그리기 API(ctx)로 그린다
// shape = { p:[x,y,...], c:닫힘?, f:채우기색|null, s:선색|null, w:선굵기, a:투명도 }
import { ctx } from '../gfx/ctx.js';

export function drawShapes(shapes) {
  if (!shapes || !shapes.length) return;
  const a0 = ctx.globalAlpha;
  for (const sh of shapes) {
    const p = sh.p; if (!p || p.length < 4) continue;
    ctx.globalAlpha = a0 * (sh.a == null ? 1 : sh.a);
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    if (sh.c) ctx.closePath();
    if (sh.f && sh.c) { ctx.fillStyle = sh.f; ctx.fill(); }
    if (sh.s && sh.w > 0) { ctx.strokeStyle = sh.s; ctx.lineWidth = sh.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  ctx.globalAlpha = a0;
}

// 머리 장식: 머리 중심 기준, 오른쪽이 얼굴 앞쪽 (게임 단위, 머리 반지름 28)
export function drawHeadArt(shapes, hx, hy, k, face) {
  ctx.save(); ctx.translate(hx, hy); ctx.scale((face || 1) * k, k); drawShapes(shapes); ctx.restore();
}

// 무기: 손 위치 기준, +x 가 팔꿈치→손 방향 (게임 단위)
export function drawWeaponArt(shapes, p, k) {
  const ex = p[6], ey = p[7], hx = p[8], hy = p[9];
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(Math.atan2(hy - ey, hx - ex)); ctx.scale(k || 1, k || 1); drawShapes(shapes); ctx.restore();
}

// 기술 그림: 가운데 기준, +x 가 날아가는 방향, 반지름 1 = 크기
export function drawSkillArt(shapes, x, y, size, dir, rot) {
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale((dir || 1) * size, size); drawShapes(shapes); ctx.restore();
}

// 기본 모양 (그림을 그리지 않은 기술)
export function drawSkillShape(shape, color, x, y, r, dir, t) {
  dir = dir || 1; t = t || 0;
  ctx.save(); ctx.translate(x, y);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const dark = 'rgba(0,0,0,0.55)';
  if (shape === 'star') {
    ctx.rotate(t * 0.25 * dir); ctx.beginPath();
    for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 4; ctx.stroke();
  } else if (shape === 'blade') {
    ctx.rotate(t * 0.45 * dir); ctx.beginPath();
    ctx.moveTo(-r, 0); ctx.quadraticCurveTo(0, -r * 1.1, r, 0); ctx.quadraticCurveTo(0, -r * 0.45, -r, 0); ctx.closePath();
    ctx.moveTo(r, 0); ctx.quadraticCurveTo(0, r * 1.1, -r, 0); ctx.quadraticCurveTo(0, r * 0.45, r, 0); ctx.closePath();
    ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
  } else if (shape === 'arrow') {
    ctx.scale(dir, 1); ctx.beginPath();
    ctx.moveTo(r * 1.3, 0); ctx.lineTo(r * 0.3, -r * 0.6); ctx.lineTo(r * 0.3, -r * 0.22); ctx.lineTo(-r * 1.2, -r * 0.22); ctx.lineTo(-r * 1.2, r * 0.22); ctx.lineTo(r * 0.3, r * 0.22); ctx.lineTo(r * 0.3, r * 0.6); ctx.closePath();
    ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
  } else if (shape === 'ring') {
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(6, r * 0.35); ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha *= 0.35; ctx.lineWidth = Math.max(10, r * 0.6); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  } else if (shape === 'bolt') {
    ctx.scale(dir, 1); ctx.beginPath();
    ctx.moveTo(-r, -r * 0.2); ctx.lineTo(-r * 0.2, -r * 0.55); ctx.lineTo(-r * 0.05, -r * 0.1); ctx.lineTo(r * 1.1, -r * 0.3); ctx.lineTo(r * 0.1, r * 0.55); ctx.lineTo(-r * 0.05, r * 0.1); ctx.closePath();
    ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
  } else { // orb
    ctx.globalAlpha *= 0.35; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha /= 0.35; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.3, r * 0.28, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
