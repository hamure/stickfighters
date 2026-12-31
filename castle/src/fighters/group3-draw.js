Object.assign(DRW2, {
  rclone: function (g, e) {
    if (e.t < 0) return;
    var pose = PO[e.pose || 'IDLE'] || PO.IDLE, y = e.mode === 'drop' ? e.y : G, a = e.mode === 'ally' ? Math.min(1, (e.life - e.t) / 30) : Math.min(1, (e.life - e.t) / 10);
    var pts = figPts(pose, e.x, y, K, e.dir);
    drawStick(g, pts, '#8ad8f6', Math.max(3, 7 * K), 28 * K, 0.75 * a);
  },
  rrock: function (g, e) {
    var c = Math.cos(e.rot), s = Math.sin(e.rot), pts = [[-18, -10], [-4, -20], [16, -12], [20, 6], [4, 18], [-16, 12]].map(function (p) { return { x: e.x + p[0] * c - p[1] * s, y: e.y + p[0] * s + p[1] * c }; });
    g.fillStyle(0x9a948a, 1); g.fillPoints(pts, true); g.lineStyle(3, 0x111111, 1); g.strokePoints(pts, true, true);
  },
  aknife: function (g, e) { var c = Math.cos(e.rot), s = Math.sin(e.rot); g.lineStyle(4, 0xdddddd, 1); g.lineBetween(e.x - c * 14, e.y - s * 14, e.x + c * 14, e.y + s * 14); g.lineStyle(4, 0x111111, 1); g.lineBetween(e.x - c * 14, e.y - s * 14, e.x - c * 6, e.y - s * 6); },
  arain: function (g, e) {
    if (e.t < 0) return;
    if (e.crystal) { g.fillStyle(0xffffff, 1); g.fillTriangle(e.x - 7, e.y - 26, e.x + 7, e.y - 26, e.x, e.y + 8); g.lineStyle(2, 0x111111, 1); g.strokeTriangle(e.x - 7, e.y - 26, e.x + 7, e.y - 26, e.x, e.y + 8); return; }
    g.lineStyle(4, 0xdddddd, 1); g.lineBetween(e.x, e.y - 14, e.x, e.y + 12); g.lineStyle(5, 0x111111, 1); g.lineBetween(e.x, e.y - 22, e.x, e.y - 12); g.lineBetween(e.x - 6, e.y - 12, e.x + 6, e.y - 12);
    var gy = floorY(e.x, e.y); g.lineStyle(2, 0xff3a1e, 0.5); g.strokeCircle(e.x, gy - 4, 12);
  },
  amini: function () {},
  mbullet: function (g, e) { g.lineStyle(3, 0xffe98a, 1); g.lineBetween(e.x, e.y, e.x - sgn(e.vx) * 22, e.y - e.vy * 0.8); },
  fireball: function (g, e) {
    for (var i = e.trail.length - 1; i >= 0; i--) { g.fillStyle(0xff7a1e, 0.2 * (1 - i / e.trail.length)); g.fillCircle(e.trail[i][0], e.trail[i][1], e.r * (1 - i * 0.1)); }
    g.fillStyle(0xff5a1e, 0.5); g.fillCircle(e.x, e.y, e.r + 6 + Math.sin(e.t * 0.8) * 3); g.fillStyle(0xffd23c, 1); g.fillCircle(e.x, e.y, e.r * 0.7);
  },
  shard: function (g, e) { if (e.t < 0) return; var d = sgn(e.vx); g.fillStyle(0xffffff, 1); g.fillTriangle(e.x + d * 16, e.y, e.x - d * 12, e.y - 7, e.x - d * 12, e.y + 7); g.lineStyle(2, 0x111111, 1); g.strokeTriangle(e.x + d * 16, e.y, e.x - d * 12, e.y - 7, e.x - d * 12, e.y + 7); },
  cspikes: function () {},
  cloud: function (g, e) { var a = Math.min(1, e.t / 15) * (e.t > 120 ? Math.max(0, 1 - (e.t - 120) / 20) : 1); g.fillStyle(0x4a4a5a, 0.8 * a); [[-200, 0, 90], [-80, -20, 110], [60, 0, 100], [190, -10, 90]].forEach(function (c) { g.fillCircle(e.x + c[0], 60 + c[1], c[2]); }); },
  javelin: function (g, e) {
    var a = Math.atan2(e.vy, e.vx), c = Math.cos(a), s = Math.sin(a);
    g.lineStyle(5, 0x0a2a6e, 1); g.lineBetween(e.x - c * 50, e.y - s * 50, e.x + c * 30, e.y + s * 30); g.lineStyle(3, 0x6fb4e8, 1); g.lineBetween(e.x - c * 50, e.y - s * 50, e.x + c * 30, e.y + s * 30);
    g.fillStyle(0xdff4ff, 1); g.fillTriangle(e.x + c * 46, e.y + s * 46, e.x + c * 28 - s * 7, e.y + s * 28 + c * 7, e.x + c * 28 + s * 7, e.y + s * 28 - c * 7);
  },
  cage: function (g, e) {
    var gy = floorY(e.x, -100);
    if (e.t < e.warn) { g.lineStyle(3, 0x8fd0ff, 0.6); g.strokeRect(e.x - 50, gy - 190, 100, 190); return; }
    var a = 1 - (e.t - e.warn) / 30;
    g.fillStyle(0xbfe9ff, 0.35 * a); g.fillRect(e.x - 50, gy - 190, 100, 190); g.lineStyle(4, 0x2f8fe0, a);
    for (var i = 0; i <= 4; i++) g.lineBetween(e.x - 50 + i * 25, gy - 190, e.x - 50 + i * 25, gy);
    g.strokeRect(e.x - 50, gy - 190, 100, 190);
  },
  vortex: function (g, e) {
    var a = Math.min(1, e.t / 10, (e.life - e.t) / 15);
    for (var i = 0; i < 4; i++) { g.lineStyle(4, i % 2 ? 0xffffff : 0x8fd0ff, 0.6 * a); g.strokeEllipse(e.x, e.y - i * 30 + 40, 220 - i * 40 + Math.sin(e.t * 0.4 + i) * 20, 50 - i * 6); }
  },
  glacier: function (g, e) {
    var gy = floorY(e.x, -200);
    if (e.t < 40) { g.lineStyle(4, 0x2f8fe0, 0.6); g.strokeCircle(e.x, gy - 30, 90); }
    var pts = [[-110, -60], [-40, -90], [70, -80], [120, -10], [80, 70], [-60, 80], [-120, 20]].map(function (p) { return { x: e.x + p[0], y: e.y + p[1] }; });
    g.fillStyle(0xcfeeff, 1); g.fillPoints(pts, true); g.lineStyle(5, 0x0a4a9a, 1); g.strokePoints(pts, true, true);
    g.lineStyle(2, 0xffffff, 1); g.lineBetween(e.x - 60, e.y - 40, e.x + 20, e.y + 30);
  },
  sigil: function (g, e) {
    var a = Math.min(1, e.t / 12) * (e.t > 60 ? Math.max(0, 1 - (e.t - 60) / 16) : 1), r = 150 + Math.sin(e.t * 0.3) * 6;
    g.lineStyle(8, 0xe8321e, a); g.strokeCircle(e.x, e.y, r); g.lineStyle(3, 0xe8321e, a); g.strokeCircle(e.x, e.y, r + 20);
    g.fillStyle(0xe8321e, 0.15 * a); g.fillCircle(e.x, e.y, r);
    g.fillStyle(0xffffff, a); g.fillEllipse(e.x, e.y, 120, 50); g.fillStyle(0xe8321e, a); g.fillCircle(e.x, e.y, 22); g.fillStyle(0x111111, a); g.fillCircle(e.x, e.y, 9);
    for (var i = 0; i < 6; i++) { var an = e.t * 0.05 + i * Math.PI / 3; g.lineStyle(4, 0xe8321e, a); g.lineBetween(e.x + Math.cos(an) * r, e.y + Math.sin(an) * r, e.x + Math.cos(an + 2) * r, e.y + Math.sin(an + 2) * r); }
  }
});
// 3차 생김새·무기
function drawLook3(g, a, pts, k, alpha) {
  var L = a.def.look, hx = pts[4], hy = pts[5], f = a.facing, s = k;
  if (L === 'replica') {
    g.lineStyle(7 * s, 0xe8321e, alpha); g.lineBetween(hx - 29 * s, hy - 10 * s, hx + 29 * s, hy - 10 * s);
    g.lineStyle(4 * s, 0xffd23c, alpha); g.lineBetween(hx - f * 28 * s, hy - 10 * s, hx - f * 60 * s, hy + (2 + Math.sin((S ? S.frame : 0) * 0.3) * 6) * s);
  } else if (L === 'assassin') {
    g.fillStyle(0x141418, alpha); g.fillCircle(hx, hy, 30 * s);
    g.fillStyle(0xff3a3a, alpha); g.fillRect(hx - 30 * s, hy - 6 * s, 60 * s, 10 * s);
    g.fillStyle(0xffffff, alpha); g.fillRect(hx + f * 6 * s - 4 * s, hy - 4 * s, 8 * s, 4 * s);
  }
  var mv = a.state === 'attack' ? a.move : null;
  if (!mv || a.rag) return;
  var ex = pts[6], ey = pts[7], wx = pts[8], wy = pts[9], dx = wx - ex, dy = wy - ey, LL = Math.hypot(dx, dy) || 1; dx /= LL; dy /= LL;
  if (mv.knife && a.mf >= mv.knife[0] && a.mf < mv.knife[1]) { g.lineStyle(5 * s, 0xdddddd, alpha); g.lineBetween(wx, wy, wx + dx * 44 * s, wy + dy * 44 * s); g.lineStyle(6 * s, 0x111111, alpha); g.lineBetween(wx - dx * 8 * s, wy - dy * 8 * s, wx + dx * 6 * s, wy + dy * 6 * s); }
  if (L !== 'gambler' && mv.gun && a.mf >= mv.gun[0] && a.mf < mv.gun[1]) { g.lineStyle(9 * s, 0x2a2a30, alpha); g.lineBetween(wx, wy, wx + dx * 46 * s, wy + dy * 46 * s); g.lineStyle(7 * s, 0x2a2a30, alpha); g.lineBetween(wx, wy, wx - dy * 18 * s * f, wy + dx * 18 * s * f); }
  if (mv.mini && a.mf >= mv.mini[0] && a.mf < mv.mini[1]) {
    g.lineStyle(16 * s, 0x2a2a30, alpha); g.lineBetween(wx - dx * 20 * s, wy - dy * 20 * s, wx + dx * 90 * s, wy + dy * 90 * s);
    g.lineStyle(4 * s, 0x6a6a76, alpha); g.lineBetween(wx, wy - 4 * s, wx + dx * 90 * s, wy + dy * 90 * s - 4 * s);
  }
}
