// ---------------------------------------------------------------- 선택 속성 패널
function updateProps() {
  if (!cv) return;
  var act = cv.getActiveObjects(), bl = act.filter(function (o) { return o.kind === 'block'; }), box = $('props');
  if (!act.length) {
    box.innerHTML = '<h4>선택 없음</h4><p class="dim">블록을 클릭하거나 드래그해서 여러 개를 고르세요. 왼쪽에서 모양을 고르면 놓기 모드가 됩니다.</p>' +
      '<p class="dim">왕·대포·부활 지점은 끌어서 옮길 수만 있어요(지울 수 없음).</p>';
    return;
  }
  if (!bl.length) {
    var mk = act[0];
    var desc = { king: '이 스틱맨이 쓰러지면 집니다. 블록으로 잘 감싸 두세요.', cannon: '전사가 옆에서 아래 키를 눌러 탑니다. 받침 위에 올려 두세요.', spawn: '전사가 처음 서는 곳이자, 쓰러진 뒤 다시 살아나는 곳입니다.',
      catapult: '옆에서 아래 키로 잡고, 강 키를 꾹 눌렀다 떼면 돌을 높이 던집니다.', ram: '뒤에서 아래 키로 잡고 적 쪽으로 밀면 성벽을 들이받습니다. 빠를수록 세게 부숩니다.' };
    box.innerHTML = '<h4>' + MARK_NAME[mk.kind] + (mirror ? '' : (mk.team === 0 ? ' (1P)' : ' (2P)')) + '</h4><p class="dim">' + desc[mk.kind] + '</p>' +
      (SIEGE[mk.kind] ? (inBuild() ? '<p class="dim">비용 ' + API.SIEGE_COST[mk.kind] + '</p>' : '') + '<button id="pDel" class="danger wide">삭제 <kbd>Del</kbd></button>' : '<p class="dim">게임이 시작되면 아래로 떨어져 바닥이나 블록 위에 섭니다. 지울 수는 없어요.</p>');
    if (SIEGE[mk.kind]) $('pDel').onclick = delSel;
    return;
  }
  var one = bl.length === 1 ? bl[0] : null;
  var h = '<h4>블록 ' + bl.length + '개 선택</h4><div class="row">' + Object.keys(MATS).map(function (k) {
    var on = bl.every(function (o) { return o.mat === k; });
    return '<button data-pm="' + k + '" class="' + (on ? 'on' : '') + '"><i style="background:' + MATS[k].fill + ';border-color:' + MATS[k].stroke + '"></i>' + MATS[k].name + '</button>';
  }).join('') + '</div>';
  if (inBuild()) {
    var ruins = bl.filter(function (o) { return !o.isNew && o.hp !== undefined && o.hp < maxHp(o); });
    if (one && one.hp !== undefined) h += '<p>체력 ' + Math.round(one.hp) + ' / ' + maxHp(one) + '</p>';
    if (emode === 'build') h += '<p class="dim">비용 ' + bl.reduce(function (t, o) { return t + objCost(o); }, 0) + '</p>';
    if (emode === 'repair' && ruins.length) h += '<button id="pFix" class="pri wide">수리 (비용 ' + ruins.reduce(function (t, o) { return t + repairCost(o); }, 0) + ')</button>';
  }
  if (one && !(emode === 'repair' && !one.isNew)) {
    h += '<label>너비 <input type="number" id="pw" min="0.25" max="20" step="0.25" value="' + r1(one.width * one.scaleX / U * 100) / 100 + '"> 칸</label>' +
      '<label>높이 <input type="number" id="ph" min="0.25" max="20" step="0.25" value="' + r1(one.height * one.scaleY / U * 100) / 100 + '"> 칸</label>' +
      '<label>기울기 <input type="number" id="pa" min="-180" max="180" step="15" value="' + Math.round(one.angle) + '"> °</label>';
  }
  h += '<div class="row"><button id="pRot">90° 회전 <kbd>R</kbd></button><button id="pDup">복제 <kbd>Ctrl+D</kbd></button></div>' +
    '<button id="pDel" class="danger wide">삭제 <kbd>Del</kbd></button>' +
    '<p class="dim">한 칸 = ' + U + 'px. 모서리를 끌면 크기, 위쪽 손잡이를 끌면 회전(15° 단위).</p>';
  box.innerHTML = h;
  box.querySelectorAll('button[data-pm]').forEach(function (b) { b.onclick = function () { setMat(b.dataset.pm); }; });
  if (one) {
    ['pw', 'ph', 'pa'].forEach(function (id) {
      $(id).onchange = function () {
        var v = parseFloat($(id).value); if (!isFinite(v)) return;
        if (id === 'pw') one.set({ width: Math.max(SN, Math.round(v * U / SN) * SN), scaleX: 1 });
        else if (id === 'ph') one.set({ height: Math.max(SN, Math.round(v * U / SN) * SN), scaleY: 1 });
        else one.rotate(clamp(v, -180, 180));
        one.setCoords(); snapTarget(one); checkOverlaps(); cv.requestRenderAll(); changed();
      };
    });
  }
  $('pRot').onclick = rotateSel; $('pDup').onclick = dupSel; $('pDel').onclick = delSel;
  if ($('pFix')) $('pFix').onclick = function () { repairObjs(bl); };
}
function repairObjs(list) {
  var own = cv.getObjects().filter(function (o) { return o.kind === 'king' && o.team === bteam; })[0], kp = own ? absOf(own) : { cx: 0, cy: 0 };
  var dmg = list.filter(function (o) { return o.kind === 'block' && !o.isNew && o.hp !== undefined && o.hp < maxHp(o); })
    .sort(function (a, b) { var A = absOf(a), B = absOf(b); return Math.hypot(A.cx - kp.cx, A.cy - kp.cy) - Math.hypot(B.cx - kp.cx, B.cy - kp.cy); });
  var n = 0;
  dmg.forEach(function (o) { var c = repairCost(o); if (c <= remaining()) { o.hp = maxHp(o); n++; } });
  if (!n && dmg.length) { toast('예산이 모자라요'); return; }
  if (n < dmg.length) toast(n + '개 수리 · 예산이 모자라 ' + (dmg.length - n) + '개는 못 고쳤어요'); else if (n) toast(n + '개 수리했어요');
  cv.requestRenderAll(); changed();
}
function rotateSel() {
  var bl = cv.getActiveObjects().filter(function (o) { return o.kind === 'block'; }); if (!bl.length) return;
  var act = cv.getActiveObject();
  if (act.type === 'activeSelection') { act.rotate((act.angle + 90) % 360); act.setCoords(); }
  else { act.rotate((act.angle + 90) % 360); snapTarget(act); }
  checkOverlaps(); cv.requestRenderAll(); changed();
}
function dupSel() {
  var bl = cv.getActiveObjects().filter(function (o) { return o.kind === 'block'; }); if (!bl.length) return;
  if ((blocks().length + bl.length) * (mirror ? 2 : 1) > MAX_BLOCKS) { toast('블록은 최대 ' + MAX_BLOCKS + '개까지예요'); return; }
  var copies = bl.map(function (o) { var a = absOf(o); return makeBlockObj({ x: a.cx + U, y: a.cy - U, w: o.width * a.sx, h: o.height * a.sy, mat: o.mat, a: a.angle }); });
  cv.discardActiveObject();
  copies.forEach(function (c) { cv.add(c); snapTarget(c); });
  if (copies.length === 1) cv.setActiveObject(copies[0]); else cv.setActiveObject(new fabric.ActiveSelection(copies, { canvas: cv }));
  checkOverlaps(); cv.requestRenderAll(); changed();
}
function delSel() {
  var act = cv.getActiveObjects(), bl = act.filter(function (o) { return o.kind === 'block' || SIEGE[o.kind]; });
  if (!bl.length) { if (act.length) toast('왕·대포·부활 지점은 지울 수 없어요. 옮기기만 할 수 있어요'); return; }
  cv.discardActiveObject();
  bl.forEach(function (o) { cv.remove(o); });
  checkOverlaps(); cv.requestRenderAll(); changed();
}
function nudge(dx, dy) {
  var act = cv.getActiveObject(); if (!act) return;
  act.set({ left: act.left + dx, top: act.top + dy }); act.setCoords();
  if (act.type !== 'activeSelection') snapTarget(act);
  checkOverlaps(); cv.requestRenderAll(); changed();
}
function updateStatus() {
  if (!cv) return;
  var bs = blocks(), cnt = { wood: 0, stone: 0, iron: 0 };
  bs.forEach(function (o) { cnt[o.mat]++; });
  var ov = checkOverlaps(), total = bs.length * (mirror ? 2 : 1);
  $('edStat').innerHTML = '블록 ' + bs.length + '개 (나무 ' + cnt.wood + ' · 돌 ' + cnt.stone + ' · 쇠 ' + cnt.iron + ')' + (mirror ? ' → 대칭 포함 ' + total + '개' : '') +
    (total > MAX_BLOCKS ? ' <b class="warn">최대 ' + MAX_BLOCKS + '개 초과</b>' : '') +
    (ov ? ' · <b class="warn">겹친 블록 ' + ov + '개 (빨간 점선) — 시작할 때 튕겨 나갈 수 있어요</b>' : '');
  if (inBuild()) {
    var rem = remaining();
    $('bMoney').textContent = rem; $('bMoney').className = rem < 10 ? 'warn' : '';
    $('edStat').innerHTML = '남은 예산 <b>' + rem + '</b> / ' + budget + '  ·  나무 칸당 ' + API.MATCOST.wood + ' · 돌 ' + API.MATCOST.stone + ' · 쇠 ' + API.MATCOST.iron + (emode === 'repair' ? '  ·  폐허 블록은 옮기기·수리·치우기만 가능' : '') + (ov ? ' · <b class="warn">겹친 블록 ' + ov + '개</b>' : '');
  }
  $('edSave').textContent = dirty ? '저장 *' : '저장';
  $('edUndo').disabled = undoS.length < 2; $('edRedo').disabled = !redoS.length;
  cv.requestRenderAll();
}

