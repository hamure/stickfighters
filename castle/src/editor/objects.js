// ---------------------------------------------------------------- 오브젝트
function makeBlockObj(b) {
  var m = MATS[b.mat];
  var r = new fabric.Rect({
    left: b.x, top: b.y, originX: 'center', originY: 'center', width: b.w, height: b.h, angle: b.a || 0,
    fill: m.fill, stroke: m.stroke, strokeWidth: 3, strokeUniform: true, objectCaching: false, lockScalingFlip: true, snapAngle: 15, snapThreshold: 6
  });
  r.kind = 'block'; r.mat = b.mat;
  if (b.hp !== undefined) r.hp = b.hp;
  r.h0 = b.h0 !== undefined ? b.h0 : b.hp; r.isNew = !!b.n;
  return r;
}
function L_(x1, y1, x2, y2, col, w) { return new fabric.Line([x1, y1, x2, y2], { stroke: col, strokeWidth: w || 4, strokeLineCap: 'round' }); }
function makeMarker(kind, team, x, y) {
  var col = TEAMC[team], items = [];
  if (kind === 'king') {
    items = [
      new fabric.Rect({ left: -16, top: -112, width: 32, height: 112, fill: 'rgba(255,210,60,0.12)', stroke: 'rgba(0,0,0,0.25)', strokeDashArray: [4, 3], strokeWidth: 1 }),
      L_(0, -58, 0, -30, col), L_(0, -30, -9, 0, col), L_(0, -30, 9, 0, col), L_(0, -52, -11, -38, col), L_(0, -52, 11, -38, col),
      new fabric.Circle({ left: -9, top: -77, radius: 9, fill: '#fff', stroke: col, strokeWidth: 4 }),
      new fabric.Polygon([{ x: -11, y: -82 }, { x: -12, y: -95 }, { x: -5, y: -89 }, { x: 0, y: -99 }, { x: 5, y: -89 }, { x: 12, y: -95 }, { x: 11, y: -82 }], { fill: '#ffd23c', stroke: '#111', strokeWidth: 2 })
    ];
  } else if (kind === 'cannon') {
    items = [
      new fabric.Rect({ left: -29, top: -32, width: 58, height: 26, fill: '#6a4020', stroke: '#111', strokeWidth: 3 }),
      new fabric.Rect({ left: -12, top: -44, width: 52, height: 18, fill: '#2a2a2a', stroke: '#111', strokeWidth: 3, angle: team === 0 ? -28 : 28, originX: team === 0 ? 'left' : 'right', originY: 'center' }),
      new fabric.Circle({ left: -25, top: -19, radius: 10, fill: '#3a2a1a', stroke: '#111', strokeWidth: 3 }),
      new fabric.Circle({ left: 5, top: -19, radius: 10, fill: '#3a2a1a', stroke: '#111', strokeWidth: 3 })
    ];
    if (team === 1) { items[1].set({ left: 12 }); }
  } else if (kind === 'catapult') {
    var dd = team === 0 ? 1 : -1;
    items = [
      new fabric.Rect({ left: -42, top: -30, width: 84, height: 24, fill: '#7a4a22', stroke: '#111', strokeWidth: 3 }),
      L_(-26, -28, -6 * dd, -52, '#5a3416', 6), L_(26, -28, -6 * dd, -52, '#5a3416', 6),
      L_(-6 * dd + 22 * dd, -40, -6 * dd - 78 * dd, -86, '#b07a40', 7),
      new fabric.Circle({ left: -6 * dd - 78 * dd - 12, top: -98, radius: 12, fill: '#8a8a86', stroke: '#111', strokeWidth: 3 }),
      new fabric.Circle({ left: -37, top: -14, radius: 9, fill: '#3a2a1a', stroke: '#111', strokeWidth: 3 }),
      new fabric.Circle({ left: 19, top: -14, radius: 9, fill: '#3a2a1a', stroke: '#111', strokeWidth: 3 }),
      new fabric.Polygon([{ x: -40 * dd, y: -30 }, { x: -40 * dd, y: -62 }, { x: -60 * dd, y: -54 }], { fill: col, stroke: '#111', strokeWidth: 2 })
    ];
  } else if (kind === 'ram') {
    var d2 = team === 0 ? 1 : -1;
    items = [
      new fabric.Rect({ left: -55, top: -36, width: 110, height: 28, fill: '#7a4a22', stroke: '#111', strokeWidth: 3 }),
      new fabric.Rect({ left: 45 * d2 - 70, top: -52, width: 140, height: 16, fill: '#9a6232', stroke: '#111', strokeWidth: 3 }),
      new fabric.Rect({ left: d2 > 0 ? 99 : -115, top: -54, width: 16, height: 20, fill: '#6c7480', stroke: '#111', strokeWidth: 3 }),
      new fabric.Rect({ left: -50, top: -26, width: 100, height: 6, fill: col }),
      new fabric.Circle({ left: -46, top: -18, radius: 9, fill: '#3a2a1a', stroke: '#111', strokeWidth: 3 }),
      new fabric.Circle({ left: -10, top: -18, radius: 9, fill: '#3a2a1a', stroke: '#111', strokeWidth: 3 }),
      new fabric.Circle({ left: 26, top: -18, radius: 9, fill: '#3a2a1a', stroke: '#111', strokeWidth: 3 })
    ];
  } else {
    items = [
      L_(0, 0, 0, -64, '#333', 4),
      new fabric.Polygon([{ x: 0, y: -64 }, { x: team === 0 ? 30 : -30, y: -54 }, { x: 0, y: -44 }], { fill: col, stroke: '#111', strokeWidth: 2 }),
      new fabric.Ellipse({ left: -16, top: -5, rx: 16, ry: 5, fill: 'rgba(0,0,0,0.18)' })
    ];
  }
  var label = new fabric.Text(MARK_NAME[kind] + (mirror ? '' : (team === 0 ? ' 1P' : ' 2P')), { fontFamily: API.FONT, fontSize: 15, fontWeight: 700, fill: '#111', originX: 'center', left: 0, top: kind === 'king' ? -134 : kind === 'cannon' ? -88 : kind === 'catapult' ? -124 : kind === 'ram' ? -78 : -86 });
  items.push(label);
  var g = new fabric.Group(items, { hasControls: false, lockScalingX: true, lockScalingY: true, lockRotation: true, objectCaching: false, subTargetCheck: false });
  g.set({ originX: 'center', originY: 'bottom' });
  g.set({ left: x, top: y }); g.setCoords();
  g.kind = kind; g.team = team;
  return g;
}
