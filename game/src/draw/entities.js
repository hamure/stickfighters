// v1 game.js 에서 옮겨 온 모듈 (Phaser 버전에 맞게 정리)
import { GROUND, H, W } from '../core/const.js';
import { ease, lerp, rnd, seeded, sgn } from '../core/util.js';
import { CINFO, NET_H, NET_HALF } from '../data/characters.js';
import { laserBeams } from '../game/entities.js';
import { floorAtX } from '../game/fighter.js';
import { enemyOf } from '../game/spawn.js';
import { game } from '../game/state.js';
import { ctx, outlinedText, rrect } from '../gfx/ctx.js';
import { drawBolt, drawSigil, drawVine } from './fighters.js';
import { drawEvMeteor, drawBsWave, drawBsFire, drawRaceObj } from './fun.js';
import { drawBRocket, drawBBomb, drawBBlast, drawBNuke } from './bomber.js';
import { drawGStone, drawGField, drawGLift, drawGCrush, drawGCrack } from './gravity.js';
import { drawAKnife, drawAKStuck, drawABullet, drawAKFall, drawASlashFx, drawATracer } from './assassin.js';
import { drawWJet, drawWDrop, drawWBubble, drawWGeyser, drawWWave, drawWTsunami, drawWPuddle } from './water.js';
import { drawCTrap, drawCReflect, drawCSuper, drawCMeteor } from './charx.js';
import { drawSkillArt, drawSkillShape } from '../chars/shapes.js';
import { PO } from '../data/poses.js';
import { drawLookHead, drawStick } from './fighters.js';
import { drawHadoken, drawOryu, drawTornado } from './hayate.js';
import { drawCrate } from './vbattle.js';
import { drawGCoin, drawGMine, drawGRico, drawGShot, drawGUlt } from './gambler.js';
import { drawHBomb, drawHBullet, drawHMissile, drawVBoard, drawVBomb, drawVPark, drawVSmoke, drawVehicleIcon , drawCvMine, drawCvShock, drawCvNet } from './vehicle.js';
import { drawFWave, drawFlCut, drawFlLine, drawFlRing, drawFlSuper } from './flare.js';
import { TURRET_H, WALL_H, WALL_HW } from '../game/wall.js';

function skillVis(e, x, y, r, dir, rot) {
  var sk = e.sk;
  if (sk.shape === 'art' && sk.art && sk.art.shapes && sk.art.shapes.length) drawSkillArt(sk.art.shapes, x, y, r, dir, rot);
  else drawSkillShape(sk.shape === 'art' ? 'orb' : sk.shape, sk.color, x, y, r, dir, game.frame + (e.t || 0));
}
function drawCSkill(e) {
  var sk = e.sk, c = sk.color;
  if (e.kind === 'shot') {
    if (e.delay > 0) return;
    for (var i = e.trail.length - 1; i >= 1; i--) { ctx.globalAlpha = 0.28 * (1 - i / e.trail.length); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(e.trail[i][0], e.trail[i][1], e.r * (1 - i * 0.1), 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    var rot = sk.path === 'arc' ? Math.atan2(e.vy, Math.abs(e.vx)) * e.dir : 0;
    skillVis(e, e.x, e.y, e.r, e.dir, rot);
  } else if (e.kind === 'drop') {
    if (e.t <= 0) return;
    var a = 0.35 + 0.25 * Math.sin(e.t * 0.6);
    ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.setLineDash([12, 10]);
    ctx.beginPath(); ctx.ellipse(e.x, e.y0 - 4, e.r * 1.6, e.r * 0.45, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    if (e.t >= 26) skillVis(e, e.x, e.y, e.r * 1.1, 1, Math.PI / 2);
  } else if (e.kind === 'rise') {
    if (e.t <= 0) return;
    if (e.t < 24) {
      ctx.globalAlpha = 0.3 + 0.3 * Math.sin(e.t * 0.7); ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(e.x, e.y0 - 4, e.r * 1.5, e.r * 0.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; return;
    }
    var h = e.h || 0, hw = Math.max(34, e.r * 1.1);
    if (h < 2) return;
    ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(e.x - hw, e.y0); ctx.lineTo(e.x - hw * 0.55, e.y0 - h * 0.8); ctx.lineTo(e.x, e.y0 - h); ctx.lineTo(e.x + hw * 0.55, e.y0 - h * 0.8); ctx.lineTo(e.x + hw, e.y0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(e.x - hw * 0.3, e.y0); ctx.lineTo(e.x - hw * 0.15, e.y0 - h * 0.75); ctx.lineTo(e.x, e.y0 - h * 0.9); ctx.lineTo(e.x, e.y0); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    skillVis(e, e.x, e.y0 - h, e.r * 0.9, 1, -Math.PI / 2);
  } else {
    var rr = e.rr || 0, al = e.t < 14 ? 1 : Math.max(0, 1 - (e.t - 14) / 10);
    ctx.globalAlpha = 0.22 * al; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(e.x, e.y, rr, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = al; ctx.strokeStyle = c; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(e.x, e.y, rr, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(e.x, e.y, rr * 0.82, 0, Math.PI * 2); ctx.stroke();
    for (var k = 0; k < 6; k++) { var an = k / 6 * Math.PI * 2 + e.t * 0.12; skillVis(e, e.x + Math.cos(an) * rr, e.y + Math.sin(an) * rr, e.r * 0.55, 1, an); }
    ctx.globalAlpha = 1;
  }
}
// 래플리커 분신: 밝은 하늘색 막대 인간 + 머리띠
var CLONE_C = '#8ad8f6';
export function drawCloneFig(c) {
  var pose = typeof c.pose === 'string' ? PO[c.pose] || PO.IDLE : c.pose, k = c.sc || 1;
  var hx = c.x, hy = c.y - pose.hy * k, pts = [hx, hy];
  for (var i = 0; i < 20; i += 2) pts.push(hx + pose.p[i] * c.dir * k, hy + pose.p[i + 1] * k);
  var a0 = ctx.globalAlpha;
  ctx.globalAlpha = a0 * c.al * 0.35; drawStick(pts, '#ffffff', 20 * k, k * 1.2);
  ctx.globalAlpha = a0 * c.al * 0.85; drawStick(pts, CLONE_C, 8 * k, k);
  drawLookHead('rclone', pts, k, c.dir);
  ctx.globalAlpha = a0;
}
function drawRock(e) {
  for (var i = e.trail.length - 1; i >= 1; i--) { ctx.globalAlpha = 0.22 * (1 - i / e.trail.length); ctx.fillStyle = '#c8a070'; ctx.beginPath(); ctx.arc(e.trail[i][0], e.trail[i][1], e.r * 0.8, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
  var r = e.r; ctx.beginPath();
  var sh = [1, 0.82, 0.95, 0.78, 1, 0.86, 0.92, 0.8];
  for (var j = 0; j < 8; j++) { var a = j / 8 * Math.PI * 2; ctx.lineTo(Math.cos(a) * r * sh[j], Math.sin(a) * r * sh[j]); }
  ctx.closePath(); ctx.fillStyle = e.halfDmg ? '#e6c08a' : '#c8a070'; ctx.fill(); ctx.strokeStyle = '#5a3e1e'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = 'rgba(255,240,210,0.5)'; ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.3, r * 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,62,30,0.6)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-r * 0.1, r * 0.1); ctx.lineTo(r * 0.4, r * 0.35); ctx.moveTo(r * 0.1, -r * 0.5); ctx.lineTo(r * 0.25, -r * 0.15); ctx.stroke();
  ctx.restore();
}
// 수류탄 그림 (손에 든 것과 날아가는 것 공용)
export function drawGrenadeAt(x, y, k, rot, blink) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(k, k);
  ctx.fillStyle = '#4e6a2a'; ctx.strokeStyle = '#1a2410'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 4, 15, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,30,10,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.moveTo(-13, 10); ctx.lineTo(13, 10); ctx.moveTo(0, -14); ctx.lineTo(0, 22); ctx.stroke();
  ctx.fillStyle = '#7a7a86'; ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 2; ctx.fillRect(-6, -22, 12, 9); ctx.strokeRect(-6, -22, 12, 9);
  ctx.strokeStyle = '#b8b8c4'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(6, -20); ctx.quadraticCurveTo(18, -16, 12, -2); ctx.stroke();
  if (blink) { ctx.fillStyle = '#ff2a1e'; ctx.beginPath(); ctx.arc(0, -24, 5, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
function drawGrenade(e) {
  var left = e.fuse - e.t, blink = left < 60 ? (e.t % 6) < 3 : (e.t % 20) < 10;
  drawGrenadeAt(e.x, e.y, 1.15, e.rot, blink);
  if (left < 60) { ctx.globalAlpha = 0.25 + 0.2 * Math.sin(e.t); ctx.strokeStyle = '#ff2a1e'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.ellipse(e.x, floorAtX(e.x) - 4, 135, 22, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
}
function drawGBoom(e) {
  var q = e.t / 26, R = 135 * (0.4 + 0.6 * Math.min(1, e.t / 6)), al = Math.max(0, 1 - q);
  ctx.globalAlpha = 0.55 * al; ctx.fillStyle = '#ff8a1e'; ctx.beginPath(); ctx.arc(e.x, e.y - 40, R, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.85 * al; ctx.fillStyle = '#ffe23c'; ctx.beginPath(); ctx.arc(e.x, e.y - 40, R * 0.6, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = al; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e.x, e.y - 40, R * 0.25 * (1 - q), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,80,' + (0.7 * al) + ')'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(e.x, e.y - 40, 135 + 90 * Math.min(1, e.t / 10), 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
}
// 벽 아이템: 벽돌 기둥 + 포탑, 맞을수록 금이 감
function drawWallEnt(e) {
  var hw = WALL_HW, H = WALL_H, x0 = e.x - hw, top = e.y - H, rise = Math.min(1, e.t / 8), yy = e.y - H * rise;
  ctx.save();
  ctx.fillStyle = '#9a6a42'; ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 4;
  ctx.fillRect(x0, yy, hw * 2, e.y - yy); ctx.strokeRect(x0, yy, hw * 2, e.y - yy);
  ctx.strokeStyle = 'rgba(58,36,18,0.7)'; ctx.lineWidth = 2;
  for (var r = 0; r * 30 < e.y - yy; r++) {
    var by = yy + r * 30; ctx.beginPath(); ctx.moveTo(x0, by); ctx.lineTo(x0 + hw * 2, by); ctx.stroke();
    var off = r % 2 ? hw : hw / 2; ctx.beginPath(); ctx.moveTo(x0 + off, by); ctx.lineTo(x0 + off, by + 30); if (r % 2 === 0) { ctx.moveTo(x0 + off + hw, by); ctx.lineTo(x0 + off + hw, by + 30); } ctx.stroke();
  }
  // 금
  ctx.strokeStyle = '#1a0e06'; ctx.lineWidth = 3;
  var cracks = [[0.2, 0.3], [0.7, 0.55], [0.4, 0.8], [0.8, 0.2], [0.3, 0.6], [0.6, 0.4], [0.5, 0.15]];
  for (var c = 0; c < Math.min(e.hits, cracks.length); c++) {
    var cx = x0 + cracks[c][0] * hw * 2, cy = top + cracks[c][1] * H;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 10, cy + 14); ctx.lineTo(cx + 4, cy + 26); ctx.moveTo(cx + 10, cy + 14); ctx.lineTo(cx + 22, cy + 18); ctx.stroke();
  }
  if (e.flash > 0) { ctx.globalAlpha = e.flash / 8; ctx.fillStyle = '#fff'; ctx.fillRect(x0, yy, hw * 2, e.y - yy); ctx.globalAlpha = 1; }
  // 포탑
  var tx = e.x, ty = yy - TURRET_H * 0.55;
  ctx.fillStyle = '#4a4f5c'; ctx.strokeStyle = '#15171c'; ctx.lineWidth = 4;
  ctx.fillRect(tx - 28, yy - TURRET_H * 0.35, 56, TURRET_H * 0.35); ctx.strokeRect(tx - 28, yy - TURRET_H * 0.35, 56, TURRET_H * 0.35);
  ctx.save(); ctx.translate(tx, ty); ctx.rotate(e.aim || 0);
  ctx.fillStyle = '#2a2d36'; ctx.fillRect(0, -6, 46, 12); ctx.strokeRect(0, -6, 46, 12);
  if (e.muzzle > 0) { ctx.fillStyle = '#ffe23c'; ctx.beginPath(); ctx.moveTo(46, 0); ctx.lineTo(70, -12); ctx.lineTo(64, 0); ctx.lineTo(70, 12); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#5a606e'; ctx.beginPath(); ctx.arc(tx, ty, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = e.cd < 30 && (e.t % 6) < 3 ? '#ff2a1e' : '#6af06a'; ctx.beginPath(); ctx.arc(tx, ty, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // 남은 내구도 (8칸)
  for (var k = 0; k < e.max; k++) { ctx.fillStyle = k < e.max - e.hits ? '#ffd23c' : 'rgba(0,0,0,0.35)'; ctx.fillRect(e.x - 44 + k * 11, yy - TURRET_H - 22, 9, 9); }
}
function drawTBullet(e) {
  ctx.strokeStyle = 'rgba(255,210,60,0.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(e.x - e.vx * 1.2, e.y - e.vy * 1.2); ctx.lineTo(e.x, e.y); ctx.stroke();
  ctx.fillStyle = '#ffe23c'; ctx.beginPath(); ctx.arc(e.x, e.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#6a4a00'; ctx.lineWidth = 2; ctx.stroke();
}
export function drawEnt(e) {
  if (e.cl && e.cl.length) e.cl.forEach(drawCloneFig);
  switch (e.type) {
    case 'hadoken': drawHadoken(e); break;
    case 'oryu': drawOryu(e); break;
    case 'tornado': drawTornado(e); break;
    case 'hslamLand': break;
    case 'fwave': drawFWave(e); break;
    case 'flLine': drawFlLine(e); break;
    case 'flCut': drawFlCut(e); break;
    case 'flRing': drawFlRing(e); break;
    case 'flSuper': drawFlSuper(e); break;
    case 'flCuts': case 'flDiveHit': break;
    case 'vpark': drawVPark(e); break;
    case 'gshot': drawGShot(e); break;
    case 'gcoin': drawGCoin(e); break;
    case 'grico': drawGRico(e); break;
    case 'gmine': drawGMine(e); break;
    case 'gult': drawGUlt(e); break;
    case 'vbomb': drawVBomb(e); break;
    case 'hbullet': drawHBullet(e); break;
    case 'hmissile': drawHMissile(e); break;
    case 'hbomb': drawHBomb(e); break;
    case 'cvmine': drawCvMine(e); break;
    case 'evmeteor': drawEvMeteor(e); break;
    case 'bswave': drawBsWave(e); break;
    case 'bsfire': drawBsFire(e); break;
    case 'rcrate': case 'rboost': case 'roil': case 'rring': drawRaceObj(e); break;
    case 'brocket': drawBRocket(e); break;
    case 'bbomb': case 'bbomb2': drawBBomb(e); break;
    case 'bblast': drawBBlast(e); break;
    case 'bnuke': drawBNuke(e); break;
    case 'wjet': drawWJet(e); break;
    case 'wdrop': drawWDrop(e); break;
    case 'wbubble': drawWBubble(e); break;
    case 'wgeyser': drawWGeyser(e); break;
    case 'wwave': drawWWave(e); break;
    case 'wtsunami': drawWTsunami(e); break;
    case 'wpuddle': drawWPuddle(e); break;
    case 'aknife': drawAKnife(e); break;
    case 'gstone': drawGStone(e); break;
    case 'gfield': drawGField(e); break;
    case 'glift': drawGLift(e); break;
    case 'gcrush': drawGCrush(e); break;
    case 'gcrack': drawGCrack(e); break;
    case 'akstuck': drawAKStuck(e); break;
    case 'abullet': drawABullet(e); break;
    case 'akfall': drawAKFall(e); break;
    case 'aslashfx': drawASlashFx(e); break;
    case 'atracer': drawATracer(e); break;
    case 'ctrap': drawCTrap(e); break;
    case 'creflect': drawCReflect(e); break;
    case 'csuper': drawCSuper(e); break;
    case 'cmeteor': drawCMeteor(e); break;
    case 'cvshock': drawCvShock(e); break;
    case 'cvnet': drawCvNet(e); break;
    case 'hflare': case 'hhang': case 'hcarpet': break;
    case 'vboard': drawVBoard(e); break;
    case 'vsmoke': drawVSmoke(e); break;
    case 'wall': drawWallEnt(e); break;
    case 'tbullet': drawTBullet(e); break;
    case 'grenade': drawGrenade(e); break;
    case 'gboom': drawGBoom(e); break;
    case 'rrock': drawRock(e); break;
    case 'cskill': drawCSkill(e); break;
    case 'bullet':
      ctx.globalAlpha = 0.35; ctx.strokeStyle = '#555'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - sgn(e.vx) * 70, e.y); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.ellipse(e.x, e.y, 11, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 'beamfx':
      var ba = Math.max(0, 1 - e.t / e.max), bw = e.w * (0.6 + 0.4 * ba);
      ctx.fillStyle = 'rgba(160,110,255,' + (0.35 * ba) + ')'; ctx.fillRect(e.x - bw, 0, bw * 2, e.y2);
      ctx.fillStyle = 'rgba(110,240,255,' + (0.8 * ba) + ')'; ctx.fillRect(e.x - bw * 0.55, 0, bw * 1.1, e.y2);
      ctx.fillStyle = 'rgba(255,255,255,' + ba + ')'; ctx.fillRect(e.x - bw * 0.22, 0, bw * 0.44, e.y2);
      ctx.fillStyle = 'rgba(110,240,255,' + (0.6 * ba) + ')'; ctx.beginPath(); ctx.ellipse(e.x, e.y2, bw * 1.6, bw * 0.35, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 'drone':
      ctx.save(); ctx.translate(e.x, e.y);
      ctx.strokeStyle = '#2a2e38'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-34, -8); ctx.lineTo(34, -8); ctx.stroke();
      var rw = 22 * Math.abs(Math.sin(e.t * 0.9));
      ctx.fillStyle = 'rgba(60,60,80,0.55)'; ctx.beginPath(); ctx.ellipse(-34, -14, rw + 4, 4, 0, 0, Math.PI * 2); ctx.ellipse(34, -14, rw + 4, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9ced8'; ctx.beginPath(); ctx.ellipse(0, 0, 26, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0b2a33'; ctx.beginPath(); ctx.arc(e.dir * 10, 2, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = (e.t === 32 || e.t === 52 || e.t === 72 || e.t % 20 < 10) ? '#6af0ff' : '#2aa0b8'; ctx.beginPath(); ctx.arc(e.dir * 10, 2, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      break;
    case 'mbeam':
      var ml = 3.2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(160,110,255,0.45)'; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(e.x - e.vx * ml, e.y - e.vy * ml); ctx.lineTo(e.x, e.y); ctx.stroke();
      ctx.strokeStyle = '#6af0ff'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(e.x - e.vx * ml, e.y - e.vy * ml); ctx.lineTo(e.x, e.y); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x - e.vx * ml * 0.8, e.y - e.vy * ml * 0.8); ctx.lineTo(e.x, e.y); ctx.stroke();
      break;
    case 'mine':
      var armed = e.t >= 32, blink = armed && (Math.floor(e.t / 8) % 2 === 0);
      if (armed) { ctx.strokeStyle = 'rgba(106,240,255,' + (0.25 + 0.2 * Math.sin(e.t / 4)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(e.x, e.y - 2, 60, 12, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = '#3a3e4a'; ctx.strokeStyle = '#1a1c22'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(e.x, e.y - 6, 26, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8a90a0'; ctx.beginPath(); ctx.ellipse(e.x, e.y - 11, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = blink ? '#6af0ff' : armed ? '#2a7a8a' : '#ff6a3a'; ctx.beginPath(); ctx.arc(e.x, e.y - 14, 4.5, 0, Math.PI * 2); ctx.fill();
      if (blink) { ctx.fillStyle = 'rgba(106,240,255,0.35)'; ctx.beginPath(); ctx.arc(e.x, e.y - 14, 11, 0, Math.PI * 2); ctx.fill(); }
      break;
    case 'orbital':
      var obt = e.t - 48;
      if (e.t >= 48) { ctx.fillStyle = 'rgba(20,10,50,' + (obt > 90 ? Math.max(0, 0.32 - (obt - 90) / 40) : 0.32) + ')'; ctx.fillRect(0, 0, W, H); }
      var sx2 = e.x, sy2 = 70 + Math.sin(e.t * 0.05) * 6;
      ctx.save(); ctx.translate(sx2, sy2);
      ctx.fillStyle = '#3a6ac8'; ctx.strokeStyle = '#1a1c22'; ctx.lineWidth = 3;
      ctx.fillRect(-92, -14, 56, 28); ctx.strokeRect(-92, -14, 56, 28); ctx.fillRect(36, -14, 56, 28); ctx.strokeRect(36, -14, 56, 28);
      ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(36, 0); ctx.stroke();
      ctx.fillStyle = '#c9ced8'; ctx.fillRect(-22, -20, 44, 40); ctx.strokeRect(-22, -20, 44, 40);
      ctx.fillStyle = '#6af0ff'; ctx.beginPath(); ctx.arc(0, 24, 9, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (e.t >= 48 && obt < 82) {
        var gy = floorAtX(e.x), pr = 70 + 18 * Math.sin(e.t * 0.3);
        ctx.strokeStyle = 'rgba(255,80,120,0.9)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(e.x, gy - 6, pr, pr * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(e.x - pr - 20, gy - 6); ctx.lineTo(e.x + pr + 20, gy - 6); ctx.moveTo(e.x, gy - 6 - pr * 0.4); ctx.lineTo(e.x, gy - 6 + pr * 0.4); ctx.stroke();
        ctx.setLineDash([12, 12]); ctx.strokeStyle = 'rgba(106,240,255,0.5)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(e.x, sy2 + 30); ctx.lineTo(e.x, gy - 10); ctx.stroke(); ctx.setLineDash([]);
      }
      break;
    case 'boltfx':
      drawBolt(e.x1, e.y1, e.x2, e.y2, e.seed + Math.floor(e.t / 2), e.w, Math.max(0, 1 - e.t / e.max));
      break;
    case 'ballbolt':
      ctx.fillStyle = 'rgba(255,230,80,0.35)'; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff6b0'; ctx.strokeStyle = '#e0b000'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (var bb = 0; bb < 3; bb++) { var ba = e.t * 0.7 + bb * 2.1; drawBolt(e.x, e.y, e.x + Math.cos(ba) * e.r * 2, e.y + Math.sin(ba) * e.r * 2, e.t * 3 + bb, 2.5); }
      break;
    case 'thunder':
      if (e.t < 18) {
        ctx.fillStyle = 'rgba(60,60,80,' + (0.3 + e.t / 40) + ')'; ctx.beginPath(); ctx.ellipse(e.x, 190, 140, 40, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(224,176,0,' + (0.4 + 0.4 * Math.sin(e.t * 1.3)) + ')'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(e.x, GROUND - 4, 70, 14, 0, 0, Math.PI * 2); ctx.stroke();
      }
      break;
    case 'storm':
      if (e.t >= 48) { ctx.fillStyle = 'rgba(20,20,40,' + (e.t - 48 > 64 ? Math.max(0, 0.3 - (e.t - 112) / 30) : 0.3) + ')'; ctx.fillRect(0, 0, W, H); }
      ctx.fillStyle = 'rgba(60,60,80,0.6)'; ctx.beginPath(); ctx.ellipse(e.x, 190, 220 * Math.min(1, e.t / 20), 50, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 'wrath':
      var de = enemyOf(e);
      if (e.ph === 'wait' && e.t >= 48) {
        ctx.fillStyle = 'rgba(78,196,26,' + (0.3 + 0.3 * Math.sin(e.t)) + ')'; ctx.beginPath(); ctx.ellipse(e.x0, GROUND - 3, 60, 12, 0, 0, Math.PI * 2); ctx.fill();
      }
      if (e.ph === 'rise' || (e.ph === 'v1' && e.pt < 6)) {
        var vt = e.ph === 'rise' ? Math.min(1, e.pt / 18) : 1, fade = e.ph === 'v1' ? 1 - e.pt / 6 : 1;
        ctx.globalAlpha = fade; drawVine(e.sx, GROUND, e.sx, lerp(GROUND, (de.y || GROUND) - 40, vt), 26, e.t); ctx.globalAlpha = 1;
      }
      if ((e.ph === 'v1' || e.ph === 'v2') && e.vlen > 0) {
        var wallX2 = e.side > 0 ? W : 0, vy2 = (e.fy == null ? de.y - 180 : de.y - 180);
        drawVine(wallX2, vy2, wallX2 - e.side * e.vlen, vy2, 22, e.t);
      }
      if ((e.ph === 'grab' || e.ph === 'slam') && e.gtop != null) {
        drawVine(e.gx, GROUND + 10, e.gx, e.gtop, 40, e.t);
        if (e.ph === 'slam' || e.pt >= 16) {
          ctx.strokeStyle = '#3a9a10'; ctx.lineWidth = 14; ctx.lineCap = 'round';
          for (var lp = 0; lp < 3; lp++) { ctx.beginPath(); ctx.ellipse(de.x, de.y - 150 - lp * 40, 70, 22, 0.15 * (lp - 1), 0, Math.PI * 2); ctx.stroke(); }
        }
      }
      break;
    case 'net':
      var na = Math.min(1, e.life / 12);
      ctx.globalAlpha = na;
      if (e.t < 16) {
        var q = e.t / 16;
        for (var si = -1; si <= 1; si += 2) {
          var sx = lerp(e.x0, e.x + si * NET_HALF, q), sy = lerp(e.y0, GROUND - 6, q) - Math.sin(q * Math.PI) * 160;
          ctx.fillStyle = '#5a0a0a'; ctx.beginPath(); ctx.arc(sx, sy, 9, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        var gh = NET_H * Math.min(1, (e.t - 16) / 6), lx = e.x - NET_HALF, rx = e.x + NET_HALF, top = GROUND - gh;
        var bx = e.bulge > 0 ? e.bulgeDir * e.bulge * 4 : 0, by = e.bulgeY || GROUND - gh / 2;
        ctx.strokeStyle = 'rgba(78,196,26,0.75)'; ctx.lineWidth = 2.5;
        for (var mi = 0; mi <= 6; mi++) {
          var yy = top + gh * mi / 6;
          ctx.beginPath(); ctx.moveTo(lx, yy); ctx.quadraticCurveTo(e.x + bx * (1 - Math.abs(yy - by) / gh), yy, rx, yy); ctx.stroke();
        }
        for (var mj = 0; mj <= 4; mj++) {
          var xx = lx + (rx - lx) * mj / 4;
          ctx.beginPath(); ctx.moveTo(xx, top); ctx.quadraticCurveTo(xx + bx, by, xx, GROUND); ctx.stroke();
        }
        ctx.strokeStyle = '#4ec41a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(lx, GROUND); ctx.lineTo(lx + 3, top); ctx.moveTo(rx, GROUND); ctx.lineTo(rx - 3, top); ctx.stroke();
        ctx.fillStyle = '#5a0a0a';
        [[lx, GROUND], [rx, GROUND], [lx + 3, top], [rx - 3, top]].forEach(function (pt) { ctx.beginPath(); ctx.arc(pt[0], pt[1], 9, 0, Math.PI * 2); ctx.fill(); });
      }
      ctx.globalAlpha = 1;
      break;
    case 'vspike':
      var vg = e.g || 0;
      if (e.t < e.delay) {
        ctx.fillStyle = 'rgba(78,196,26,' + (0.3 + 0.3 * Math.sin(e.t)) + ')'; ctx.beginPath(); ctx.ellipse(e.x, GROUND - 3, 40, 8, 0, 0, Math.PI * 2); ctx.fill();
      } else if (vg > 0) {
        var vh = e.h * vg, nseg = Math.max(2, Math.round(5 * e.h / 230)), seg = vh / nseg;
        ctx.fillStyle = '#eaffd8'; ctx.strokeStyle = '#4ec41a'; ctx.lineWidth = 4;
        for (var vi2 = 0; vi2 < nseg; vi2++) {
          var yb = GROUND - vi2 * seg;
          ctx.beginPath(); ctx.moveTo(e.x - 20, yb - seg); ctx.lineTo(e.x + 20, yb - seg); ctx.lineTo(e.x, yb); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      }
      break;
    case 'tree':
      var tg = e.g || 0, tf = e.t > 62 ? Math.max(0, 1 - (e.t - 62) / 10) : 1;
      if (e.t < 14) {
        ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 3;
        for (var ck = -2; ck <= 2; ck++) { ctx.beginPath(); ctx.moveTo(e.x, GROUND); ctx.lineTo(e.x + ck * 26, GROUND - 6 - Math.abs(ck) * 3); ctx.stroke(); }
        for (var lk = 0; lk < 3; lk++) { ctx.fillStyle = '#7ed84a'; ctx.beginPath(); ctx.ellipse(e.x + (lk - 1) * 20, GROUND - 14 - (e.t % 6), 7, 4, 0.5, 0, Math.PI * 2); ctx.fill(); }
      } else {
        var th2 = e.h * tg, cr = (e.big ? 150 : 110) * tg;
        ctx.globalAlpha = tf;
        ctx.fillStyle = '#7a0a0a'; rrect(e.x - 34, GROUND - th2, 68, th2 + 20, 30); ctx.fill();
        ctx.fillStyle = '#6ef014'; ctx.beginPath(); ctx.arc(e.x, GROUND - th2 - cr * 0.55, cr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#18f024'; ctx.beginPath(); ctx.arc(e.x, GROUND - th2 - cr * 0.55, cr * 0.52, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      break;
    case 'javelin':
      ctx.save(); ctx.translate(e.x, e.y); ctx.scale(sgn(e.vx), 1);
      ctx.strokeStyle = '#1f9fb6'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-110, 0); ctx.lineTo(50, 0); ctx.stroke();
      ctx.fillStyle = '#c8f6ff'; ctx.strokeStyle = '#1a7f95'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(46, 0); ctx.lineTo(64, -12); ctx.lineTo(96, 0); ctx.lineTo(64, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 0.3; ctx.strokeStyle = '#7fd8ea'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-120, -8); ctx.lineTo(-190, -8); ctx.moveTo(-120, 8); ctx.lineTo(-170, 8); ctx.stroke();
      ctx.restore(); ctx.globalAlpha = 1;
      break;
    case 'cage':
      var cx = e.x, cyb = GROUND, ch2 = 380, cw = 220;
      if (e.t < 18) {
        ctx.setLineDash([14, 10]); ctx.strokeStyle = 'rgba(30,160,190,' + (0.4 + 0.4 * Math.sin(e.t)) + ')'; ctx.lineWidth = 4;
        ctx.strokeRect(cx - cw / 2, cyb - ch2, cw, ch2); ctx.setLineDash([]);
      } else {
        var close = Math.min(1, (e.t - 18) / 4), fade = e.t > 76 ? Math.max(0, 1 - (e.t - 76) / 10) : 1;
        ctx.globalAlpha = fade;
        ctx.fillStyle = 'rgba(200,245,255,0.55)'; ctx.strokeStyle = '#4ac6dc'; ctx.lineWidth = 4;
        var off = (1 - close) * 120;
        ctx.fillRect(cx - cw / 2 - off - 18, cyb - ch2, 22, ch2); ctx.strokeRect(cx - cw / 2 - off - 18, cyb - ch2, 22, ch2);
        ctx.fillRect(cx + cw / 2 + off - 4, cyb - ch2, 22, ch2); ctx.strokeRect(cx + cw / 2 + off - 4, cyb - ch2, 22, ch2);
        ctx.fillRect(cx - cw / 2 - 18, cyb - ch2 - 22 - off, cw + 40, 22); ctx.strokeRect(cx - cw / 2 - 18, cyb - ch2 - 22 - off, cw + 40, 22);
        ctx.globalAlpha = 1;
      }
      break;
    case 'vortex':
      ctx.save(); ctx.translate(e.x, e.y);
      var vs = Math.min(1, e.t / 8) * (e.t > 100 ? Math.max(0, 1 - (e.t - 100) / 10) : 1); ctx.scale(vs, vs);
      ctx.strokeStyle = '#111'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 95, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 3;
      for (var vi = 0; vi < 5; vi++) {
        var va = e.t * 0.25 + vi * 1.25;
        ctx.beginPath(); ctx.arc(0, 0, 20 + vi * 13, va, va + 2.2); ctx.stroke();
      }
      ctx.restore();
      break;
    case 'glacier':
      if (e.t < 48 || (e.t - 48) < 40) {
        ctx.globalAlpha = 0.35 + 0.2 * Math.sin(e.t / 3); ctx.fillStyle = '#4ac6dc';
        ctx.beginPath(); ctx.ellipse(e.x, GROUND - 4, 90, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      }
      if (e.px != null && e.t - 48 >= 38) {
        var gf = e.t - 48 > 96 ? Math.max(0, 1 - (e.t - 48 - 96) / 14) : 1;
        ctx.globalAlpha = gf;
        ctx.fillStyle = 'rgba(200,245,255,0.75)'; ctx.strokeStyle = '#4ac6dc'; ctx.lineWidth = 5;
        ctx.fillRect(e.px - 70, e.py - 600, 140, 600); ctx.strokeRect(e.px - 70, e.py - 600, 140, 600);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(e.px - 40, e.py - 580); ctx.lineTo(e.px - 40, e.py - 40); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      break;
    case 'icespear':
      ctx.save(); ctx.translate(e.x, e.y);
      ctx.strokeStyle = '#1f9fb6'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(0, -20); ctx.stroke();
      ctx.fillStyle = '#c8f6ff'; ctx.strokeStyle = '#1a7f95'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(10, -8); ctx.lineTo(0, 18); ctx.lineTo(-10, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      break;
    case 'fireball':
      for (var i = e.trail.length - 1; i >= 0; i--) {
        ctx.globalAlpha = 0.35 * (1 - i / e.trail.length); ctx.fillStyle = '#ff8a2a';
        ctx.beginPath(); ctx.arc(e.trail[i][0], e.trail[i][1], e.r * (1 - i * 0.1), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.fillStyle = '#e8321e'; ctx.strokeStyle = '#7a1208'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffb48a'; ctx.beginPath(); ctx.arc(e.x - 7, e.y - 7, 7, 0, Math.PI * 2); ctx.fill();
      break;
    case 'shard':
      if (e.delay > 0) break;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.rect(-e.size / 2, -e.size / 2, e.size, e.size); ctx.fill(); ctx.stroke(); ctx.restore();
      ctx.globalAlpha = 0.25; ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(e.x - sgn(e.vx) * 20, e.y); ctx.lineTo(e.x - sgn(e.vx) * 70, e.y); ctx.stroke(); ctx.globalAlpha = 1;
      break;
    case 'spike':
      var h = (e.h || 0) * 190;
      if (h <= 1) break;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 5; ctx.lineJoin = 'miter';
      ctx.beginPath(); ctx.moveTo(e.x - 34, GROUND); ctx.lineTo(e.x + e.lean * h, GROUND - h); ctx.lineTo(e.x + 34, GROUND); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x + 4, GROUND); ctx.lineTo(e.x + e.lean * h, GROUND - h); ctx.stroke();
      break;
    case 'shield':
      var a = Math.min(1, e.life / 20, e.t / 6);
      ctx.globalAlpha = a; ctx.save(); ctx.translate(e.x + (e.hitT ? rnd(-4, 4) : 0), GROUND);
      ctx.fillStyle = '#cfcfcf'; ctx.strokeStyle = '#111'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
      [-30, 30].forEach(function (ox) {
        ctx.beginPath(); ctx.moveTo(ox - 14, 0); ctx.lineTo(ox - 10, -330); ctx.lineTo(ox + 12, -318); ctx.lineTo(ox + 14, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      ctx.fillStyle = '#fff'; ctx.lineWidth = 4;
      [-70, -140, -210, -280].forEach(function (yy) {
        ctx.beginPath(); ctx.moveTo(-18, yy); ctx.lineTo(0, yy - 12); ctx.lineTo(18, yy); ctx.lineTo(0, yy + 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      if (e.hp < 3) { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-34, -200); ctx.lineTo(-22, -170); ctx.lineTo(-36, -140); ctx.stroke(); }
      if (e.hp < 2) { ctx.beginPath(); ctx.moveTo(28, -120); ctx.lineTo(40, -90); ctx.lineTo(24, -60); ctx.stroke(); }
      ctx.restore(); ctx.globalAlpha = 1;
      break;
    case 'sigil':
      var sc = Math.min(1, e.t / 14);
      if (e.bt > 70) ctx.globalAlpha = Math.max(0, 1 - (e.bt - 70) / 8);
      drawSigil(e.x, e.y, sc, e.t);
      if (e.t >= 48) {
        var beams = laserBeams(e), flick = 1 + Math.sin(e.t * 1.7) * 0.2, wd = Math.min(1, e.bt / 5) * 24 * flick;
        beams.forEach(function (b) {
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#e8441e'; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[2], b[3]); ctx.stroke();
          ctx.strokeStyle = '#ffd9b0'; ctx.lineWidth = wd * 0.3; ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[2], b[3]); ctx.stroke();
          ctx.strokeStyle = '#e8441e'; ctx.lineWidth = 4;
          for (var q = 0; q < 3; q++) {
            var tt = ((e.t * 0.07 + q / 3) % 1), sx = lerp(b[0], b[2], tt), sy = lerp(b[1], b[3], tt);
            ctx.beginPath(); ctx.moveTo(sx, sy - 34); ctx.lineTo(sx + (b[2] - b[0]) * 0.03, sy - 34 + (b[3] - b[1]) * 0.03); ctx.stroke();
          }
        });
      }
      ctx.globalAlpha = 1;
      break;
    case 'cloud':
      var cs = Math.min(1, e.t / 20), fade = e.t > 140 ? Math.max(0, 1 - (e.t - 140) / 18) : 1;
      ctx.globalAlpha = fade; ctx.save(); ctx.translate(e.x, e.y); ctx.scale(cs * 1.6, cs * 1.3);
      ctx.fillStyle = '#9a9a9a'; ctx.strokeStyle = '#4a4a4a'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-110, 30); ctx.bezierCurveTo(-150, 30, -150, -20, -105, -20); ctx.bezierCurveTo(-100, -70, -40, -75, -20, -40);
      ctx.bezierCurveTo(0, -90, 80, -85, 80, -30); ctx.bezierCurveTo(130, -40, 150, 30, 110, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore(); ctx.globalAlpha = 1;
      break;
    case 'crystal':
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot); ctx.scale(e.s, e.s);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 24); ctx.lineTo(-16, -20); ctx.lineTo(0, -64); ctx.lineTo(14, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.globalAlpha = 0.2; ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x, e.y - 80); ctx.lineTo(e.x, e.y - 150); ctx.stroke(); ctx.globalAlpha = 1;
      break;
  }
}
export function drawParts(parts) {
  parts.forEach(function (p) {
    var a = p.life / p.max;
    if (p.k === 'spark') {
      ctx.globalAlpha = a; ctx.strokeStyle = p.c; ctx.lineWidth = p.w; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.5, p.y - p.vy * 1.5); ctx.stroke();
    } else if (p.k === 'dust') {
      ctx.globalAlpha = a * 0.55; ctx.fillStyle = '#9a948a';
      var r = (10 + (p.max - p.life) * 2.2) * p.s; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    } else if (p.k === 'flame') {
      ctx.globalAlpha = a * 0.6; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * a + 1, 0, Math.PI * 2); ctx.fill();
    } else if (p.k === 'ring') {
      ctx.globalAlpha = a; ctx.strokeStyle = p.c || '#ffd060'; ctx.lineWidth = 10;
      var rr = 40 + (p.max - p.life) * 26; ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.stroke();
    } else if (p.k === 'drop') {
      var ds = p.s * (0.6 + 0.4 * a), dv = Math.min(2.4, 1 + Math.abs(p.vy) * 0.06);
      ctx.globalAlpha = Math.min(1, a * 1.6); ctx.fillStyle = p.c || '#5ab4ff';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, ds, ds * dv, Math.atan2(p.vy, p.vx) - Math.PI / 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(p.x - ds * 0.3, p.y - ds * 0.3, ds * 0.32, 0, Math.PI * 2); ctx.fill();
    } else if (p.k === 'bub') {
      ctx.globalAlpha = Math.min(1, a * 2); ctx.strokeStyle = 'rgba(220,245,255,0.95)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(p.x - p.s * 0.35, p.y - p.s * 0.35, p.s * 0.25, 0, Math.PI * 2); ctx.fill();
    } else if (p.k === 'wring') {
      var wr = p.r0 + (p.max - p.life) * (p.g || 5);
      ctx.globalAlpha = a * 0.9; ctx.strokeStyle = p.c || '#bfe8ff'; ctx.lineWidth = 3 + 3 * a;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, wr, wr * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (p.k === 'smoke') {
      ctx.globalAlpha = a * 0.55; ctx.fillStyle = p.c || '#7a4ac0';
      var sr = (10 + (p.max - p.life) * 1.4) * p.s; ctx.beginPath(); ctx.arc(p.x, p.y, sr, 0, Math.PI * 2); ctx.fill();
    } else if (p.k === 'mist') {
      ctx.globalAlpha = a * 0.35; ctx.fillStyle = '#d8f0ff';
      var mr = (14 + (p.max - p.life) * 1.8) * p.s; ctx.beginPath(); ctx.arc(p.x, p.y, mr, 0, Math.PI * 2); ctx.fill();
    } else if (p.k === 'chip') {
      ctx.globalAlpha = Math.min(1, a * 2); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-p.s / 2, -p.s / 3); ctx.lineTo(p.s / 2, -p.s / 2); ctx.lineTo(p.s / 3, p.s / 2); ctx.lineTo(-p.s / 2, p.s / 3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  });
  ctx.globalAlpha = 1;
}
export function drawLines(lines) {
  lines.forEach(function (l) {
    var r = seeded(l.seed), a = 1 - l.t / l.max;
    ctx.fillStyle = 'rgba(0,0,0,' + (0.9 * a) + ')';
    for (var i = 0; i < 90; i++) {
      var ang = r() * Math.PI * 2, r0 = 320 + r() * 240, wd = 0.004 + r() * 0.01;
      ctx.beginPath();
      ctx.moveTo(l.x + Math.cos(ang) * r0, l.y + Math.sin(ang) * r0);
      ctx.lineTo(l.x + Math.cos(ang - wd) * 1600, l.y + Math.sin(ang - wd) * 1600);
      ctx.lineTo(l.x + Math.cos(ang + wd) * 1600, l.y + Math.sin(ang + wd) * 1600);
      ctx.closePath(); ctx.fill();
    }
  });
}
export function drawCrack(c) {
  var r = seeded(c.seed), x0 = c.side < 0 ? 0 : W, dir = -c.side;
  ctx.strokeStyle = '#222'; ctx.lineWidth = 5; ctx.lineJoin = 'miter';
  for (var i = 0; i < 6; i++) {
    var a = (r() - 0.5) * 2.4, x = x0, y = c.y; ctx.beginPath(); ctx.moveTo(x, y);
    for (var j = 0; j < 4; j++) { x += dir * (20 + r() * 35) * Math.cos(a); y += (20 + r() * 35) * Math.sin(a) + (r() - 0.5) * 30; ctx.lineTo(x, y); }
    ctx.stroke();
  }
}
export function drawItem(it) {
  var x = it.x, y = it.y + (it.st === 'ground' ? Math.sin(it.t / 8) * 6 : 0);
  if (it.st === 'ground' && it.life < 120 && Math.floor(it.life / 6) % 2 === 0) return;
  if (it.st === 'fall') {
    ctx.strokeStyle = '#555'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 36, y - 34); ctx.lineTo(x - 80, y - 130); ctx.moveTo(x + 36, y - 34); ctx.lineTo(x + 80, y - 130); ctx.moveTo(x, y - 36); ctx.lineTo(x, y - 150); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 90, y - 125); ctx.quadraticCurveTo(x, y - 230, x + 90, y - 125);
    ctx.quadraticCurveTo(x + 60, y - 140, x + 30, y - 128); ctx.quadraticCurveTo(x, y - 145, x - 30, y - 128); ctx.quadraticCurveTo(x - 60, y - 140, x - 90, y - 125); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    var g = 0.35 + 0.25 * Math.sin(it.t / 5);
    ctx.fillStyle = it.kind === 'giant' ? 'rgba(255,90,40,' + g + ')' : it.kind === 'grenade' ? 'rgba(110,140,60,' + g + ')' : it.kind === 'wall' ? 'rgba(190,130,80,' + g + ')' : it.kind === 'vehicle' ? 'rgba(106,208,200,' + g + ')' : 'rgba(150,170,90,' + g + ')'; ctx.beginPath(); ctx.arc(x, y, 70, 0, Math.PI * 2); ctx.fill();
  }
  if (it.kind === 'crate') { drawCrate(it); return; }
  if (it.kind === 'vehicle') {
    ctx.fillStyle = '#f4f0e6'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
    ctx.fillRect(x - 44, y - 38, 88, 76); ctx.strokeRect(x - 44, y - 38, 88, 76);
    drawVehicleIcon(it.vk, x, y);
    return;
  }
  if (it.kind === 'giant') {
    ctx.fillStyle = '#e8321e'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
    ctx.fillRect(x - 38, y - 38, 76, 76); ctx.strokeRect(x - 38, y - 38, 76, 76);
    ctx.fillStyle = '#ffd23c'; ctx.fillRect(x - 8, y - 38, 16, 76); ctx.fillRect(x - 38, y - 8, 76, 16);
    ctx.beginPath(); ctx.moveTo(x, y - 38); ctx.quadraticCurveTo(x - 30, y - 70, x - 26, y - 44); ctx.moveTo(x, y - 38); ctx.quadraticCurveTo(x + 30, y - 70, x + 26, y - 44); ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 7; ctx.stroke();
    outlinedText('2×', x, y + 2, 40, '#fff', '#c01e00', 'center');
    return;
  }
  if (it.kind === 'wall') {
    ctx.fillStyle = '#5a3e26'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
    ctx.fillRect(x - 42, y - 38, 84, 76); ctx.strokeRect(x - 42, y - 38, 84, 76);
    ctx.fillStyle = '#c08a5a'; ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 2;
    for (var bi = 0; bi < 3; bi++) for (var bj = 0; bj < 2 + (bi % 2); bj++) { var bx = x - 30 + bj * 26 - (bi % 2) * 13, byy = y - 26 + bi * 18; ctx.fillRect(bx, byy, 24, 15); ctx.strokeRect(bx, byy, 24, 15); }
    ctx.fillStyle = '#4a4f5c'; ctx.fillRect(x - 10, y + 26, 20, 8);
    return;
  }
  if (it.kind === 'grenade') {
    ctx.fillStyle = '#3e4a26'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
    ctx.fillRect(x - 42, y - 38, 84, 76); ctx.strokeRect(x - 42, y - 38, 84, 76);
    ctx.fillStyle = '#e8e2c8'; ctx.fillRect(x - 34, y - 30, 68, 14);
    drawGrenadeAt(x, y + 10, 1.25, -0.2, (it.t % 20) < 10);
    return;
  }
  ctx.fillStyle = '#5f6b3a'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
  ctx.fillRect(x - 42, y - 38, 84, 76); ctx.strokeRect(x - 42, y - 38, 84, 76);
  ctx.strokeStyle = '#3d4626'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 42, y - 38); ctx.lineTo(x + 42, y + 38); ctx.moveTo(x + 42, y - 38); ctx.lineTo(x - 42, y + 38); ctx.stroke();
  ctx.fillStyle = '#e8e2c8'; ctx.fillRect(x - 34, y - 14, 68, 26);
  ctx.fillStyle = '#222'; ctx.fillRect(x - 16, y - 7, 30, 8); ctx.fillRect(x + 14, y - 5, 16, 4); ctx.fillRect(x - 6, y + 1, 5, 8);
  ctx.fillStyle = '#7a5230'; ctx.beginPath(); ctx.moveTo(x - 16, y - 7); ctx.lineTo(x - 30, y - 3); ctx.lineTo(x - 30, y + 6); ctx.lineTo(x - 16, y + 1); ctx.closePath(); ctx.fill();
}
export function drawCutIn(c) {
  var t = c.t, x = t < 10 ? lerp(-W, 0, ease(t / 10)) : t > c.len - 8 ? lerp(0, W, ease((t - (c.len - 8)) / 8)) : 0;
  var col = CINFO[game.f[c.owner].key].bg;
  ctx.save(); ctx.translate(x, 0);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 300); ctx.lineTo(W, 250); ctx.lineTo(W, 430); ctx.lineTo(0, 480); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  for (var i = 0; i < 12; i++) ctx.fillRect(((t * 40 + i * 180) % (W + 200)) - 200, 340 - i * 4, 120, 6);
  outlinedText('필살기!', 360, 365, 70, '#fff', '#a01000', 'center', -0.05);
  outlinedText(c.title, 1100, 358, 120, '#ffe23c', '#c01e00', 'center', -0.03);
  ctx.restore();
}

// ---------------------------------------------------------------- HUD
