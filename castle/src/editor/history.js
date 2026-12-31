// ---------------------------------------------------------------- 실행 취소·저장
function snapshot() { return JSON.stringify(serialize()); }
function changed() {
  if (restoring) return;
  var s = snapshot();
  if (s !== undoS[undoS.length - 1]) { undoS.push(s); if (undoS.length > 80) undoS.shift(); redoS = []; dirty = true; }
  if (inBuild() && remaining() < 0 && undoS.length > 1) { undoS.pop(); restore(undoS[undoS.length - 1]); toast('예산이 모자라요'); return; }
  updateStatus(); updateProps();
}
function restore(json) {
  var L = JSON.parse(json), vpt = cv.viewportTransform.slice(), wasMirror = mirror;
  loadIntoCanvas(L); if (!inBuild()) $('edName').value = L.name; syncMirrorUI();
  if (wasMirror === mirror) cv.setViewportTransform(vpt); else fitView();
  dirty = true; updateStatus(); updateProps();
}
function undo() { if (undoS.length < 2) return; redoS.push(undoS.pop()); restore(undoS[undoS.length - 1]); }
function redo() { if (!redoS.length) return; var s = redoS.pop(); undoS.push(s); restore(s); }
function reportStorage(ok, message) {
  if (!ok) toast('이 탭에만 반영됐어요. 새로고침 전에 배경 목록에서 JSON을 복사해 주세요.', 6000);
  else if (message) toast(message, 1800);
}
function save(silent) {
  var L = serialize(), total = L.blocks.length * (L.mirror ? 2 : 1);
  if (total > MAX_BLOCKS) { toast('블록이 너무 많아요 (' + total + '개 / 최대 ' + MAX_BLOCKS + '개). 몇 개 지워 주세요', 3500); return false; }
  var isDef = cur && cur.builtIn;
  if (isDef) { L.id = 'default'; L.name = '기본'; L.builtIn = true; }
  var ok = isDef ? API.saveDefaultLayout(L) : API.saveUserLayout(L); cur = L; dirty = false; updateStatus();
  reportStorage(ok, silent ? '' : '저장했어요');
  return true;
}

