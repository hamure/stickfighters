// ---------------------------------------------------------------- HUD
function drawDefHUD(sc) {
  var h = sc.hud, d = sc.def, k = sc.kings[0];
  h.clear();
  // 왼쪽: 왕 체력 + 1P
  var x0 = 40;
  h.fillStyle(0x0f0f14, 0.92); h.fillRoundedRect(x0 - 6, 66, 652, 44, 10);
  h.fillStyle(0x3c1414, 1); h.fillRoundedRect(x0 + 50, 74, 584, 28, 7);
  var kv = k.hp / k.max, kc = kv > 0.5 ? 0x3cdc5a : kv > 0.25 ? 0xfac828 : 0xf03c28;
  if (kv > 0) { h.fillStyle(kc, 1); h.fillRoundedRect(x0 + 50, 74, 584 * kv, 28, 7); }
  var cx = x0 + 22, cy = 88;
  h.fillStyle(0xffd23c, 1); h.fillPoints([{ x: cx - 15, y: cy + 9 }, { x: cx - 16, y: cy - 9 }, { x: cx - 7, y: cy - 1 }, { x: cx, y: cy - 14 }, { x: cx + 7, y: cy - 1 }, { x: cx + 16, y: cy - 9 }, { x: cx + 15, y: cy + 9 }], true);
  sc.hKing[0].setText('왕 ' + Math.ceil(k.hp)).setPosition(96, 72); sc.hKing[1].setText('');
  var who = function (i) { var p = d.party; if (p === 'watch') return 'AI '; if (p === 'ai' && i === 1) return 'AI '; return (i + 1) + 'P '; };
  for (var i = 0; i < 2; i++) {
    var f = sc.fighters[i];
    if (!f) { sc.hName[i].setText(''); sc.hStat[i].setText(''); continue; }
    var ch = CH[f.ch], flip = i === 1, c = sc.cannons[0];
    sc.hName[i].setText(who(i) + ch.name);
    var fv = f.hp / f.max, fx = flip ? W - 40 - 380 : 40, fy = flip ? 74 : 118;
    h.fillStyle(0x0f0f14, 0.85); h.fillRoundedRect(fx - 4, fy, 388, 22, 6);
    if (fv > 0) { h.fillStyle(C(ch.hud), 1); if (!flip) h.fillRect(fx, fy + 4, 380 * fv, 14); else h.fillRect(fx + 380 * (1 - fv), fy + 4, 380 * fv, 14); }
    var cdSp = f.cdSp > 0 ? (f.cdSp / 60).toFixed(1) + '초' : '준비!';
    var st = f.dead ? '쓰러짐 · 부활까지 ' + Math.max(0, f.respawnT / 60).toFixed(1) + '초' : ch.spName + ' ' + cdSp + (i === 0 ? '   대포 ' + (c.cd > 0 ? (c.cd / 60).toFixed(1) + '초' : '준비') : '');
    if (!f.dead && ch.sName) st += '\n특수 ' + SKEYS.map(function (sk, si) { return (si ? (si === 1 ? '↑' : '↓') : '') + ch.sName[si] + (f.cdK[sk] > 0 ? ' ' + Math.ceil(f.cdK[sk] / 60) : ' ●'); }).join(' · ');
    if (i === 0 && k.shieldT > 0) st += '   · 왕 보호막 ' + Math.ceil(k.shieldT / 60) + '초';
    sc.hStat[i].setText(st).setPosition(flip ? W - 40 : 40, flip ? 106 : 150);
  }
  // 가운데 위: 기록
  var r = d.rec;
  h.fillStyle(0x0f0f14, 0.9); h.fillRoundedRect(W / 2 - 300, 8, 600, 124, 14); h.lineStyle(3, 0xffc83c, 1); h.strokeRoundedRect(W / 2 - 300, 8, 600, 124, 14);
  if (d.kind === 'boss') {
    sc.hTimer.setText('버틴 시간 ' + fmtTime(d.time) + '  ·  대미지 ' + fmtNum(d.dmg)).setFontSize(36).setColor('#ffd23c').setPosition(W / 2, 20);
    sc.hRound.setText('최고 기록   버틴 시간 ' + fmtTime(r.bossTime) + '  ·  대미지 ' + fmtNum(r.bossDmg) + (d.boss && d.boss.rage ? '\n보스 분노 ' + d.boss.rage + '단계' : '')).setPosition(W / 2, 74).setAlign('center').setFontSize(22);
  } else {
    var left = d.queue.length + sc.enemies.filter(function (e) { return !e.dead; }).length;
    sc.hTimer.setText('WAVE ' + Math.max(1, d.wave)).setFontSize(48).setColor('#ffd23c').setPosition(W / 2, 16);
    sc.hRound.setText('최고 웨이브 ' + r.wave + '   ·   남은 적 ' + left + '   ·   처치 ' + d.kills + '\n버틴 시간 ' + fmtTime(d.time)).setPosition(W / 2, 74).setAlign('center').setFontSize(20);
    // 보스 남은 횟수
    var bs = sc.enemies.filter(function (e) { return e.def.key === 'e_boss' && !e.dead; })[0];
    if (bs) {
      h.fillStyle(0x0f0f14, 0.9); h.fillRoundedRect(W / 2 - 260, 140, 520, 30, 8);
      for (var q = 0; q < bs.maxHits; q++) { h.fillStyle(q < bs.hitsLeft ? 0xe8321e : 0x3a1a1a, 1); h.fillRect(W / 2 - 250 + q * 50, 147, 44, 16); }
    }
  }
}

// ---------------------------------------------------------------- 적 생김새 (검은 몸 · 빨간 눈 · 무기)
function drawEnemyLook(g, a, pts, k, alpha) {
  var hx = pts[4], hy = pts[5], f = a.facing, s = k;
  g.fillStyle(0x17171c, alpha); g.fillCircle(hx, hy, 29 * s);
  g.fillStyle(0xff3a2a, alpha); g.fillRect(hx + f * 6 * s - 5 * s, hy - 6 * s, 10 * s, 5 * s); g.fillRect(hx + f * 18 * s - 4 * s, hy - 6 * s, 8 * s, 5 * s);
  if (a.def.titan || a.def.key === 'e_boss') {
    var crown = [[-22, -22], [-26, -44], [-12, -32], [0, -50], [12, -32], [26, -44], [22, -22]].map(function (q) { return { x: hx + q[0] * s, y: hy + q[1] * s }; });
    g.fillStyle(a.def.titan ? 0x8a1a1a : 0x4a4a52, alpha); g.fillPoints(crown, true); g.lineStyle(2, 0x111111, alpha); g.strokePoints(crown, true, true);
  }
  if (a.rag) return;
  var ex = pts[6], ey = pts[7], wx = pts[8], wy = pts[9], dx = wx - ex, dy = wy - ey, L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
  var gear = a.def.gear;
  function blade(len, w, col) {
    var tx = wx + dx * len * s, ty = wy + dy * len * s;
    g.lineStyle(w * s + 4, 0x111111, alpha); g.lineBetween(wx, wy, tx, ty);
    g.lineStyle(w * s, col, alpha); g.lineBetween(wx, wy, tx, ty);
    g.lineStyle(8 * s, 0x111111, alpha); g.lineBetween(wx - dy * 14 * s, wy + dx * 14 * s, wx + dy * 14 * s, wy - dx * 14 * s);
  }
  if (gear === 'dagger') blade(70, 7, 0xcfcfd6);
  else if (gear === 'sword') blade(150, 9, 0xcfcfd6);
  else if (gear === 'gsword') blade(250, 16, 0xa8a8b4);
  else if (gear === 'mace') {
    var mx = wx + dx * 120 * s, my = wy + dy * 120 * s;
    g.lineStyle(9 * s, 0x5a3a1a, alpha); g.lineBetween(wx, wy, mx, my);
    g.fillStyle(0x4a4a52, alpha); g.fillCircle(mx, my, 24 * s); g.lineStyle(3, 0x111111, alpha); g.strokeCircle(mx, my, 24 * s);
    for (var i = 0; i < 6; i++) { var an = i * Math.PI / 3; g.fillStyle(0x2a2a30, alpha); g.fillTriangle(mx + Math.cos(an) * 20 * s, my + Math.sin(an) * 20 * s, mx + Math.cos(an + 0.3) * 20 * s, my + Math.sin(an + 0.3) * 20 * s, mx + Math.cos(an + 0.15) * 36 * s, my + Math.sin(an + 0.15) * 36 * s); }
  }
  if (a.shield > 0) {
    var sx = pts[12] + f * 18 * s, sy = pts[13] - 10 * s;
    g.fillStyle(a.shield === 1 ? 0x7a5a32 : 0x8a6a3a, alpha); g.fillRoundedRect(sx - 20 * s, sy - 60 * s, 40 * s, 120 * s, 12 * s);
    g.lineStyle(5 * s, 0x2a1a08, alpha); g.strokeRoundedRect(sx - 20 * s, sy - 60 * s, 40 * s, 120 * s, 12 * s);
    g.fillStyle(0x4a4a52, alpha); g.fillCircle(sx, sy, 9 * s);
    if (a.shield === 1) { g.lineStyle(3 * s, 0x111111, alpha); g.lineBetween(sx - 14 * s, sy - 40 * s, sx + 6 * s, sy - 4 * s); g.lineBetween(sx + 6 * s, sy - 4 * s, sx - 8 * s, sy + 30 * s); }
  }
  // 남은 횟수 (머리 위 점)
  if (a.maxHits !== Infinity && a.maxHits > 0 && !a.dead) {
    var n = a.maxHits, w = 9;
    for (var j = 0; j < n; j++) { g.fillStyle(j < a.hitsLeft ? 0xff4a3a : 0x444444, alpha); g.fillCircle(hx - (n - 1) * w / 2 + j * w, hy - 40 * s - 10, 3.5); }
  }
}
