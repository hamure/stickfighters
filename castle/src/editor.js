(function () {
'use strict';
/*@@EDITOR@@*/
// ---------------------------------------------------------------- 단축키
document.addEventListener('keydown', function (e) {
  if (root.classList.contains('hide') || modalOpen) return;
  if (main.classList.contains('hide')) { if (e.key === 'Escape') closeAll(); return; }
  var tg = e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA') { if (e.key === 'Enter') e.target.blur(); return; }
  var k = e.key, ctrl = e.ctrlKey || e.metaKey;
  if (k === ' ') { spaceDown = true; e.preventDefault(); return; }
  if (ctrl && (k === 'z' || k === 'Z')) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
  if (ctrl && (k === 'y' || k === 'Y')) { e.preventDefault(); redo(); return; }
  if (ctrl && (k === 'd' || k === 'D')) { e.preventDefault(); dupSel(); return; }
  if (ctrl && (k === 's' || k === 'S')) { e.preventDefault(); if (!inBuild()) save(false); return; }
  if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); delSel(); return; }
  if (k === 'Escape') { if (placing) stopPlacing(); else { cv.discardActiveObject(); cv.requestRenderAll(); } return; }
  if (k === 'r' || k === 'R') { rotateSel(); return; }
  if (k === '1') setMat('wood'); if (k === '2') setMat('stone'); if (k === '3') setMat('iron');
  var st = e.shiftKey ? U : SN;
  if (k === 'ArrowLeft') { e.preventDefault(); nudge(-st, 0); } if (k === 'ArrowRight') { e.preventDefault(); nudge(st, 0); }
  if (k === 'ArrowUp') { e.preventDefault(); nudge(0, -st); } if (k === 'ArrowDown') { e.preventDefault(); nudge(0, st); }
});
document.addEventListener('keyup', function (e) { if (e.key === ' ') spaceDown = false; });
})();
