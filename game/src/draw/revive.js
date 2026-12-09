// v1 game.js 에서 옮겨 온 모듈 (Phaser 버전에 맞게 정리)
import { drawCoinRain } from './gambler.js';
import { FONT, GROUND, H, W } from '../core/const.js';
import { BIND, keyLabel } from '../core/controls.js';
import { clamp, ease, lerp, lerpColor, seeded } from '../core/util.js';
import { game } from '../game/state.js';
import { canRevive } from '../game/world.js';
import { ctx, outlinedText, rrect } from '../gfx/ctx.js';
import { drawBolt, drawLookHead, drawStick } from './fighters.js';
import { drawWords } from './world.js';
import { drawCloneFig } from './entities.js';
import { PO, lerpPose } from '../data/poses.js';

export function drawFrags(rv, k1, k2, col) {
  // k1: scatter amount 0..1, k2: gather 0..1
  ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = 'round';
  rv.frags.forEach(function (fr) {
    var a = fr.a, b = fr.b, sx = fr.ox * k1 * (1 - k2), sy = fr.oy * k1 * (1 - k2);
    var x1 = lerp(a[0], b[0], k2) + sx, y1 = lerp(a[1], b[1], k2) + sy, x2 = lerp(a[2], b[2], k2) + sx, y2 = lerp(a[3], b[3], k2) + sy;
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, ang = fr.rot * k1 * (1 - k2);
    ctx.save(); ctx.translate(mx, my); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(x1 - mx, y1 - my); ctx.lineTo(x2 - mx, y2 - my); ctx.stroke(); ctx.restore();
  });
  var h = rv.head, hx = lerp(h.a[0], h.b[0], k2) + h.ox * k1 * (1 - k2), hy = lerp(h.a[1], h.b[1], k2) + h.oy * k1 * (1 - k2);
  ctx.beginPath(); ctx.arc(hx, hy, 28, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
}
// 봄버 부활: 주변을 빙 둘러 차례로 터지는 폭발 (마지막은 가운데 큰 폭발)
var _bb = null;
function bomberBlasts() {
  if (_bb) return _bb;
  var r = seeded(7331); _bb = [];
  for (var i = 0; i < 14; i++) { var side = i % 2 ? 1 : -1, d = 120 + (i * 37) % 300; _bb.push({ t: 16 + i * 5, x: side * d + (r() - 0.5) * 60, y: 40 + r() * 260, r: 60 + r() * 50 }); }
  _bb.push({ t: 84, x: 0, y: 140, r: 230 });
  return _bb;
}
// 어쌔신 부활: 하늘에서 쏟아지는 총알
var _br = null;
function bulletRain() {
  if (_br) return _br;
  var r = seeded(4242); _br = [];
  for (var i = 0; i < 46; i++) { var a = r() * Math.PI * 2, d = 90 + r() * 420; _br.push({ t: 8 + Math.floor(i * 1.6) + Math.floor(r() * 4), x: Math.cos(a) * d }); }
  for (var j = 0; j < 12; j++) _br.push({ t: 60 + j, x: Math.cos(j / 12 * Math.PI * 2) * 170 });   // 마지막엔 둘레를 따라 고리 모양으로
  return _br;
}
// 워터 부활: 물기둥 하나 (k: 0~ 진행 프레임)
function reviveGeyser(x, gy, k, sc) {
  var t = game.t;
  if (k < -14) return;
  if (k < 0) {   // 솟기 전 부글부글
    var q = (k + 14) / 14; ctx.fillStyle = 'rgba(58,156,255,' + (0.3 + 0.4 * q) + ')'; ctx.beginPath(); ctx.ellipse(x, gy - 3, 40 + 50 * q, 8 + 6 * q, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, gy - 3, (40 + 50 * q) * ((t % 10) / 10), 5, 0, 0, Math.PI * 2); ctx.stroke();
    return;
  }
  if (k > 60) return;
  var h = Math.min(560, k * 60) * sc, a = k > 44 ? Math.max(0, 1 - (k - 44) / 16) : 1, w = 70 * sc, top = gy - h;
  ctx.globalAlpha = a;
  [[w * 1.25, 'rgba(58,156,255,0.35)', 1], [w, 'rgba(58,156,255,0.85)', 0], [w * 0.5, 'rgba(154,220,255,0.85)', 2]].forEach(function (L) {
    var ww = L[0]; ctx.fillStyle = L[1]; ctx.beginPath(); ctx.moveTo(x - ww * 1.4, gy);
    for (var y = gy; y >= top; y -= 26) ctx.lineTo(x - ww * (0.85 + 0.15 * Math.sin(y * 0.045 + t * 0.8 + L[2])), y);
    ctx.quadraticCurveTo(x, top - 50, x + ww * 0.9, top);
    for (var y2 = top; y2 <= gy; y2 += 26) ctx.lineTo(x + ww * (0.85 + 0.15 * Math.sin(y2 * 0.05 - t * 0.8 + L[2])), y2);
    ctx.lineTo(x + ww * 1.4, gy); ctx.closePath(); ctx.fill();
  });
  ctx.fillStyle = '#f4fbff';
  for (var i = 0; i < 8; i++) { var an = i / 8 * Math.PI * 2 + t * 0.25; ctx.beginPath(); ctx.arc(x + Math.cos(an) * w * 0.9, top + Math.sin(an) * 16 - 8, 11 + (i % 3) * 5, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#7ec8ff';
  for (var j = 0; j < 10; j++) { var dx = Math.sin(j * 2.3 + k * 0.2) * w * 1.8, dy = top + ((k * 9 + j * 37) % Math.max(60, h)); ctx.beginPath(); ctx.arc(x + dx, dy, 5, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(x, gy - 4, w * 1.6, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
}
export function drawRevive() {
  var rv = game.rev, t = game.t, d = rv.i, f = game.f[d];
  if (rv.key === 'mecha') {
    var mx = rv.to[0], col = rv.color, face = f.facing || 1;
    var rise = t < 66 ? 0 : Math.min(1, (t - 66) / 16), er = rise * rise * (3 - 2 * rise);
    var pts = rv.from.map(function (v, i) { return lerp(v, rv.to[i], er); });
    // incoming beam marker
    if (t >= 6 && t < 26) {
      var ta = (t - 6) / 20;
      ctx.strokeStyle = 'rgba(255,220,40,' + (0.3 + 0.5 * ta) + ')'; ctx.lineWidth = 3; ctx.setLineDash([14, 12]);
      ctx.beginPath(); ctx.moveTo(mx, 0); ctx.lineTo(mx, GROUND); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,220,40,0.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(mx, GROUND - 4, 120 - 70 * ta, 24 - 14 * ta, 0, 0, Math.PI * 2); ctx.stroke();
    }
    var beamA = t < 26 ? 0 : t < 70 ? 1 : Math.max(0, 1 - (t - 70) / 18);
    if (beamA > 0) {
      var bw = (t < 32 ? 30 + (t - 26) * 14 : 90 + Math.sin(t * 0.8) * 10) * (0.5 + 0.5 * beamA);
      ctx.fillStyle = 'rgba(255,200,30,' + (0.3 * beamA) + ')'; ctx.fillRect(mx - bw * 1.4, 0, bw * 2.8, GROUND);
      ctx.fillStyle = 'rgba(255,230,60,' + (0.85 * beamA) + ')'; ctx.fillRect(mx - bw * 0.7, 0, bw * 1.4, GROUND);
      ctx.fillStyle = 'rgba(255,255,220,' + beamA + ')'; ctx.fillRect(mx - bw * 0.25, 0, bw * 0.5, GROUND);
      ctx.fillStyle = 'rgba(255,220,40,' + (0.6 * beamA) + ')'; ctx.beginPath(); ctx.ellipse(mx, GROUND, bw * 2.2, bw * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      var rs = seeded(t * 13 + 5);
      for (var sp2 = 0; sp2 < 8; sp2++) { var sa = rs() * Math.PI, sl = 40 + rs() * 120; ctx.strokeStyle = 'rgba(255,240,120,' + beamA + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(mx + Math.cos(sa) * 30, GROUND - 6 - Math.sin(sa) * 10); ctx.lineTo(mx + Math.cos(sa) * sl, GROUND - 6 - Math.sin(sa) * sl * 0.6); ctx.stroke(); }
    }
    var charge = t < 26 ? 0 : Math.min(1, (t - 26) / 40);
    if (charge > 0) { ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 0.6); drawStick(pts, '#ffe040', 34 + 10 * charge, 1.3); ctx.globalAlpha = 1; }
    drawStick(pts, t < 26 ? lerpColor(col, '#3a3a4a', 0.5) : lerpColor(col, '#ffe040', charge * (1 - er) * 0.7), 7);
    drawLookHead(rv.ckey || rv.key, pts, 1, face);
    if (t < 26 || (t < 60 && (t % 6) < 3)) { ctx.fillStyle = 'rgba(5,10,28,0.85)'; ctx.beginPath(); ctx.ellipse(pts[4] + face * 17, pts[5] - 2, 18, 7, 0, 0, Math.PI * 2); ctx.fill(); }
    if (t >= 84) {
      var ft4 = t - 84;
      ctx.strokeStyle = 'rgba(255,230,60,' + Math.max(0, 1 - ft4 / 30) + ')'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(mx, GROUND - 190, 60 + ft4 * 12, 30 + ft4 * 7, 0, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (rv.key === 'replica') {
    // 분신이 나타나 쓰러진 본체의 손을 잡고 일으켜 세운다
    var face2 = f.facing || 1, bx2 = rv.to[0], cx2 = bx2 - face2 * 135;   // 분신은 상대 반대쪽(머리 쪽)에 나타남
    var crP = PO.CROUCH, cry = GROUND - crP.hy, crouch = [bx2, cry];
    for (var ci = 0; ci < 20; ci += 2) crouch.push(bx2 + crP.p[ci] * face2, cry + crP.p[ci + 1]);
    var u1 = t < 52 ? 0 : Math.min(1, (t - 52) / 18), u2 = t < 70 ? 0 : Math.min(1, (t - 70) / 14);
    var bpts = u2 > 0 ? rv.from.map(function (v, i) { return lerp(crouch[i], rv.to[i], ease(u2)); }) : rv.from.map(function (v, i) { return lerp(v, crouch[i], ease(u1)); });
    var cal = t < 12 ? 0 : t < 22 ? (t - 12) / 10 : t < 96 ? 1 : Math.max(0, 1 - (t - 96) / 14);
    var cpose = t < 34 ? 'CROUCH' : t < 52 ? lerpPose(PO.CROUCH, PO.PUSH, (t - 34) / 18) : t < 84 ? lerpPose(PO.PUSH, PO.IDLE, ease(Math.min(1, (t - 52) / 32))) : 'IDLE';
    var cxx = t < 52 ? cx2 : lerp(cx2, cx2 - face2 * 40, ease(Math.min(1, (t - 52) / 32)));
    if (t >= 12 && t < 20) { ctx.globalAlpha = 1 - (t - 12) / 8; ctx.strokeStyle = '#9af0ff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(cx2, GROUND - 160, 30 + (t - 12) * 14, 60 + (t - 12) * 16, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
    // 잡은 손을 잇는 선 (본체 손 ↔ 분신 손)
    if (t >= 40 && t < 88) { ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(bpts[8], bpts[9], 14, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
    if (cal > 0) drawCloneFig({ x: cxx, y: GROUND, dir: face2, pose: cpose, al: cal, sc: 1 });
    var glow = t > 70 ? Math.max(0, 1 - (t - 84) / 30) : 0;
    if (glow > 0) { ctx.globalAlpha = 0.3 * glow; drawStick(bpts, '#9af0ff', 36, 1.3); ctx.globalAlpha = 1; }
    drawStick(bpts, t < 52 ? lerpColor(rv.color, '#3a3a4a', 0.45) : rv.color, 7);
    drawLookHead(rv.ckey || rv.key, bpts, 1, face2);
    if (t === 96 || (t > 96 && t < 104)) { ctx.globalAlpha = 1 - (t - 96) / 8; ctx.fillStyle = '#9af0ff'; ctx.beginPath(); ctx.arc(cxx, GROUND - 160, 40 + (t - 96) * 10, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
  } else if (rv.key === 'bomber') {
    // 봄버: 주변이 차례로 펑펑 터지고, 마지막 큰 폭발 속에서 일어남
    var bcx = rv.to[0], bup = t < 84 ? 0 : Math.min(1, (t - 84) / 16), beu = bup * bup * (3 - 2 * bup);
    var bpts = rv.from.map(function (v, i) { return lerp(v, rv.to[i], beu); });
    var BL = bomberBlasts();
    BL.forEach(function (b) {
      var bt = t - b.t; if (bt < 0 || bt > 26) return; var q = bt / 26, r = b.r * (0.35 + q), x = bcx + b.x, y = GROUND - b.y;
      ctx.globalAlpha = (1 - q) * 0.55; ctx.fillStyle = '#6a6460'; ctx.beginPath(); ctx.arc(x, y - q * 40, r * 1.15, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1 - q; ctx.fillStyle = '#ff4a1e'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffb41e'; ctx.beginPath(); ctx.arc(x, y, r * 0.66, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff6c0'; ctx.beginPath(); ctx.arc(x, y, r * 0.3 * (1 - q), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 4;
      for (var k = 0; k < 6; k++) { var an = k / 6 * Math.PI * 2 + b.x, d0 = r * 0.9, d1 = r * (1.2 + q * 0.8); ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * d0, y + Math.sin(an) * d0); ctx.lineTo(x + Math.cos(an) * d1, y + Math.sin(an) * d1); ctx.stroke(); }
      ctx.globalAlpha = 1;
    });
    if (t < 20) { var fq = t / 20; ctx.fillStyle = (t % 4 < 2) ? '#ffd23c' : '#ff6a1e'; ctx.beginPath(); ctx.arc(rv.from[4] - 60 * (1 - fq), rv.from[5] - 30, 10, 0, Math.PI * 2); ctx.fill(); }
    if (t > 84) { ctx.globalAlpha = Math.max(0, 0.45 - (t - 84) / 70); drawStick(bpts, '#ff8a2a', 34, 1.3); ctx.globalAlpha = 1; }
    drawStick(bpts, rv.color, 7);
    drawLookHead(rv.ckey || rv.key, bpts, 1, f.facing || 1);
  } else if (rv.key === 'water') {
    // 워터: 물기둥 3개가 솟고, 가운데 물기둥이 몸을 들어 올려 일으킴
    var wcx = rv.to[0], lift = t < 52 ? 0 : t < 78 ? Math.min(1, (t - 52) / 14) : Math.max(0, 1 - (t - 78) / 14);
    var wup = t < 56 ? 0 : Math.min(1, (t - 56) / 22), weu = wup * wup * (3 - 2 * wup);
    var wpts = rv.from.map(function (v, i) { return lerp(v, rv.to[i], weu) - (i % 2 ? lift * 170 : 0); });
    [[-200, 18], [200, 32], [0, 46]].forEach(function (g, gi) { reviveGeyser(wcx + g[0], GROUND, t - g[1], gi === 2 ? 1.25 : 1); });
    if (t > 52) { ctx.globalAlpha = Math.max(0, 0.45 - (t - 52) / 90); drawStick(wpts, '#6ac8ff', 34, 1.3); ctx.globalAlpha = 1; }
    drawStick(wpts, rv.color, 7);
    drawLookHead(rv.ckey || rv.key, wpts, 1, f.facing || 1);
  } else if (rv.key === 'assassin') {
    // 어쌔신: 하늘에서 총알이 비처럼 쏟아지고, 탄피 소리 속에 일어남
    var acx = rv.to[0], aup = t < 82 ? 0 : Math.min(1, (t - 82) / 14), aeu = aup * aup * (3 - 2 * aup);
    var apts = rv.from.map(function (v, i) { return lerp(v, rv.to[i], aeu); });
    if (t < 90) { ctx.fillStyle = 'rgba(10,10,14,' + Math.min(0.45, t / 40) + ')'; ctx.fillRect(0, 0, W, H); }
    bulletRain().forEach(function (bl) {
      var bt = t - bl.t; if (bt < 0) return;
      var x = acx + bl.x, yy = -60 + bt * 70, gy = GROUND - 4;
      if (yy < gy) {
        ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,220,120,0.45)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x - bl.x * 0.02, yy - 120); ctx.stroke();
        ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x - bl.x * 0.015, yy - 80); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, yy, 4, 0, Math.PI * 2); ctx.fill();
      } else {
        var it = (yy - gy) / 70; if (it > 8) return;
        var q = it / 8; ctx.globalAlpha = 1 - q; ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 3;
        for (var k = 0; k < 5; k++) { var an = -Math.PI + k / 4 * Math.PI, d1 = 8 + q * 30; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + Math.cos(an) * d1, gy + Math.sin(an) * d1); ctx.stroke(); }
        ctx.fillStyle = '#2a2a2e'; ctx.beginPath(); ctx.ellipse(x, gy + 2, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    });
    // 쓰러진 자리 둘레에 박힌 총알 고리가 붉게 빛남
    if (t > 60 && t < 100) { var rq = Math.min(1, (t - 60) / 14) * Math.max(0, 1 - (t - 86) / 14); ctx.globalAlpha = rq; ctx.strokeStyle = '#ff3a3a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(acx, GROUND - 4, 170, 30, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
    if (t > 82) { ctx.globalAlpha = Math.max(0, 0.45 - (t - 82) / 70); drawStick(apts, '#ff3a3a', 34, 1.3); ctx.globalAlpha = 1; }
    drawStick(apts, rv.color, 7);
    drawLookHead(rv.ckey || rv.key, apts, 1, f.facing || 1);
  } else if (rv.key === 'gambler') {
    // 겜블러: 동전이 쏟아지며 일어남
    var gcx = rv.to[0], gup = t < 64 ? 0 : Math.min(1, (t - 64) / 18), geu = gup * gup * (3 - 2 * gup);
    var gpts = rv.from.map(function (v, i) { return lerp(v, rv.to[i], geu); });
    drawCoinRain(t, gcx, GROUND);
    if (t > 50) { ctx.globalAlpha = Math.min(0.4, (t - 50) / 40); drawStick(gpts, '#ffd23c', 34, 1.3); ctx.globalAlpha = 1; }
    drawStick(gpts, rv.color, 7);
    drawLookHead(rv.ckey || rv.key, gpts, 1, f.facing || 1);
  } else if (rv.key === 'flare') {
    // 플레어: 주변에서 참격이 날아들며 몸을 일으킨다
    var fcx = rv.to[0], fcy = GROUND - 180, ff = f.facing || 1;
    var up = t < 66 ? 0 : Math.min(1, (t - 66) / 16), eu = up * up * (3 - 2 * up);
    var fpts = rv.from.map(function (v, i) { return lerp(v, rv.to[i], eu); });
    var fr = seeded(41);
    ctx.lineCap = 'round';
    for (var si = 0; si < 18; si++) {
      var t0 = si * 3.6, ang = fr() * Math.PI, R = 230 + fr() * 100, age = t - t0;
      if (age < 0 || age > 16) continue;
      var q = age / 16, dxs = Math.cos(ang) * R, dys = Math.sin(ang) * R * 0.6;
      var x1 = fcx - dxs * (1 - q * 2), y1 = fcy - dys * (1 - q * 2), x2 = fcx - dxs * (1.9 - q * 2), y2 = fcy - dys * (1.9 - q * 2);
      ctx.globalAlpha = 0.55 * (1 - q); ctx.strokeStyle = '#2a6ae8'; ctx.lineWidth = 38; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.globalAlpha = 1 - q * 0.5; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    var glow = t < 66 ? Math.min(1, t / 60) : Math.max(0, 1 - (t - 66) / 40);
    if (glow > 0) { ctx.globalAlpha = 0.25 * glow; drawStick(fpts, '#6aa8ff', 36, 1.3); ctx.globalAlpha = 1; }
    drawStick(fpts, rv.color, 7);
    drawLookHead(rv.ckey || rv.key, fpts, 1, ff);
    if (t >= 82) {
      var ft5 = t - 82;
      for (var sj = 0; sj < 8; sj++) {
        var a5 = sj / 8 * Math.PI * 2, r1 = 60 + ft5 * 14, r2 = r1 + 70;
        ctx.globalAlpha = Math.max(0, 1 - ft5 / 30); ctx.strokeStyle = sj % 2 ? '#ffffff' : '#2a6ae8'; ctx.lineWidth = 12;
        ctx.beginPath(); ctx.moveTo(fcx + Math.cos(a5) * r1, fcy + Math.sin(a5) * r1 * 0.7); ctx.lineTo(fcx + Math.cos(a5) * r2, fcy + Math.sin(a5) * r2 * 0.7); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  } else if (rv.key === 'volt') {
    var vxp = rv.to[0];
    if (t < 60) {
      drawStick(rv.from, t < 20 ? '#b08a00' : '#e0b000', 7);
      if (t >= 20 && t < 28) drawBolt(vxp + 20, -20, rv.from[0], GROUND - 20, 99 + t, 10);
      if (t >= 20) for (var vs2 = 0; vs2 < 3; vs2++) { var va2 = t * 0.9 + vs2 * 2.1; drawBolt(rv.from[0], GROUND - 20, rv.from[0] + Math.cos(va2) * 90, GROUND - 30 + Math.sin(va2) * 40, t * 7 + vs2, 3); }
    } else {
      var vt = t - 60;
      if (vt < 10) drawBolt(vxp - 10, -20, vxp, GROUND, 333 + vt, 16, 1 - vt / 10);
      ctx.globalAlpha = 0.3; drawStick(rv.to, '#fff07a', 40, 1.4); ctx.globalAlpha = 1;
      drawStick(rv.to, '#e0b000', 7);
      for (var vs3 = 0; vs3 < 5; vs3++) { var va3 = vs3 * 1.26 + vt * 0.2; drawBolt(rv.to[0], rv.to[1] - 60, rv.to[0] + Math.cos(va3) * (90 + vt * 3), rv.to[1] - 60 + Math.sin(va3) * (90 + vt * 3), vt * 5 + vs3, 3, Math.max(0, 1 - vt / 45)); }
    }
  } else if (rv.key === 'nature') {
    var nx2 = rv.to[0];
    if (t < 30) { ctx.globalAlpha = 1 - t / 30; drawStick(rv.from, '#4ec41a', 7); ctx.globalAlpha = 1; }
    if (t < 80) {
      var gg = Math.min(1, Math.max(0, (t - 20) / 50)), th3 = 260 * gg, cr3 = 120 * gg;
      ctx.fillStyle = '#7a0a0a'; rrect(nx2 - 30 * gg - 4, GROUND - th3, 60 * gg + 8, th3 + 10, 26); ctx.fill();
      ctx.fillStyle = '#6ef014'; ctx.beginPath(); ctx.arc(nx2, GROUND - th3 - cr3 * 0.5, cr3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#18f024'; ctx.beginPath(); ctx.arc(nx2, GROUND - th3 - cr3 * 0.5, cr3 * 0.5, 0, Math.PI * 2); ctx.fill();
      for (var lv = 0; lv < 8; lv++) { var la = lv * 0.8 + t * 0.08, lr = 60 + (lv % 3) * 40; ctx.fillStyle = '#7ed84a'; ctx.beginPath(); ctx.ellipse(nx2 + Math.cos(la) * lr, GROUND - 120 + Math.sin(la) * lr * 0.6, 10, 5, la, 0, Math.PI * 2); ctx.fill(); }
    } else {
      var ft2 = t - 80;
      ctx.globalAlpha = 0.3; drawStick(rv.to, '#b8ff80', 40, 1.4); ctx.globalAlpha = 1;
      drawStick(rv.to, '#4ec41a', 7);
      for (var lb = 0; lb < 18; lb++) {
        var lba = lb / 18 * Math.PI * 2, dist = 40 + ft2 * 9;
        ctx.globalAlpha = Math.max(0, 1 - ft2 / 45); ctx.fillStyle = lb % 2 ? '#6ef014' : '#18f024';
        ctx.beginPath(); ctx.ellipse(nx2 + Math.cos(lba) * dist, GROUND - 280 + Math.sin(lba) * dist * 0.7 + ft2 * ft2 * 0.05, 12, 6, lba + ft2 * 0.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  } else if (rv.key === 'ice') {
    var bx0 = Math.min(rv.from[0], rv.from[4]) - 70, bx1 = Math.max(rv.from[0], rv.from[4], rv.from[16], rv.from[20]) + 70;
    if (rv.from[4] > rv.from[0]) { bx0 = Math.min(rv.from[16], rv.from[20], rv.from[0]) - 70; bx1 = rv.from[4] + 70; }
    if (t < 70) {
      drawStick(rv.from, '#22b8d0', 7);
      var g2 = Math.min(1, t / 26), bh = 120 * g2;
      ctx.fillStyle = 'rgba(190,240,255,0.65)'; ctx.strokeStyle = '#4ac6dc'; ctx.lineWidth = 4;
      ctx.fillRect(bx0, GROUND - bh, bx1 - bx0, bh); ctx.strokeRect(bx0, GROUND - bh, bx1 - bx0, bh);
      if (t > 28) {
        var rr2 = seeded(31 + d), nc = Math.floor((t - 28) / 4);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
        for (var ci = 0; ci < nc; ci++) {
          var sx = lerp(bx0, bx1, rr2()), sy = GROUND - rr2() * 110; ctx.beginPath(); ctx.moveTo(sx, sy);
          for (var cj = 0; cj < 3; cj++) { sx += (rr2() - 0.5) * 60; sy += (rr2() - 0.5) * 40; ctx.lineTo(sx, sy); } ctx.stroke();
        }
      }
    } else {
      var it2 = t - 70;
      ctx.globalAlpha = 0.3; drawStick(rv.to, '#9ff0ff', 40, 1.4); ctx.globalAlpha = 1;
      drawStick(rv.to, '#22b8d0', 7);
      rv.shards.forEach(function (sh) {
        var dist = 40 + sh.sp * Math.min(it2, 40), x = (bx0 + bx1) / 2 + Math.cos(sh.a) * dist * 1.4, y = GROUND - 60 + Math.sin(sh.a) * dist * 0.6 + it2 * it2 * 0.08;
        ctx.globalAlpha = Math.max(0, 1 - it2 / 50);
        ctx.save(); ctx.translate(x, y); ctx.rotate(sh.rot + it2 * 0.2); ctx.scale(sh.sz, sh.sz);
        ctx.fillStyle = 'rgba(200,245,255,0.9)'; ctx.strokeStyle = '#4ac6dc'; ctx.lineWidth = 3; ctx.fillRect(-14, -10, 28, 20); ctx.strokeRect(-14, -10, 28, 20);
        ctx.restore();
      });
      ctx.globalAlpha = 1;
      for (var sf2 = 0; sf2 < 10; sf2++) {
        var sa = sf2 * 0.63 + it2 * 0.05, sr = 120 + (sf2 % 3) * 40, sxx = rv.to[0] + Math.cos(sa) * sr, syy = rv.to[1] - 40 + Math.sin(sa) * sr * 0.8;
        ctx.globalAlpha = Math.max(0, 1 - it2 / 55); ctx.strokeStyle = '#7fe6ff'; ctx.lineWidth = 3;
        for (var arm = 0; arm < 3; arm++) { var aa2 = arm * Math.PI / 3; ctx.beginPath(); ctx.moveTo(sxx - Math.cos(aa2) * 10, syy - Math.sin(aa2) * 10); ctx.lineTo(sxx + Math.cos(aa2) * 10, syy + Math.sin(aa2) * 10); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
    }
  } else if (rv.key === 'orange') {
    if (t < 25) drawStick(rv.from, lerpColor('#ef7a1a', '#222222', t / 25), 7);
    else if (t < 50) drawFrags(rv, ease((t - 25) / 25), 0, '#222');
    else if (t < 85) drawFrags(rv, 1, ease((t - 50) / 35), '#222');
    else {
      var cp = t < 110 ? 0 : Math.min(1, (t - 110) / 20);
      var col = lerpColor('#222222', '#ef7a1a', cp);
      if (cp > 0) { ctx.globalAlpha = 0.3 * cp; drawStick(rv.to, '#ffb040', 40, 1.4); ctx.globalAlpha = 1; }
      drawStick(rv.to, col, 7);
      var cx = lerp(rv.to[2], rv.to[0], 0.35), cy = lerp(rv.to[3], rv.to[1], 0.35), rr = Math.min(22, (t - 85) * 1.5);
      if (t < 125) {
        ctx.fillStyle = '#e8321e'; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#e8321e'; ctx.lineWidth = 4;
        for (var q = 0; q < 2; q++) { var ph = ((t - 85) / 12 + q / 2) % 1; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.arc(cx, cy, 20 + ph * 110, 0, Math.PI * 2); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
      if (t >= 110) {
        ctx.strokeStyle = '#ef7a1a'; ctx.lineWidth = 5; var g = Math.min(1, (t - 110) / 10);
        for (var j = 0; j < 16; j++) {
          var an = j / 16 * Math.PI * 2, r0 = 170 + g * 60;
          ctx.globalAlpha = 1 - Math.max(0, (t - 125) / 25);
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0 * 1.4); ctx.lineTo(cx + Math.cos(an) * (r0 + 40), cy + Math.sin(an) * (r0 + 40) * 1.4); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
  } else {
    if (t < 95) {
      drawStick(rv.from, '#5a5a5a', 7);
      ctx.fillStyle = 'rgba(8,8,10,' + Math.min(1, t / 18) + ')'; ctx.fillRect(0, 0, W, H);
      if (t > 20) {
        var bt = t - 20;
        ctx.strokeStyle = '#f4f4f4'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        rv.branches.forEach(function (b) {
          if (bt <= b[4] * 1.2) return;
          var p = Math.min(1, (bt - b[4] * 1.2) / 10);
          ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(lerp(b[0], b[2], p), lerp(b[1], b[3], p)); ctx.stroke();
        });
        if (t > 80) { ctx.fillStyle = 'rgba(255,255,255,' + ((t - 80) / 15) + ')'; ctx.fillRect(0, 0, W, H); }
      }
    } else {
      var ft = t - 95;
      ctx.globalAlpha = 0.3; drawStick(rv.to, '#8a90a8', 40, 1.4); ctx.globalAlpha = 1;
      drawStick(rv.to, '#5a5a5a', 7);
      var cx2 = f.x, cy2 = GROUND - 190;
      rv.shards.forEach(function (sh) {
        var dist = 60 + sh.sp * Math.min(ft, 30) * (1 - Math.max(0, ft - 30) / 60), an = sh.a + ft * 0.05;
        var x = cx2 + Math.cos(an) * dist * 1.3, y = cy2 + Math.sin(an) * dist * 0.8;
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, ft - 45) / 20);
        ctx.save(); ctx.translate(x, y); ctx.rotate(sh.rot + ft * 0.15); ctx.scale(sh.sz, sh.sz);
        ctx.fillStyle = ft < 30 ? '#1a1a1a' : '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(12, 0); ctx.lineTo(0, 30); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      });
      ctx.globalAlpha = 1;
    }
  }
  drawWords(game.words);
}
export function drawRevivePrompt() {
  if (game.mode !== 'ko' || game.timeout || game.winner < 0 || game.t < 20 || game.t >= 230) return;
  var dd = 1 - game.winner, fd = game.f[dd];
  if (fd.hp <= 0 && fd.gauge < 1000) {
    outlinedText('부활 불가 · 필살 게이지 ' + Math.floor(fd.gauge / 10) + '% (100% 필요)', clamp(fd.x, 480, W - 480), 740, 48, '#dddddd', '#444', 'center');
    return;
  }
  if (!canRevive()) return;
  var d = 1 - game.winner, f = game.f[d], a = 0.6 + 0.4 * Math.sin(game.frame / 5);
  var x = clamp(f.x, 360, W - 360);
  outlinedText(keyLabel(BIND[d].rv) + ' : 부활!', x, 720, 64, '#ffe23c', '#c01e00', 'center', 0, 1, a);
  var p = 1 - (game.t - 20) / 210;
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - 160, 770, 320, 14);
  ctx.fillStyle = '#ffe23c'; ctx.fillRect(x - 160, 770, 320 * p, 14);
  ctx.font = '700 28px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = '#333'; ctx.fillText('필살 게이지를 모두 써서 체력 1/3로 부활 · 이번 판만 공격력 1.2배', x, 812);
}
export var KEYBTN = [1530, 30, 360, 74];
