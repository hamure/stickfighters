// ---------------------------------------------------------------- 그리기
function drawBolt2(g, x1, y1, x2, y2, seed, w, col, a) {
  var r = seeded(seed), n = Math.max(4, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 40)), pts = [{ x: x1, y: y1 }];
  var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  for (var i = 1; i < n; i++) { var t = i / n, o = (r() - 0.5) * 46; pts.push({ x: x1 + dx * t + nx * o, y: y1 + dy * t + ny * o }); }
  pts.push({ x: x2, y: y2 });
  g.lineStyle(w + 8, C(col), 0.35 * a); g.strokePoints(pts, false);
  g.lineStyle(w, 0xffffff, a); g.strokePoints(pts, false);
}
var DRW2 = {
  ballbolt: function (g, e) {
    g.fillStyle(0xffe23c, 0.35); g.fillCircle(e.x, e.y, e.r + 8);
    g.fillStyle(0xfff6b0, 1); g.fillCircle(e.x, e.y, e.r); g.lineStyle(3, 0x7a5e00, 1); g.strokeCircle(e.x, e.y, e.r);
    var r = seeded(Math.floor(e.t / 2) + e.seed);
    g.lineStyle(2, 0xffffff, 1);
    for (var i = 0; i < 4; i++) { var an = r() * 6.28, l = e.r + 6 + r() * 10; g.lineBetween(e.x + Math.cos(an) * e.r * 0.6, e.y + Math.sin(an) * e.r * 0.6, e.x + Math.cos(an + 0.3) * l, e.y + Math.sin(an + 0.3) * l); }
  },
  thunder: function (g, e) {
    if (!e.struck) {
      var a = 0.4 + 0.4 * Math.sin(e.t * 0.8);
      g.lineStyle(3, 0xffe23c, a); g.strokeCircle(e.x, floorY(e.x, -100) - 4, 26); g.lineBetween(e.x, 0, e.x, 40);
      return;
    }
    var q = 1 - (e.t - e.warn) / 12;
    drawBolt2(g, e.x + rnd(-6, 6), -40, e.x, e.topY, e.seed + Math.floor(e.t / 3), 7, '#ffe23c', q);
    g.fillStyle(0xffffff, 0.5 * q); g.fillCircle(e.x, e.topY, 34 * q + 8);
  },
  storm: function (g, e) { var a = Math.min(1, e.t / 12) * (e.n >= 9 ? Math.max(0, 1 - (e.t - 9 * 11) / 40) : 1); g.fillStyle(0x1a1a30, 0.22 * a); g.fillRect(-200, -200, W + 400, H + 400); },
  drone: function (g, e) {
    if (e.beam) { var a = 1 - e.beam.t / 10; g.lineStyle(7, 0xb890ff, 0.5 * a); g.lineBetween(e.x, e.y, e.beam.x2, e.beam.y2); g.lineStyle(3, 0xffffff, a); g.lineBetween(e.x, e.y, e.beam.x2, e.beam.y2); }
    g.fillStyle(0x3e2470, 1); g.fillRoundedRect(e.x - 18, e.y - 7, 36, 14, 6); g.lineStyle(3, 0x111111, 1); g.strokeRoundedRect(e.x - 18, e.y - 7, 36, 14, 6);
    g.fillStyle(0x6af0ff, 1); g.fillCircle(e.x + e.dir * 8, e.y, 4);
    var sp = Math.sin(e.t * 1.7) * 14;
    g.lineStyle(3, 0x111111, 1); g.lineBetween(e.x - 14, e.y - 8, e.x - 14, e.y - 13); g.lineBetween(e.x + 14, e.y - 8, e.x + 14, e.y - 13);
    g.lineStyle(3, 0xc8a8ff, 1); g.lineBetween(e.x - 14 - sp, e.y - 14, e.x - 14 + sp, e.y - 14); g.lineBetween(e.x + 14 - sp, e.y - 14, e.x + 14 + sp, e.y - 14);
  },
  mine: function (g, e) {
    g.fillStyle(0x2a2a3a, 1); g.fillEllipse(e.x, e.y - 4, 30, 12); g.lineStyle(3, 0x111111, 1); g.strokeEllipse(e.x, e.y - 4, 30, 12);
    var on = e.t > 40 && Math.floor(e.t / 15) % 2 === 0;
    g.fillStyle(on ? 0x6af0ff : 0x335566, 1); g.fillCircle(e.x, e.y - 9, 4);
  },
  orbital: function (g, e) {
    var aimT = 50, fire = 70, gy = floorY(e.x, -100);
    if (e.t < aimT) {
      var a = 0.5 + 0.5 * Math.sin(e.t * 0.6);
      g.lineStyle(3, 0xb890ff, a); g.strokeCircle(e.x, gy - 40, 40); g.lineBetween(e.x - 56, gy - 40, e.x + 56, gy - 40); g.lineBetween(e.x, gy - 96, e.x, gy + 16);
      g.lineStyle(1, 0xb890ff, 0.35); g.lineBetween(e.x, 0, e.x, gy);
      return;
    }
    var q = e.t < aimT + fire ? 1 : 1 - (e.t - aimT - fire) / 14, w = 34 + Math.sin(e.t * 1.3) * 6;
    g.fillStyle(0xb890ff, 0.35 * q); g.fillRect(e.x - w - 14, -50, (w + 14) * 2, G + 50);
    g.fillStyle(0xffffff, 0.85 * q); g.fillRect(e.x - w * 0.5, -50, w, G + 50);
    g.fillStyle(0xffffff, 0.6 * q); g.fillEllipse(e.x, G - 4, w * 4, 26);
  },
  hadoken: function (g, e) {
    for (var i = e.trail.length - 1; i >= 0; i--) { g.fillStyle(0x6aa8ff, 0.18 * (1 - i / e.trail.length)); g.fillCircle(e.trail[i][0], e.trail[i][1], e.r * (1 - i * 0.1)); }
    g.fillStyle(0x6aa8ff, 0.4); g.fillCircle(e.x, e.y, e.r + 8 + Math.sin(e.t) * 3);
    g.fillStyle(0x8fd8ff, 1); g.fillCircle(e.x, e.y, e.r); g.fillStyle(0xffffff, 1); g.fillCircle(e.x + sgn(e.vx) * e.r * 0.2, e.y, e.r * 0.55);
  },
  brocket: function (g, e) {
    var a = Math.atan2(e.vy, e.vx), c = Math.cos(a), s = Math.sin(a);
    function P2(x, y) { return { x: e.x + x * c - y * s, y: e.y + x * s + y * c }; }
    g.fillStyle(S.frame % 4 < 2 ? 0xffd23c : 0xff6a1e, 1); g.fillPoints([P2(-12, -4), P2(-12 - 8 - Math.min(18, e.sp), 0), P2(-12, 4)], true);
    var body = [P2(-12, -5), P2(9, -5), P2(17, 0), P2(9, 5), P2(-12, 5)];
    g.fillStyle(0xe8321e, 1); g.fillPoints(body, true); g.lineStyle(2, 0x111111, 1); g.strokePoints(body, true, true);
  },
  pbomb: function (g, e) {
    var p = e.body.position, r = e.r, blink = e.fuse - e.t < 40 && Math.floor((e.fuse - e.t) / 5) % 2 === 0;
    g.fillStyle(blink ? 0xc82a1e : 0x22222a, 1); g.fillCircle(p.x, p.y, r); g.lineStyle(3, 0x111111, 1); g.strokeCircle(p.x, p.y, r);
    g.fillStyle(0xffffff, 0.35); g.fillCircle(p.x - r * 0.35, p.y - r * 0.35, r * 0.28);
    var an = e.body.angle - 1.2, fx = p.x + Math.cos(an) * (r + 6), fy = p.y + Math.sin(an) * (r + 6);
    g.lineStyle(3, 0xc8a060, 1); g.lineBetween(p.x + Math.cos(an) * r, p.y + Math.sin(an) * r, fx, fy);
    if (S.frame % 4 < 2) { g.fillStyle(0xffd23c, 1); g.fillCircle(fx, fy, 4); }
  },
  bchain: function () {},
  nuke: function (g, e) {
    var gy = floorY(e.x, -100);
    if (e.t < e.fall) {
      var left = Math.ceil((e.fall - e.t) / 60), a = 0.5 + 0.5 * Math.sin(e.t * 0.3);
      g.lineStyle(4, 0xff3a1e, a); g.strokeCircle(e.x, gy - 30, 70); g.strokeCircle(e.x, gy - 30, 40 + (e.t % 30));
      g.fillStyle(0xff3a1e, a * 0.15); g.fillCircle(e.x, gy - 30, 70);
      if (!e.txt) { e.txt = S.add.text(0, 0, '', { fontFamily: FONT, fontSize: '54px', fontStyle: '900', color: '#ff3a1e', stroke: '#000000', strokeThickness: 8 }).setOrigin(0.5); S.uiCam.ignore(e.txt); }
      e.txt.setPosition(e.x, gy - 150).setText('☢ ' + left);
      return;
    }
    if (e.txt) { e.txt.destroy(); e.txt = null; }
    g.fillStyle(0x3a4a2a, 1); g.fillEllipse(e.x, e.y, 34, 64); g.lineStyle(4, 0x111111, 1); g.strokeEllipse(e.x, e.y, 34, 64);
    g.fillStyle(0xffd23c, 1); g.fillCircle(e.x, e.y + 4, 9);
    g.fillStyle(0x3a4a2a, 1); g.fillTriangle(e.x - 18, e.y - 40, e.x + 18, e.y - 40, e.x, e.y - 22);
  }
};
function drawEnts(g) {
  if (!S.ents) return;
  S.ents.forEach(function (e) { if (DRW2[e.type]) DRW2[e.type](g, e); });
}
function clearEnts() {
  (S.ents || []).forEach(function (e) { if (e.txt) e.txt.destroy(); if (e.body && !e.body.gd.dead) { S.matter.world.remove(e.body); e.body.gd.dead = true; } });
  S.ents = [];
}

// ---------------------------------------------------------------- 생김새
function drawLook(g, a, pts, k, alpha) {
  if (a.isEnemy) { drawEnemyLook(g, a, pts, k, alpha); return; }
  var L = a.def.look; if (!L || a.isKing) return;
  drawLook2(g, a, pts, k, alpha);
  var hx = pts[4], hy = pts[5], f = a.facing, s = k;
  if (L === 'mecha') {
    // 강철 헬멧 + 하늘색 바이저
    g.fillStyle(0x26346e, alpha); g.fillCircle(hx, hy - 2 * s, 32 * s); g.fillRect(hx - 32 * s, hy - 2 * s, 64 * s, 30 * s);
    g.lineStyle(4 * s, 0x0e1430, alpha); g.strokeCircle(hx, hy - 2 * s, 32 * s);
    g.fillStyle(0x050a1c, alpha); g.fillRoundedRect(hx + (f > 0 ? -2 : -36) * s, hy - 10 * s, 38 * s, 17 * s, 7 * s);
    g.fillStyle(0x6af0ff, alpha); g.fillRoundedRect(hx + (f > 0 ? 3 : -33) * s, hy - 6 * s, 30 * s, 9 * s, 4 * s);
    g.fillStyle(0x4a5c9e, alpha); g.fillCircle(hx - f * 16 * s, hy + 10 * s, 8 * s);
  } else if (L === 'hayate') {
    // 흰 도복 (몸통·허리띠) + 빨간 머리띠
    g.lineStyle(13 * s, 0xffffff, alpha); g.lineBetween(pts[2], pts[3], pts[0], pts[1]);
    g.lineStyle(3 * s, 0x111111, alpha); g.lineBetween(pts[2] - 6 * s, pts[3], pts[0] - 6 * s, pts[1]); g.lineBetween(pts[2] + 6 * s, pts[3], pts[0] + 6 * s, pts[1]);
    g.lineStyle(6 * s, 0x111111, alpha); g.lineBetween(pts[0] - 9 * s, pts[1] - 6 * s, pts[0] + 9 * s, pts[1] - 6 * s);
    g.lineStyle(7 * s, 0xe8321e, alpha); g.lineBetween(hx - 29 * s, hy - 10 * s, hx + 29 * s, hy - 10 * s);
    var fr = S ? S.frame : 0;
    for (var r = 0; r < 2; r++) { var x1 = hx - f * 28 * s, y1 = hy - 10 * s; g.lineStyle((5 - r) * s, 0xe8321e, alpha); g.lineBetween(x1, y1, x1 - f * (40 + r * 12) * s, y1 + (6 + r * 10 + Math.sin(fr * 0.3 + r) * 6) * s); }
  } else if (L === 'bomber') {
    // 폭탄 머리 + 심지 불꽃
    g.fillStyle(0x2a2a30, alpha); g.fillCircle(hx, hy, 29 * s); g.lineStyle(5 * s, 0x111111, alpha); g.strokeCircle(hx, hy, 29 * s);
    g.fillStyle(0xffffff, alpha); g.fillEllipse(hx + f * 10 * s, hy - 2 * s, 8 * s, 12 * s); g.fillEllipse(hx + f * 21 * s, hy - 2 * s, 8 * s, 12 * s);
    g.fillStyle(0x7a7a86, alpha); g.fillRect(hx - 8 * s, hy - 36 * s, 16 * s, 10 * s);
    var sw = Math.sin((S ? S.frame : 0) * 0.15) * 4 * s;
    g.lineStyle(4 * s, 0xc8a060, alpha); g.lineBetween(hx, hy - 36 * s, hx - f * 10 * s, hy - 54 * s); g.lineBetween(hx - f * 10 * s, hy - 54 * s, hx - f * 22 * s + sw, hy - 62 * s);
    if (S && S.frame % 6 < 3) { g.fillStyle(0xffd23c, alpha); g.fillCircle(hx - f * 22 * s + sw, hy - 64 * s, 6 * s); }
  } else if (L === 'volt') {
    // 번개 머리카락
    g.fillStyle(0xffe23c, alpha);
    g.fillTriangle(hx - 20 * s, hy - 18 * s, hx - 4 * s, hy - 52 * s, hx + 2 * s, hy - 22 * s);
    g.fillTriangle(hx - 4 * s, hy - 24 * s, hx + 18 * s, hy - 56 * s, hx + 16 * s, hy - 20 * s);
    g.fillTriangle(hx + 8 * s, hy - 22 * s, hx + 34 * s, hy - 38 * s, hx + 24 * s, hy - 10 * s);
  }
  // 기술 연출
  var mv = a.state === 'attack' ? a.move : null;
  if (!mv) return;
  if (mv.zapArm && a.mf >= mv.zapArm[0] && a.mf < mv.zapArm[1]) {
    var dir = f, x0 = pts[8], y0 = pts[9];
    drawBolt2(g, x0, y0, x0 + dir * (mv.box[2] * k + 20), y0 + rnd(-10, 10), Math.floor(a.mf / 2) + a.id * 7, 4, '#ffe23c', alpha);
  }
  if (mv.piston && a.mf >= mv.piston[0] && a.mf < mv.piston[1]) {
    var ex = pts[8] + f * 60 * k * Math.min(1, (a.mf - mv.piston[0]) / 3);
    g.lineStyle(10 * k, 0x8a4ae0, alpha); g.lineBetween(pts[8], pts[9], ex, pts[9]);
    g.fillStyle(0xd8dce6, alpha); g.fillRoundedRect(ex - 2, pts[9] - 13 * k, 26 * k, 26 * k, 5 * k); g.lineStyle(3, 0x111111, alpha); g.strokeRoundedRect(ex - 2, pts[9] - 13 * k, 26 * k, 26 * k, 5 * k);
  }
  if (mv.kiCharge && a.mf >= mv.kiCharge[0] && a.mf < mv.kiCharge[1]) {
    var cx = (pts[8] + pts[12]) / 2, cy = (pts[9] + pts[13]) / 2, q = (a.mf - mv.kiCharge[0]) / (mv.kiCharge[1] - mv.kiCharge[0]);
    g.fillStyle(0x8fd8ff, 0.5 * alpha); g.fillCircle(cx, cy, 8 + q * 14); g.fillStyle(0xffffff, alpha); g.fillCircle(cx, cy, 4 + q * 7);
  }
  if (mv.fist && a.mf >= mv.fist[0] && a.mf < mv.fist[1]) { g.fillStyle(0x8fd8ff, 0.45 * alpha); g.fillCircle(pts[8], pts[9], 22 * k + 6); }
  if (mv.spin && a.mf >= mv.spin[0] && a.mf < mv.spin[1]) {
    g.lineStyle(4, 0xbfe9ff, 0.5 * alpha); g.strokeEllipse(a.x, a.y - 70 * k, 330 * k, 90 * k);
    g.lineStyle(2, 0xffffff, 0.6 * alpha); g.strokeEllipse(a.x, a.y - 120 * k, 260 * k, 60 * k);
  }
}

