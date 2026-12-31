// ---------------------------------------------------------------- HUD
function drawHUD() {
  var BW = 740, BH = 36, Y = 50;
  for (var i = 0; i < 2; i++) {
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
    ctx.font = '900 26px ' + FONT; var tag = (i === 0 ? '플레이어1' : '플레이어2');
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
    if (f.giantT > 0) {
      ctx.font = '900 30px ' + FONT; ctx.textAlign = flip ? 'right' : 'left'; ctx.textBaseline = 'top';
      var gt = '거대화 ' + Math.ceil(f.giantT / 60) + '초';
      ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeText(gt, nx, Y + BH + 64);
      ctx.fillStyle = '#ffd23c'; ctx.fillText(gt, nx, Y + BH + 64);
    }

    for (var k = 0; k < 2; k++) {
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
  ctx.beginPath(); ctx.arc(W / 2, Y + 18, 50, 0, Math.PI * 2); ctx.fillStyle = 'rgba(15,15,20,0.94)'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#ffc83c'; ctx.stroke();
  ctx.font = '900 50px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  var tsec = Math.ceil(game.timer / 60);
  ctx.fillStyle = tsec <= 10 && Math.floor(game.frame / 15) % 2 ? '#ff5a3a' : '#ffd23c';
  ctx.fillText(String(tsec), W / 2, Y + 21);
}
function drawOverlay() {
  var o = game.ov; if (!o) return;
  var t = o.t;
  if (o.kind === 'round') {
    if (t > 70) return;
    outlinedText(o.text, W / 2, 480, 190, '#fff', '#1e3cb4', 'center', 0, Math.max(1, 1.8 - t * 0.12), t < 62 ? 1 : (70 - t) / 8);
  } else if (o.kind === 'fight') {
    if (t > 34) return;
    outlinedText('FIGHT!', W / 2, 480, 240, '#ffdc28', '#c81e00', 'center', -0.08, Math.max(1, 2.6 - t * 0.35), t < 26 ? 1 : (34 - t) / 8);
  } else if (o.kind === 'ko') {
    if (t > 140) return;
    outlinedText('K.O.!', W / 2, 480, 320, '#ff2a1e', '#ffe63c', 'center', -0.07, Math.max(1, 3.2 - t * 0.45), t < 126 ? 1 : (140 - t) / 14);
  } else if (o.kind === 'big') {
    if (t > 110) return;
    outlinedText(o.text, W / 2, 480, 200, '#ffffff', '#c81e00', 'center', -0.05, Math.max(1, 2 - t * 0.2), t < 96 ? 1 : (110 - t) / 14);
  }
}

