// ---------------------------------------------------------------- materials & castle
var MAT = {
  wood: { density: 0.0012, hp: 34, fill: '#d9a066', stroke: '#4a2a0a', thr: 2.5, sfx: 'wood' },
  stone: { density: 0.0026, hp: 105, fill: '#cfccc2', stroke: '#1a1a1a', thr: 3.2, sfx: 'stone' },
  iron: { density: 0.0055, hp: 230, fill: '#7d8794', stroke: '#111111', thr: 4.5, sfx: 'iron' },
  crystal: { density: 0.004, hp: 160, fill: '#ffffff', stroke: '#111111', thr: 3, sfx: 'clang' }
};
// [칸 x, 줄 y, 너비, 높이, 재질] — 왼쪽 성 기준, 오른쪽은 좌우 반전. (Fabric 건설 화면이 내보낼 형식과 같은 꼴)
var CASTLE = (function () {
  var L = [];
  for (var r = 0; r < 6; r++) {
    if (r % 2 === 0) { L.push([0, r, 1.5, 1, 'stone'], [1.5, r, 1.5, 1, 'stone']); }
    else { L.push([0, r, 1, 1, 'stone'], [1, r, 2, 1, 'stone']); }
  }
  L.push([0, 6, 3, 0.5, 'wood'], [0, 6.5, 0.75, 0.75, 'wood'], [2.25, 6.5, 0.75, 0.75, 'wood']);
  for (var p = 0; p < 5; p++) L.push([3, p, 1, 1, p % 2 ? 'wood' : 'stone']);
  for (var f = 0; f < 5; f++) L.push([8, f, 1, 1, 'stone']);
  L.push([3, 5, 6, 0.5, 'wood'], [4, 5.5, 1, 1, 'wood'], [6.5, 5.5, 1, 1, 'wood']);
  L.push([9, 0, 2, 1, 'stone'], [11, 0, 2, 1, 'stone'], [9, 1, 2, 1, 'stone'], [11, 1, 2, 1, 'stone'], [9, 2, 4, 0.5, 'iron']);
  L.push([13, 0, 1, 1, 'wood']);
  return L;
})();
var CX0 = 70;
var KING_COL = 6, CANNON_COL = 11, CANNON_ROW = 2.5, SPAWN_COL = 15.2;
function colX(team, col) { var x = CX0 + col * U; return team === 0 ? x : W - x; }

