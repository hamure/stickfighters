// v1 game.js 에서 옮겨 온 모듈 (Phaser 버전에 맞게 정리)
import { GROUND } from '../core/const.js';
import { lerp, seeded } from '../core/util.js';
import { CINFO, NET_HALF } from '../data/characters.js';
import { game } from '../game/state.js';
import { ctx, hooks, rrect } from '../gfx/ctx.js';
import { drawHeadArt, drawWeaponArt } from '../chars/shapes.js';
import { gravityFor, assassinFor, waterFor, bomberFor, flareFor, gamblerFor, giFor, hayateHeadFor, headbandFor, helmetFor, lookOf } from '../chars/roster.js';
import { drawGi } from './hayate.js';
import { drawFlareLook } from './flare.js';
import { drawGamblerLook, drawGoldAura } from './gambler.js';
import { drawChute, drawRide } from './vehicle.js';
import { drawBodyLook, drawClothes, drawFaceHair, ghostColor } from './charx.js';
import { drawBomberLook } from './bomber.js';
import { drawWaterLook, drawBubbleTrap } from './water.js';
import { drawAssassinLook, drawAWeapon } from './assassin.js';
import { drawGravityLook } from './gravity.js';
import { drawGrenadeAt } from './entities.js';

export function drawStick(p, col, lw, k, hm) {
  k = k || 1;
  ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(p[2], p[3]); ctx.lineTo(p[10], p[11]); ctx.lineTo(p[12], p[13]);
  ctx.moveTo(p[0], p[1]); ctx.lineTo(p[18], p[19]); ctx.lineTo(p[20], p[21]);
  ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]);
  ctx.moveTo(p[0], p[1]); ctx.lineTo(p[14], p[15]); ctx.lineTo(p[16], p[17]);
  ctx.moveTo(p[2], p[3]); ctx.lineTo(p[6], p[7]); ctx.lineTo(p[8], p[9]);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(p[4], p[5], 28 * k * (hm || 1), 0, Math.PI * 2);
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
}
export function drawBolt(x1, y1, x2, y2, seed, w, alpha) {
  var r = seeded(seed), L = Math.hypot(x2 - x1, y2 - y1) || 1, n = Math.max(3, Math.round(L / 32)), nx = -(y2 - y1) / L, ny = (x2 - x1) / L;
  var pts = [[x1, y1]];
  for (var i = 1; i < n; i++) { var t = i / n, o = (r() - 0.5) * w * 5; pts.push([lerp(x1, x2, t) + nx * o, lerp(y1, y2, t) + ny * o]); }
  pts.push([x2, y2]);
  ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  [[w * 3, 'rgba(255,220,60,0.35)'], [w, '#ffe23c'], [Math.max(1.5, w / 3), '#ffffff']].forEach(function (st) {
    ctx.strokeStyle = st[1]; ctx.lineWidth = st[0]; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var j = 1; j < pts.length; j++) ctx.lineTo(pts[j][0], pts[j][1]); ctx.stroke();
  });
  ctx.restore();
}
// 래플리커 머리띠: 빨강·노랑 삼각형이 맞물린 띠, 뒤로 휘날리는 두 가닥
export function drawHeadband(x, y, k, face) {
  var R = '#e8321e', Y = '#ffd23c', D = '#3a1206';
  ctx.save(); ctx.translate(x, y); ctx.scale((face || 1) * k, k);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  var tri = function (a, b, c, col) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
  // 뒤로 휘날리는 꼬리 (먼저 그려서 머리 뒤로)
  var fr = game.frame || 0;
  for (var r = 0; r < 2; r++) {
    var pts = [];
    for (var i = 0; i <= 5; i++) {
      var t = i / 5, L = r ? 78 : 66;
      pts.push([-26 - L * t, -10 + (r ? 14 : 4) * t + Math.sin(fr * 0.28 + t * 5 + r * 1.7) * 9 * t]);
    }
    for (var j = 0; j < 5; j++) {
      var a = pts[j], b = pts[j + 1], dx = b[0] - a[0], dy = b[1] - a[1], ln = Math.hypot(dx, dy) || 1, w0 = 7 * (1 - j / 6), w1 = 7 * (1 - (j + 1) / 6);
      var nx = -dy / ln, ny = dx / ln;
      var a1 = [a[0] + nx * w0, a[1] + ny * w0], a2 = [a[0] - nx * w0, a[1] - ny * w0], b1 = [b[0] + nx * w1, b[1] + ny * w1], b2 = [b[0] - nx * w1, b[1] - ny * w1];
      tri(a1, b1, a2, j % 2 ? Y : R); tri(a2, b1, b2, j % 2 ? R : Y);
    }
    ctx.strokeStyle = D; ctx.lineWidth = 1.5; ctx.beginPath(); pts.forEach(function (q, n) { if (n) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke();
  }
  // 이마의 띠
  ctx.fillStyle = Y; ctx.beginPath(); ctx.moveTo(-31, -18); ctx.lineTo(30, -18); ctx.lineTo(30, -3); ctx.lineTo(-31, -3); ctx.closePath(); ctx.fill();
  for (var k2 = 0; k2 < 6; k2++) { var x0 = -31 + k2 * 10.2, x1 = x0 + 10.2; tri([x0, -3], [x1, -3], [(x0 + x1) / 2, -18], R); }
  ctx.strokeStyle = D; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-31, -18); ctx.lineTo(30, -18); ctx.lineTo(30, -3); ctx.lineTo(-31, -3); ctx.closePath(); ctx.stroke();
  // 매듭
  ctx.fillStyle = R; ctx.beginPath(); ctx.arc(-28, -10, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}
export function drawHelmet(x, y, k, face) {
  ctx.save(); ctx.translate(x, y); ctx.scale((face || 1) * k, k);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = '#26346e'; ctx.strokeStyle = '#0e1430'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, -2, 32, Math.PI, 0); ctx.lineTo(32, 18); ctx.quadraticCurveTo(32, 30, 20, 30); ctx.lineTo(-20, 30); ctx.quadraticCurveTo(-32, 30, -32, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(160,190,255,0.45)'; ctx.beginPath(); ctx.ellipse(-12, -18, 10, 5, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a5c9e'; ctx.strokeStyle = '#0e1430'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-16, 10, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#050a1c'; rrect(-2, -10, 38, 17, 8); ctx.fill();
  ctx.fillStyle = 'rgba(106,240,255,0.35)'; rrect(-2, -13, 40, 23, 10); ctx.fill();
  ctx.fillStyle = '#6af0ff'; rrect(3, -6, 30, 9, 4.5); ctx.fill();
  ctx.fillStyle = '#ffffff'; rrect(20, -5, 9, 4, 2); ctx.fill();
  ctx.restore();
}
export function drawWeapon(p, w, k) {
  k = k || 1;
  if (k !== 1) { ctx.save(); ctx.translate(p[8], p[9]); ctx.scale(k, k); ctx.translate(-p[8], -p[9]); }
  var ex = p[6], ey = p[7], hx = p[8], hy = p[9], dx = hx - ex, dy = hy - ey, L = Math.hypot(dx, dy) || 1;
  dx /= L; dy /= L; var nx = -dy, ny = dx;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (w === 'sword') {
    ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(hx - dx * 26, hy - dy * 26); ctx.lineTo(hx + dx * 8, hy + dy * 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + dx * 10 + nx * 24, hy + dy * 10 + ny * 24); ctx.lineTo(hx + dx * 10 - nx * 24, hy + dy * 10 - ny * 24); ctx.stroke();
    var b0 = 14, wd = 12, len = 205;
    ctx.beginPath();
    ctx.moveTo(hx + dx * b0 + nx * wd, hy + dy * b0 + ny * wd);
    ctx.lineTo(hx + dx * (len - 32) + nx * wd, hy + dy * (len - 32) + ny * wd);
    ctx.lineTo(hx + dx * len, hy + dy * len);
    ctx.lineTo(hx + dx * (len - 32) - nx * wd, hy + dy * (len - 32) - ny * wd);
    ctx.lineTo(hx + dx * b0 - nx * wd, hy + dy * b0 - ny * wd); ctx.closePath();
    ctx.fillStyle = '#5c0e12'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#111'; ctx.stroke();
    ctx.fillStyle = '#e3262b';
    for (var s = 42; s < len - 34; s += 34) {
      var cx = hx + dx * s, cy = hy + dy * s;
      ctx.beginPath(); ctx.moveTo(cx + dx * 11, cy + dy * 11); ctx.lineTo(cx + nx * 6, cy + ny * 6);
      ctx.lineTo(cx - dx * 11, cy - dy * 11); ctx.lineTo(cx - nx * 6, cy - ny * 6); ctx.closePath(); ctx.fill();
    }
  } else if (w === 'dagger' || w === 'msword' || w === 'gsword') {
    var DL = w === 'dagger' ? [14, 92, 7, 16] : w === 'msword' ? [16, 182, 10, 26] : [20, 275, 20, 44];
    ctx.strokeStyle = '#111'; ctx.lineWidth = w === 'gsword' ? 12 : 8;
    ctx.beginPath(); ctx.moveTo(hx - dx * DL[0] * 1.6, hy - dy * DL[0] * 1.6); ctx.lineTo(hx + dx * 6, hy + dy * 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + dx * 8 + nx * DL[3], hy + dy * 8 + ny * DL[3]); ctx.lineTo(hx + dx * 8 - nx * DL[3], hy + dy * 8 - ny * DL[3]); ctx.stroke();
    var b1 = 12, bw2 = DL[2], bl = DL[1];
    ctx.beginPath();
    ctx.moveTo(hx + dx * b1 + nx * bw2, hy + dy * b1 + ny * bw2);
    ctx.lineTo(hx + dx * (bl - bw2 * 2.2) + nx * bw2, hy + dy * (bl - bw2 * 2.2) + ny * bw2);
    ctx.lineTo(hx + dx * bl, hy + dy * bl);
    ctx.lineTo(hx + dx * (bl - bw2 * 2.2) - nx * bw2, hy + dy * (bl - bw2 * 2.2) - ny * bw2);
    ctx.lineTo(hx + dx * b1 - nx * bw2, hy + dy * b1 - ny * bw2); ctx.closePath();
    ctx.fillStyle = w === 'gsword' ? '#8c929e' : '#c4c8d0'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#111'; ctx.stroke();
    if (w !== 'dagger') { ctx.strokeStyle = 'rgba(30,30,40,0.6)'; ctx.lineWidth = w === 'gsword' ? 5 : 2; ctx.beginPath(); ctx.moveTo(hx + dx * 22, hy + dy * 22); ctx.lineTo(hx + dx * (bl - bw2 * 2.6), hy + dy * (bl - bw2 * 2.6)); ctx.stroke(); }
  } else if (w === 'mace') {
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(hx - dx * 22, hy - dy * 22); ctx.lineTo(hx + dx * 112, hy + dy * 112); ctx.stroke();
    var mx2 = hx + dx * 128, my2 = hy + dy * 128;
    ctx.fillStyle = '#4a4a52'; ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
    for (var sp = 0; sp < 8; sp++) { var sa = sp * Math.PI / 4; ctx.beginPath(); ctx.moveTo(mx2 + Math.cos(sa - 0.25) * 20, my2 + Math.sin(sa - 0.25) * 20); ctx.lineTo(mx2 + Math.cos(sa) * 38, my2 + Math.sin(sa) * 38); ctx.lineTo(mx2 + Math.cos(sa + 0.25) * 20, my2 + Math.sin(sa + 0.25) * 20); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(mx2, my2, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (w === 'bolt') {
    drawBolt(hx, hy, hx + dx * 150, hy + dy * 150, 7 + Math.floor(game.frame / 4) % 5, 5);
  } else if (w === 'spear') {
    ctx.strokeStyle = '#1f9fb6'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(hx - dx * 100, hy - dy * 100); ctx.lineTo(hx + dx * 165, hy + dy * 165); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + dx * 160, hy + dy * 160); ctx.lineTo(hx + dx * 180 + nx * 13, hy + dy * 180 + ny * 13);
    ctx.lineTo(hx + dx * 210, hy + dy * 210); ctx.lineTo(hx + dx * 180 - nx * 13, hy + dy * 180 - ny * 13); ctx.closePath();
    ctx.fillStyle = '#c8f6ff'; ctx.fill(); ctx.strokeStyle = '#1a7f95'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#8ae8f8'; ctx.beginPath(); ctx.moveTo(hx - dx * 96, hy - dy * 96); ctx.lineTo(hx - dx * 108 + nx * 6, hy - dy * 108 + ny * 6); ctx.lineTo(hx - dx * 120, hy - dy * 120); ctx.lineTo(hx - dx * 108 - nx * 6, hy - dy * 108 - ny * 6); ctx.closePath(); ctx.fill();
  } else if (w === 'knife' || w === 'pistol' || w === 'rifle' || w === 'minigun') {
    drawAWeapon(w, hx, hy, dx, dy);
  } else if (w === 'crystal') {
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + dx * 70 + nx * 18, hy + dy * 70 + ny * 18);
    ctx.lineTo(hx + dx * 190, hy + dy * 190);
    ctx.lineTo(hx + dx * 70 - nx * 18, hy + dy * 70 - ny * 18); ctx.closePath();
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 4; ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx + dx * 20, hy + dy * 20); ctx.lineTo(hx + dx * 170, hy + dy * 170); ctx.stroke();
  }
  if (k !== 1) ctx.restore();
}
// 머리 장식 (메카 헬멧 + 캐릭터 편집기 그림)
export function drawLookHead(key, pts, k, face, hm) {
  var kh = k * (hm || 1);   // 머리에만 붙는 장식 크기
  drawClothes(key, pts, k, face);
  if (giFor(key)) drawGi(pts, k, face, hayateHeadFor(key));
  if (flareFor(key)) drawFlareLook(pts, k, face);
  if (gamblerFor(key)) drawGamblerLook(pts, k, face);
  if (bomberFor(key)) drawBomberLook(pts, kh, face);
  if (waterFor(key)) drawWaterLook(pts, kh, face);
  if (assassinFor(key)) drawAssassinLook(pts, kh, face);
  if (gravityFor(key)) { drawGravityLook(pts, kh, face, true); drawGravityLook(pts, kh, face, false); }
  drawFaceHair(key, pts, kh, face);
  if (helmetFor(key)) drawHelmet(pts[4], pts[5], kh, face);
  if (headbandFor(key)) drawHeadband(pts[4], pts[5], kh, face);
  var l = lookOf(key);
  if (l && l.head && l.head.shapes && l.head.shapes.length) drawHeadArt(l.head.shapes, pts[4], pts[5], kh, face || 1);
}
export function drawAnyWeapon(key, pts, w, k) {
  if (w === '@art') { var l = lookOf(key); if (l && l.weapon && l.weapon.shapes) drawWeaponArt(l.weapon.shapes, pts, k); }
  else drawWeapon(pts, w, k);
}
export function drawFighterView(v) {
  var k = v.sc || 1;
  if (v.poison > 0) {
    var pa = 0.28 + 0.12 * Math.sin(game.frame / 5), pk = v.sc || 1;
    ctx.fillStyle = 'rgba(180,90,230,' + pa + ')'; ctx.beginPath(); ctx.ellipse(v.fx, v.fy - 4, 80 * pk, 16 * pk, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(180,90,230,' + (pa * 0.6) + ')'; ctx.beginPath(); ctx.ellipse(v.fx, v.fy - 4, 110 * pk, 24 * pk, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (v.revived) {
    var ac = CINFO[v.key].aura, pul = 0.5 + 0.5 * Math.sin(game.frame / 6);
    ctx.globalAlpha = 0.16 + 0.1 * pul; drawStick(v.pts, ac, 46 * k, k * 1.5);
    ctx.globalAlpha = 0.28 + 0.12 * pul; drawStick(v.pts, ac, 24 * k, k * 1.25);
    ctx.globalAlpha = 1;
  }
  if (v.giant > 0) { ctx.globalAlpha = 0.18 + 0.1 * Math.sin(game.frame / 4); drawStick(v.pts, '#ffd23c', 22 * k, k); ctx.globalAlpha = 1; }
  if (v.ride) drawRide(v, false);
  if (v.awake) drawGoldAura(v.pts, k);
  for (var g = v.ghosts.length - 1; g >= 0; g--) { ctx.globalAlpha = 0.28 - g * 0.06; drawStick(v.ghosts[g], ghostColor(v.key, v.color), 7 * k, k); }
  ctx.globalAlpha = 1;
  if (v.trail && v.trail.length > 1) {
    ctx.beginPath(); ctx.moveTo(v.trail[0][0], v.trail[0][1]);
    for (var i = 1; i < v.trail.length; i++) ctx.lineTo(v.trail[i][0], v.trail[i][1]);
    for (var j = v.trail.length - 1; j >= 0; j--) ctx.lineTo(v.trail[j][2], v.trail[j][3]);
    ctx.closePath(); ctx.fillStyle = 'rgba(140,140,155,0.32)'; ctx.fill();
    ctx.strokeStyle = 'rgba(90,90,100,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(v.trail[0][0], v.trail[0][1]); for (var tk = 1; tk < v.trail.length; tk++) ctx.lineTo(v.trail[tk][0], v.trail[tk][1]); ctx.stroke();
  }
  if (v.aura) {
    var cx = v.pts[0], cy = v.pts[1] - 40 * k, r = (120 + Math.min(v.aura.t, 6) * 10) * k;
    ctx.strokeStyle = '#e8321e'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.18; ctx.fillStyle = '#ff6a2a'; ctx.fill(); ctx.globalAlpha = 1;
    ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r + 18, 0, Math.PI * 2); ctx.stroke();
  }
  var col = v.flash > 0 && v.flash % 4 < 2 ? '#ff2a2a' : v.color;
  if (v.giant > 0 && v.giant < 120 && Math.floor(v.giant / 6) % 2 === 0) col = '#ffd23c';
  if (v.counter) { ctx.globalAlpha = 0.5; drawStick(v.pts, '#7fe6ff', 20 * k, k); ctx.globalAlpha = 1; }
  if (game.stageHalo) drawStick(v.pts, 'rgba(255,255,255,0.85)', 7 * k + 6, k);
  if (v.jet) {
    [[v.pts[16], v.pts[17]], [v.pts[20], v.pts[21]]].forEach(function (ft, ji) {
      var fl2 = (34 + 14 * Math.sin(game.frame * 1.7 + ji)) * k;
      ctx.fillStyle = 'rgba(160,110,255,0.5)'; ctx.beginPath(); ctx.moveTo(ft[0] - 13 * k, ft[1]); ctx.lineTo(ft[0] + 13 * k, ft[1]); ctx.lineTo(ft[0], ft[1] + fl2 * 1.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6af0ff'; ctx.beginPath(); ctx.moveTo(ft[0] - 8 * k, ft[1]); ctx.lineTo(ft[0] + 8 * k, ft[1]); ctx.lineTo(ft[0], ft[1] + fl2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(ft[0] - 4 * k, ft[1]); ctx.lineTo(ft[0] + 4 * k, ft[1]); ctx.lineTo(ft[0], ft[1] + fl2 * 0.5); ctx.closePath(); ctx.fill();
    });
  }
  var hm = game.bigHead ? 1.9 : 1;
  if (!drawBodyLook(v.key, v.pts, col, 7 * k, k, col !== v.color, hm)) drawStick(v.pts, col, 7 * k, k, hm);
  if (v.piston > 0) {
    var pdx = v.hf || 1, pang = v.pistonDown ? 0.42 : 0, px0 = v.pts[8], py0 = v.pts[9];
    var pcx = Math.cos(pang) * pdx, pcy = Math.sin(pang), px1 = px0 + pcx * v.piston, py1 = py0 + pcy * v.piston;
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#2a2e38'; ctx.lineWidth = 14 * k; ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(px1, py1); ctx.stroke();
    ctx.strokeStyle = '#a8aebc'; ctx.lineWidth = 8 * k; ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(px1, py1); ctx.stroke();
    ctx.strokeStyle = '#5a6070'; ctx.lineWidth = 22 * k; ctx.beginPath(); ctx.moveTo(px0 - pcx * 6 * k, py0 - pcy * 6 * k); ctx.lineTo(px0 + pcx * 26 * k, py0 + pcy * 26 * k); ctx.stroke();
    ctx.save(); ctx.translate(px1, py1); ctx.rotate(pdx > 0 ? pang : Math.PI - pang);
    ctx.fillStyle = '#c9ced8'; ctx.strokeStyle = '#2a2e38'; ctx.lineWidth = 4; rrect(-4 * k, -20 * k, 34 * k, 40 * k, 7 * k); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6af0ff'; ctx.fillRect(22 * k, -14 * k, 5 * k, 28 * k);
    ctx.restore(); ctx.lineCap = 'round';
    if (v.piston > 120 * k) { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; for (var pl = -1; pl <= 1; pl++) { ctx.beginPath(); ctx.moveTo(px1 - pcx * 60, py1 + pl * 22 * k); ctx.lineTo(px1 - pcx * 130, py1 + pl * 22 * k); ctx.stroke(); } }
  }
  drawLookHead(v.key, v.pts, k, v.hf, hm);   // 큰 머리 규칙이면 머리 장식도 같이 커짐
  if (v.wpn) drawAnyWeapon(v.key, v.pts, v.wpn, k);
  if (v.ride) drawRide(v, true);
  if (v.chute) drawChute(v);
  if (v.mob) {
    var ex2 = v.pts[4] + (v.hf || 1) * 13 * k, ey2 = v.pts[5] - 5 * k;
    ctx.fillStyle = '#ff2a1e'; ctx.beginPath(); ctx.arc(ex2, ey2, 5 * k, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,60,30,0.35)'; ctx.beginPath(); ctx.arc(ex2, ey2, 10 * k, 0, Math.PI * 2); ctx.fill();
    if (v.mob.sh > 0) {
      ctx.save(); ctx.translate(v.pts[12] + (v.hf || 1) * 14 * k, v.pts[13] - 10 * k); ctx.scale(k, k);
      ctx.fillStyle = '#2a2a32'; ctx.strokeStyle = '#9a9aa6'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, -52); ctx.quadraticCurveTo(34, -48, 32, -8); ctx.quadraticCurveTo(28, 34, 0, 56); ctx.quadraticCurveTo(-28, 34, -32, -8); ctx.quadraticCurveTo(-34, -48, 0, -52); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6a6a76'; ctx.beginPath(); ctx.arc(0, -4, 10, 0, Math.PI * 2); ctx.fill();
      if (v.mob.sh < v.mob.shMax) { ctx.strokeStyle = '#d8d8e0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-6, -50); ctx.lineTo(4, -24); ctx.lineTo(-8, 0); ctx.lineTo(6, 26); ctx.stroke(); }
      ctx.restore();
    }
  }
  if (v.buried) {
    if (hooks.buried) hooks.buried(v);
  }
  if (v.rifle && !v.wpn) {
    var rx = v.pts[8], ry = v.pts[9], rd = v.rifle;
    ctx.save(); ctx.translate(rx, ry); ctx.scale(rd * k, k);
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(-30, -9, 70, 16); ctx.fillRect(40, -6, 60, 8);
    ctx.fillStyle = '#7a5230'; ctx.beginPath(); ctx.moveTo(-30, -9); ctx.lineTo(-62, -2); ctx.lineTo(-62, 16); ctx.lineTo(-30, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(0, 7, 10, 18);
    ctx.restore();
  }
  if (v.grenade && !v.wpn) drawGrenadeAt(v.pts[8], v.pts[9] - 6 * k, k, 0, false);
  if (v.gch > 0) {
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 12 * k; ctx.beginPath(); ctx.arc(v.pts[4], v.pts[5] - 70 * k, 26 * k, -Math.PI / 2, Math.PI * 1.5); ctx.stroke();
    ctx.strokeStyle = v.gch >= 1 ? '#ff5a1e' : '#ffd23c'; ctx.lineWidth = 8 * k; ctx.beginPath(); ctx.arc(v.pts[4], v.pts[5] - 70 * k, 26 * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * v.gch); ctx.stroke();
  }
  if (v.arc > 0) {
    var ax0 = v.pts[8], ay0 = v.pts[9], ad = v.pts[8] > v.pts[0] ? 1 : -1, aang = v.arcDown ? 0.4 : 0;
    for (var ab = 0; ab < 3; ab++) drawBolt(ax0, ay0, ax0 + ad * v.arc * Math.cos(aang), ay0 + v.arc * Math.sin(aang) + (ab - 1) * 26, game.frame * 5 + ab * 17, ab === 1 ? 7 : 4);
  }
  if (v.vine > 0) {
    var vx0 = v.pts[8], vy0 = v.pts[9], vd = v.pts[8] > v.pts[6] ? 1 : -1, vlen = v.vine, ang = v.vineDown ? 0.35 : 0;
    ctx.strokeStyle = '#4ec41a'; ctx.lineWidth = 7 * k; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(vx0, vy0);
    for (var vs = 1; vs <= 16; vs++) {
      var tt = vs / 16, px = vx0 + vd * vlen * tt * Math.cos(ang), py = vy0 + vlen * tt * Math.sin(ang) + Math.sin(tt * 9 + game.frame * 0.5) * 9 * k;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = '#7ed84a';
    for (var lf = 1; lf <= 4; lf++) {
      var lt = lf / 5, lx2 = vx0 + vd * vlen * lt * Math.cos(ang), ly2 = vy0 + vlen * lt * Math.sin(ang) + (lf % 2 ? -12 : 12) * k;
      ctx.beginPath(); ctx.ellipse(lx2, ly2, 12 * k, 6 * k, lf % 2 ? -0.6 : 0.6, 0, Math.PI * 2); ctx.fill();
    }
    var tipx = vx0 + vd * vlen * Math.cos(ang), tipy = vy0 + vlen * Math.sin(ang);
    ctx.fillStyle = '#2f8a0a'; ctx.beginPath(); ctx.moveTo(tipx + vd * 18 * k, tipy); ctx.lineTo(tipx, tipy - 9 * k); ctx.lineTo(tipx, tipy + 9 * k); ctx.closePath(); ctx.fill();
  }
  if (v.charge >= 0) {
    var cr2 = 8 + v.charge * 0.25;
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(game.frame / 3); ctx.fillStyle = '#7ed84a'; ctx.beginPath(); ctx.arc(v.pts[8], v.pts[9], cr2, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#5a0a0a'; ctx.beginPath(); ctx.arc(v.pts[8], v.pts[9], 7, 0, Math.PI * 2); ctx.fill();
    ctx.setLineDash([10, 8]); ctx.strokeStyle = 'rgba(78,196,26,0.8)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(v.chargeX - NET_HALF, GROUND - 4); ctx.lineTo(v.chargeX - NET_HALF, GROUND - 70); ctx.moveTo(v.chargeX + NET_HALF, GROUND - 4); ctx.lineTo(v.chargeX + NET_HALF, GROUND - 70); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (v.frozen) {
    var fk = v.sc || 1;
    ctx.fillStyle = 'rgba(190,240,255,0.5)'; ctx.strokeStyle = '#4ac6dc'; ctx.lineWidth = 4;
    ctx.fillRect(v.fx - 75 * fk, v.fy - 345 * fk, 150 * fk, 345 * fk); ctx.strokeRect(v.fx - 75 * fk, v.fy - 345 * fk, 150 * fk, 345 * fk);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.moveTo(v.fx - 50 * fk, v.fy - 320 * fk); ctx.lineTo(v.fx - 50 * fk, v.fy - 60 * fk); ctx.stroke();
  }
  if (v.bubble) drawBubbleTrap(v);
  if (v.dizzy >= 0 && !v.frozen && !v.bubble) {
    var hx2 = v.pts[4], hy2 = v.pts[5] - 50 * k;
    for (var st = 0; st < 3; st++) {
      var an = v.dizzy * 0.12 + st * Math.PI * 2 / 3, sx = hx2 + Math.cos(an) * 46 * k, sy = hy2 + Math.sin(an) * 14 * k;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(v.dizzy * 0.1); ctx.beginPath();
      for (var q = 0; q < 10; q++) { var rr = q % 2 ? 7 * k : 16 * k, aa = q * Math.PI / 5; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
      ctx.closePath(); ctx.fillStyle = '#ffd23c'; ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    }
  }
}
// 땅에 박힌 모습의 흙더미 (렌더러가 무대 그림을 덮은 뒤 위쪽 레이어에 그린다)
export function drawBuriedDirt(v) {
  {
    ctx.fillStyle = '#6a4a2a'; ctx.beginPath(); ctx.ellipse(v.fx, v.fy, 95, 26, 0, Math.PI, Math.PI * 2); ctx.fill();
    if (!game.stageHalo) { ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(v.fx - 92, v.fy); ctx.lineTo(v.fx + 92, v.fy); ctx.stroke(); }
    ctx.strokeStyle = '#4a3018'; ctx.lineWidth = 3;
    for (var cr = -3; cr <= 3; cr++) { ctx.beginPath(); ctx.moveTo(v.fx + cr * 22, v.fy - 6); ctx.lineTo(v.fx + cr * 38, v.fy - 16 - Math.abs(cr) * 3); ctx.stroke(); }
  }
}
export function drawVine(x1, y1, x2, y2, w, t) {
  var L = Math.hypot(x2 - x1, y2 - y1); if (L < 2) return;
  var nx = -(y2 - y1) / L, ny = (x2 - x1) / L, n = Math.max(6, Math.round(L / 30)), pts = [];
  for (var i = 0; i <= n; i++) { var q = i / n, o = Math.sin(q * 8 + t * 0.3) * w * 0.4 * (1 - q * 0.3); pts.push([lerp(x1, x2, q) + nx * o, lerp(y1, y2, q) + ny * o]); }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  [[w + 6, '#2a6a0a'], [w, '#4ec41a'], [w * 0.35, '#8ae84a']].forEach(function (st) {
    ctx.strokeStyle = st[1]; ctx.lineWidth = st[0]; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var j = 1; j < pts.length; j++) ctx.lineTo(pts[j][0], pts[j][1]); ctx.stroke();
  });
  ctx.fillStyle = '#7ed84a';
  for (var k = 1; k < pts.length - 1; k += 2) { var pp = pts[k]; ctx.beginPath(); ctx.ellipse(pp[0] + nx * w * 0.9 * (k % 4 ? 1 : -1), pp[1] + ny * w * 0.9 * (k % 4 ? 1 : -1), w * 0.6, w * 0.3, Math.atan2(ny, nx), 0, Math.PI * 2); ctx.fill(); }
  var tp = pts[pts.length - 1]; ctx.fillStyle = '#2f8a0a'; ctx.beginPath(); ctx.arc(tp[0], tp[1], w * 0.55, 0, Math.PI * 2); ctx.fill();
}
export function drawSigil(x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = '#e8501e'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, -170); ctx.quadraticCurveTo(130, 0, 0, 170); ctx.quadraticCurveTo(-130, 0, 0, -170); ctx.stroke();
  if (t > 8) { ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.stroke(); }
  if (t > 16) { ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(36, 26); ctx.lineTo(-36, 26); ctx.closePath(); ctx.stroke(); }
  if (t > 24) {
    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 90, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.rotate(t * 0.04);
    for (var i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.strokeRect(70, -8, 16, 16); }
    ctx.restore();
  }
  if (t > 32) { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(0, -95); ctx.moveTo(0, 95); ctx.lineTo(0, 150); ctx.stroke(); }
  ctx.restore();
}
