// HUD (체력·게이지·타이머·라운드 글자) — Phaser Graphics/Text 위에 그린다
import { drawVbHud } from './vbattle.js';
import { ctx, rrect, outlinedText } from '../gfx/ctx.js';
import { game } from '../game/state.js';
import { FONT, H, W } from '../core/const.js';
import { CINFO, DEFS } from '../data/characters.js';
import { plabel } from '../game/ai.js';
import { PO } from '../data/poses.js';
import { drawAnyWeapon, drawLookHead, drawStick } from './fighters.js';
import { drawFocusFx, drawTrainingHud } from './charx.js';
import { drawNukeFx } from './bomber.js';
import { drawRuleHud, drawEventHud, drawBossHud, drawBossOver, drawRaceHud, drawMissionHud, drawToasts } from './fun.js';
import { bossMode } from '../game/boss.js';

export function drawHUD() {
  drawNukeFx();
  drawFocusFx();
  if (game.training && !game.training.mission) drawTrainingHud();
  drawRuleHud(); drawEventHud();
  if (game.race) drawRaceHud();
  if (game.mission) drawMissionHud();
  drawToasts(236);
  var BW = 740, BH = 36, Y = 50;
  for (var i = 0; i < game.f.length; i++) {
    var f = game.f[i], x0 = i === 0 ? 70 : W - 70 - BW, flip = i === 1;
    var v = f.hp / f.maxHp, lv = f.lag / f.maxHp;
    ctx.fillStyle = 'rgba(15,15,20,0.92)'; rrect(x0 - 8, Y - 8, BW + 16, BH + 16, 12); ctx.fill();
    ctx.fillStyle = '#3c1414'; rrect(x0, Y, BW, BH, 8); ctx.fill();
    var bar = function (val, col) {
      if (val <= 0) return; ctx.fillStyle = col;
      if (!flip) rrect(x0, Y, BW * val, BH, 8); else rrect(x0 + BW * (1 - val), Y, BW * val, BH, 8);
      ctx.fill();
    };
    bar(lv, '#fff');
    var col = v > 0.5 ? '#3cdc5a' : v > 0.25 ? '#fac828' : '#f03c28';
    if (v <= 0.25 && v > 0 && Math.floor(game.frame / 6) % 2 === 0) col = '#ff7a5a';
    bar(v, col);
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(x0 + 6, Y + 5, BW - 12, 7);
    ctx.font = '900 40px ' + FONT; ctx.textBaseline = 'top'; ctx.lineJoin = 'round';
    var nx = flip ? x0 + BW : x0;
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.lineWidth = 7; ctx.strokeStyle = '#000'; ctx.strokeText(f.def.name, nx, Y + BH + 14);
    ctx.fillStyle = CINFO[f.key].name; ctx.fillText(f.def.name, nx, Y + BH + 14);
    ctx.font = '900 26px ' + FONT; var tag = plabel(i);
    ctx.textAlign = flip ? 'left' : 'right';
    var tgx = flip ? x0 + 6 : x0 + BW - 6;
    ctx.lineWidth = 6; ctx.strokeText(tag, tgx, Y + BH + 22);
    ctx.fillStyle = i === 0 ? '#ffd27a' : '#e6e6ee'; ctx.fillText(tag, tgx, Y + BH + 22);
    if (f.rifle) {
      ctx.font = '900 30px ' + FONT; ctx.textAlign = flip ? 'right' : 'left'; ctx.textBaseline = 'top';
      var rt = '소총 ' + f.rifle.n + '발';
      ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeText(rt, nx, Y + BH + 64);
      ctx.fillStyle = '#e8e2c8'; ctx.fillText(rt, nx, Y + BH + 64);
    }
    if (f.wallItem) {
      ctx.font = '900 30px ' + FONT; ctx.textAlign = flip ? 'right' : 'left'; ctx.textBaseline = 'top';
      var wtx = '벽 (강공격으로 설치)', wyy = Y + BH + 64 + (f.rifle ? 36 : 0) + (f.giantT > 0 ? 36 : 0) + (f.grenade ? 36 : 0);
      ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeText(wtx, nx, wyy);
      ctx.fillStyle = '#e0b080'; ctx.fillText(wtx, nx, wyy);
    }
    if (f.grenade) {
      ctx.font = '900 30px ' + FONT; ctx.textAlign = flip ? 'right' : 'left'; ctx.textBaseline = 'top';
      var gtx = '수류탄 (강공격 꾹 눌러 던지기)', gyy = Y + BH + 64 + (f.rifle ? 36 : 0) + (f.giantT > 0 ? 36 : 0);
      ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeText(gtx, nx, gyy);
      ctx.fillStyle = '#b8d880'; ctx.fillText(gtx, nx, gyy);
    }
    if (f.giantT > 0) {
      ctx.font = '900 30px ' + FONT; ctx.textAlign = flip ? 'right' : 'left'; ctx.textBaseline = 'top';
      var gt = '거대화 ' + Math.ceil(f.giantT / 60) + '초';
      ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeText(gt, nx, Y + BH + 64);
      ctx.fillStyle = '#ffd23c'; ctx.fillText(gt, nx, Y + BH + 64);
    }

    for (var k = 0; k < (game.wave ? 0 : 2); k++) {
      var cx = flip ? x0 + 170 + k * 40 : x0 + BW - 170 - k * 40, cy = Y + BH + 36;
      ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fillStyle = game.wins[i] > k ? '#ffd23c' : 'rgba(0,0,0,0.25)'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#222'; ctx.stroke();
    }    // super gauge
    var GW = 420, gx = i === 0 ? 70 : W - 70 - GW, gy = H - 64, g = f.gauge / 1000, full = g >= 1;
    ctx.fillStyle = 'rgba(15,15,20,0.88)'; rrect(gx - 6, gy - 6, GW + 12, 34, 9); ctx.fill();
    ctx.fillStyle = '#2b2b33'; rrect(gx, gy, GW, 22, 6); ctx.fill();
    if (g > 0) {
      ctx.fillStyle = full ? (Math.floor(game.frame / 5) % 2 ? '#ffe23c' : '#ff8a1e') : '#4aa8ff';
      if (!flip) rrect(gx, gy, GW * g, 22, 6); else rrect(gx + GW * (1 - g), gy, GW * g, 22, 6); ctx.fill();
    }
    ctx.font = '900 30px ' + FONT; ctx.textBaseline = 'bottom'; ctx.textAlign = flip ? 'right' : 'left';
    var lab = full ? '필살기 준비!  강+특수' : '필살 게이지';
    ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeText(lab, flip ? gx + GW : gx, gy - 10);
    ctx.fillStyle = full ? '#ffe23c' : '#fff'; ctx.fillText(lab, flip ? gx + GW : gx, gy - 10);
    // combo
    if (f.comboT > 0 && f.comboN >= 2) {
      var age = 80 - f.comboT, sc2 = age < 5 ? 1.5 - 0.5 * age / 5 : 1, al = f.comboT < 12 ? f.comboT / 12 : 1;
      var cx2 = i === 0 ? 250 : W - 250;
      outlinedText(String(f.comboN), cx2 - 70, 330, 130, '#ffe63c', '#c82800', 'center', -0.14, sc2, al);
      outlinedText('HIT', cx2 + 60, 305, 58, '#fff', '#c82800', 'center', -0.14, 1, al);
      outlinedText('COMBO!', cx2 + 20, 400, 56, '#ff7a28', '#3c0000', 'center', -0.14, sc2 * 0.95, al);
    }
  }
  // timer
  if (game.wave) { if (bossMode()) drawBossHud(); else drawWaveInfo(); return; }
  ctx.beginPath(); ctx.arc(W / 2, Y + 18, 50, 0, Math.PI * 2); ctx.fillStyle = 'rgba(15,15,20,0.94)'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#ffc83c'; ctx.stroke();
  ctx.font = '900 50px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  var tsec = Math.ceil(game.timer / 60);
  ctx.fillStyle = tsec <= 10 && !game.vbattle && !game.vrace && !game.training && Math.floor(game.frame / 15) % 2 ? '#ff5a3a' : '#ffd23c';
  ctx.fillText(game.vbattle || game.vrace || game.training ? '∞' : String(tsec), W / 2, Y + 21);
  if (game.vbattle) drawVbHud();
}
export function drawOverlay() {
  var o = game.ov; if (!o) return;
  var t = o.t;
  if (o.kind === 'round') {
    if (t > 70) return;
    outlinedText(o.text, W / 2, 480, 190, '#fff', '#1e3cb4', 'center', 0, Math.max(1, 1.8 - t * 0.12), t < 62 ? 1 : (70 - t) / 8);
  } else if (o.kind === 'fight') {
    if (t > 34) return;
    outlinedText(o.label || 'FIGHT!', W / 2, 480, 240, '#ffdc28', '#c81e00', 'center', -0.08, Math.max(1, 2.6 - t * 0.35), t < 26 ? 1 : (34 - t) / 8);
  } else if (o.kind === 'ko') {
    if (t > 140) return;
    outlinedText('K.O.!', W / 2, 480, 320, '#ff2a1e', '#ffe63c', 'center', -0.07, Math.max(1, 3.2 - t * 0.45), t < 126 ? 1 : (140 - t) / 14);
  } else if (o.kind === 'big') {
    if (t > 110) return;
    outlinedText(o.text, W / 2, 480, 200, '#ffffff', '#c81e00', 'center', -0.05, Math.max(1, 2 - t * 0.2), t < 96 ? 1 : (110 - t) / 14);
  }
}

// ---------------------------------------------------------------- title / vs / result screens
export function drawWaveInfo() {
  var w = game.wave, boss = w.boss, bx = W / 2 - 118;
  ctx.fillStyle = 'rgba(15,15,20,0.94)'; rrect(bx, 22, 236, 124, 18); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = boss ? '#ff4a3a' : '#ffc83c'; ctx.stroke();
  outlinedText('WAVE ' + w.n, W / 2, 62, 46, boss ? '#ff6a4a' : '#ffd23c', '#000', 'center');
  ctx.font = '900 24px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e6e6ee'; ctx.fillText('적 ' + w.total + '명', W / 2, 106);
  ctx.fillStyle = '#ff9a7a'; ctx.fillText('남은 적 ' + Math.max(0, w.total - w.killed) + '명', W / 2, 132);
}
export function drawWaveOver() {
  if (bossMode()) { drawBossOver(); return; }
  var w = game.wave, t = game.t; if (t < 70) return;
  var a = Math.min(1, (t - 70) / 20);
  ctx.fillStyle = 'rgba(0,0,0,' + (0.6 * a) + ')'; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a;
  outlinedText('GAME OVER', W / 2, 330, 170, '#ff3a2a', '#000', 'center', -0.03);
  outlinedText('도달한 웨이브: ' + w.n, W / 2, 520, 80, '#ffffff', '#000', 'center');
  outlinedText((w.newBest ? '신기록! ' : '최고 기록: ') + 'WAVE ' + w.best, W / 2, 630, 60, w.newBest ? '#ffe23c' : '#9fe0ff', '#000', 'center');
  ctx.font = '700 32px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = '#e6e6ee';
  ctx.fillText('Enter / 약공격: 캐릭터 다시 고르기  ·  Esc: 처음 화면', W / 2, 780);
  ctx.globalAlpha = 1;
}
export function drawFigureAt(poseName, x, y, s, col, facing, wpn, outline, key) { drawFigurePose(PO[poseName], x, y, s, col, facing, wpn, outline, key); }
export function drawFigurePose(pose, x, y, s, col, facing, wpn, outline, key) {
  var hx = 0, hy = -pose.hy, pts = [hx, hy];
  for (var i = 0; i < 20; i += 2) pts.push(hx + pose.p[i] * facing, hy + pose.p[i + 1]);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (outline) drawStick(pts, '#fff', 17);
  drawStick(pts, col, 9);
  drawLookHead(key, pts, 1, facing);
  if (wpn) drawAnyWeapon(key, pts, wpn, 1);
  ctx.restore();
}
export function figureFor(key, x, y, s, facing, outline) {
  var ci = CINFO[key]; drawFigureAt(ci.pose, x, y, s, DEFS[key].color, facing, ci.wpn, outline, key);
}
