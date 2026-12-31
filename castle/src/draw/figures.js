// ---------------------------------------------------------------- outlined text (본판 outlinedText를 Phaser 텍스트 두 겹으로)
function OText(scene, x, y, size, fill, stroke, align) {
  var base = { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color: fill, align: 'center' };
  this.back = scene.add.text(x, y, '', Object.assign({}, base, { stroke: '#000000', strokeThickness: Math.max(3, Math.round(size / 4.2)) }));
  this.front = scene.add.text(x, y, '', Object.assign({}, base, { stroke: stroke, strokeThickness: Math.max(2, Math.round(size / 8.5)) }));
  var ox = align === 'left' ? 0 : align === 'right' ? 1 : 0.5;
  this.back.setOrigin(ox, 0.5); this.front.setOrigin(ox, 0.5);
  this.s = null;
}
OText.prototype.set = function (s) { s = String(s); if (this.s !== s) { this.s = s; this.back.setText(s); this.front.setText(s); } return this; };
OText.prototype.setPos = function (x, y) { this.back.setPosition(x, y); this.front.setPosition(x, y); return this; };
OText.prototype.setScale = function (s) { this.back.setScale(s); this.front.setScale(s); return this; };
OText.prototype.setAlpha = function (a) { this.back.setAlpha(a); this.front.setAlpha(a); return this; };
OText.prototype.setRotation = function (r) { this.back.setRotation(r); this.front.setRotation(r); return this; };
OText.prototype.setVisible = function (v) { this.back.setVisible(v); this.front.setVisible(v); return this; };
OText.prototype.setDepth = function (d) { this.back.setDepth(d); this.front.setDepth(d + 0.1); return this; };
OText.prototype.setFill = function (c) { this.front.setColor(c); this.back.setColor(c); return this; };
OText.prototype.destroy = function () { this.back.destroy(); this.front.destroy(); };

// ---------------------------------------------------------------- drawing helpers (Graphics)
var STICK_LINES = [[2, 10], [10, 12], [0, 18], [18, 20], [0, 2], [0, 14], [14, 16], [2, 6], [6, 8]];
var STICK_JOINTS = [0, 2, 6, 8, 10, 12, 14, 16, 18, 20];
function drawStick(g, p, col, lw, headR, alpha) {
  var c = C(col), a = alpha === undefined ? 1 : alpha;
  g.lineStyle(lw, c, a);
  for (var i = 0; i < STICK_LINES.length; i++) { var q = STICK_LINES[i]; g.lineBetween(p[q[0]], p[q[0] + 1], p[q[1]], p[q[1] + 1]); }
  g.fillStyle(c, a);
  for (var j = 0; j < STICK_JOINTS.length; j++) g.fillCircle(p[STICK_JOINTS[j]], p[STICK_JOINTS[j] + 1], lw / 2);
  g.fillStyle(0xffffff, a); g.fillCircle(p[4], p[5], headR);
  g.lineStyle(lw, c, a); g.strokeCircle(p[4], p[5], headR);
}
function drawWeapon(g, p, w, k) {
  var ex = p[6], ey = p[7], hx = p[8], hy = p[9], dx = hx - ex, dy = hy - ey, L = Math.hypot(dx, dy) || 1;
  dx /= L; dy /= L; var nx = -dy, ny = dx;
  function Q(a, b) { return { x: hx + dx * a * k + nx * b * k, y: hy + dy * a * k + ny * b * k }; }
  function line(a, b, w2, col) { var A = Q(a[0], a[1]), B = Q(b[0], b[1]); g.lineStyle(w2 * k, col, 1); g.lineBetween(A.x, A.y, B.x, B.y); }
  function poly(pts, fill, stroke, lw) { var P2 = pts.map(function (q) { return Q(q[0], q[1]); }); g.fillStyle(fill, 1); g.fillPoints(P2, true); if (stroke !== null) { g.lineStyle(lw * k, stroke, 1); g.strokePoints(P2, true, true); } }
  if (w === 'sword') {
    line([-26, 0], [8, 0], 8, 0x1a1a1a); line([10, 24], [10, -24], 8, 0x1a1a1a);
    poly([[14, 12], [173, 12], [205, 0], [173, -12], [14, -12]], 0x5c0e12, 0x111111, 3);
    for (var s = 42; s < 171; s += 34) poly([[s + 11, 0], [s, 6], [s - 11, 0], [s, -6]], 0xe3262b, null, 0);
  } else if (w === 'crystal') {
    poly([[0, 0], [70, 18], [190, 0], [70, -18]], 0xffffff, 0x111111, 4);
    line([20, 0], [170, 0], 2, 0x111111);
  } else if (w === 'bolt') {
    var zz = [[0, 0], [40, -14], [62, 10], [104, -12], [128, 8], [170, -4]].map(function (q) { return Q(q[0], q[1]); });
    g.lineStyle(12 * k, 0xffe23c, 0.4); g.strokePoints(zz, false); g.lineStyle(5 * k, 0xffffff, 1); g.strokePoints(zz, false);
  } else if (w === 'spear') {
    line([-70, 0], [168, 0], 9, 0x0a2a6e); line([-70, 0], [168, 0], 5, 0x6fb4e8);
    poly([[158, 12], [228, 0], [158, -12], [148, 0]], 0xdff4ff, 0x0a2a6e, 3);
    poly([[60, 7], [74, 0], [60, -7], [46, 0]], 0xdff4ff, 0x0a2a6e, 2);
  }
}
function weaponTip(p, w, k) {
  var ex = p[6], ey = p[7], hx = p[8], hy = p[9], dx = hx - ex, dy = hy - ey, L = Math.hypot(dx, dy) || 1;
  dx /= L; dy /= L; var len = (w === 'sword' ? 205 : w === 'spear' ? 228 : 190) * k;
  return [hx + dx * len, hy + dy * len, hx + dx * 55 * k, hy + dy * 55 * k];
}
function drawFigureAt(g, poseName, x, y, s, col, facing, wpn, outline, def) {
  var pose = PO[poseName], pts = [x, y - pose.hy * s];
  for (var i = 0; i < 20; i += 2) pts.push(x + pose.p[i] * facing * s, y - pose.hy * s + pose.p[i + 1] * s);
  if (outline) drawStick(g, pts, '#ffffff', 17 * s, 28 * s + 5 * s);
  drawStick(g, pts, col, 9 * s, 28 * s);
  if (def && def.look === 'enemy') drawEnemyLook(g, { isEnemy: true, def: def, facing: facing, shield: def.shield || 0, maxHits: Infinity, rag: null }, pts, s, 1);
  else if (def && def.look) drawLook(g, { def: def, facing: facing, state: 'win', id: 0 }, pts, s, 1);
  if (wpn) drawWeapon(g, pts, wpn, s);
}
