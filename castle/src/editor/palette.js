// ---------------------------------------------------------------- 편집 화면 열기
function editLayout(id) {
  emode = 'layout'; main.classList.remove('bmode');
  var L = deep(API.getLayout(id));
  cur = L;
  mgr.classList.add('hide'); main.classList.remove('hide');
  ensureCanvas(); sizeCanvas();
  $('edName').value = L.name; $('edName').disabled = !!L.builtIn;
  loadIntoCanvas(L); syncMirrorUI(); fitView();
  undoS = [snapshot()]; redoS = []; dirty = false;
  buildPalette(); updateStatus(); updateProps();
}
function buildPalette() {
  $('palMat').innerHTML = Object.keys(MATS).map(function (k) {
    var m = MATS[k];
    return '<button data-mat="' + k + '" class="' + (k === curMat ? 'on' : '') + '"><i style="background:' + m.fill + ';border-color:' + m.stroke + '"></i>' + m.name + '<kbd>' + m.key + '</kbd></button>';
  }).join('');
  var m = MATS[curMat];
  $('palShape').innerHTML = SHAPES.map(function (s, i) {
    var sc = 16, w = s[1] * sc, h = s[2] * sc;
    var cost = inBuild() ? ' <small>' + API.blockCost(s[1] * U, s[2] * U, curMat) + '</small>' : '';
    return '<button data-shape="' + i + '" class="' + (placing && placing.i === i ? 'on' : '') + '"><span class="sw"><i style="width:' + w + 'px;height:' + h + 'px;background:' + m.fill + ';border-color:' + m.stroke + '"></i></span>' + s[0] + cost + '</button>';
  }).join('');
  $('palSiege').innerHTML = ['catapult', 'ram'].map(function (k) {
    return '<button data-siege="' + k + '">' + MARK_NAME[k] + (inBuild() ? ' <small>' + API.SIEGE_COST[k] + '</small>' : '') + '</button>';
  }).join('');
}
$('palSiege').addEventListener('click', function (e) { var b = e.target.closest('button[data-siege]'); if (b) addSiege(b.dataset.siege); });
function addSiege(kind) {
  stopPlacing();
  var team = inBuild() ? bteam : 0;
  var n = cv.getObjects().filter(function (o) { return o.kind === kind && o.team === team; }).length;
  if (n >= 2) { toast(MARK_NAME[kind] + '는 한 진영에 2개까지예요'); return; }
  if (inBuild() && remaining() < API.SIEGE_COST[kind]) { toast('예산이 모자라요'); return; }
  var base = kind === 'catapult' ? 690 : 820, x = team === 0 ? base + n * 70 : W - base - n * 70;
  var m = makeMarker(kind, team, x, G); m.isNew = true;
  cv.add(m); snapTarget(m); cv.setActiveObject(m); cv.requestRenderAll(); changed();
}
$('palMat').addEventListener('click', function (e) { var b = e.target.closest('button[data-mat]'); if (b) setMat(b.dataset.mat); });
$('palShape').addEventListener('click', function (e) { var b = e.target.closest('button[data-shape]'); if (!b) return; var i = +b.dataset.shape; if (placing && placing.i === i) stopPlacing(); else startPlacing(i); });
function setMat(k) {
  curMat = k;
  var act = cv.getActiveObjects().filter(function (o) { return o.kind === 'block'; });
  if (emode === 'repair') { var fixed = act.filter(function (o) { return !o.isNew; }); if (fixed.length) toast('폐허 블록은 재질을 바꿀 수 없어요. 새로 놓은 블록만 바뀝니다'); act = act.filter(function (o) { return o.isNew; }); }
  if (act.length) { act.forEach(function (o) { o.mat = k; o.set({ fill: MATS[k].fill }); }); checkOverlaps(); cv.requestRenderAll(); changed(); }
  if (ghost) ghost.set({ fill: MATS[k].fill, stroke: MATS[k].stroke });
  buildPalette();
}
function startPlacing(i) {
  stopPlacing();
  var s = SHAPES[i];
  placing = { i: i, w: s[1] * U, h: s[2] * U };
  cv.discardActiveObject();
  ghost = new fabric.Rect({ originX: 'center', originY: 'center', width: placing.w, height: placing.h, fill: MATS[curMat].fill, stroke: MATS[curMat].stroke, strokeWidth: 3, strokeUniform: true, opacity: 0.55, selectable: false, evented: false, left: -999, top: -999 });
  cv.add(ghost);
  cv.selection = false; cv.skipTargetFind = true; cv.defaultCursor = 'crosshair';
  $('edHint').textContent = '클릭해서 놓기 · 계속 놓을 수 있어요 · 오른쪽 클릭이나 Esc로 끝내기';
  buildPalette(); cv.requestRenderAll();
}
function stopPlacing() {
  if (!cv) return;
  if (ghost) { cv.remove(ghost); ghost = null; }
  placing = null; cv.selection = true; cv.skipTargetFind = false; cv.defaultCursor = 'default';
  $('edHint').textContent = '휠: 확대·축소 · Space+드래그: 화면 이동 · 화살표: 한 칸 미세 이동(Shift 더 크게) · Del 삭제 · Ctrl+Z 되돌리기 · Ctrl+D 복제 · R 90° 회전';
  buildPalette(); cv.requestRenderAll();
}
function positionGhost(px, py) {
  var w = placing.w, h = placing.h, rxr = rangeX();
  var lx = Math.round((px - w / 2) / SN) * SN, by = Math.min(Math.round((py + h / 2) / SN) * SN, G);
  ghost.set({ left: clamp(lx + w / 2, rxr[0] + w / 2, rxr[1] - w / 2), top: Math.max(by - h / 2, 60) });
  ghost.setCoords();
}
function placeBlock() {
  if (!ghost || ghost.left < 0) return;
  var total = (blocks().length + 1) * (mirror ? 2 : 1);
  if (total > MAX_BLOCKS) { toast('블록은 최대 ' + MAX_BLOCKS + '개까지예요 (대칭이면 양쪽 합)'); return; }
  if (inBuild() && remaining() < API.blockCost(placing.w, placing.h, curMat)) { toast('예산이 모자라요 (남은 예산 ' + remaining() + ')'); return; }
  var o = makeBlockObj({ x: ghost.left, y: ghost.top, w: placing.w, h: placing.h, mat: curMat, a: 0, n: emode === 'repair' });
  cv.remove(ghost); cv.add(o); cv.add(ghost);
  checkOverlaps(); changed();
}
function syncMirrorUI() { $('edMirror').checked = mirror; }
$('edMirror').addEventListener('change', function () {
  var want = $('edMirror').checked;
  if (want === mirror) return;
  stopPlacing(); cv.discardActiveObject();
  if (!want) {
    var L = serialize(), Mx = deep(L);
    Mx.mirror = false;
    Mx.blocks = L.blocks.concat(L.blocks.map(function (b) { return { x: W - b.x, y: b.y, w: b.w, h: b.h, mat: b.mat, a: -b.a }; }));
    ['kings', 'cannons', 'spawns'].forEach(function (k) { Mx[k] = [L[k][0], { x: W - L[k][0].x, y: L[k][0].y }]; });
    loadIntoCanvas(Mx); fitView(); changed();
    toast('대칭을 껐어요. 이제 오른쪽 성도 따로 고칠 수 있어요');
  } else {
    $('edMirror').checked = false;
    modal({ title: '좌우 대칭 켜기', text: '가운데 선 오른쪽에 있는 블록과 2P 표식은 지워지고,\n왼쪽 배치를 좌우 반전해서 오른쪽에 씁니다.', choices: [{ label: '대칭 켜기', value: 1, cls: 'pri' }, { label: '취소', value: 0 }] }).then(function (r) {
      if (!r.value) return;
      var L = serialize();
      L.mirror = true;
      L.blocks = L.blocks.filter(function (b) { return b.x <= W / 2; });
      ['kings', 'cannons', 'spawns'].forEach(function (k) { L[k] = [L[k][0]]; });
      restoring = true; loadIntoCanvas(L); restoring = false;
      syncMirrorUI(); fitView(); changed();
    });
  }
});

