function drawBlock(g, b) {
  var gd = b.gd, m = MAT[gd.mat], v = b.vertices;
  var fill = gd.frozen > 0 ? 0xd6f1ff : C(m.fill);
  if (gd.hitT > 0) fill = 0xffffff;
  g.fillStyle(fill, 1); g.fillPoints(v, true);
  var ang = partAngle(b), cx = b.position.x, cy = b.position.y, ca = Math.cos(ang), sa = Math.sin(ang);
  function Lp(lx, ly) { return { x: cx + lx * ca - ly * sa, y: cy + lx * sa + ly * ca }; }
  function ln(x1, y1, x2, y2) { var A = Lp(x1, y1), B = Lp(x2, y2); g.lineBetween(A.x, A.y, B.x, B.y); }
  var w = gd.w / 2, h = gd.h / 2;
  if (gd.mat === 'wood') {
    g.lineStyle(1.5, 0x9a6a3a, 1);
    if (gd.w >= gd.h) { ln(-w + 4, -h / 3, w - 4, -h / 3); if (gd.h > 12) ln(-w + 6, h / 3, w - 8, h / 3); }
    else { ln(-w / 3, -h + 4, -w / 3, h - 4); if (gd.w > 12) ln(w / 3, -h + 6, w / 3, h - 8); }
  } else if (gd.mat === 'stone') {
    g.fillStyle(0xa9a59a, 1); var r = seeded(gd.seed);
    for (var i = 0; i < 3; i++) { var P1 = Lp((r() - 0.5) * gd.w * 0.7, (r() - 0.5) * gd.h * 0.7); g.fillCircle(P1.x, P1.y, 1.6); }
  } else if (gd.mat === 'iron') {
    g.fillStyle(0x3a4048, 1);
    [[-w + 6, -h + 5], [w - 6, -h + 5], [-w + 6, h - 5], [w - 6, h - 5]].forEach(function (q) { var P2 = Lp(q[0], q[1]); g.fillCircle(P2.x, P2.y, 2.2); });
    g.lineStyle(2, 0xa8b2be, 1); ln(-w + 4, -h + 2.5, w - 4, -h + 2.5);
  } else if (gd.mat === 'crystal') {
    g.lineStyle(3, 0x111111, 1);
    [-h * 0.6, -h * 0.2, h * 0.2, h * 0.6].forEach(function (yy) { var A = Lp(0, yy - 9), B = Lp(w * 0.6, yy), C2 = Lp(0, yy + 9), D = Lp(-w * 0.6, yy); g.strokePoints([A, B, C2, D], true, true); });
  }
  var ratio = gd.hp / gd.max;
  if (ratio < 0.7) {
    g.lineStyle(2, 0x111111, 1);
    var rr = seeded(gd.seed + 7), n = ratio < 0.4 ? 3 : 1;
    for (var c = 0; c < n; c++) {
      var x = (rr() - 0.5) * gd.w, y = -h, pts = [Lp(x, y)];
      for (var s = 0; s < 3; s++) { x += (rr() - 0.5) * gd.w * 0.5; y += gd.h / 3 * (0.5 + rr() * 0.6); pts.push(Lp(clamp(x, -w, w), clamp(y, -h, h))); }
      for (var t = 0; t < pts.length - 1; t++) g.lineBetween(pts[t].x, pts[t].y, pts[t + 1].x, pts[t + 1].y);
    }
  }
  if (gd.frozen > 0) { g.lineStyle(2, 0xffffff, 0.9); ln(-w + 3, -h + 3, w - 3, -h + 3); }
  if (gd.burn > 0) { g.fillStyle(0xff5a1e, 0.25 + 0.15 * Math.sin(S.frame * 0.3 + gd.seed)); g.fillPoints(v, true); }
  g.lineStyle(gd.mat === 'crystal' ? 4 : 3, C(m.stroke), 1); g.strokePoints(v, true, true);
}
function drawCannon(g, c, showAim) {
  var p = c.body.position, d = c.dir, a = c.ang * DEG, pv = cannonPivot(c);
  var bx = d * Math.cos(a), by = -Math.sin(a), nx = -by, ny = bx;
  var rc = c.recoil * 0.9;
  function B(t, s) { return { x: pv.x + bx * (t - rc) + nx * s, y: pv.y + by * (t - rc) + ny * s }; }
  // 바퀴와 받침
  g.fillStyle(0x6a4020, 1); g.fillPoints(c.body.vertices, true); g.lineStyle(3, 0x111111, 1); g.strokePoints(c.body.vertices, true, true);
  // 포신
  var barrel = [B(-14, 12), B(50, 9), B(50, -9), B(-14, -12)];
  g.fillStyle(0x2a2a2a, 1); g.fillPoints(barrel, true); g.lineStyle(3, 0x111111, 1); g.strokePoints(barrel, true, true);
  var band = [B(38, 10), B(46, 10), B(46, -10), B(38, -10)];
  g.fillStyle(C(S.teamColor[c.team]), 1); g.fillPoints(band, true);
  var m1 = B(50, 0); g.fillStyle(0x111111, 1); g.fillCircle(m1.x, m1.y, 6);
  [-15, 15].forEach(function (ox) { g.fillStyle(0x3a2a1a, 1); g.fillCircle(p.x + ox, p.y + 10, 10); g.lineStyle(3, 0x111111, 1); g.strokeCircle(p.x + ox, p.y + 10, 10); g.fillStyle(0x111111, 1); g.fillCircle(p.x + ox, p.y + 10, 3); });
  // 쿨다운 / 탄 종류
  var ix = p.x, iy = p.y - 46;
  if (c.cd > 0) {
    var tot = AMMO_CD[c.ammo], fr = 1 - clamp(c.cd / tot, 0, 1);
    g.lineStyle(5, 0x000000, 0.25); g.strokeCircle(ix, iy, 11);
    g.lineStyle(5, C(S.teamColor[c.team]), 1); g.beginPath(); g.arc(ix, iy, 11, -Math.PI / 2, -Math.PI / 2 + fr * Math.PI * 2); g.strokePath();
  } else {
    if (c.ammo === 'human') { g.fillStyle(0xffffff, 1); g.fillCircle(ix, iy, 9); g.lineStyle(3, C(S.teamColor[c.team]), 1); g.strokeCircle(ix, iy, 9); }
    else { if (c.ammo === 'bomb') { g.fillStyle(0xd02a1a, 1); g.fillCircle(ix, iy, 9); } else { g.fillStyle(0x222222, 1); g.fillCircle(ix, iy, 8); }
    g.lineStyle(2, 0x111111, 1); g.strokeCircle(ix, iy, c.ammo === 'bomb' ? 9 : 8); }
  }
  // 힘 게이지 (발사 키를 누르고 있을 때만)
  if (c.charging) drawGauge(g, p.x, p.y - 158, clamp((c.power - 10) / 18, 0, 1));
}
