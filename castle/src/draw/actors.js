function drawActor(g, a) {
  var pts = a.rag ? ragPts(a) : a.pts; if (!pts) return;
  var k = a.k, col = a.def.color;
  if (a.isKing) col = S.teamColor[a.team];
  if (a.flash > 0 && Math.floor(a.flash) % 4 < 2) col = '#ff2a2a';
  var alpha = 1;
  if (a.invul > 0 && !a.dead && Math.floor(S.frame / 4) % 2 === 0 && a.state !== 'attack') alpha = 0.45;
  if (a.dead && !a.isKing) alpha = clamp(a.respawnT / 60, 0.25, 1);
  if (a.frozen > 0 && !a.bubble) drawStick(g, pts, '#bfe9ff', 26 * k, 28 * k + 8, 0.75 * alpha);
  if (!a.isKing && a.state === 'guard') { g.lineStyle(4, 0x7fc8ff, 0.6); g.strokeCircle(a.x, a.y - a.bh * 0.55, a.bh * 0.62); }
  for (var gi = a.ghosts.length - 1; gi >= 0; gi--) drawStick(g, a.ghosts[gi], col, 7 * k, 28 * k, (0.28 - gi * 0.06) * alpha);
  if (a.trail && a.trail.length > 1) {
    var poly = [];
    for (var i = 0; i < a.trail.length; i++) poly.push({ x: a.trail[i][0], y: a.trail[i][1] });
    for (var j = a.trail.length - 1; j >= 0; j--) poly.push({ x: a.trail[j][2], y: a.trail[j][3] });
    g.fillStyle(0x8c8c9b, 0.32); g.fillPoints(poly, true);
  }
  if (a.move && a.move.aura && a.mf >= a.move.aura[0] && a.mf < a.move.aura[1]) {
    var r = (120 + Math.min(a.mf - a.move.aura[0], 6) * 10) * k, acx = pts[0], acy = pts[1] - 40 * k;
    g.fillStyle(0xff6a2a, 0.18); g.fillCircle(acx, acy, r);
    g.lineStyle(9 * k, 0xe8321e, 1); g.strokeCircle(acx, acy, r);
    g.lineStyle(3 * k, 0xe8321e, 1); g.strokeCircle(acx, acy, r + 18 * k);
  }
  drawStick(g, pts, col, Math.max(3, 7 * k), 28 * k, alpha);
  drawLook(g, a, pts, k, alpha);
  if (!a.rag && a.state === 'attack' && a.move && a.move.wpn) drawWeapon(g, pts, a.def.wpn, k);
  if (!a.rag && a.state === 'win') drawWeapon(g, pts, a.def.wpn, k);
  if (a.isKing) {
    var hx = pts[4], hy = pts[5] - 28 * k - 2;
    var crown = [{ x: hx - 11, y: hy + 4 }, { x: hx - 12, y: hy - 9 }, { x: hx - 5, y: hy - 3 }, { x: hx, y: hy - 13 }, { x: hx + 5, y: hy - 3 }, { x: hx + 12, y: hy - 9 }, { x: hx + 11, y: hy + 4 }];
    g.fillStyle(0xffd23c, alpha); g.fillPoints(crown, true); g.lineStyle(2, 0x111111, alpha); g.strokePoints(crown, true, true);
  }
  if (!a.rag && !a.isKing && !a.isEnemy) {
    var mx = pts[4], my = pts[5] - 28 * k - 14;
    g.fillStyle(C(S.teamColor[a.team]), alpha); g.fillTriangle(mx - 7, my - 8, mx + 7, my - 8, mx, my);
    var bw = 48, frac = a.hp / a.max;
    g.fillStyle(0x000000, 0.55 * alpha); g.fillRect(mx - bw / 2 - 1, my - 17, bw + 2, 6);
    g.fillStyle(frac > 0.5 ? 0x3cdc5a : frac > 0.25 ? 0xfac828 : 0xf03c28, alpha); g.fillRect(mx - bw / 2, my - 16, bw * frac, 4);
  }
}
function drawParts(g, parts) {
  parts.forEach(function (p) {
    var a = clamp(p.life / p.max, 0, 1), sc = p.sc || 1;
    if (p.k === 'spark') { g.lineStyle(p.w, C(p.c), a); g.lineBetween(p.x, p.y, p.x - p.vx * 1.5, p.y - p.vy * 1.5); }
    else if (p.k === 'dust') { g.fillStyle(0x9a948a, a * 0.55); g.fillCircle(p.x, p.y, (8 + (p.max - p.life) * 1.6) * p.s); }
    else if (p.k === 'blast') { var br = (40 + (p.max - p.life) * 9) * sc; g.fillStyle(0xffb030, a * 0.75); g.fillCircle(p.x, p.y, br); g.fillStyle(0xfff3c0, a); g.fillCircle(p.x, p.y, br * 0.5); }
    else if (p.k === 'ring') { g.lineStyle(8 * Math.min(1, sc + 0.3), C(p.c || '#ffd060'), a); g.strokeCircle(p.x, p.y, (30 + (p.max - p.life) * 20) * sc); }
    else if (p.k === 'chip') {
      var s = p.s, cs = Math.cos(p.rot), sn = Math.sin(p.rot);
      var q = [[-s / 2, -s / 3], [s / 2, -s / 2], [s / 3, s / 2], [-s / 2, s / 3]].map(function (v) { return { x: p.x + v[0] * cs - v[1] * sn, y: p.y + v[0] * sn + v[1] * cs }; });
      g.fillStyle(C(p.c || '#ffffff'), Math.min(1, a * 2)); g.fillPoints(q, true); g.lineStyle(2, 0x111111, Math.min(1, a * 2)); g.strokePoints(q, true, true);
    } else if (p.k === 'flame') { g.fillStyle(C(p.c), a * 0.6); g.fillCircle(p.x, p.y, p.s * a + 1); }
  });
}
function drawLines(g, lines) {
  lines.forEach(function (l) {
    var r = seeded(l.seed), a = 1 - l.t / l.max;
    g.fillStyle(0x000000, 0.85 * a);
    for (var i = 0; i < 70; i++) {
      var ang = r() * Math.PI * 2, r0 = 200 + r() * 160, wd = 0.004 + r() * 0.01;
      g.fillTriangle(l.x + Math.cos(ang) * r0, l.y + Math.sin(ang) * r0, l.x + Math.cos(ang - wd) * 1500, l.y + Math.sin(ang - wd) * 1500, l.x + Math.cos(ang + wd) * 1500, l.y + Math.sin(ang + wd) * 1500);
    }
  });
}

