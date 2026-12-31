function startRevive(d) {
  var f = game.f[d], o = game.f[1 - d];
  game.wins[game.winner]--; game.winner = -1; game.revived[d] = true; f.gauge = 0;
  game.mode = 'revive'; game.t = 0; game.ov = null; game.timeScale = 1; game.hitstop = 0; game.ents = [];
  var stand = PO.IDLE, hx = f.x, hy = GROUND - stand.hy, tp = [hx, hy];
  f.facing = o.x > f.x ? 1 : -1;
  for (var i = 0; i < 20; i += 2) tp.push(hx + stand.p[i] * f.facing, hy + stand.p[i + 1]);
  var dn = PO.DOWN, dhy = GROUND - dn.hy, from = [f.x, dhy];
  for (var di = 0; di < 20; di += 2) from.push(f.x + dn.p[di] * f.facing, dhy + dn.p[di + 1]);
  var r = seeded(77 + d);
  var frags = segsOf(from).map(function (sg, i) {
    var a = r() * Math.PI * 2, dist = 80 + r() * 140;
    return { a: sg, b: segsOf(tp)[i], ox: Math.cos(a) * dist, oy: Math.sin(a) * dist - 60, rot: (r() - 0.5) * 3 };
  });
  var head = { a: [from[4], from[5]], b: [tp[4], tp[5]], ox: (r() - 0.5) * 200, oy: -120 - r() * 80 };
  var branches = [];
  (function grow(x, y, ang, len, depth, t0) {
    var x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    branches.push([x, y, x2, y2, t0, t0 + 10]);
    if (depth <= 0) return;
    var n = depth > 2 ? 3 : 2;
    for (var k = 0; k < n; k++) grow(x2, y2, ang + (r() - 0.5) * 1.8, len * (0.6 + r() * 0.25), depth - 1, t0 + 10);
  })(f.x, GROUND - 190, -Math.PI / 2, 70, 4, 0);
  for (var b = 0; b < 4; b++) {
    (function grow(x, y, ang, len, depth, t0) {
      var x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
      branches.push([x, y, x2, y2, t0, t0 + 10]);
      if (depth <= 0) return;
      for (var k = 0; k < 2; k++) grow(x2, y2, ang + (r() - 0.5) * 1.6, len * 0.7, depth - 1, t0 + 10);
    })(f.x, GROUND - 190, b * Math.PI / 2 + 0.4, 60, 3, 6);
  }
  var shards = [];
  for (var s2 = 0; s2 < 16; s2++) shards.push({ a: s2 / 16 * Math.PI * 2 + r() * 0.3, sp: 9 + r() * 10, rot: r() * 6, sz: 0.7 + r() * 0.7 });
  game.rev = { i: d, from: from, to: tp, frags: frags, head: head, branches: branches, shards: shards, len: f.key === 'orange' ? 150 : f.key === 'ice' ? 125 : 160, color: f.def.color, key: f.key };
  if (f.key === 'ice') { tone('sine', 1800, 2600, 0.6, 0.12); } else if (f.key === 'orange') { sfx('rumble'); } else { tone('sawtooth', 55, 40, 1.6, 0.18); noise(1.6, 0.25, 'lowpass', 300, 120, 1, 0, 0.5); }
}
function finishRevive() {
  var rv = game.rev, f = game.f[rv.i], o = game.f[1 - rv.i];
  f.hp = Math.round(f.maxHp / 3); f.lag = f.hp; f.revived = true;
  f.state = 'idle'; f.sf = 0; f.y = GROUND; f.vx = f.vy = 0; f.invul = 60; f.airInvul = false; f.juggle = 0; f.comboTaken = 0;
  f.wallBlast = false; f.move = null; f.ghosts = []; f.trail = [];
  if (o.state === 'win' || o.state === 'ko') { o.state = 'idle'; o.sf = 0; }
  if (Math.abs(o.x - f.x) < 320) o.x = clamp(f.x + (o.x >= f.x ? 320 : -320), WALL_L, WALL_R);
  if (Math.abs(o.x - f.x) < 320) o.x = clamp(f.x + (o.x >= f.x ? -320 : 320), WALL_L, WALL_R);
  game.mode = 'fight'; game.rev = null; game.ov = null; game.koIndex = game.buf.length;
}
function updateRevive() {
  var rv = game.rev, t = ++game.t, d = rv.i;
  if (rv.key === 'ice') {
    if (t > 28 && t < 70 && t % 7 === 0) sfx('tick');
    if (t === 70) { sfx('crunch'); sfx('boom_s'); sfx('shield'); game.flash = 5; game.shake = 14; game.words.push(mkWord('부활!', game.f[d].x, GROUND - 470, true)); voice('fight'); }
  } else if (rv.key === 'orange') {
    if (t === 25) { sfx('crunch'); sfx('crunch'); }
    if (t === 50) sfx('whoosh');
    if (t === 85 || t === 97) tone('sine', 70, 45, 0.25, 0.9);
    if (t === 110) { sfx('super'); game.flash = 5; game.shake = 14; game.words.push(mkWord('부활!', game.f[d].x, GROUND - 470, true)); voice('fight'); }
  } else {
    if (t > 20 && t < 90 && t % 6 === 0) sfx('tick');
    if (t === 95) { sfx('boom'); sfx('clang'); game.flash = 6; game.shake = 16; game.words.push(mkWord('부활!', game.f[d].x, GROUND - 470, true)); voice('fight'); }
  }
  game.words.forEach(function (w) { w.t++; }); game.words = game.words.filter(function (w) { return w.t < w.max; });
  if (t >= rv.len) finishRevive();
}
function lerpColor(a, b, t) {
  var pa = [parseInt(a.substr(1, 2), 16), parseInt(a.substr(3, 2), 16), parseInt(a.substr(5, 2), 16)];
  var pb = [parseInt(b.substr(1, 2), 16), parseInt(b.substr(3, 2), 16), parseInt(b.substr(5, 2), 16)];
  return 'rgb(' + pa.map(function (v, i) { return Math.round(lerp(v, pb[i], t)); }).join(',') + ')';
}
function drawFrags(rv, k1, k2, col) {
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
function drawRevive() {
  var rv = game.rev, t = game.t, d = rv.i, f = game.f[d];
  if (rv.key === 'ice') {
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
function drawRevivePrompt() {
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
var KEYBTN = [1530, 30, 360, 74];
function inRect(c, r) { return c && c.x >= r[0] && c.x <= r[0] + r[2] && c.y >= r[1] && c.y <= r[1] + r[3]; }
var KB_ROW0 = 260, KB_DY = 66, KB_COLX = [380, 730, 1130, 1480], KB_W = 330, KB_H = 54;
var KB_BTNS = { reset: [560, 900, 380, 70], back: [980, 900, 380, 70] };
function openKeys(from) { game.keysFrom = from; game.mode = 'keys'; game.kb = { row: 0, col: 0, binding: false, msg: '' }; sysLatch = {}; }
function assignKey(row, col, code) {
  var act = ACTIONS[row][0], tgt = slotObj(col), old = tgt[act], msg = '';
  if (code) for (var c = 0; c < 4; c++) { var o = slotObj(c); for (var a in o) {
    if (o[a] === code && !(c === col && a === act)) { o[a] = old; msg = '플레이어' + (SLOT[c][0] + 1) + ' ' + ACTIONS.filter(function (x) { return x[0] === a; })[0][1] + ' 키와 서로 바꿨어요'; }
  } }
  if (!code && SLOT[col][1] === 'b') { game.kb.msg = '기본 키는 비울 수 없어요 (보조 칸만 Delete로 비울 수 있어요)'; return; }
  tgt[act] = code; rebuildKeymap(); saveBind(); sfx('select');
  game.kb.msg = msg || (code ? '' : '보조 키를 비웠어요');
}
function keysFrame() {
  var kb = game.kb, c = game.click;
  if (c) {
    for (var r = 0; r < ACTIONS.length; r++) for (var col = 0; col < 4; col++)
      if (inRect(c, [KB_COLX[col], KB_ROW0 + r * KB_DY, KB_W, KB_H])) { kb.row = r; kb.col = col; kb.binding = true; kb.msg = ''; sfx('tick'); }
    if (inRect(c, KB_BTNS.reset)) { BIND = clone(DEFAULT_BIND); ALT = clone(DEFAULT_ALT); rebuildKeymap(); saveBind(); kb.msg = '기본값으로 되돌렸어요'; sfx('select'); }
    if (inRect(c, KB_BTNS.back)) { closeKeys(); return; }
  }
  if (kb.binding) return;
  if (sysPressed('ArrowUp')) kb.row = (kb.row + ACTIONS.length - 1) % ACTIONS.length;
  if (sysPressed('ArrowDown')) kb.row = (kb.row + 1) % ACTIONS.length;
  if (sysPressed('ArrowLeft')) kb.col = (kb.col + 3) % 4;
  if (sysPressed('ArrowRight')) kb.col = (kb.col + 1) % 4;
  if (sysPressed('Enter') || sysPressed('NumpadEnter')) { kb.binding = true; kb.msg = ''; }
  if (sysPressed('Backspace')) { BIND = clone(DEFAULT_BIND); ALT = clone(DEFAULT_ALT); rebuildKeymap(); saveBind(); kb.msg = '기본값으로 되돌렸어요'; }
  if (sysPressed('Escape') || sysPressed('Tab')) closeKeys();
}
function closeKeys() { game.mode = game.keysFrom || 'menu'; game.t = 0; sysLatch = {}; }
function drawKeys() {
  var kb = game.kb;
  ctx.fillStyle = '#1b1c26'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e15f14'; ctx.fillRect(0, 0, W, 14);
  outlinedText('키 설정', W / 2, 110, 84, '#fff', '#c01e00', 'center');
  ctx.font = '900 46px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff9a3a'; ctx.fillText('플레이어1', (KB_COLX[0] + KB_COLX[1] + KB_W) / 2, 190);
  ctx.fillStyle = '#d0d0d8'; ctx.fillText('플레이어2', (KB_COLX[2] + KB_COLX[3] + KB_W) / 2, 190);
  ctx.font = '700 28px ' + FONT; ctx.fillStyle = '#9a9cac';
  for (var hc = 0; hc < 4; hc++) ctx.fillText(hc % 2 ? '보조 키' : '기본 키', KB_COLX[hc] + KB_W / 2, 236);
  for (var r = 0; r < ACTIONS.length; r++) {
    var y = KB_ROW0 + r * KB_DY;
    ctx.font = '700 32px ' + FONT; ctx.textAlign = 'right'; ctx.fillStyle = '#e6e6ee'; ctx.fillText(ACTIONS[r][1], KB_COLX[0] - 24, y + KB_H / 2);
    for (var col = 0; col < 4; col++) {
      var x = KB_COLX[col], sel = kb.row === r && kb.col === col;
      ctx.fillStyle = sel ? (kb.binding ? (Math.floor(game.frame / 12) % 2 ? '#ffe23c' : '#ffb000') : '#3a4a8a') : '#2c2e3c';
      rrect(x, y, KB_W, KB_H, 10); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = sel ? '#ffe23c' : '#4a4c5c'; ctx.stroke();
      ctx.font = '900 30px ' + FONT; ctx.textAlign = 'center';
      ctx.fillStyle = sel && kb.binding ? '#1b1c26' : '#fff';
      var kv = slotObj(col)[ACTIONS[r][0]];
      ctx.fillStyle = sel && kb.binding ? '#1b1c26' : kv ? '#fff' : '#6a6c7c';
      ctx.fillText(sel && kb.binding ? '키를 누르세요' : kv ? keyLabel(kv) : '없음', x + KB_W / 2, y + KB_H / 2 + 1);
    }
  }
  [['reset', '기본값으로 되돌리기', '#4a4c5c'], ['back', '저장하고 돌아가기', '#e15f14']].forEach(function (b) {
    var rr = KB_BTNS[b[0]]; ctx.fillStyle = b[2]; rrect(rr[0], rr[1], rr[2], rr[3], 12); ctx.fill();
    ctx.font = '900 34px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(b[1], rr[0] + rr[2] / 2, rr[1] + rr[3] / 2 + 1);
  });
  ctx.font = '700 28px ' + FONT; ctx.fillStyle = '#ffe23c'; ctx.fillText(kb.msg || '', W / 2, 870);
  ctx.fillStyle = '#9a9cac';
  ctx.fillText('칸을 클릭하거나 방향키로 고른 뒤 Enter → 원하는 키 입력 · 보조 칸은 Delete로 비우기 · Esc 취소 · 겹치면 서로 바뀜', W / 2, 1010);
  ctx.fillText('Backspace: 기본값 · Esc 또는 Tab: 저장하고 돌아가기 · 설정은 이 브라우저에 저장돼요', W / 2, 1050);
}
function startReplay() {
  var s = Math.max(0, game.koIndex - 150), e = Math.min(game.buf.length, game.koIndex + 110);
  game.replay = { frames: game.buf.slice(s, e), i: 0, sub: 0 };
  game.mode = 'replay'; game.ov = null; voice('replay');
}

