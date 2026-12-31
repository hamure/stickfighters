// ---------------------------------------------------------------- input (본판 키 배치)
var BTN = ['up', 'down', 'left', 'right', 'l', 'h', 's', 'sp'];
var DEFAULT_BIND = [
  { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', l: 'KeyF', h: 'KeyG', s: 'KeyH', sp: 'KeyR' },
  { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', l: 'Numpad1', h: 'Numpad2', s: 'Numpad3', sp: 'Enter' }
];
var ALIAS = [{}, { Comma: 'l', Period: 'h', Slash: 's', ShiftRight: 'sp' }]; // 숫자패드 없는 노트북용
var BIND = DEFAULT_BIND, KEYMAP = {};
try { var saved = JSON.parse(localStorage.getItem('sfg_keys_v1') || 'null'); if (saved && saved.length === 2) BIND = saved; } catch (e) {}
(function () {
  for (var p = 0; p < 2; p++) {
    for (var a in BIND[p]) if (BTN.indexOf(a) >= 0) KEYMAP[BIND[p][a]] = [p, a];
    for (var c in ALIAS[p]) if (!KEYMAP[c]) KEYMAP[c] = [p, ALIAS[p][c]];
  }
})();
function keyLabel(c) {
  if (!c) return '-';
  var m = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Enter: 'Enter', ShiftLeft: 'L.Shift', ShiftRight: 'R.Shift', Comma: ',', Period: '.', Slash: '/' };
  if (m[c]) return m[c];
  if (c.indexOf('Key') === 0) return c.substr(3);
  if (c.indexOf('Digit') === 0) return c.substr(5);
  if (c.indexOf('Numpad') === 0) return '패드' + c.substr(6);
  return c;
}
var keys = {}, latch = [{}, {}], sys = {};
function mkInput() { var o = {}; BTN.forEach(function (b) { o[b] = false; o['p' + b] = false; }); return o; }
var INP = [mkInput(), mkInput()], PREV = [mkInput(), mkInput()], EMPTY = mkInput();
window.addEventListener('keydown', function (e) {
  if (window.__SF_UI_OPEN) return;
  var tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA') return;
  initAudio();
  var m = KEYMAP[e.code];
  if (m || e.code === 'Space' || e.code === 'Escape' || e.code === 'Tab') e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  if (m) latch[m[0]][m[1]] = true;
  sys[e.code] = true;
});
window.addEventListener('keyup', function (e) { keys[e.code] = false; });
window.addEventListener('blur', function () { keys = {}; });
window.addEventListener('pointerdown', function () { initAudio(); });
var padPrevStart = [false, false];
function pollHuman() {
  for (var p = 0; p < 2; p++) { var o = INP[p]; BTN.forEach(function (b) { PREV[p][b] = o[b]; o[b] = false; }); }
  for (var k in keys) if (keys[k] && KEYMAP[k]) INP[KEYMAP[k][0]][KEYMAP[k][1]] = true;
  var pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (var i = 0; i < 2; i++) {
    var gp = pads && pads[i]; if (!gp) continue;
    var o2 = INP[i], b = gp.buttons, ax = gp.axes;
    var pr = function (n) { return b[n] && b[n].pressed; };
    if (ax[0] < -0.5 || pr(14)) o2.left = true; if (ax[0] > 0.5 || pr(15)) o2.right = true;
    if (ax[1] < -0.5 || pr(12)) o2.up = true; if (ax[1] > 0.5 || pr(13)) o2.down = true;
    if (pr(0)) o2.l = true; if (pr(1)) o2.h = true; if (pr(2)) o2.s = true; if (pr(3)) o2.sp = true;
    var st = pr(9); if (st && !padPrevStart[i]) sys.PadStart = true; padPrevStart[i] = st;
  }
  for (var q = 0; q < 2; q++) {
    var oo = INP[q];
    BTN.forEach(function (b) { oo['p' + b] = (oo[b] && !PREV[q][b]) || !!latch[q][b]; if (latch[q][b]) oo[b] = true; });
    latch[q] = {};
  }
  netApplyRemote();
}
function sysPressed(c) { return !!sys[c]; }
function sysClear() { sys = {}; }

