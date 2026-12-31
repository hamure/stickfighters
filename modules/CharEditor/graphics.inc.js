function cssCol(c, a) { return 'rgba(' + ((c >> 16) & 255) + ',' + ((c >> 8) & 255) + ',' + (c & 255) + ',' + a + ')'; }
class CanvasG {
  constructor(c2d) { this.c = c2d; this.fs = '#000'; this.ss = '#000'; this.lw = 1; }
  fillStyle(c, a) { this.fs = cssCol(c, a == null ? 1 : a); }
  lineStyle(w, c, a) { this.lw = w; this.ss = cssCol(c, a == null ? 1 : a); }
  fillPoints(pts) { const c = this.c; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); c.fillStyle = this.fs; c.fill(); }
  strokePoints(pts) { const c = this.c; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.lineWidth = this.lw; c.strokeStyle = this.ss; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  fillCircle(x, y, r) { const c = this.c; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = this.fs; c.fill(); }
  lineBetween(x0, y0, x1, y1) { const c = this.c; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = this.lw; c.strokeStyle = this.ss; c.stroke(); }
}
function bindCanvas(cv) { const c2 = cv.getContext('2d'); ctx.bind(new CanvasG(c2)); return c2; }
// 막대 인간 한 명 그리기 (pose: PO 자세 또는 lerpPose 결과)
function figure(pose, x, y, s, key, facing, wpn, noH) {
  const hx = 0, hy = -pose.hy, pts = [hx, hy], d = DEFS[key];
  if (!noH) s *= (d && d.hgt) || 1;
  for (let i = 0; i < 20; i += 2) pts.push(hx + pose.p[i] * facing, hy + pose.p[i + 1]);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (!drawBodyLook(key, pts, d.color, 8, 1, false)) drawStick(pts, d.color, 8);
  drawLookHead(key, pts, 1, facing);
  if (wpn) drawAnyWeapon(key, pts, wpn, 1);
  ctx.restore();
  return pts;
}

// ---------------------------------------------------------------- Fabric 도형 → 게임 다각형
function leaves(o) { return o instanceof Group ? o.getObjects().flatMap(leaves) : [o]; }
function ownPoints(o) {
  const out = []; const T = o.constructor.type;
  const ring = (rx, ry, a0, a1, n) => { const pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push(Math.cos(a) * rx, Math.sin(a) * ry); } return pts; };
  if (T === 'Rect') {
    const w = o.width / 2, h = o.height / 2, rx = Math.min(o.rx || 0, w), ry = Math.min(o.ry || 0, h);
    if (rx > 0.5 && ry > 0.5) {
      const p = []; const cs = [[w - rx, -h + ry, -Math.PI / 2], [w - rx, h - ry, 0], [-w + rx, h - ry, Math.PI / 2], [-w + rx, -h + ry, Math.PI]];
      cs.forEach(([cx, cy, a0]) => { for (let i = 0; i <= 6; i++) { const a = a0 + Math.PI / 2 * i / 6; p.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); } });
      out.push({ p, c: true });
    } else out.push({ p: [-w, -h, w, -h, w, h, -w, h], c: true });
  } else if (T === 'Circle') {
    const a0 = (o.startAngle || 0) * Math.PI / 180, a1 = (o.endAngle == null ? 360 : o.endAngle) * Math.PI / 180, full = Math.abs(a1 - a0) >= Math.PI * 2 - 0.01;
    const p = ring(o.radius, o.radius, a0, full ? a0 + Math.PI * 2 : a1, 36); if (full) p.length -= 2;
    out.push({ p, c: true });
  } else if (T === 'Ellipse') { const p = ring(o.rx, o.ry, 0, Math.PI * 2, 40); p.length -= 2; out.push({ p, c: true }); }
  else if (T === 'Triangle') { const w = o.width / 2, h = o.height / 2; out.push({ p: [-w, h, 0, -h, w, h], c: true }); }
  else if (T === 'Polygon' || T === 'Polyline') {
    const po = o.pathOffset || { x: 0, y: 0 }; const p = [];
    o.points.forEach((q) => p.push(q.x - po.x, q.y - po.y));
    out.push({ p, c: T === 'Polygon' });
  } else if (T === 'Line') { const l = o.calcLinePoints(); out.push({ p: [l.x1, l.y1, l.x2, l.y2], c: false }); }
  else if (T === 'Path') {
    const po = o.pathOffset || { x: 0, y: 0 }; let cur = null, x = 0, y = 0, sx = 0, sy = 0;
    const add = (px, py) => { if (!cur) { cur = { p: [x - po.x, y - po.y], c: false }; out.push(cur); } cur.p.push(px - po.x, py - po.y); };
    (o.path || []).forEach((cmd) => {
      const k = cmd[0];
      if (k === 'M') { x = sx = cmd[1]; y = sy = cmd[2]; cur = { p: [x - po.x, y - po.y], c: false }; out.push(cur); }
      else if (k === 'L') { add(cmd[1], cmd[2]); x = cmd[1]; y = cmd[2]; }
      else if (k === 'H') { add(cmd[1], y); x = cmd[1]; } else if (k === 'V') { add(x, cmd[1]); y = cmd[1]; }
      else if (k === 'Q') { const n = 6; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; add(u * u * x + 2 * u * t * cmd[1] + t * t * cmd[3], u * u * y + 2 * u * t * cmd[2] + t * t * cmd[4]); } x = cmd[3]; y = cmd[4]; }
      else if (k === 'C') { const n = 8; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; add(u * u * u * x + 3 * u * u * t * cmd[1] + 3 * u * t * t * cmd[3] + t * t * t * cmd[5], u * u * u * y + 3 * u * u * t * cmd[2] + 3 * u * t * t * cmd[4] + t * t * t * cmd[6]); } x = cmd[5]; y = cmd[6]; }
      else if (k === 'Z' || k === 'z') { if (cur) cur.c = true; cur = null; x = sx; y = sy; }
    });
  }
  return out;
}
function compileCanvas(canvas, space) {
  const shapes = [];
  canvas.getObjects().flatMap(leaves).forEach((o) => {
    if (!o.visible) return;
    const m = o.calcTransformMatrix(), det = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1;
    let a = o.opacity == null ? 1 : o.opacity; for (let g = o.group; g; g = g.group) a *= g.opacity == null ? 1 : g.opacity;
    const fill = typeof o.fill === 'string' && o.fill && o.fill !== 'transparent' ? o.fill : null;
    const stroke = typeof o.stroke === 'string' && o.stroke && o.strokeWidth > 0 ? o.stroke : null;
    const sw = stroke ? (o.strokeUniform ? o.strokeWidth : o.strokeWidth * det) / space.unit : 0;
    ownPoints(o).forEach((sp) => {
      const p = [];
      for (let i = 0; i < sp.p.length; i += 2) {
        const x = sp.p[i], y = sp.p[i + 1];
        p.push(Math.round(((m[0] * x + m[2] * y + m[4]) - space.ox) / space.unit * 100) / 100, Math.round(((m[1] * x + m[3] * y + m[5]) - space.oy) / space.unit * 100) / 100);
      }
      if (p.length >= 4) shapes.push({ p, c: sp.c, f: sp.c ? fill : null, s: stroke, w: Math.round(sw * 100) / 100, a: Math.round(a * 100) / 100 });
    });
  });
  return shapes;
}
