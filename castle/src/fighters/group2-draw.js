Object.assign(DRW2, {
  net: function (g, e) {
    var a = e.t < 12 ? e.t / 12 : Math.min(1, (e.life - e.t) / 20), h = 100;
    g.lineStyle(3, 0x6ad83a, a);
    for (var i = -3; i <= 3; i++) g.lineBetween(e.x + i * 14, e.y, e.x + i * 10, e.y - h);
    for (var j = 1; j <= 4; j++) g.lineBetween(e.x - 44, e.y - j * 24, e.x + 44, e.y - j * 24 + 6);
    g.fillStyle(0xb45aff, 0.18 * a); g.fillRect(e.x - 46, e.y - h, 92, h);
  },
  vspike: function (g, e) {
    var gy = floorY(e.x, -100);
    if (e.t < e.warn) { g.fillStyle(0x7a5a2a, 0.5); g.fillEllipse(e.x, gy, 70, 14); return; }
    var q = e.t - e.warn, h = (e.big ? 300 : 230) * Math.min(1, q / 5) * (q > 18 ? Math.max(0, 1 - (q - 18) / 8) : 1);
    g.fillStyle(0x3a8a16, 1); g.fillTriangle(e.x - 22, gy, e.x + 22, gy, e.x + 4, gy - h);
    g.fillStyle(0x7ad83a, 1); g.fillTriangle(e.x - 10, gy, e.x + 12, gy, e.x + 4, gy - h * 0.9);
    g.lineStyle(3, 0x0a3a00, 1); g.strokeTriangle(e.x - 22, gy, e.x + 22, gy, e.x + 4, gy - h);
  },
  tree: function (g, e) {
    var gy = floorY(e.x, -100);
    if (e.t < e.warn) { g.fillStyle(0x7a5a2a, 0.5); g.fillEllipse(e.x, gy, 120, 18); return; }
    var q = e.t - e.warn, s = Math.min(1, q / 6), a = q > 70 ? Math.max(0, 1 - (q - 70) / 20) : 1, h = 380 * s;
    g.fillStyle(0x6a4a22, a); g.fillRect(e.x - 22, gy - h, 44, h); g.lineStyle(4, 0x2a1a08, a); g.strokeRect(e.x - 22, gy - h, 44, h);
    g.fillStyle(0x3a9a1a, a); g.fillCircle(e.x, gy - h, 90 * s); g.fillCircle(e.x - 60 * s, gy - h + 30 * s, 60 * s); g.fillCircle(e.x + 60 * s, gy - h + 30 * s, 60 * s);
    g.lineStyle(4, 0x0a3a00, a); g.strokeCircle(e.x, gy - h, 90 * s);
  },
  wrath: function (g, e) { var a = Math.min(1, e.t / 10) * (e.n >= 7 ? Math.max(0, 1 - (e.t - 63) / 40) : 1); g.fillStyle(0x0a3a00, 0.18 * a); g.fillRect(-200, -200, W + 400, H + 400); },
  fwave: function (g, e) {
    var a = 1 - e.t / e.life, d = sgn(e.vx);
    g.lineStyle(10, 0x8ab4ff, 0.5 * a); g.beginPath(); g.arc(e.x - d * 20, e.y, 46, d > 0 ? -1.1 : Math.PI - 1.1 + 0, d > 0 ? 1.1 : Math.PI + 1.1, false); g.strokePath();
    g.lineStyle(4, 0xffffff, a); g.beginPath(); g.arc(e.x - d * 20, e.y, 46, d > 0 ? -1.1 : Math.PI - 1.1, d > 0 ? 1.1 : Math.PI + 1.1, false); g.strokePath();
  },
  flring: function (g, e) {
    var a = 1 - e.t / 36;
    for (var i = 0; i < 8; i++) {
      var an = i / 8 * Math.PI * 2 + e.t * 0.25, r = 150 - Math.min(110, e.t * 6), x = e.x + Math.cos(an) * r, y = e.y + Math.sin(an) * r;
      g.lineStyle(4, 0xffffff, a); g.lineBetween(x, y, x + Math.cos(an + 1.57) * 26, y + Math.sin(an + 1.57) * 26);
      g.lineStyle(8, 0x8ab4ff, 0.4 * a); g.lineBetween(x, y, x + Math.cos(an + 1.57) * 26, y + Math.sin(an + 1.57) * 26);
    }
  },
  flsuper: function (g, e) {
    var a = e.n < 44 ? 1 : Math.max(0, 1 - (e.t - 44 * 2.2) / 16);
    g.fillStyle(0x0e1e5a, 0.15 * a); g.fillCircle(e.x, e.y, 150);
    for (var i = Math.max(0, e.n - 5); i < e.n; i++) {
      var r = seeded(e.seed + i * 13), an = r() * Math.PI, cx = e.x + (r() - 0.5) * 200, cy = e.y + (r() - 0.5) * 160, L = 90 + r() * 70;
      g.lineStyle(6, 0x8ab4ff, 0.5 * a); g.lineBetween(cx - Math.cos(an) * L, cy - Math.sin(an) * L, cx + Math.cos(an) * L, cy + Math.sin(an) * L);
      g.lineStyle(2, 0xffffff, a); g.lineBetween(cx - Math.cos(an) * L, cy - Math.sin(an) * L, cx + Math.cos(an) * L, cy + Math.sin(an) * L);
    }
  },
  gshot: function (g, e) { g.lineStyle(3, 0xffe98a, 1); g.lineBetween(e.x, e.y, e.x - sgn(e.vx) * 26, e.y - e.vy); g.fillStyle(0xffffff, 1); g.fillCircle(e.x, e.y, 3); },
  gcoin: function (g, e) {
    var w = Math.abs(Math.cos(e.spin)) * 12 + 2;
    g.fillStyle(0xffd23c, 1); g.fillEllipse(e.x, e.y, w * 2, 24); g.lineStyle(3, 0x7a5a00, 1); g.strokeEllipse(e.x, e.y, w * 2, 24);
  },
  grico: function (g, e) {
    if (!e.shot) { var w = Math.abs(Math.cos(e.t * 0.5)) * 9 + 2; g.fillStyle(0xffd23c, 1); g.fillEllipse(e.x, e.y, w * 2, 18); g.lineStyle(2, 0x7a5a00, 1); g.strokeEllipse(e.x, e.y, w * 2, 18); return; }
    var a = 1 - (e.t - 20) / 10;
    g.lineStyle(3, 0xffe98a, a); g.lineBetween(e.sx, e.sy, e.x, e.y); g.lineBetween(e.x, e.y, e.tx, e.ty);
    g.fillStyle(0xffffff, a); g.fillCircle(e.x, e.y, 8);
  },
  gmine: function (g, e) {
    if (e.t < 0) return;
    g.fillStyle(0xffd23c, 1); g.fillEllipse(e.x, e.y - 3, 24, 9); g.lineStyle(2, 0x7a5a00, 1); g.strokeEllipse(e.x, e.y - 3, 24, 9);
    if (Math.floor(e.t / 20) % 2 === 0) { g.fillStyle(0xffffff, 0.8); g.fillCircle(e.x - 5, e.y - 5, 2); }
  },
  gult: function (g, e) {
    if (!e.line) return; var a = Math.max(0, 1 - e.line.t / 12), l = e.line;
    g.lineStyle(9, 0xffd23c, 0.4 * a); g.lineBetween(l.x1, l.y1, l.x2, l.y2); g.lineStyle(3, 0xffffff, a); g.lineBetween(l.x1, l.y1, l.x2, l.y2);
    g.lineStyle(3, 0xff3a1e, a); g.strokeCircle(l.x2, l.y2, 26); g.lineBetween(l.x2 - 36, l.y2, l.x2 + 36, l.y2); g.lineBetween(l.x2, l.y2 - 36, l.x2, l.y2 + 36);
  },
  wjet: function (g, e) {
    if (!e.len) return; var x2 = e.x + e.dir * e.len, w = 18 + Math.sin(e.t * 1.5) * 3;
    g.fillStyle(0x1e78e6, 0.55); g.fillRect(Math.min(e.x, x2), e.y - w, e.len, w * 2);
    g.fillStyle(0xbfe6ff, 0.9); g.fillRect(Math.min(e.x, x2), e.y - w * 0.4, e.len, w * 0.8);
    g.fillStyle(0xffffff, 0.8); g.fillCircle(x2, e.y, w + 4);
  },
  wdrop: function (g, e) { g.fillStyle(0x6ac8ff, 1); g.fillCircle(e.x, e.y, 10); g.fillTriangle(e.x - 8, e.y - 4, e.x + 8, e.y - 4, e.x - sgn(e.vx) * 4, e.y - 20); g.lineStyle(2, 0x0e3a7a, 1); g.strokeCircle(e.x, e.y, 10); },
  wbubble: function (g, e) {
    g.fillStyle(0xbfe6ff, 0.35); g.fillCircle(e.x, e.y, e.r); g.lineStyle(3, 0x6ac8ff, 1); g.strokeCircle(e.x, e.y, e.r);
    g.fillStyle(0xffffff, 0.8); g.fillCircle(e.x - e.r * 0.35, e.y - e.r * 0.35, e.r * 0.22);
  },
  geyser: function (g, e) {
    var gy = floorY(e.x, -100);
    if (e.t < e.warn) { g.fillStyle(0x6ac8ff, 0.5); g.fillEllipse(e.x, gy, 76, 14); return; }
    var q = e.t - e.warn, h = 380 * Math.min(1, q / 5) * (q > 26 ? Math.max(0, 1 - (q - 26) / 10) : 1), w = 34 + Math.sin(q) * 4;
    g.fillStyle(0x1e78e6, 0.6); g.fillRect(e.x - w, gy - h, w * 2, h); g.fillStyle(0xbfe6ff, 0.85); g.fillRect(e.x - w * 0.45, gy - h, w * 0.9, h);
    g.fillStyle(0xffffff, 0.85); g.fillCircle(e.x, gy - h, w + 6);
  },
  wwave: function (g, e) {
    var a = Math.min(1, (e.life - e.t) / 12), x = e.x, d = e.dir;
    g.fillStyle(0x1e78e6, 0.7 * a); g.fillPoints([{ x: x - d * 70, y: G }, { x: x - d * 30, y: G - 50 }, { x: x + d * 10, y: G - 64 }, { x: x + d * 34, y: G - 30 }, { x: x + d * 40, y: G }], true);
    g.lineStyle(4, 0xffffff, a); g.lineBetween(x - d * 30, G - 50, x + d * 10, G - 64); g.lineBetween(x + d * 10, G - 64, x + d * 34, G - 30);
  },
  tsunami: function (g, e) {
    var x = e.x, d = e.dir, top = G - 330, sw = Math.sin(e.t * 0.3) * 14;
    g.fillStyle(0x0e3a7a, 0.5); g.fillPoints([{ x: x - d * 500, y: G }, { x: x - d * 500, y: top + 120 }, { x: x - d * 140, y: top + 40 }, { x: x - d * 20, y: top + sw }, { x: x + d * 60, y: top + 50 }, { x: x + d * 50, y: G }], true);
    g.fillStyle(0x1e78e6, 0.6); g.fillPoints([{ x: x - d * 420, y: G }, { x: x - d * 400, y: top + 160 }, { x: x - d * 60, y: top + 70 }, { x: x + d * 30, y: top + 90 }, { x: x + d * 34, y: G }], true);
    g.lineStyle(6, 0xffffff, 0.9); g.lineBetween(x - d * 140, top + 40, x - d * 20, top + sw); g.lineBetween(x - d * 20, top + sw, x + d * 60, top + 50);
  }
});

// 2차 캐릭터 생김새 (drawLook 뒤에 이어서 그림)
function drawLook2(g, a, pts, k, alpha) {
  var L = a.def.look, hx = pts[4], hy = pts[5], f = a.facing, s = k;
  drawLook3(g, a, pts, k, alpha);
  if (L === 'nature') {
    g.fillStyle(0x4ec41a, alpha);
    for (var i = -2; i <= 2; i++) { var an = -Math.PI / 2 + i * 0.45, x = hx + Math.cos(an) * 30 * s, y = hy + Math.sin(an) * 30 * s; g.fillEllipse(x, y, 12 * s, 24 * s); }
    g.lineStyle(2 * s, 0x0a3a00, alpha); g.strokeCircle(hx, hy, 30 * s);
  } else if (L === 'flare') {
    // 팔꿈치에서 손목 너머로 솟은 칼날
    [[6, 8], [10, 12]].forEach(function (q) {
      var ex = pts[q[0]], ey = pts[q[0] + 1], wx = pts[q[1]], wy = pts[q[1] + 1], dx = wx - ex, dy = wy - ey, L2 = Math.hypot(dx, dy) || 1;
      dx /= L2; dy /= L2;
      var tipx = wx + dx * 50 * s, tipy = wy + dy * 50 * s, nx = -dy * 6 * s, ny = dx * 6 * s;
      g.fillStyle(0xdfe8ff, alpha); g.fillTriangle(ex + nx, ey + ny, wx + nx, wy + ny, tipx, tipy); g.fillTriangle(ex + nx, ey + ny, ex, ey, tipx, tipy);
      g.lineStyle(2, 0x0e1e5a, alpha); g.lineBetween(ex + nx, ey + ny, tipx, tipy);
    });
  } else if (L === 'gambler') {
    g.fillStyle(0x6a3a12, alpha); g.fillEllipse(hx, hy - 20 * s, 84 * s, 16 * s);
    g.fillRoundedRect(hx - 22 * s, hy - 50 * s, 44 * s, 32 * s, 8 * s);
    g.fillStyle(0xffd23c, alpha); g.fillRect(hx - 22 * s, hy - 26 * s, 44 * s, 6 * s);
    g.lineStyle(3 * s, 0x2a1a08, alpha); g.strokeEllipse(hx, hy - 20 * s, 84 * s, 16 * s);
    var mv = a.state === 'attack' ? a.move : null;
    if (mv && mv.gun && a.mf >= mv.gun[0] && a.mf < mv.gun[1] && !a.rag) {
      var ex2 = pts[6], ey2 = pts[7], wx2 = pts[8], wy2 = pts[9], ddx = wx2 - ex2, ddy = wy2 - ey2, LL = Math.hypot(ddx, ddy) || 1;
      ddx /= LL; ddy /= LL;
      g.lineStyle(9 * s, 0x2a2a30, alpha); g.lineBetween(wx2, wy2, wx2 + ddx * 46 * s, wy2 + ddy * 46 * s);
      g.lineStyle(7 * s, 0x6a3a12, alpha); g.lineBetween(wx2, wy2, wx2 - ddy * 20 * s * f, wy2 + ddx * 20 * s * f);
    }
  } else if (L === 'water') {
    g.fillStyle(0x6ac8ff, alpha); g.fillTriangle(hx - 22 * s, hy - 18 * s, hx + 22 * s, hy - 18 * s, hx - f * 6 * s, hy - 62 * s);
    g.fillCircle(hx, hy - 16 * s, 22 * s);
    g.fillStyle(0xffffff, 0.6 * alpha); g.fillCircle(hx - 8 * s, hy - 26 * s, 5 * s);
  }
  if (a.bubble && a.frozen > 0) { g.fillStyle(0xbfe6ff, 0.3 * alpha); g.fillCircle(a.x, a.y - a.bh * 0.5, a.bh * 0.62); g.lineStyle(4, 0x6ac8ff, alpha); g.strokeCircle(a.x, a.y - a.bh * 0.5, a.bh * 0.62); }
  if (a.poisonT > 0) { g.lineStyle(3, 0xb45aff, 0.5 * alpha); g.strokeCircle(hx, hy, 34 * s); }
  var mv2 = a.state === 'attack' ? a.move : null;
  if (mv2 && mv2.vine && a.mf >= mv2.vine[0] && a.mf < mv2.vine[1] && !a.rag) {
    var reach = (mv2.box[0] + mv2.box[2]) * k * Math.min(1, (a.mf - mv2.vine[0]) / 4), x1 = pts[8], y1 = pts[9], pts2 = [];
    for (var j = 0; j <= 8; j++) { var t = j / 8; pts2.push({ x: x1 + f * reach * t, y: y1 + Math.sin(t * 9 + a.mf) * 8 * t }); }
    g.lineStyle(8 * k, 0x2f7a16, alpha); g.strokePoints(pts2, false); g.lineStyle(4 * k, 0x7ad83a, alpha); g.strokePoints(pts2, false);
  }
}

