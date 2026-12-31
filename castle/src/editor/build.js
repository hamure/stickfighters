// ---------------------------------------------------------------- 건설 단계 · 폐허 보수
function openBuild(o) {
  bopts = o; emode = o.mode; bteam = o.team; budget = o.budget;
  root.classList.remove('hide'); window.__SF_UI_OPEN = true;
  mgr.classList.add('hide'); main.classList.remove('hide'); main.classList.add('bmode');
  var L = deep(o.base); L.mirror = false; L.id = '__build'; L.name = o.title;
  if (emode === 'repair') L.blocks.forEach(function (b) { if (b.h0 === undefined) b.h0 = b.hp; });
  cur = L;
  ensureCanvas(); sizeCanvas();
  loadIntoCanvas(L); syncMirrorUI(); fitView();
  undoS = [snapshot()]; redoS = []; dirty = false;
  $('bTitle').textContent = o.title; $('bTitle').style.color = TEAMC[bteam];
  $('bLoadDef').classList.toggle('hide', emode !== 'build');
  $('bRepairAll').classList.toggle('hide', emode !== 'repair');
  buildPalette(); updateStatus(); updateProps();
  endAt = performance.now() + o.seconds * 1000;
  clearInterval(timerId); timerId = setInterval(tickTimer, 200); tickTimer();
  toast(o.title + ' — ' + o.seconds + '초 · 예산 ' + budget + (emode === 'repair' ? ' · 부서진 블록을 고치거나 새로 놓으세요' : ' · 내 진영에 성을 지으세요'), 3500);
}
function tickTimer() {
  var left = Math.max(0, (endAt - performance.now()) / 1000);
  $('bTime').textContent = Math.ceil(left); $('bTime').className = left <= 10 ? 'warn' : '';
  if (left <= 0) finishBuild();
}
function finishBuild() {
  if (!inBuild()) return;
  clearInterval(timerId); timerId = null;
  stopPlacing(); cv.discardActiveObject();
  var L = serialize();
  L.blocks.forEach(function (b) { delete b.h0; delete b.n; });
  ['catapults', 'rams'].forEach(function (k) { L[k].forEach(function (q) { delete q.n; }); });
  L.mirror = false;
  main.classList.remove('bmode'); root.classList.add('hide');
  emode = 'layout';
  var done = bopts.onDone; bopts = null;
  if (done) done(L);
}
$('bDone').onclick = finishBuild;
$('bRepairAll').onclick = function () { repairObjs(cv.getObjects().filter(function (o) { return isOwn(o); })); };
$('bClearMine').onclick = function () {
  cv.discardActiveObject();
  cv.getObjects().filter(function (o) { return o.kind === 'block' && isOwn(o); }).forEach(function (o) { cv.remove(o); });
  cv.requestRenderAll(); changed(); toast('내 블록을 모두 치웠어요 (Ctrl+Z로 되돌리기)');
};
$('bLoadDef').onclick = function () {
  var d = API.defaultLayout(), E = API.expandLayout(d), t = bteam;
  cv.discardActiveObject();
  cv.getObjects().filter(function (o) { return (o.kind === 'block' || SIEGE[o.kind]) && isOwn(o); }).forEach(function (o) { cv.remove(o); });
  E.blocks.forEach(function (b) { if ((b.x < W / 2 ? 0 : 1) === t) cv.add(makeBlockObj(b)); });
  E.catapults.concat([]).forEach(function (q) { if (q.team === t) cv.add(makeMarker('catapult', t, q.x, q.y)); });
  E.rams.forEach(function (q) { if (q.team === t) cv.add(makeMarker('ram', t, q.x, q.y)); });
  cv.getObjects().forEach(function (o) {
    if (o.team !== t || SIEGE[o.kind] || !o.kind || o.kind === 'block') return;
    var q = E[o.kind + 's'][t]; o.set({ left: q.x, top: q.y }); o.setCoords();
  });
  checkOverlaps(); cv.requestRenderAll(); changed();
};

