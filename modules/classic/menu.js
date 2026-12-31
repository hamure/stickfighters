// ---------------------------------------------------------------- title / vs / result screens
function drawFigureAt(poseName, x, y, s, col, facing, wpn, outline) {
  var pose = PO[poseName], hx = 0, hy = -pose.hy, pts = [hx, hy];
  for (var i = 0; i < 20; i += 2) pts.push(hx + pose.p[i] * facing, hy + pose.p[i + 1]);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (outline) drawStick(pts, '#fff', 17);
  drawStick(pts, col, 9);
  if (wpn) drawWeapon(pts, wpn);
  ctx.restore();
}
function splitBG(t, k) {
  var sh = Math.sin(t / 30) * 40;
  ctx.fillStyle = '#e15f14'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1060 + sh, 0); ctx.lineTo(860 + sh, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#26283a'; ctx.beginPath(); ctx.moveTo(1060 + sh, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(860 + sh, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 24;
  var off = (t * 6) % 90;
  for (var s = -H; s < W; s += 90) { ctx.beginPath(); ctx.moveTo(s + off, H); ctx.lineTo(s + H + off, 0); ctx.stroke(); }
  ctx.strokeStyle = '#fff2c8'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(1060 + sh, 0); ctx.lineTo(860 + sh, H); ctx.stroke();
}
function bindLine(p) {
  var b = BIND[p], al = ALT[p], k = function (a) { return keyLabel(b[a], true) + (al[a] ? '/' + keyLabel(al[a], true) : ''); };
  return '플레이어' + (p + 1) + '  이동 ' + [k('up'), k('left'), k('down'), k('right')].join(' ') + '  ·  약 ' + k('l') + '  강 ' + k('h') + '  특수 ' + k('s') + '  필살 ' + k('sp') + '  부활 ' + k('rv');
}
var MENU_BTNS = [[660, 640, 600, 120], [710, 800, 500, 96]];
function figureFor(key, x, y, s, facing, outline) {
  var ci = CINFO[key]; drawFigureAt(ci.pose, x, y, s, DEFS[key].color, facing, ci.wpn, outline);
}
function drawMenu() {
  var t = game.t;
  ctx.fillStyle = '#16171f'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 30;
  for (var s2 = -H; s2 < W; s2 += 100) { ctx.beginPath(); ctx.moveTo(s2 + (t * 2) % 100, H); ctx.lineTo(s2 + H + (t * 2) % 100, 0); ctx.stroke(); }
  ctx.fillStyle = '#fdfdfb'; ctx.fillRect(0, 300, W, 260);
  ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 540); ctx.lineTo(W, 540); ctx.stroke();
  figureFor('orange', 330, 540, 0.62, 1, false);
  figureFor('ice', 960, 540, 0.62, 1, false);
  figureFor('grey', 1590, 540, 0.62, -1, false);
  var bob = Math.sin(t / 20) * 6;
  outlinedText('스틱파이터즈', W / 2, 160 + bob, 170, '#ffffff', '#e15f14', 'center', -0.03);
  ctx.font = '900 34px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#9fe0ff';
  ctx.fillText('STICK FIGHTERS  ·  2인용 대전격투', W / 2, 270);
  var labels = ['시작하기', '키 설정'];
  for (var i = 0; i < 2; i++) {
    var r = MENU_BTNS[i], on = game.menuSel === i, pul = on ? Math.sin(t / 6) * 4 : 0;
    ctx.fillStyle = i === 0 ? (on ? '#ff7a2a' : '#c4520f') : (on ? '#3a4a8a' : '#2c2e3c');
    rrect(r[0] - pul, r[1] - pul, r[2] + pul * 2, r[3] + pul * 2, 18); ctx.fill();
    ctx.lineWidth = on ? 7 : 3; ctx.strokeStyle = on ? '#ffe23c' : '#4a4c5c'; ctx.stroke();
    ctx.font = '900 ' + (i === 0 ? 60 : 46) + 'px ' + FONT; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(labels[i], r[0] + r[2] / 2, r[1] + r[3] / 2 + 2);
  }
  ctx.font = '700 28px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('↑↓ 로 고르고 Enter (또는 약공격) · 마우스로 눌러도 돼요', W / 2, 950);
  ctx.font = '700 24px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillText(bindLine(0), W / 2, 1000); ctx.fillText(bindLine(1), W / 2, 1040);
}
function menuFrame() {
  var c = game.click;
  if (sysPressed('ArrowUp') || sysPressed('KeyW') || sysPressed('ArrowDown') || sysPressed('KeyS')) { game.menuSel = 1 - game.menuSel; sfx('tick'); }
  var act = -1;
  if (c) { if (inRect(c, MENU_BTNS[0])) act = 0; else if (inRect(c, MENU_BTNS[1])) act = 1; }
  if (sysPressed('Enter') || sysPressed('NumpadEnter') || sysPressed('Space') || INP[0].pl || INP[1].pl) act = game.menuSel;
  if (sysPressed('Tab')) act = 1;
  if (act === 0) { sfx('select'); openSelect(); }
  else if (act === 1) { sfx('select'); openKeys('menu'); }
}
var CS_SQ = 240, CS_GAP = 36, CS_Y = 300;
function csRect(p, i) { var cx = p === 0 ? 480 : 1440, x0 = cx - (CS_SQ * 3 + CS_GAP * 2) / 2; return [x0 + i * (CS_SQ + CS_GAP), CS_Y, CS_SQ, CS_SQ]; }
