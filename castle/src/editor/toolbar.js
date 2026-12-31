// ---------------------------------------------------------------- 상단 버튼
$('edBack').onclick = function () {
  if (!dirty) { showManager(); return; }
  modal({ title: '저장하지 않은 변경', text: '고친 내용을 저장할까요?', choices: [{ label: '저장하고 목록으로', value: 'save', cls: 'pri' }, { label: '저장 안 함', value: 'drop' }, { label: '취소', value: 0 }] }).then(function (r) {
    if (r.value === 'save') { if (save(true)) showManager(); }
    else if (r.value === 'drop') { dirty = false; showManager(); }
  });
};
$('edSave').onclick = function () { save(false); };
$('edUndo').onclick = undo; $('edRedo').onclick = redo;
$('edFit').onclick = fitView;
$('edName').addEventListener('input', function () { dirty = true; updateStatus(); });
$('edName').addEventListener('change', changed);
$('edTest').onclick = function () {
  if (!save(true)) return;
  stopPlacing();
  root.classList.add('hide'); window.__SF_UI_OPEN = false;
  if (cb.onTest) cb.onTest(cur.id);
};
$('edClear').onclick = function () {
  modal({ title: '블록 모두 지우기', text: '블록을 전부 지웁니다. 왕·대포·부활 지점은 남아요. (Ctrl+Z로 되돌릴 수 있어요)', choices: [{ label: '모두 지우기', value: 1, cls: 'danger' }, { label: '취소', value: 0 }] }).then(function (r) {
    if (!r.value) return; cv.discardActiveObject(); blocks().forEach(function (o) { cv.remove(o); }); changed();
  });
};
$('edReset').onclick = function () {
  modal({ title: '기본 배치 불러오기', text: '지금 배치를 기본 배치로 바꿉니다. 이름은 그대로예요. (Ctrl+Z로 되돌릴 수 있어요)', choices: [{ label: '불러오기', value: 1, cls: 'pri' }, { label: '취소', value: 0 }] }).then(function (r) {
    if (!r.value) return;
    var d = cur.builtIn ? API.factoryLayout() : API.defaultLayout(); d.id = cur.id; d.name = $('edName').value; delete d.builtIn;
    loadIntoCanvas(d); syncMirrorUI(); fitView(); changed();
  });
};

