function loadIntoCanvas(L) {
  restoring = true;
  cv.discardActiveObject(); cv.clear();
  mirror = !!L.mirror;
  L.blocks.forEach(function (b) { cv.add(makeBlockObj(b)); });
  var n = mirror ? 1 : 2;
  ['kings', 'cannons', 'spawns'].forEach(function (k) { for (var t = 0; t < n; t++) cv.add(makeMarker(k.slice(0, -1), t, L[k][t].x, L[k][t].y)); });
  ['catapults', 'rams'].forEach(function (k) {
    (L[k] || []).forEach(function (q) { var m = makeMarker(k.slice(0, -1), mirror ? 0 : (q.team === undefined ? (q.x < W / 2 ? 0 : 1) : q.team), q.x, q.y); m.isNew = !!q.n; cv.add(m); });
  });
  if (inBuild()) {
    cv.getObjects().forEach(function (o) {
      if (!o.kind) return;
      if (!isOwn(o)) { o.set({ selectable: false, evented: false, opacity: 0.45 }); return; }
      if (emode === 'repair' && o.kind === 'block' && !o.isNew) o.set({ lockScalingX: true, lockScalingY: true, lockRotation: true, hasControls: false });
    });
  }
  restoring = false;
  checkOverlaps();
  cv.requestRenderAll();
}
function serialize() {
  var L = { id: cur.id, name: inBuild() ? cur.name : (($('edName').value || '').trim() || '이름 없는 배경'), mirror: mirror, blocks: [], kings: [], cannons: [], spawns: [], catapults: [], rams: [] };
  cv.getObjects().forEach(function (o) {
    if (o === ghost || !o.kind) return;
    var a = absOf(o);
    if (o.kind === 'block') {
      var b = { x: r1(a.cx), y: r1(a.cy), w: r1(o.width * a.sx), h: r1(o.height * a.sy), mat: o.mat, a: r1(a.angle) };
      if (o.hp !== undefined && o.hp < maxHp(o)) b.hp = Math.round(o.hp);
      if (emode === 'repair') { if (o.h0 !== undefined) b.h0 = o.h0; if (o.isNew) b.n = 1; }
      L.blocks.push(b);
    } else if (SIEGE[o.kind]) {
      var q = { x: r1(a.cx), y: r1(a.cy + o.height * a.sy / 2) };
      if (!mirror) q.team = inBuild() ? o.team : (q.x < W / 2 ? 0 : 1);
      if (emode === 'repair' && o.isNew) q.n = 1;
      L[o.kind + 's'].push(q);
    }
    else L[o.kind + 's'][o.team] = { x: r1(a.cx), y: r1(a.cy + o.height * a.sy / 2) };
  });
  return L;
}
function blocks() { return cv.getObjects().filter(function (o) { return o.kind === 'block'; }); }
function snapTarget(o) {
  var rxr = rangeX(), minX = rxr[0], maxX = rxr[1];
  if (o.type === 'activeSelection') { o.set({ left: Math.round(o.left / SN) * SN, top: Math.round(o.top / SN) * SN }); o.setCoords(); return; }
  if (o.kind === 'block') {
    var ang = ((o.angle % 360) + 360) % 360, m90 = ang % 90, axis = m90 < 0.5 || m90 > 89.5;
    var w = o.width * o.scaleX, h = o.height * o.scaleY;
    if (axis && Math.round(ang / 90) % 2 === 1) { var t = w; w = h; h = t; }
    if (axis) {
      var lx = Math.round((o.left - w / 2) / SN) * SN, by = Math.min(Math.round((o.top + h / 2) / SN) * SN, G);
      o.left = clamp(lx + w / 2, minX + w / 2, maxX - w / 2); o.top = Math.max(by - h / 2, 60);
    } else {
      o.left = clamp(Math.round(o.left / SN) * SN, minX + 10, maxX - 10); o.top = clamp(Math.round(o.top / SN) * SN, 60, G - 10);
    }
  } else if (o.kind) {
    o.left = clamp(Math.round(o.left / SN) * SN, minX + 30, maxX - 30); o.top = clamp(Math.round(o.top / SN) * SN, 160, G);
  }
  o.setCoords();
}
function checkOverlaps() {
  var bs = blocks(), boxes = bs.map(function (o) {
    var a = absOf(o), ang = ((a.angle % 180) + 180) % 180, w = o.width * a.sx, h = o.height * a.sy;
    if (Math.abs(ang - 90) < 0.5) { var t = w; w = h; h = t; } else if (!(ang < 0.5 || ang > 179.5)) return null;
    return { x0: a.cx - w / 2, x1: a.cx + w / 2, y0: a.cy - h / 2, y1: a.cy + h / 2 };
  });
  var ov = bs.map(function () { return false; }), n = 0;
  for (var i = 0; i < bs.length; i++) for (var j = i + 1; j < bs.length; j++) {
    var A = boxes[i], B = boxes[j]; if (!A || !B) continue;
    if (Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0) > 1.5 && Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0) > 1.5) { ov[i] = ov[j] = true; }
  }
  bs.forEach(function (o, i) { if (ov[i]) n++; o.set({ stroke: ov[i] ? '#ff1e1e' : MATS[o.mat].stroke, strokeDashArray: ov[i] ? [6, 4] : null }); });
  return n;
}

