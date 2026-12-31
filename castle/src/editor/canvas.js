// ---------------------------------------------------------------- 편집 화면: 캔버스 준비
function ensureCanvas() {
  if (cv) return;
  cv = new fabric.Canvas('fc', { preserveObjectStacking: true, fireRightClick: true, fireMiddleClick: true, stopContextMenu: true, selectionColor: 'rgba(255,226,60,0.15)', selectionBorderColor: '#c01e00', selectionLineWidth: 2 });
  fabric.Object.prototype.transparentCorners = false;
  fabric.Object.prototype.cornerColor = '#ffe23c';
  fabric.Object.prototype.cornerStrokeColor = '#111';
  fabric.Object.prototype.borderColor = '#c01e00';
  fabric.Object.prototype.cornerSize = 11;
  cv.on('before:render', drawBack);
  cv.on('after:render', drawFront);
  cv.on('object:moving', function (e) { snapTarget(e.target); });
  cv.on('object:scaling', function (e) {
    var o = e.target; if (o.kind !== 'block') return;
    var w = Math.max(SN, Math.round(o.width * o.scaleX / SN) * SN), h = Math.max(SN, Math.round(o.height * o.scaleY / SN) * SN);
    o.set({ scaleX: w / o.width, scaleY: h / o.height });
  });
  cv.on('object:modified', function (e) {
    var o = e.target;
    if (o.kind === 'block' && (o.scaleX !== 1 || o.scaleY !== 1)) { o.set({ width: r1(o.width * o.scaleX), height: r1(o.height * o.scaleY), scaleX: 1, scaleY: 1 }); }
    if (o.type !== 'activeSelection') snapTarget(o);
    changed();
  });
  cv.on('selection:created', updateProps); cv.on('selection:updated', updateProps); cv.on('selection:cleared', updateProps);
  cv.on('mouse:wheel', function (opt) {
    var z = clamp(cv.getZoom() * Math.pow(0.999, opt.e.deltaY), 0.25, 3);
    cv.zoomToPoint({ x: opt.e.offsetX, y: opt.e.offsetY }, z);
    opt.e.preventDefault(); opt.e.stopPropagation();
  });
  cv.on('mouse:down', function (opt) {
    var ev = opt.e;
    if (spaceDown || ev.button === 1) { panning = { x: ev.clientX, y: ev.clientY }; cv.selection = false; return; }
    if (placing) {
      if (ev.button === 2) { stopPlacing(); return; }
      placeBlock();
    }
  });
  cv.on('mouse:move', function (opt) {
    var ev = opt.e;
    if (panning) {
      var v = cv.viewportTransform; v[4] += ev.clientX - panning.x; v[5] += ev.clientY - panning.y;
      panning = { x: ev.clientX, y: ev.clientY }; cv.setViewportTransform(v); return;
    }
    if (placing && ghost) { var p = cv.getPointer(ev); positionGhost(p.x, p.y); cv.requestRenderAll(); }
  });
  cv.on('mouse:up', function () { if (panning) { panning = null; cv.selection = !placing; } });
  window.addEventListener('resize', function () { if (!main.classList.contains('hide')) { sizeCanvas(); fitView(); } });
}
function sizeCanvas() {
  var wrap = $('stageWrap');
  cv.setDimensions({ width: Math.max(200, wrap.clientWidth), height: Math.max(200, wrap.clientHeight) });
}
function fitView() {
  var x0 = 0, x1 = mirror ? 1010 : W, y0 = 360, y1 = 1050;
  if (inBuild()) { x0 = bteam === 0 ? 0 : 910; x1 = bteam === 0 ? 1010 : W; }
  var cw = cv.getWidth(), ch = cv.getHeight();
  var z = Math.min(cw / (x1 - x0), ch / (y1 - y0));
  cv.setViewportTransform([z, 0, 0, z, (cw - (x1 - x0) * z) / 2 - x0 * z, (ch - (y1 - y0) * z) / 2 - y0 * z]);
}
function drawBack(o) {
  var ctx = o.ctx, v = cv.viewportTransform;
  ctx.save();
  ctx.fillStyle = '#2a2a33'; ctx.fillRect(0, 0, cv.getWidth(), cv.getHeight());
  ctx.transform(v[0], v[1], v[2], v[3], v[4], v[5]);
  ctx.fillStyle = '#fdfdfb'; ctx.fillRect(0, 0, W, H);
  var z = v[0];
  if (z > 0.7) { ctx.strokeStyle = 'rgba(0,0,0,0.05)'; ctx.lineWidth = 1 / z; ctx.beginPath(); for (var gx = 0; gx <= W; gx += SN) { ctx.moveTo(gx, 0); ctx.lineTo(gx, G); } for (var gy = G; gy >= 0; gy -= SN) { ctx.moveTo(0, gy); ctx.lineTo(W, gy); } ctx.stroke(); }
  ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1.2 / z; ctx.beginPath();
  for (var gx2 = 0; gx2 <= W; gx2 += U) { ctx.moveTo(gx2, 0); ctx.lineTo(gx2, G); }
  for (var gy2 = G; gy2 >= 0; gy2 -= U) { ctx.moveTo(0, gy2); ctx.lineTo(W, gy2); }
  ctx.stroke();
  ctx.fillStyle = '#efeee9'; ctx.fillRect(0, G, W, H - G);
  ctx.strokeStyle = 'rgba(0,0,0,0.14)'; ctx.lineWidth = 2; ctx.beginPath();
  for (var hx = -40; hx < W + 40; hx += 26) { ctx.moveTo(hx, G + 8); ctx.lineTo(hx - 30, H); } ctx.stroke();
  ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, G); ctx.lineTo(W, G); ctx.stroke();
  if (inBuild()) { ctx.fillStyle = 'rgba(30,30,50,0.16)'; ctx.fillRect(bteam === 0 ? W / 2 : 0, 0, W / 2, G); }
  else if (mirror) { ctx.fillStyle = 'rgba(40,40,60,0.07)'; ctx.fillRect(W / 2, 0, W / 2, G); }
  ctx.setLineDash([14, 10]); ctx.strokeStyle = mirror ? '#c01e00' : 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2.5 / z;
  ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, G); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = mirror ? '#c01e00' : 'rgba(0,0,0,0.4)'; ctx.font = '700 ' + Math.round(18 / Math.min(1, z)) + 'px ' + API.FONT;
  if (inBuild()) { ctx.textAlign = bteam === 0 ? 'left' : 'right'; ctx.fillText('상대 진영', bteam === 0 ? W / 2 + 12 : W / 2 - 12, 400); }
  else { ctx.textAlign = 'right'; ctx.fillText(mirror ? '왼쪽만 편집 · 가운데 선 너머는 자동 좌우 대칭 ▶' : '가운데 선 ▶', W / 2 - 12, 400); }
  ctx.textAlign = 'left';
  ctx.restore();
}
