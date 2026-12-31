// ---------------------------------------------------------------- input
var ACTIONS = [['up', '위 (점프)'], ['down', '아래 (앉기)'], ['left', '왼쪽'], ['right', '오른쪽'], ['l', '약공격'], ['h', '강공격'], ['s', '특수'], ['sp', '필살기'], ['rv', '부활']];
var DEFAULT_BIND = [
  { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', l: 'KeyF', h: 'KeyG', s: 'KeyH', sp: 'KeyR', rv: 'ShiftLeft' },
  { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', l: 'Numpad1', h: 'Numpad2', s: 'Numpad3', sp: 'Enter', rv: 'ShiftRight' }
];
var DEFAULT_ALT = [
  { up: null, down: null, left: null, right: null, l: null, h: null, s: null, sp: null, rv: null },
  { up: null, down: null, left: null, right: null, l: 'Comma', h: 'Period', s: 'Slash', sp: 'NumpadEnter', rv: null }
];
var BIND = clone(DEFAULT_BIND), ALT = clone(DEFAULT_ALT), KEYMAP = {};
try {
  var saved2 = JSON.parse(localStorage.getItem('sfg_keys_v2') || 'null');
  if (saved2 && saved2.b && saved2.a) { BIND = saved2.b; ALT = saved2.a; }
  else { var saved = JSON.parse(localStorage.getItem('sfg_keys_v1') || 'null'); if (saved && saved.length === 2) BIND = saved; }
} catch (e) {}
var SLOT = [[0, 'b'], [0, 'a'], [1, 'b'], [1, 'a']];
function slotObj(col) { return (SLOT[col][1] === 'b' ? BIND : ALT)[SLOT[col][0]]; }
function rvPressed(p) { var c1 = BIND[p].rv, c2 = ALT[p].rv; return (c1 && (sysPressed(c1) || keys[c1])) || (c2 && (sysPressed(c2) || keys[c2])); }
function rebuildKeymap() {
  KEYMAP = {};
  for (var p = 0; p < 2; p++) for (var a in BIND[p]) if (a !== 'rv') { if (ALT[p][a]) KEYMAP[ALT[p][a]] = [p, a]; if (BIND[p][a]) KEYMAP[BIND[p][a]] = [p, a]; }
}
rebuildKeymap();
function saveBind() { try { localStorage.setItem('sfg_keys_v2', JSON.stringify({ b: BIND, a: ALT })); } catch (e) {} }
function keyLabel(c, short) {
  if (!c) return '-';
  var m = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Enter: 'Enter', NumpadEnter: '패드Enter',
    ShiftLeft: short ? 'L.Shift' : '왼쪽 Shift', ShiftRight: short ? 'R.Shift' : '오른쪽 Shift', ControlLeft: short ? 'L.Ctrl' : '왼쪽 Ctrl', ControlRight: short ? 'R.Ctrl' : '오른쪽 Ctrl',
    AltLeft: short ? 'L.Alt' : '왼쪽 Alt', AltRight: short ? 'R.Alt' : '오른쪽 Alt', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'",
    BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`', Tab: 'Tab', CapsLock: 'CapsLock', Backspace: 'Backspace' };
  if (m[c]) return m[c];
  if (c.indexOf('Key') === 0) return c.substr(3);
  if (c.indexOf('Digit') === 0) return c.substr(5);
  if (c.indexOf('Numpad') === 0) return (short ? '패드' : '숫자패드 ') + c.substr(6);
  return c;
}
var BTN = ['up', 'down', 'left', 'right', 'l', 'h', 's', 'sp'];
var keys = {}, latch = [{}, {}], sysLatch = {};
function mkInput() { var o = {}; BTN.forEach(function (b) { o[b] = false; o['p' + b] = false; }); return o; }
var INP = [mkInput(), mkInput()], PREV = [mkInput(), mkInput()], EMPTY = mkInput();
window.addEventListener('keydown', function (e) {
  initAudio();
  if (game.mode === 'keys' && game.kb && game.kb.binding) {
    e.preventDefault();
    if (e.code === 'Delete') assignKey(game.kb.row, game.kb.col, null);
    else if (e.code !== 'Escape') assignKey(game.kb.row, game.kb.col, e.code);
    game.kb.binding = false; sysLatch = {}; return;
  }
  if (game.mode === 'keys' || e.code === 'Tab') e.preventDefault();
  var m = KEYMAP[e.code];
  if (m || e.code === 'Space' || e.code === 'Escape' || e.code === 'Backspace' || e.code === BIND[0].rv || e.code === BIND[1].rv || e.code === ALT[0].rv || e.code === ALT[1].rv) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  if (m) latch[m[0]][m[1]] = true;
  sysLatch[e.code] = true;
});
window.addEventListener('keyup', function (e) { keys[e.code] = false; });
window.addEventListener('blur', function () { keys = {}; });
cv.addEventListener('pointerdown', function (e) {
  initAudio(); cv.focus();
  var r = cv.getBoundingClientRect(); game.click = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  if (game.mode !== 'menu' && game.mode !== 'select') sysLatch.Click = true;
});
var padPrevStart = [false, false];
function pollInput() {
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
    var st = pr(9); if (st && !padPrevStart[i]) sysLatch.PadStart = true; padPrevStart[i] = st;
  }
  for (var q = 0; q < 2; q++) {
    var oo = INP[q];
    BTN.forEach(function (b) { oo['p' + b] = (oo[b] && !PREV[q][b]) || !!latch[q][b]; if (latch[q][b]) oo[b] = true; });
    latch[q] = {};
  }
}
function sysPressed(c) { return !!sysLatch[c]; }
function startPressed() {
  return sysPressed('Enter') || sysPressed('NumpadEnter') || sysPressed('Click') || sysPressed('PadStart') || INP[0].pl || INP[1].pl;
}

