function openSelect() {
  game.mode = 'select'; game.t = 0;
  var a = CHARS.indexOf(game.sel[0]), b = CHARS.indexOf(game.sel[1]);
  game.cs = [{ cur: a < 0 ? 0 : a, done: false, msg: 0 }, { cur: b < 0 ? 2 : b, done: false, msg: 0 }];
}
function csTaken(p, i) { var o = game.cs[1 - p]; return o.done && o.cur === i; }
function csConfirm(p) {
  var c = game.cs[p];
  if (c.done) return;
  if (csTaken(p, c.cur)) { c.msg = 40; sfx('block'); return; }
  c.done = true; sfx('select'); voice(CINFO[CHARS[c.cur]].voice);
}
function selectFrame() {
  game.t++;
  if (sysPressed('Escape')) { game.mode = 'menu'; game.t = 0; return; }
  for (var p = 0; p < 2; p++) {
    var c = game.cs[p], inp = INP[p];
    if (c.msg > 0) c.msg--;
    if (!c.done) {
      if (inp.pleft) { c.cur = (c.cur + 2) % 3; sfx('tick'); }
      if (inp.pright) { c.cur = (c.cur + 1) % 3; sfx('tick'); }
      if (inp.pup || inp.pl) csConfirm(p);
    } else if (inp.pdown || inp.ph) { c.done = false; sfx('tick'); }
    if (game.click) for (var i = 0; i < 3; i++) if (inRect(game.click, csRect(p, i))) {
      if (c.done && c.cur === i) { c.done = false; } else { c.done = false; c.cur = i; csConfirm(p); }
    }
  }
  if (game.cs[0].done && game.cs[1].done) {
    game.csT = (game.csT || 0) + 1;
    if (game.csT > 50) { game.csT = 0; game.sel = [CHARS[game.cs[0].cur], CHARS[game.cs[1].cur]]; startVS(); }
  } else game.csT = 0;
}
function startVS() { game.mode = 'vscard'; game.t = 0; sfx('select'); }
function drawSelect() {
  var t = game.t;
  for (var p = 0; p < 2; p++) {
    var c = game.cs[p], key = CHARS[c.cur], ci = CINFO[key], hx = p === 0 ? 0 : 960, cx = hx + 480;
    ctx.fillStyle = ci.bg; ctx.fillRect(hx, 0, 960, H);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(hx, 0, 960, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 26;
    for (var s2 = -H; s2 < 960; s2 += 90) { ctx.beginPath(); ctx.moveTo(hx + s2 + (t * 3) % 90, H); ctx.lineTo(hx + s2 + H + (t * 3) % 90, 0); ctx.stroke(); }
    outlinedText('플레이어' + (p + 1), cx, 100, 90, '#ffffff', p === 0 ? '#c4520f' : '#1e3cb4', 'center');
    var st = c.done ? '선택 완료!' : '캐릭터를 고르세요';
    outlinedText(st, cx, 200, 46, c.done ? '#7dff8a' : '#ffe23c', '#000', 'center');
    for (var i = 0; i < 3; i++) {
      var r = csRect(p, i), k2 = CHARS[i], on = c.cur === i, taken = csTaken(p, i);
      ctx.save();
      rrect(r[0], r[1], r[2], r[3], 16); ctx.fillStyle = '#fdfdfb'; ctx.fill(); ctx.clip();
      ctx.strokeStyle = '#d8d8d8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r[0], r[1] + r[3] - 26); ctx.lineTo(r[0] + r[2], r[1] + r[3] - 26); ctx.stroke();
      figureFor(k2, r[0] + r[2] / 2 - (p === 0 ? 20 : -20), r[1] + r[3] - 26, 0.42, p === 0 ? 1 : -1, false);
      if (taken) { ctx.fillStyle = 'rgba(0,0,0,0.62)'; ctx.fillRect(r[0], r[1], r[2], r[3]); }
      ctx.restore();
      if (taken) outlinedText('선택 불가', r[0] + r[2] / 2, r[1] + r[3] / 2, 40, '#ddd', '#000', 'center');
      rrect(r[0], r[1], r[2], r[3], 16);
      if (on) { ctx.lineWidth = 10 + (c.done ? 0 : Math.sin(t / 5) * 2); ctx.strokeStyle = c.done ? '#7dff8a' : '#ffe23c'; }
      else { ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; }
      ctx.stroke();
    }
    outlinedText(DEFS[key].name, cx, 640, 92, '#ffffff', '#000', 'center');
    ctx.font = '700 34px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ci.name;
    ctx.fillText(ci.weapon, cx, 720); ctx.fillStyle = '#e6e6ee'; ctx.fillText(ci.desc, cx, 770);
    if (c.msg > 0) outlinedText('상대가 이미 고른 캐릭터예요', cx, 850, 40, '#ff8a7a', '#000', 'center');
    var b = BIND[p];
    ctx.font = '700 28px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(keyLabel(b.left) + ' ' + keyLabel(b.right) + ' 이동  ·  ' + keyLabel(b.up) + ' 선택  ·  ' + keyLabel(b.down) + ' 취소  ·  클릭도 가능', cx, 940);
  }
  ctx.fillStyle = '#fff'; ctx.fillRect(956, 0, 8, H);
  ctx.beginPath(); ctx.arc(960, 430, 62, 0, Math.PI * 2); ctx.fillStyle = '#16171f'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#ffe23c'; ctx.stroke();
  outlinedText('VS', 960, 432, 64, '#ffdc32', '#b41400', 'center');
  ctx.font = '700 26px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('같은 캐릭터는 고를 수 없어요  ·  Esc: 처음 화면', W / 2, 1040);
  if (game.cs[0].done && game.cs[1].done) outlinedText('READY!', W / 2, 560, 120, '#ffe23c', '#c01e00', 'center', -0.05, Math.max(1, 2 - (game.csT || 0) * 0.15));
}
function splitBG2(t, a, b) {
  var sh = Math.sin(t / 30) * 40;
  ctx.fillStyle = CINFO[a].bg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1060 + sh, 0); ctx.lineTo(860 + sh, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = CINFO[b].bg; ctx.beginPath(); ctx.moveTo(1060 + sh, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(860 + sh, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 24;
  var off = (t * 6) % 90;
  for (var s = -H; s < W; s += 90) { ctx.beginPath(); ctx.moveTo(s + off, H); ctx.lineTo(s + H + off, 0); ctx.stroke(); }
  ctx.strokeStyle = '#fff2c8'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(1060 + sh, 0); ctx.lineTo(860 + sh, H); ctx.stroke();
}
function drawVSCard() {
  var t = game.t, a = game.sel[0], b = game.sel[1];
  splitBG2(t, a, b);
  var e = 1 - Math.pow(1 - Math.min(t / 16, 1), 3);
  var shx = 0, shy = 0;
  if (game.shake > 0) { shx = rnd(-game.shake, game.shake); shy = rnd(-game.shake, game.shake); }
  ctx.save(); ctx.translate(shx, shy);
  figureFor(a, lerp(-400, 470, e), 640, 1.3, 1, true);
  figureFor(b, lerp(W + 400, 1450, e), 640, 1.3, -1, true);
  if (t > 12) {
    var al = Math.min(1, (t - 12) / 8);
    outlinedText('플레이어1', 470, 110, 44, '#fff', '#000', 'center', 0, 1, al);
    outlinedText('플레이어2', 1450, 110, 44, '#fff', '#000', 'center', 0, 1, al);
    outlinedText(DEFS[a].name, 470, 720, 84, '#fff', '#000', 'center', 0, 1, al);
    outlinedText(CINFO[a].weapon, 470, 800, 34, '#fff', '#000', 'center', 0, 1, al);
    outlinedText(DEFS[b].name, 1450, 720, 84, '#fff', '#000', 'center', 0, 1, al);
    outlinedText(CINFO[b].weapon, 1450, 800, 34, '#fff', '#000', 'center', 0, 1, al);
  }
  if (t >= 22) outlinedText('VS', 960, 400, 260, '#ffdc32', '#b41400', 'center', -0.08, Math.max(1, 3 - (t - 22) * 0.4));
  ctx.restore();
  if (t > 190) { ctx.fillStyle = 'rgba(0,0,0,' + ((t - 190) / 20) + ')'; ctx.fillRect(0, 0, W, H); }
}
function drawResult() {
  var t = game.t, w = game.winner;
  if (w < 0) {
    ctx.fillStyle = '#26283a'; ctx.fillRect(0, 0, W, H);
    figureFor(game.f[0].key, 560, 820, 1.0, 1, true); figureFor(game.f[1].key, 1360, 820, 1.0, -1, true);
    outlinedText('무승부', W / 2, 300, 170, '#ffffff', '#1e3cb4', 'center', -0.04, Math.max(1, 2.2 - t * 0.12));
    outlinedText('남은 체력이 같아요', W / 2, 450, 52, '#fff', '#000', 'center');
    resultHint(t); return;
  }
  var wk = game.f[w].key, def = DEFS[wk];
  ctx.fillStyle = CINFO[wk].bg; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 30;
  for (var s = -H; s < W; s += 110) { ctx.beginPath(); ctx.moveTo(s + (t * 3) % 110, H); ctx.lineTo(s + H + (t * 3) % 110, 0); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(180, 880); ctx.lineTo(940, 880); ctx.stroke();
  drawFigureAt(def.win, 560, 880, 1.2, def.color, 1, def.winWpn, true);
  var sc = Math.max(1, 2.2 - t * 0.12);
  outlinedText('WINNER', 1320, 330, 170, '#ffdc32', '#b41400', 'center', -0.04, sc);
  outlinedText('플레이어' + (w + 1), 1320, 470, 56, '#fff', '#000', 'center', 0, 1);
  outlinedText(def.name, 1320, 560, 120, '#fff', '#000', 'center', 0, 1);
  outlinedText(game.f[0].def.name + ' ' + game.wins[0] + '  :  ' + game.wins[1] + ' ' + game.f[1].def.name, 1320, 690, 52, '#fff', '#000', 'center');
  resultHint(t);
}
function resultHint(t) {
  var left = Math.max(0, Math.ceil((270 - t) / 60));
  var a = 0.55 + 0.45 * Math.sin(t / 10);
  outlinedText(left + '초 뒤 캐릭터 선택으로 이동    Enter: 바로 가기    Esc: 처음 화면', 960, 990, 44, '#ffe23c', '#000', 'center', 0, 1, a);
}
function drawPause() {
  ctx.fillStyle = 'rgba(10,10,16,0.92)'; ctx.fillRect(0, 0, W, H);
  outlinedText('일시정지', W / 2, 110, 90, '#fff', '#1e3cb4', 'center');
  var col = game.f.map(function (f, i) { return ['플레이어' + (i + 1) + '  ' + f.def.name, CINFO[f.key].name, CINFO[f.key].moves]; });
  col.forEach(function (c, i) {
    var x = i === 0 ? 180 : 1010;
    ctx.font = '900 54px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = c[1]; ctx.fillText(c[0], x, 190);
    ctx.font = '700 34px ' + FONT; ctx.fillStyle = '#f0f0f0';
    c[2].forEach(function (l, j) { ctx.fillText(l, x, 268 + j * 50); });
  });
  ctx.font = '700 32px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = '#7fe6ff';
  ctx.fillText('패리: 공격이 닿기 0.4초 안에 뒤로(막기 방향)를 누르면 데미지 0 · 공격한 쪽은 잠깐 휘청 (투사체·필살기도 가능)', W / 2, 630);
  ctx.fillStyle = '#ff8a7a';
  ctx.fillText('반격기: 공격이 닿기 0.2초 안에 뒤로 + 약/강 동시에 → 데미지 90 + 2초 그로기 (원거리 공격이면 상대 앞까지 돌진해서 반격)', W / 2, 680);
  ctx.fillStyle = '#ffe23c';
  ctx.fillText('공통: 뒤로 누르기 = 막기 · 앞앞/뒤뒤 = 대시 · 약→강→특수 순서로 이어 치기 가능 · 공중에서 약/강 = 점프 공격', W / 2, 730);
  ctx.fillStyle = '#9fe0ff';
  ctx.fillText('3~30초마다 상자 낙하: 빨간 2× = 10초 거대화(공격력 1.3배) / 녹색 소총 = 15발 자동 발사(막기 가능·다 맞으면 100)', W / 2, 785);
  ctx.fillStyle = '#ddd';
  ctx.fillText(bindLine(0), W / 2, 840);
  ctx.fillText(bindLine(1), W / 2, 885);
  ctx.fillText('부활: KO 후 필살 게이지 MAX일 때 Shift → 게이지 전부 소모, 체력 1/3 · 그 판 동안 오라 + 공격력 1.2배', W / 2, 930);
  outlinedText('Esc: 계속하기    Tab: 키 설정    Q: 처음 화면    M: 소리 ' + (muted ? '켜기' : '끄기'), W / 2, 1010, 44, '#fff', '#000', 'center');
}
function drawReplay() {
  var rp = game.replay, sc = rp.frames[Math.min(rp.i, rp.frames.length - 1)];
  drawWorld(sc);
  ctx.fillStyle = 'rgba(255,200,140,0.08)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 96); ctx.fillRect(0, H - 96, W, 96);
  if (Math.floor(game.frame / 15) % 2 === 0) { ctx.fillStyle = '#f01e1e'; ctx.beginPath(); ctx.arc(80, 48, 18, 0, Math.PI * 2); ctx.fill(); }
  ctx.font = '900 48px ' + FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText('REPLAY', 120, 50);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffdc50'; ctx.fillText('SLOW ×0.5', W - 60, 50);
  ctx.textAlign = 'center'; ctx.font = '700 36px ' + FONT; ctx.fillStyle = '#ddd'; ctx.fillText('K.O. 결정적 순간   ·   Enter: 건너뛰기', W / 2, H - 48);
}

