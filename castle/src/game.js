(function () {
'use strict';
// =====================================================================
//  스틱파이터즈 : 캐슬 브레이크 — 물리 프로토타입
//  Phaser 3 (화면·입력·카메라) + Matter.js (블록·포탄·래그돌)
//  캐릭터 그림·포즈·무기·효과음·음성은 '스틱파이터즈' 본판에서 가져옴
// =====================================================================
var W = 1920, H = 1080, G = 1010, U = 36;          // 화면, 땅 높이, 블록 한 칸
var K = 0.42, KK = 0.3;                             // 전사 크기, 왕 크기
var GY = 1.7, GF = 0.001 * GY * (1000 / 60) * (1000 / 60); // 프레임당 중력 가속(px/frame²)
var STEP = 1000 / 60, DEG = Math.PI / 180;
var M = Phaser.Physics.Matter.Matter, Body = M.Body, Query = M.Query, Composite = M.Composite;
var FONT = "'Black Han Sans','Malgun Gothic','맑은 고딕','Apple SD Gothic Neo','Noto Sans KR','Noto Sans CJK KR',sans-serif";
var CAT = { GROUND: 1, BLOCK: 2, FIGHTER: 4, RAG: 8, BALL: 16, DEBRIS: 32, PROJ: 64, CANNON: 128, KING: 256, WALL: 512 };
var TEAMGROUP = [-1001, -1002];

// ---------------------------------------------------------------- utils
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function ease(t) { return t * t * (3 - 2 * t); }
function rnd(a, b) { return a + Math.random() * (b - a); }
function sgn(v) { return v < 0 ? -1 : 1; }
function seeded(s) { return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }
var CC = {};
function C(hex) { if (typeof hex === 'number') return hex; var c = CC[hex]; if (c === undefined) { c = parseInt(hex.slice(1), 16); CC[hex] = c; } return c; }
function getV(b) { return Body.getVelocity(b); }
function wake(b) { if (b.isSleeping) M.Sleeping.set(b, false); }
function wakeAround(x, y, r) { if (!S) return; var bb = { min: { x: x - r, y: y - r }, max: { x: x + r, y: y + r } }; allBodies().forEach(function (b) { if (b.isSleeping && M.Bounds.overlaps(b.bounds, bb)) M.Sleeping.set(b, false); }); }
function partAngle(b) { var v = b.vertices; return Math.atan2(v[1].y - v[0].y, v[1].x - v[0].x); }
var NOSLEEP = Infinity;
function spd(v) { return Math.sqrt(v.x * v.x + v.y * v.y); }

// ---------------------------------------------------------------- audio (본판 그대로)
var AC = null, OUT = null, NB = null, muted = false, VO = {}, lastSfx = {};
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  var Ctor = window.AudioContext || window.webkitAudioContext; if (!Ctor) return;
  try { AC = new Ctor(); } catch (e) { AC = null; return; }
  var comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(AC.destination);
  OUT = AC.createGain(); OUT.gain.value = 0.7; OUT.connect(comp);
  NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  var d = NB.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  var VD = window.VOICE_DATA || {};
  Object.keys(VD).forEach(function (k) {
    try {
      var bin = atob(VD[k]), buf = new Uint8Array(bin.length);
      for (var j = 0; j < bin.length; j++) buf[j] = bin.charCodeAt(j);
      AC.decodeAudioData(buf.buffer, function (b) { VO[k] = b; }, function () {});
    } catch (e) {}
  });
}
function voice(k) {
  if (!AC || muted || !VO[k]) return;
  var s = AC.createBufferSource(), g = AC.createGain(); s.buffer = VO[k]; g.gain.value = 1.4;
  s.connect(g); g.connect(OUT); s.start();
}
function tone(type, f0, f1, dur, vol, delay) {
  if (!AC || muted) return;
  var t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(OUT); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, ft, f0, f1, q, delay, att) {
  if (!AC || muted) return;
  var t = AC.currentTime + (delay || 0), s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = NB; f.type = ft; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  f.Q.value = q || 1; att = att || 0.004;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(OUT); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.05);
}
var SFX = {
  punch: function () { tone('sine', 170, 45, 0.16, 0.9); noise(0.06, 0.7, 'lowpass', 3000, 600, 1); },
  clang: function () {
    [[1180, 0.4], [1830, 0.3], [2650, 0.22], [3720, 0.15]].forEach(function (p) { tone('sine', p[0], p[0] * 0.995, p[1], 0.2); });
    noise(0.03, 0.5, 'highpass', 3000, 3000, 1); tone('sine', 150, 50, 0.12, 0.5);
  },
  whoosh: function () { noise(0.3, 0.6, 'bandpass', 400, 2600, 1.4, 0, 0.12); },
  crunch: function () { for (var i = 0; i < 5; i++) noise(0.05, 0.5, 'highpass', 1800, 1100, 1, i * 0.025); tone('sine', 130, 50, 0.13, 0.6); },
  boom: function () { tone('sine', 95, 30, 0.7, 1); noise(0.5, 0.8, 'lowpass', 1200, 150, 1); noise(0.04, 0.5, 'highpass', 2000, 2000, 1); },
  boom_s: function () { tone('sine', 120, 40, 0.35, 0.8); noise(0.3, 0.6, 'lowpass', 2000, 300, 1); },
  block: function () { tone('triangle', 300, 160, 0.09, 0.5); noise(0.05, 0.35, 'bandpass', 1500, 900, 3); },
  fire: function () { noise(0.4, 0.5, 'bandpass', 300, 1400, 1, 0, 0.05); tone('sawtooth', 140, 70, 0.3, 0.12); },
  shard: function () { tone('square', 1500, 900, 0.05, 0.12); },
  shield: function () { tone('sine', 520, 520, 0.7, 0.25); tone('sine', 784, 784, 0.7, 0.18); noise(0.15, 0.3, 'highpass', 4000, 4000, 1); },
  jump: function () { tone('sine', 260, 520, 0.08, 0.12); },
  land: function () { tone('sine', 120, 60, 0.08, 0.3); },
  thud: function () { tone('sine', 90, 40, 0.22, 0.7); noise(0.14, 0.45, 'lowpass', 800, 200, 1); },
  select: function () { tone('triangle', 880, 880, 0.12, 0.3); tone('triangle', 1320, 1320, 0.22, 0.3, 0.1); },
  reload: function () { tone('square', 900, 900, 0.03, 0.15); tone('square', 600, 600, 0.04, 0.15, 0.08); },
  tick: function () { tone('square', 2200, 1600, 0.03, 0.05); },
  // 캐슬 브레이크 추가음
  cannon: function () { tone('sine', 80, 28, 0.7, 1); noise(0.55, 0.9, 'lowpass', 2200, 120, 1); noise(0.05, 0.6, 'highpass', 2500, 2500, 1); },
  wood: function () { tone('triangle', 420, 180, 0.08, 0.35); noise(0.06, 0.4, 'bandpass', 1400, 700, 2); },
  stone: function () { tone('sine', 160, 60, 0.12, 0.5); noise(0.08, 0.45, 'lowpass', 1600, 400, 1); },
  iron: function () { tone('sine', 900, 880, 0.25, 0.15); tone('sine', 1350, 1340, 0.2, 0.1); noise(0.03, 0.4, 'highpass', 3000, 3000, 1); },
  crumble: function () { for (var i = 0; i < 4; i++) noise(0.14, 0.4, 'lowpass', 900, 200, 1, i * 0.05); tone('sine', 70, 35, 0.3, 0.5); },
  freeze: function () { tone('sine', 1800, 600, 0.3, 0.2); noise(0.25, 0.35, 'highpass', 5000, 3000, 1); },
  zap: function () { tone('sawtooth', 1800, 300, 0.12, 0.12); noise(0.1, 0.3, 'highpass', 2000, 4000, 1); },
  dash: function () { noise(0.18, 0.35, 'bandpass', 800, 2400, 1); tone('sine', 300, 900, 0.1, 0.1); },
  gun: function () { noise(0.12, 0.8, 'lowpass', 3000, 600, 1); tone('square', 220, 60, 0.08, 0.25); },
  bhit: function () { tone('square', 600, 200, 0.04, 0.12); },
  coin: function () { tone('square', 1320, 1320, 0.06, 0.12); tone('square', 1760, 1760, 0.12, 0.1, 0.06); },
  boing: function () { tone('sine', 220, 660, 0.18, 0.25); },
  spike: function () { noise(0.14, 0.4, 'bandpass', 600, 1800, 1); tone('triangle', 300, 120, 0.1, 0.25); }
};
function sfx(n, gap) {
  if (!AC || muted || !SFX[n]) return;
  var now = AC.currentTime; gap = gap === undefined ? 0.035 : gap;
  if (lastSfx[n] && now - lastSfx[n] < gap) return;
  lastSfx[n] = now; SFX[n]();
}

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

// ---------------------------------------------------------------- poses (본판 포즈 표)
// 엉덩이 기준 좌표(오른쪽을 봄, y 아래로): 목, 머리, 팔꿈치1, 손1, 팔꿈치2, 손2, 무릎1, 발1, 무릎2, 발2
function P(hy, a) { return { hy: hy, p: a }; }
var PO = {
  IDLE: P(150, [6, -112, 10, -146, 34, -78, 58, -104, -6, -72, 22, -96, 30, 72, 44, 150, -22, 74, -40, 150]),
  IDLE2: P(146, [5, -110, 9, -144, 33, -75, 57, -100, -7, -70, 21, -93, 32, 70, 44, 146, -20, 72, -40, 146]),
  WALK1: P(148, [10, -112, 15, -146, 30, -76, 54, -100, -4, -70, 22, -94, 40, 64, 62, 148, -12, 74, -34, 148]),
  WALK2: P(152, [10, -114, 15, -148, 32, -78, 56, -102, -2, -72, 24, -96, 26, 68, 10, 140, 0, 78, -2, 152]),
  WALK3: P(148, [10, -112, 15, -146, 30, -76, 54, -100, -4, -70, 22, -94, -12, 74, -34, 148, 40, 64, 62, 148]),
  WALK4: P(152, [10, -114, 15, -148, 32, -78, 56, -102, -2, -72, 24, -96, 0, 78, -2, 152, 26, 68, 10, 140]),
  CROUCH: P(92, [22, -98, 30, -130, 50, -62, 72, -88, 16, -56, 44, -80, 60, 26, 48, 92, 16, 44, -38, 92]),
  JUMP: P(150, [4, -112, 8, -146, 30, -130, 50, -160, -20, -128, -30, -158, 36, 40, 14, 96, -6, 48, -34, 100]),
  HIT: P(150, [-20, -108, -34, -138, 10, -60, 30, -30, -48, -86, -80, -70, 20, 74, 34, 150, -26, 74, -48, 150]),
  BLOCK: P(146, [-2, -110, 0, -144, 30, -100, 38, -138, 24, -90, 30, -128, 24, 72, 36, 146, -26, 72, -46, 146]),
  DOWN: P(20, [-110, -6, -146, -10, -70, -30, -40, -20, -80, 8, -50, 16, 60, -14, 130, 4, 64, 6, 140, 16]),
  PUNCH_W: P(148, [0, -112, 2, -146, 10, -80, 30, -96, -8, -74, 18, -98, 30, 72, 44, 148, -22, 74, -40, 148]),
  PUNCH_H: P(146, [22, -108, 30, -142, 78, -102, 136, -104, -14, -78, 10, -96, 40, 70, 60, 146, -26, 72, -50, 146]),
  PUNCH_H2: P(146, [20, -108, 28, -142, 20, -72, 42, -96, 70, -100, 130, -102, 40, 70, 60, 146, -26, 72, -50, 146]),
  KICK_W: P(150, [-6, -112, -10, -146, 20, -84, 40, -106, -24, -80, -4, -102, 40, 10, 30, 70, -18, 74, -32, 150]),
  KICK_H: P(150, [-30, -104, -46, -136, 0, -80, 24, -104, -60, -80, -70, -50, 70, -20, 150, -50, -16, 74, -30, 150]),
  SLASH_W: P(150, [-8, -112, -12, -146, -20, -150, -50, -182, -30, -80, -10, -110, 36, 70, 60, 150, -30, 72, -56, 150]),
  SLASH_M: P(146, [14, -112, 20, -146, 10, -160, 50, -190, -10, -90, 20, -120, 44, 70, 68, 146, -28, 72, -54, 146]),
  SLASH_H: P(138, [36, -104, 48, -136, 86, -74, 122, -40, 10, -60, 50, -46, 56, 64, 86, 138, -30, 68, -64, 138]),
  THROW_W: P(148, [-6, -112, -10, -146, -20, -90, -54, -104, 10, -80, 34, -96, 34, 72, 50, 148, -24, 74, -44, 148]),
  THROW_H: P(146, [24, -108, 34, -142, 70, -112, 126, -120, -10, -80, -24, -50, 40, 70, 64, 146, -28, 72, -54, 146]),
  RING: P(150, [0, -114, 0, -148, 50, -124, 92, -152, -50, -124, -92, -152, 40, 72, 60, 150, -40, 72, -60, 150]),
  PUSH: P(148, [10, -112, 14, -146, 60, -92, 112, -98, 50, -80, 106, -80, 36, 72, 54, 148, -26, 74, -46, 148]),
  CAST: P(148, [0, -112, -4, -146, 60, -120, 112, -134, -40, -70, -20, -40, 36, 72, 56, 148, -30, 74, -54, 148]),
  AIRK: P(150, [-14, -110, -24, -144, 10, -130, 20, -160, -40, -110, -60, -130, 60, 30, 130, 70, -6, 40, -30, 90]),
  WIN_O: P(150, [0, -114, 2, -148, 20, -150, 30, -198, -30, -80, -50, -50, 36, 72, 60, 150, -36, 72, -60, 150]),
  WIN_G: P(150, [0, -114, 0, -148, 34, -80, -14, -84, -26, -72, 26, -90, 30, 72, 46, 150, -30, 72, -48, 150])
};
function lerpPose(a, b, t) {
  var p = new Array(20); for (var i = 0; i < 20; i++) p[i] = lerp(a.p[i], b.p[i], t);
  return { hy: lerp(a.hy, b.hy, t), p: p };
}
function poseAt(anim, f) {
  if (f <= anim[0][0]) return PO[anim[0][1]];
  for (var i = 0; i < anim.length - 1; i++) {
    var a = anim[i], b = anim[i + 1];
    if (f < b[0]) return lerpPose(PO[a[1]], PO[b[1]], ease((f - a[0]) / (b[0] - a[0])));
  }
  return PO[anim[anim.length - 1][1]];
}

// ---------------------------------------------------------------- characters
var WSTYLE = {
  '퍽': ['#ffd600', '#962800'], '챙': ['#aae6ff', '#0a286e'], '콰직': ['#d78cff', '#3c005a'], '쾅': ['#ff5a1e', '#ffe63c'],
  '화르륵!': ['#ffa028', '#961400'], '막기!': ['#e6e6e6', '#3c3c3c'], '날아간다!': ['#ffffff', '#1e50c8'], '콰광!': ['#ff5a1e', '#ffe63c'],
  '펑!': ['#ffffff', '#333333'], '와르르!': ['#ffe23c', '#5a2a00'], '빙결!': ['#e8f8ff', '#0a4a9a'], '쿵!': ['#ffd27a', '#5a2a00'],
  '받아치기!': ['#9af0ff', '#0050c8'], '인간 포탄!': ['#ffffff', '#c01e00'], '휘익!': ['#e8e0c8', '#4a3a1a'], '들이받기!': ['#ffd27a', '#7a2a00'], '덜컹!': ['#e6e6e6', '#3c3c3c'], '왕 위험!': ['#ffffff', '#c01e00'], '부활!': ['#ffe23c', '#c01e00'], '결정 방패!': ['#ffffff', '#3c3c3c']
};
var LIGHT_AN = [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [15, 'IDLE']], LIGHT_AN2 = [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [15, 'IDLE']];
var SLASH_AN = [[0, 'SLASH_W'], [8, 'SLASH_M'], [11, 'SLASH_H'], [18, 'SLASH_H'], [30, 'IDLE']];
var JL = { air: true, total: 22, hit: [4, 16], box: [20, -150, 130, 100], dmg: 6, kb: 3, hs: 14, stop: 4, word: '퍽', sfx: 'punch', blockDmg: 6, push: 2, anim: [[0, 'JUMP'], [3, 'AIRK'], [22, 'AIRK']] };
var CH = {
  pyro: {
    key: 'pyro', name: '파이로', color: '#ef7a1a', hud: '#ff9a3a', bg: '#e15f14', dark: '#782000', wpn: 'sword', walk: 4.4, jump: -12.8,
    win: 'WIN_O', winVoice: 'wo', wName: '붉은 대검', spName: '화염 고리',
    l: { total: 15, hit: [4, 7], box: [35, -295, 120, 75], dmg: 5, kb: 3, hs: 14, stop: 4, word: '퍽', sfx: 'punch', blockDmg: 6, push: 2, anim: LIGHT_AN, anim2: LIGHT_AN2, cancel: 5, chain: ['l', 'h', 'sp'] },
    h: { total: 30, hit: [10, 15], box: [10, -370, 240, 350], dmg: 12, kb: 6, hs: 20, stop: 7, word: '챙', sfx: 'clang', big: true, wpn: true, trail: true, finisher: true, blockDmg: 24, push: 5, rag: [9, -9], anim: SLASH_AN, vx: [[8, 12, 3]], cancel: 14, chain: ['sp'], startSfx: 'whoosh' },
    jl: JL,
    jh: { air: true, total: 26, hit: [6, 14], box: [0, -210, 220, 210], dmg: 10, kb: 5, hs: 16, stop: 6, word: '챙', sfx: 'clang', wpn: true, trail: true, finisher: true, blockDmg: 18, push: 4, rag: [7, -6], anim: [[0, 'SLASH_W'], [5, 'SLASH_M'], [8, 'SLASH_H'], [26, 'SLASH_H']] },
    sp: { total: 40, spawn: { f: 5, fn: 'flameRing' }, cd: 420, invul: [0, 20], aura: [3, 22], startSfx: 'fire', anim: [[0, 'CROUCH'], [3, 'RING'], [22, 'RING'], [40, 'IDLE']] }
  },
  stoner: {
    key: 'stoner', name: '스토너', color: '#5a5a5a', hud: '#d0d0d8', bg: '#26283a', dark: '#000000', wpn: 'crystal', walk: 4.0, jump: -12.4,
    win: 'WIN_G', winVoice: 'wg', wName: '수정 칼날', spName: '결정 방패',
    l: { total: 17, hit: [5, 8], box: [45, -250, 125, 80], dmg: 6, kb: 3.5, hs: 15, stop: 4, word: '퍽', sfx: 'punch', blockDmg: 7, push: 2.5, anim: [[0, 'KICK_W'], [4, 'KICK_H'], [9, 'KICK_H'], [17, 'IDLE']], cancel: 6, chain: ['l', 'h', 'sp'] },
    h: { total: 32, hit: [11, 16], box: [10, -350, 250, 320], dmg: 13, kb: 6, hs: 20, stop: 8, word: '챙', sfx: 'clang', big: true, wpn: true, trail: true, finisher: true, blockDmg: 30, push: 6, rag: [10, -8], anim: [[0, 'SLASH_W'], [9, 'SLASH_M'], [12, 'SLASH_H'], [19, 'SLASH_H'], [32, 'IDLE']], vx: [[9, 13, 2.5]], cancel: 15, chain: ['sp'], startSfx: 'whoosh' },
    jl: JL,
    jh: { air: true, total: 26, hit: [6, 14], box: [0, -210, 220, 210], dmg: 10, kb: 5, hs: 16, stop: 6, word: '챙', sfx: 'clang', wpn: true, trail: true, finisher: true, blockDmg: 22, push: 5, rag: [7, -6], anim: [[0, 'SLASH_W'], [5, 'SLASH_M'], [8, 'SLASH_H'], [26, 'SLASH_H']] },
    sp: { total: 30, spawn: { f: 8, fn: 'crystalWall' }, cd: 480, anim: [[0, 'IDLE'], [7, 'PUSH'], [22, 'PUSH'], [30, 'IDLE']] }
  },
  ice: {
    key: 'ice', name: '아이스', color: '#2f8fe0', hud: '#8fd0ff', bg: '#1f5fa8', dark: '#0a2a6e', wpn: 'spear', walk: 4.7, jump: -13.2,
    win: 'WIN_O', winVoice: null, wName: '얼음 창', spName: '빙결 폭풍',
    l: { total: 15, hit: [4, 7], box: [35, -295, 120, 75], dmg: 5, kb: 3, hs: 14, stop: 4, word: '퍽', sfx: 'punch', blockDmg: 6, push: 2, anim: LIGHT_AN, anim2: LIGHT_AN2, cancel: 5, chain: ['l', 'h', 'sp'] },
    h: { total: 28, hit: [9, 14], box: [30, -300, 300, 110], dmg: 11, kb: 6, hs: 18, stop: 7, word: '챙', sfx: 'clang', big: true, wpn: true, trail: true, finisher: true, blockDmg: 22, push: 5, rag: [10, -7], anim: [[0, 'THROW_W'], [8, 'PUNCH_H'], [14, 'PUNCH_H'], [28, 'IDLE']], vx: [[8, 11, 4]], cancel: 13, chain: ['sp'], startSfx: 'whoosh' },
    jl: JL,
    jh: { air: true, total: 24, hit: [6, 13], box: [20, -230, 260, 120], dmg: 10, kb: 5, hs: 16, stop: 6, word: '챙', sfx: 'clang', wpn: true, trail: true, finisher: true, blockDmg: 18, push: 4, rag: [7, -6], anim: [[0, 'THROW_W'], [5, 'PUNCH_H'], [24, 'PUNCH_H']] },
    sp: { total: 40, spawn: { f: 10, fn: 'frostNova' }, cd: 450, invul: [0, 14], anim: [[0, 'CROUCH'], [8, 'CAST'], [30, 'CAST'], [40, 'IDLE']] }
  }
};
var CH_KEYS = ['pyro', 'stoner', 'ice'];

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

// ---------------------------------------------------------------- 배경(성 배치) 저장소
// 형식: { id, name, mirror, blocks:[{x,y,w,h,mat,a}], kings:[{x,y}], cannons:[{x,y}], spawns:[{x,y}] }
//  x,y = 블록 중심 / 왕·부활 지점은 발 위치 / 대포는 바닥 가운데. mirror=true면 왼쪽만 저장하고 오른쪽은 좌우 반전.
var LAYOUT_KEY = 'sfcb_layouts_v1', LAYOUT_SEL_KEY = 'sfcb_layout_sel', layoutMem = null, selMem = 'default';
function r1(v) { return Math.round(v * 10) / 10; }
var DEFAULT_KEY = 'sfcb_default_v1', defaultMem = null;
function defaultLayout() {
  var o = defaultMem;
  try { var t = JSON.parse(localStorage.getItem(DEFAULT_KEY) || 'null'); if (t) o = t; } catch (e) {}
  if (o && validLayout(o)) { var c = cleanLayout(o); c.id = 'default'; c.name = '기본'; c.builtIn = true; c.edited = true; return c; }
  return factoryLayout();
}
function factoryLayout() {
  return {
    id: 'default', name: '기본', builtIn: true, mirror: true,
    blocks: CASTLE.map(function (c) { return { x: r1(CX0 + (c[0] + c[2] / 2) * U), y: r1(G - (c[1] + c[3] / 2) * U), w: c[2] * U, h: c[3] * U, mat: c[4], a: 0 }; }),
    kings: [{ x: colX(0, KING_COL), y: G }], cannons: [{ x: colX(0, CANNON_COL), y: G - CANNON_ROW * U }], spawns: [{ x: r1(colX(0, SPAWN_COL)), y: G }],
    catapults: [{ x: 690, y: G }], rams: [{ x: 820, y: G }]
  };
}
function isPt(p) { return p && isFinite(p.x) && isFinite(p.y); }
function validLayout(L) {
  if (!L || typeof L !== 'object' || !Array.isArray(L.blocks)) return false;
  var need = L.mirror ? 1 : 2;
  if (!['kings', 'cannons', 'spawns'].every(function (k) { return Array.isArray(L[k]) && L[k].length >= need && L[k].slice(0, need).every(isPt); })) return false;
  if (!['catapults', 'rams'].every(function (k) { return L[k] === undefined || (Array.isArray(L[k]) && L[k].every(isPt)); })) return false;
  return L.blocks.every(function (b) { return b && isFinite(b.x) && isFinite(b.y) && b.w > 0 && b.h > 0 && (b.mat === 'wood' || b.mat === 'stone' || b.mat === 'iron'); });
}
function cleanLayout(L) {
  var need = L.mirror ? 1 : 2;
  function pt(p) { return { x: r1(p.x), y: r1(p.y) }; }
  return {
    id: String(L.id), name: String(L.name || '이름 없는 배경').slice(0, 30), mirror: !!L.mirror,
    blocks: L.blocks.map(function (b) { return { x: r1(b.x), y: r1(b.y), w: r1(b.w), h: r1(b.h), mat: b.mat, a: r1(b.a || 0) }; }),
    kings: L.kings.slice(0, need).map(pt), cannons: L.cannons.slice(0, need).map(pt), spawns: L.spawns.slice(0, need).map(pt),
    catapults: (L.catapults || []).map(function (q) { var o = pt(q); if (!L.mirror) o.team = q.team === undefined ? (q.x < W / 2 ? 0 : 1) : q.team; return o; }),
    rams: (L.rams || []).map(function (q) { var o = pt(q); if (!L.mirror) o.team = q.team === undefined ? (q.x < W / 2 ? 0 : 1) : q.team; return o; })
  };
}
function loadLayouts() {
  try { var a = JSON.parse(localStorage.getItem(LAYOUT_KEY) || 'null'); if (Array.isArray(a)) { layoutMem = a.filter(validLayout); return layoutMem.slice(); } } catch (e) {}
  return (layoutMem || []).slice();
}
function saveLayouts(arr) {
  layoutMem = arr.slice();
  try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(arr)); return true; } catch (e) { return false; }
}
function allLayouts() { return [defaultLayout()].concat(loadLayouts()); }
function getLayout(id) { var all = allLayouts(); for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i]; return all[0]; }
function getSel() { var v = selMem; try { v = localStorage.getItem(LAYOUT_SEL_KEY) || selMem; } catch (e) {} return getLayout(v).id; }
function setSel(id) { selMem = id; try { localStorage.setItem(LAYOUT_SEL_KEY, id); } catch (e) {} }
function expandLayout(L) {
  var o = { blocks: [], kings: [], cannons: [], spawns: [], catapults: [], rams: [] };
  L.blocks.forEach(function (b) {
    o.blocks.push(b);
    if (L.mirror) o.blocks.push({ x: W - b.x, y: b.y, w: b.w, h: b.h, mat: b.mat, a: -(b.a || 0), hp: b.hp });
  });
  ['catapults', 'rams'].forEach(function (k) {
    (L[k] || []).forEach(function (q) {
      if (L.mirror) { o[k].push({ x: q.x, y: q.y, team: 0 }); o[k].push({ x: W - q.x, y: q.y, team: 1 }); }
      else o[k].push({ x: q.x, y: q.y, team: q.team === undefined ? (q.x < W / 2 ? 0 : 1) : q.team });
    });
  });
  ['kings', 'cannons', 'spawns'].forEach(function (k) {
    var a = L[k];
    o[k] = L.mirror ? [a[0], { x: W - a[0].x, y: a[0].y }] : [a[0], a[1]];
  });
  return o;
}
function deepc(o) { return JSON.parse(JSON.stringify(o)); }
function toFull(L) {
  var E = expandLayout(L);
  return deepc({ id: L.id, name: L.name, mirror: false, blocks: E.blocks, kings: E.kings, cannons: E.cannons, spawns: E.spawns, catapults: E.catapults, rams: E.rams });
}
var MATCOST = { wood: 2, stone: 4, iron: 8 }, SIEGE_COST = { catapult: 30, ram: 30 };
function blockCost(w, h, mat) { return Math.max(1, Math.ceil((w * h) / (U * U) * MATCOST[mat])); }
function sideOf(x) { return x < W / 2 ? 0 : 1; }
function sideCost(L, team) {
  var E = expandLayout(L), s2 = 0;
  E.blocks.forEach(function (b) { if (sideOf(b.x) === team) s2 += blockCost(b.w, b.h, b.mat); });
  E.catapults.forEach(function (q) { if (q.team === team) s2 += SIEGE_COST.catapult; });
  E.rams.forEach(function (q) { if (q.team === team) s2 += SIEGE_COST.ram; });
  return s2;
}
var BASE_BUDGET = 0;
function baseBudget() { if (!BASE_BUDGET) BASE_BUDGET = Math.ceil(sideCost(factoryLayout(), 0) * 1.2 / 10) * 10; return BASE_BUDGET; }
function boxOf(b) { var r = Math.abs(((b.a || 0) % 180)) > 45 && Math.abs(((b.a || 0) % 180)) < 135; var w = r ? b.h : b.w, h = r ? b.w : b.h; return { x0: b.x - w / 2, x1: b.x + w / 2, y0: b.y - h / 2, y1: b.y + h / 2 }; }
function boxHit(a, b, tol) { return Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > tol && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > tol; }
// AI 보수: 처음 지은 성(ref)을 기준으로, 왕 가까운 블록부터 고치고 없어진 블록을 다시 놓음
function aiRepair(L, team, ref, budget) {
  var king = L.kings[team], spent = 0;
  var refB = ref.blocks.filter(function (b) { return sideOf(b.x) === team; }).sort(function (a, b) { return Math.hypot(a.x - king.x, a.y - king.y) - Math.hypot(b.x - king.x, b.y - king.y); });
  refB.forEach(function (rb) {
    var max = MAT[rb.mat].hp, cost = blockCost(rb.w, rb.h, rb.mat);
    var m = null;
    L.blocks.forEach(function (c) { if (!m && c.mat === rb.mat && Math.abs(c.x - rb.x) < 8 && Math.abs(c.y - rb.y) < 8) m = c; });
    if (m) {
      var hp = m.hp === undefined ? max : m.hp;
      if (hp < max) { var c2 = Math.ceil(cost * (max - hp) / max); if (spent + c2 <= budget) { m.hp = max; spent += c2; } }
    } else if (spent + cost <= budget) {
      var bx = boxOf(rb);
      if (!L.blocks.some(function (c) { return boxHit(boxOf(c), bx, 1.5); })) { L.blocks.push({ x: rb.x, y: rb.y, w: rb.w, h: rb.h, mat: rb.mat, a: rb.a || 0 }); spent += cost; }
    }
  });
  return L;
}
// 라운드 준비: 건설(build) 또는 폐허 보수(repair). 사람 쪽은 Fabric 편집기에서 60초, AI 쪽은 자동.
function prepareRound(kind, base, data, scene, startFn) {
  var humans = data.mode === '2p' ? [true, true] : data.mode === 'ai' ? [true, false] : [false, false];
  var B = Math.max(baseBudget(), sideCost(base, 0), sideCost(base, 1));
  var budget = kind === 'build' ? B : Math.round(baseBudget() * 0.35);
  var L = deepc(base);
  [0, 1].forEach(function (t) { if (!humans[t] && kind === 'repair' && data.builtRef) L = aiRepair(L, t, data.builtRef, budget); });
  var order = [0, 1].filter(function (t) { return humans[t]; });
  if (!order.length || !window.SFED) { startFn(L); return; }
  scene.scene.pause();
  function label(t) { return data.mode === 'ai' ? '1P' : (t + 1) + 'P'; }
  (function next(i) {
    if (i >= order.length) { window.__SF_UI_OPEN = false; keys = {}; startFn(L); return; }
    var t = order[i];
    window.SFED.openBuild({
      team: t, mode: kind, base: L, budget: budget, seconds: 60, round: data.round,
      title: label(t) + ' ' + (kind === 'build' ? '성 짓기' : '폐허 보수'),
      onDone: function (res) { L = res; next(i + 1); }
    });
  })(0);
}
window.SFCB = {
  W: W, H: H, G: G, U: U, FONT: FONT, MAT: MAT, MATCOST: MATCOST, SIEGE_COST: SIEGE_COST, blockCost: blockCost,
  defaultLayout: defaultLayout, allLayouts: allLayouts, getLayout: getLayout, validLayout: validLayout, expandLayout: expandLayout,
  getSel: getSel, setSel: setSel,
  newId: function () { return 'L' + Date.now().toString(36) + Math.floor(Math.random() * 1e5).toString(36); },
  saveUserLayout: function (L) {
    var c = cleanLayout(L), arr = loadLayouts(), i = -1;
    for (var j = 0; j < arr.length; j++) if (arr[j].id === c.id) i = j;
    if (i >= 0) arr[i] = c; else arr.push(c);
    return saveLayouts(arr);
  },
  factoryLayout: factoryLayout,
  saveDefaultLayout: function (L) { var c = cleanLayout(L); c.id = 'default'; c.name = '기본'; defaultMem = c; try { localStorage.setItem(DEFAULT_KEY, JSON.stringify(c)); return true; } catch (e) { return false; } },
  resetDefaultLayout: function () { defaultMem = null; try { localStorage.removeItem(DEFAULT_KEY); } catch (e) {} },
  deleteLayout: function (id) { saveLayouts(loadLayouts().filter(function (x) { return x.id !== id; })); if (getSel() === id) setSel('default'); },
  storageOK: function () { try { localStorage.setItem('sfcb_t', '1'); localStorage.removeItem('sfcb_t'); return true; } catch (e) { return false; } }
};

// =====================================================================
//  전투 상태
// =====================================================================
var S = null; // 현재 전투 씬

function allBodies() { return Composite.allBodies(S.matter.world.localWorld); }
function addBody(b, gd) { b.gd = gd; return b; }

function makeGround() {
  var g = S.matter.add.rectangle(W / 2, G + 60, 2300, 120, { isStatic: true, friction: 0.9, frictionStatic: 1, collisionFilter: { group: 0, category: CAT.GROUND, mask: 0xffff } });
  addBody(g, { kind: 'ground' });
  [-20, W + 20].forEach(function (x) {
    var w = S.matter.add.rectangle(x, H / 2, 40, H * 3, { isStatic: true, friction: 0, collisionFilter: { group: 0, category: CAT.WALL, mask: CAT.FIGHTER } });
    addBody(w, { kind: 'wall' });
  });
}
var BLOCK_MASK = CAT.GROUND | CAT.BLOCK | CAT.FIGHTER | CAT.RAG | CAT.BALL | CAT.DEBRIS | CAT.PROJ | CAT.CANNON | CAT.KING;
function makeBlock(x, y, w, h, mat, o) {
  o = o || {};
  var m = MAT[mat];
  var b = S.matter.add.rectangle(x, y, w, h, {
    density: m.density, friction: 0.75, frictionStatic: 1.1, restitution: 0.02, frictionAir: 0.004, slop: 0.02, isStatic: !!o.isStatic,
    collisionFilter: { group: 0, category: CAT.BLOCK, mask: BLOCK_MASK }
  });
  addBody(b, { kind: 'block', mat: mat, hp: m.hp, max: m.hp, w: w, h: h, frozen: 0, hitT: 0, seed: Math.floor(rnd(1, 99999)), life: o.life || 0, owner: o.owner === undefined ? -1 : o.owner, dead: false });
  S.blocks.push(b);
  return b;
}
// ---------------------------------------------------------------- 붙어 있는 벽돌 (맞닿은 블록끼리 하나의 단단한 덩어리)
var CLUSTER_OPTS = function () { return { friction: 0.75, frictionStatic: 1.1, restitution: 0.02, frictionAir: 0.004, slop: 0.02, collisionFilter: { group: 0, category: CAT.BLOCK, mask: BLOCK_MASK } }; };
function makePart(x, y, w, h, mat, ang, gd) {
  var m = MAT[mat], o = CLUSTER_OPTS();
  o.density = m.density; o.angle = ang || 0;
  var b = M.Bodies.rectangle(x, y, w, h, o);
  b.gd = gd || { kind: 'block', mat: mat, hp: m.hp, max: m.hp, w: w, h: h, frozen: 0, hitT: 0, seed: Math.floor(rnd(1, 99999)), life: 0, owner: -1, dead: false, bond: BOND[mat], loose: false };
  return b;
}
// 이음새: 블록마다 접착 내구도. 큰 충격을 받으면 블록이 안 깨져도 덩어리에서 떨어져 나감
var BOND = { wood: 26, stone: 45, iron: 70 };
function bondDamage(b, d) {
  var gd = b.gd;
  if (!gd || gd.dead || gd.loose || b.parent === b || !(d > 0)) return;
  gd.bond = (gd.bond === undefined ? BOND[gd.mat] : gd.bond) - d;
  if (gd.bond <= 0) {
    gd.loose = true; S.dirty.push(b.parent); S.stats.loose++;
    if (S.frame - (S.lastLoose || -99) > 30) { S.lastLoose = S.frame; mkWord('덜컹!', b.position.x, b.position.y - 50, false); }
    sfx('stone', 0.05);
  }
}
function touching(a, b) {
  var ex = { min: { x: a.bounds.min.x - 6, y: a.bounds.min.y - 6 }, max: { x: a.bounds.max.x + 6, y: a.bounds.max.y + 6 } };
  if (!M.Bounds.overlaps(ex, b.bounds)) return false;
  var ga = a.gd, gb = b.gd, aa = partAngle(a), ab = partAngle(b);
  var real = M.Bodies.rectangle(b.position.x, b.position.y, gb.w + 0.8, gb.h + 0.8, { angle: ab });
  var hx = M.Bodies.rectangle(a.position.x, a.position.y, ga.w + 5, Math.max(1, ga.h - 8), { angle: aa });
  var vy = M.Bodies.rectangle(a.position.x, a.position.y, Math.max(1, ga.w - 8), ga.h + 5, { angle: aa });
  return !!(M.Collision.collides(hx, real, null) || M.Collision.collides(vy, real, null));
}
function weld(parts, velAt) {
  var n = parts.length, par = [];
  for (var i = 0; i < n; i++) par.push(i);
  function f(i) { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; }
  for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) if (f(a) !== f(b) && !parts[a].gd.loose && !parts[b].gd.loose && touching(parts[a], parts[b])) par[f(a)] = f(b);
  var groups = {};
  for (var k = 0; k < n; k++) { var r = f(k); (groups[r] = groups[r] || []).push(parts[k]); }
  Object.keys(groups).forEach(function (key) {
    var g = groups[key], body;
    if (g.length === 1) body = g[0];
    else { var o = CLUSTER_OPTS(); o.parts = g; body = Body.create(o); body.gd = { kind: 'cluster' }; }
    if (g.some(function (q) { return q.gd.frozen > 0; })) { body.friction = 0.02; body.frictionStatic = 0.05; }
    // 땅에 닿아 있는 덩어리는 땅에 박힌 것으로 보고 고정 (떨어져 나간 조각만 움직임)
    // 단, 무게중심이 땅에 닿은 받침 범위를 벗어나면(기초가 부서지면) 고정을 풀어 쓰러지게 함
    var gx0 = 1e9, gx1 = -1e9;
    g.forEach(function (q) { if (q.bounds.max.y >= G - 3) { gx0 = Math.min(gx0, q.bounds.min.x); gx1 = Math.max(gx1, q.bounds.max.x); } });
    var grounded = gx1 > gx0 && !(g.length === 1 && g[0].gd.loose) && body.position.x >= gx0 - 4 && body.position.x <= gx1 + 4;
    if (grounded) Body.setStatic(body, true);
    S.matter.world.add(body);
    if (velAt && !body.isStatic) { var vv = velAt(body.position); Body.setVelocity(body, vv.v); Body.setAngularVelocity(body, vv.w); }
  });
}
function rebuildClusters() {
  if (!S.dirty.length) return;
  var list = S.dirty; S.dirty = [];
  var done = [];
  list.forEach(function (P) {
    if (done.indexOf(P) >= 0 || P.parts.length <= 1) return; done.push(P);
    var v = getV(P), w = Body.getAngularVelocity(P), c = { x: P.position.x, y: P.position.y };
    var alive = P.parts.slice(1).filter(function (q) { return !q.gd.dead; });
    S.matter.world.remove(P);
    var fresh = alive.map(function (q) { return makePart(q.position.x, q.position.y, q.gd.w, q.gd.h, q.gd.mat, partAngle(q), q.gd); });
    S.blocks = S.blocks.map(function (b) { var i = alive.indexOf(b); return i >= 0 ? fresh[i] : b; });
    weld(fresh, function (pos) { return { v: { x: v.x - w * (pos.y - c.y), y: v.y + w * (pos.x - c.x) }, w: w }; });
  });
}
function buildCastle_unused(team) {
  CASTLE.forEach(function (c) {
    var w = c[2] * U, h = c[3] * U;
    var cx = CX0 + (c[0] + c[2] / 2) * U, cy = G - (c[1] + c[3] / 2) * U;
    if (team === 1) cx = W - cx;
    makeBlock(cx, cy, w - 0.5, h - 0.3, c[4]);
  });
}

// ---------------------------------------------------------------- actors (전사·왕)
var actorSeq = 1;
function newActor(team, isKing, ch) {
  var k = isKing ? KK : K;
  return {
    id: actorSeq++, team: team, isKing: isKing, ch: ch, def: CH[ch], k: k, bw: isKing ? 28 : 36, bh: Math.round(318 * k),
    body: null, x: 0, y: G, facing: team === 0 ? 1 : -1, hp: 100, max: 100, state: 'idle', sf: 0,
    move: null, mkey: null, mf: 0, hitSet: null, hitConfirm: false, chainN: 0, comboTaken: 0, stun: 0, vx: 0,
    invul: 0, flash: 0, rag: null, ragT: 0, dead: false, respawnT: 0, frozen: 0, frozenPose: null, cdS: 0, cdSp: (!isKing && CH[ch].sp && CH[ch].sp.cd0) || 0, cdK: {},
    grounded: false, ghosts: [], trail: [], pts: null, impactCd: 0, cannon: null, flinch: 0, spawned: false, altAnim: false, jumpNow: false
  };
}
function actorFilter(a) {
  if (a.isKing) return { group: TEAMGROUP[a.team], category: CAT.KING, mask: CAT.GROUND | CAT.BLOCK | CAT.BALL | CAT.FIGHTER | CAT.PROJ | CAT.RAG | CAT.DEBRIS };
  return { group: TEAMGROUP[a.team], category: CAT.FIGHTER, mask: CAT.GROUND | CAT.BLOCK | CAT.FIGHTER | CAT.BALL | CAT.PROJ | CAT.CANNON | CAT.KING | CAT.WALL };
}
function makeActorBody(a, x, feetY) {
  feetY = feetY === undefined ? G : feetY;
  var opts = a.isKing ? { density: 0.0015, friction: 0.6, frictionStatic: 0.8, frictionAir: 0.02, restitution: 0 } : { density: 0.0008, friction: 0, frictionStatic: 0, frictionAir: 0, restitution: 0 };
  opts.chamfer = { radius: a.isKing ? 8 : 14 }; opts.sleepThreshold = NOSLEEP;
  opts.collisionFilter = actorFilter(a);
  if (S.solids && S.solids.length) feetY = freeSpot(x, feetY, a);
  var b = S.matter.add.rectangle(x, feetY - a.bh / 2 - 1, a.bw, a.bh, opts);
  Body.setInertia(b, Infinity);
  addBody(b, { kind: a.isKing ? 'king' : 'fighter', actor: a });
  a.body = b; a.x = x; a.y = feetY;
  return a;
}
function worldPts(a, pose) {
  pose = pose || actorPose(a);
  var k = a.k, hx = a.x, hy = a.y - pose.hy * k, pts = [hx, hy];
  for (var i = 0; i < 20; i += 2) pts.push(hx + pose.p[i] * a.facing * k, hy + pose.p[i + 1] * k);
  return pts;
}
function actorPose(a) {
  var s = a.state, fr = S ? S.frame : 0;
  if (a.isKing) {
    if (a.flinch > 0) return PO.HIT;
    if (S && S.phase === 'ko' && S.winner === a.team) return lerpPose(PO.IDLE, PO.WIN_O, 0.5 + 0.5 * Math.sin(fr / 8));
    return lerpPose(PO.IDLE, PO.IDLE2, (Math.sin(fr / 9) + 1) / 2);
  }
  if (s === 'idle') return lerpPose(PO.IDLE, PO.IDLE2, (Math.sin(fr / 9) + 1) / 2);
  if (s === 'walk') {
    var seq = ['WALK1', 'WALK2', 'WALK3', 'WALK4'], ph = (a.sf / 5) % 4, i = Math.floor(ph);
    return lerpPose(PO[seq[i]], PO[seq[(i + 1) % 4]], ph - i);
  }
  if (s === 'guard') return PO.BLOCK;
  if (s === 'jump') return PO.JUMP;
  if (s === 'attack' && a.move) return poseAt(a.altAnim && a.move.anim2 ? a.move.anim2 : a.move.anim, a.mf);
  if (s === 'hit') return lerpPose(PO.HIT, PO.IDLE, ease(clamp((a.sf - 4) / Math.max(1, a.stun - 4), 0, 1)));
  if (s === 'getup') return a.sf < 9 ? lerpPose(PO.DOWN, PO.CROUCH, ease(a.sf / 9)) : lerpPose(PO.CROUCH, PO.IDLE, ease((a.sf - 9) / 9));
  if (s === 'cannon') return a.cannon && a.cannon.charging ? lerpPose(PO.PUSH, PO.CROUCH, 0.25 + 0.15 * Math.sin(fr / 2)) : PO.PUSH;
  if (s === 'catapult') return a.siege && a.siege.charging ? lerpPose(PO.THROW_W, PO.CROUCH, 0.3 + 0.15 * Math.sin(fr / 2)) : PO.BLOCK;
  if (s === 'ram') {
    if (!(a.ramMove > 0.3)) return PO.PUSH;
    var sq = ['WALK1', 'WALK2', 'WALK3', 'WALK4'], ph2 = (a.sf / 5) % 4, i2 = Math.floor(ph2), wk = lerpPose(PO[sq[i2]], PO[sq[(i2 + 1) % 4]], ph2 - i2);
    return { hy: wk.hy, p: PO.PUSH.p.slice(0, 12).concat(wk.p.slice(12)) };
  }
  if (s === 'frozen') return a.frozenPose || PO.IDLE;
  if (s === 'win') return lerpPose(PO.IDLE, PO[a.def.win], ease(clamp(a.sf / 14, 0, 1)));
  return PO.IDLE;
}
function setState(a, s) { if (a.state !== s) { a.state = s; a.sf = 0; } }
function toNeutral(a) { a.move = null; a.mkey = null; a.chainN = 0; a.state = a.grounded ? 'idle' : 'jump'; a.sf = 0; }

// ---------------------------------------------------------------- ragdoll
var ragGroupSeq = -10;
var RAG_SEGS = [[0, 2], [2, 6], [6, 8], [2, 10], [10, 12], [0, 14], [14, 16], [0, 18], [18, 20]];
function ragdollify(a, vx, vy, physicsDid) {
  if (a.noRag && !a.dead) return;
  if (a.rag) {
    if (!physicsDid) a.rag.parts.forEach(function (p) { var v = getV(p); Body.setVelocity(p, { x: v.x + vx * 0.7, y: v.y + vy * 0.7 }); });
    a.ragT = Math.min(a.ragT, 30);
    return;
  }
  if (a.cannon || a.siege) leaveCannon(a);
  var pts = worldPts(a);
  var grp = ragGroupSeq--; if (ragGroupSeq < -900) ragGroupSeq = -10;
  var opt = { sleepThreshold: NOSLEEP, density: 0.0022, friction: 0.6, frictionAir: 0.012, restitution: 0.15, collisionFilter: { group: grp, category: CAT.RAG, mask: CAT.GROUND | CAT.BLOCK | CAT.BALL | CAT.RAG | CAT.PROJ | CAT.CANNON | CAT.KING } };
  var thick = Math.max(5, 16 * a.k);
  var segs = RAG_SEGS.map(function (q) {
    var x1 = pts[q[0]], y1 = pts[q[0] + 1], x2 = pts[q[1]], y2 = pts[q[1] + 1];
    var L = Math.max(8, Math.hypot(x2 - x1, y2 - y1));
    var b = S.matter.add.rectangle((x1 + x2) / 2, (y1 + y2) / 2, L, thick, opt);
    Body.setAngle(b, Math.atan2(y2 - y1, x2 - x1));
    addBody(b, { kind: 'rag', actor: a, L: L });
    return b;
  });
  var head = S.matter.add.circle(pts[4], pts[5], 28 * a.k, opt);
  addBody(head, { kind: 'rag', actor: a, head: true });
  var cons = [];
  function J(bA, bB, jx, jy) {
    cons.push(S.matter.add.constraint(bA, bB, 0, 0.85, {
      pointA: { x: jx - bA.position.x, y: jy - bA.position.y }, pointB: { x: jx - bB.position.x, y: jy - bB.position.y }, damping: 0.05
    }));
  }
  var t = segs[0];
  J(t, head, pts[2], pts[3]);
  J(t, segs[1], pts[2], pts[3]); J(segs[1], segs[2], pts[6], pts[7]);
  J(t, segs[3], pts[2], pts[3]); J(segs[3], segs[4], pts[10], pts[11]);
  J(t, segs[5], pts[0], pts[1]); J(segs[5], segs[6], pts[14], pts[15]);
  J(t, segs[7], pts[0], pts[1]); J(segs[7], segs[8], pts[18], pts[19]);
  var bv = a.body ? getV(a.body) : { x: 0, y: 0 };
  var parts = segs.concat([head]);
  parts.forEach(function (p) { Body.setVelocity(p, { x: bv.x + vx + rnd(-1, 1), y: bv.y + vy + rnd(-1, 1) }); });
  Body.setAngularVelocity(t, rnd(-0.12, 0.12) + vx * 0.012);
  Body.setVelocity(head, { x: bv.x + vx * 1.15, y: bv.y + vy * 1.1 });
  if (a.body) S.matter.world.remove(a.body);
  a.rag = { parts: parts, segs: segs, head: head, cons: cons };
  a.state = 'rag'; a.sf = 0; a.ragT = 0; a.move = null; a.mkey = null;
}
function ragPts(a) {
  var r = a.rag, pts = new Array(22);
  function ends(b) {
    var c = Math.cos(b.angle), s = Math.sin(b.angle), h = b.gd.L / 2;
    return [b.position.x - c * h, b.position.y - s * h, b.position.x + c * h, b.position.y + s * h];
  }
  var t = ends(r.segs[0]);
  pts[0] = t[0]; pts[1] = t[1]; pts[2] = t[2]; pts[3] = t[3];
  pts[4] = r.head.position.x; pts[5] = r.head.position.y;
  var map = [[1, 6], [2, 8], [3, 10], [4, 12], [5, 14], [6, 16], [7, 18], [8, 20]];
  map.forEach(function (m) { var e = ends(r.segs[m[0]]); pts[m[1]] = e[2]; pts[m[1] + 1] = e[3]; });
  return pts;
}
function removeRag(a) {
  if (!a.rag) return;
  a.rag.cons.forEach(function (c) { S.matter.world.remove(c); });
  a.rag.parts.forEach(function (p) { S.matter.world.remove(p); });
  a.rag = null;
}
function freeSpot(x, y, a) {
  for (var i = 0; i < 20; i++) {
    var bb = { min: { x: x - a.bw / 2, y: y - a.bh }, max: { x: x + a.bw / 2, y: y - 1 } };
    var hit = S.blocks.some(function (b) { return !b.gd.dead && M.Bounds.overlaps(b.bounds, bb); });
    if (!hit) return y;
    y -= 22;
  }
  return y;
}
function placeActor(a, x, feetY) {
  x = clamp(x, 40, W - 40);
  feetY = freeSpot(x, Math.min(feetY, G), a);
  Body.setPosition(a.body, { x: x, y: feetY - a.bh / 2 - 1 });
  Body.setVelocity(a.body, { x: 0, y: 0 });
  S.matter.world.add(a.body);
  a.x = x; a.y = feetY;
}
function getUp(a) {
  var pts = ragPts(a), hx = pts[0], hy = Math.max(pts[1], pts[17], pts[21]);
  removeRag(a);
  placeActor(a, hx, hy + 4);
  a.state = 'getup'; a.sf = 0; a.invul = 30; a.comboTaken = 0; a.vx = 0;
  if (a.isKing) a.state = 'idle';
}
function updateRag(a, dt) {
  a.ragT += dt;
  var t = a.rag.segs[0].position;
  if (t.x < -160 || t.x > W + 160 || t.y > H + 260) {
    if (!a.dead) { a.hp = 0; die(a, 0, 0); }
    if (!a.isKing && a.respawnT > 40) a.respawnT = 40;
  }
  if (a.dead) {
    if (a.isEnemy) { a.respawnT -= dt; if (a.respawnT <= 0) a.gone = true; return; }
    if (!a.isKing) { a.respawnT -= dt; if (a.respawnT <= 0) respawn(a); }
    return;
  }
  var v = spd(getV(a.rag.segs[0]));
  if ((a.ragT > 55 && v < 1.6) || a.ragT > 240) getUp(a);
}
function respawn(a) {
  removeRag(a);
  a.hp = a.max; a.dead = false; a.frozen = 0; a.state = 'idle'; a.sf = 0; a.invul = 100; a.comboTaken = 0; a.facing = S.spawns[1 - a.team].x > S.spawns[a.team].x ? 1 : -1;
  var sp = S.spawns[a.team];
  placeActor(a, sp.x, sp.y);
  mkWord('부활!', a.x, a.y - 170, false);
  sfx('select');
}

// ---------------------------------------------------------------- damage
function damageActor(a, dmg, o) {
  o = o || {};
  if (a.isEnemy) return enemyDamage(a, dmg, o);
  if (a.dead || S.phase === 'over') return false;
  if (a.invul > 0 && !o.force) return false;
  if (a.isKing && a.shieldT > 0) { if (dmg > 3 && S.frame - (a.shieldFx || 0) > 8) { a.shieldFx = S.frame; mkWord('보호막!', a.x, a.y - 230, false); sfx('clang', 0.05); } return false; }
  if (a.frozen > 0) dmg *= 1.3;
  a.hp = Math.max(0, a.hp - dmg); a.flash = 10;
  if (a.isKing) {
    a.flinch = 12;
    if (S.phase === 'fight' && a.hp > 0 && a.hp < 35 && !a.warned) { a.warned = true; mkWord('왕 위험!', a.x, a.y - 150, false); }
  }
  if (a.hp <= 0) { die(a, o.vx || 0, o.vy || -6, o.physicsDid); return true; }
  if (o.ragdoll) ragdollify(a, o.vx || 0, o.vy || -6, o.physicsDid);
  return true;
}
function die(a, vx, vy, physicsDid) {
  if (a.dead) return;
  if (a.isEnemy && a.hitsLeft === Infinity) return;   // 보스전 보스는 쓰러지지 않음
  a.dead = true; a.hp = 0;
  ragdollify(a, vx, vy - 3, physicsDid);
  if (a.isKing) kingDown(a);
  else if (a.isEnemy) { enemyKilled(a); sfx('thud'); }
  else { a.respawnT = 200; sfx('thud'); }
}
function teamLabel(i) { if (!S) return ''; if (S.mode === 'watch') return 'AI(' + (i + 1) + ')'; if (S.mode === 'ai' && i === 1) return 'AI'; return (i + 1) + 'P'; }
function kingDown(k) {
  if (!S || S.phase !== 'fight') return;
  S.endRound(1 - k.team, 'K.O.!');
  hitstop(10); slowmo(0.3, 90, k); shake(14);
  var p = k.rag ? k.rag.segs[0].position : { x: k.x, y: k.y - 50 };
  S.lines.push({ x: p.x, y: p.y, t: 0, max: 14, seed: Math.floor(rnd(1, 99999)) });
  sfx('boom', 0); setTimeout(function () { voice('ko'); }, 200);
}
function guarding(a) { return !a.isKing && a.state === 'guard' && a.grounded; }
function meleeHitActor(att, def, mv, hx, hy) {
  if (def.dead || def.invul > 0) return 'none';
  var dir = att.facing;
  if (def.isEnemy) {
    if (def.hitCd > 0) return 'none';
    if (def.shield > 0) { enemyShieldHit(def, dir, hx, hy); return 'block'; }
  }
  if (guarding(def)) {
    def.hp = Math.max(1, def.hp - 1); def.vx = dir * mv.kb * 0.6;
    hitstop(3); fxBlock(hx, hy); sfx('block');
    return 'block';
  }
  var finisher = mv.finisher && (def.comboTaken >= 2 || !def.grounded || def.state === 'frozen');
  var toRag = finisher || def.state === 'rag' || ((mv.launch || mv.knock) && !def.isKing);
  if (def.noRag) toRag = false;
  def.comboTaken++;
  var rv = mv.rag || [6, -7];
  damageActor(def, mv.dmg, { ragdoll: toRag, vx: dir * rv[0], vy: rv[1] });
  if (!toRag && !def.dead && !def.isKing && def.state !== 'rag' && !def.armor) {
    if (def.cannon || def.siege) leaveCannon(def);
    def.state = 'hit'; def.sf = 0; def.stun = mv.hs; def.vx = dir * mv.kb; def.move = null; def.mkey = null;
    if (def.frozen > 0) { def.frozen = 0; shatterIce(def.x, def.y - 60); }
  }
  hitstop(mv.stop); shake(mv.big ? 9 : 3);
  fxHit(hx, hy, toRag ? '날아간다!' : mv.word, !!mv.big || toRag);
  sfx(mv.sfx || 'punch');
  return 'hit';
}

// ---------------------------------------------------------------- blocks
function damageBlock(b, dmg) {
  var gd = b.gd; if (!gd || gd.dead) return;
  if (gd.frozen > 0) dmg *= 1.5;
  gd.hp -= dmg; gd.hitT = 6;
  if (gd.hp <= 0) breakBlock(b);
}
function breakBlock(b) {
  var gd = b.gd; if (gd.dead) return;
  gd.dead = true;
  var P = b.parent, v = getV(P), m = MAT[gd.mat];
  if (P === b) S.matter.world.remove(b); else S.dirty.push(P);
  wakeAround(b.position.x, b.position.y, Math.max(gd.w, gd.h) / 2 + 90);
  spawnDebris(b.position.x, b.position.y, gd.w, gd.h, gd.mat, v);
  for (var i = 0; i < 6; i++) S.parts.push({ k: 'chip', x: b.position.x + rnd(-gd.w / 2, gd.w / 2), y: b.position.y + rnd(-gd.h / 2, gd.h / 2), vx: rnd(-5, 5), vy: rnd(-8, -2), life: 26, max: 26, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(5, 10), c: m.fill });
  for (var j = 0; j < 3; j++) S.parts.push({ k: 'dust', x: b.position.x, y: b.position.y, vx: rnd(-2, 2), vy: rnd(-2, 0), life: 22, max: 22, s: rnd(0.4, 0.8) });
  sfx(gd.mat === 'iron' ? 'iron' : gd.mat === 'crystal' ? 'crunch' : 'crumble', 0.05);
  S.breaks.push({ t: S.frame, x: b.position.x, y: b.position.y });
  S.stats.blocks++;
}
function spawnDebris(x, y, w, h, mat, v) {
  var n = clamp(Math.round(w * h / 420), 2, 6);
  for (var i = 0; i < n; i++) {
    var s = rnd(6, 11), sides = Math.random() < 0.5 ? 3 : 4;
    var d = S.matter.add.polygon(x + rnd(-w / 2, w / 2) * 0.7, y + rnd(-h / 2, h / 2) * 0.7, sides, s, {
      density: 0.002, friction: 0.6, frictionAir: 0.01, restitution: 0.2,
      collisionFilter: { group: 0, category: CAT.DEBRIS, mask: CAT.GROUND | CAT.BLOCK | CAT.DEBRIS | CAT.BALL }
    });
    Body.setVelocity(d, { x: v.x + rnd(-3, 3), y: v.y + rnd(-5, 1) });
    Body.setAngularVelocity(d, rnd(-0.3, 0.3));
    addBody(d, { kind: 'debris', mat: mat, life: rnd(150, 240), max: 240 });
    S.debris.push(d);
  }
  while (S.debris.length > 150) { var old = S.debris.shift(); S.matter.world.remove(old); }
}
function freezeBlock(b, t) {
  var gd = b.gd; if (!gd || gd.dead) return;
  gd.frozen = t; b.parent.friction = 0.02; b.parent.frictionStatic = 0.05; wake(b.parent);
}

// ---------------------------------------------------------------- 하늘에서 떨어지는 아이템
// 강철 보강 · 보급 낙하 · 왕 보호막 · 분열탄 · 화염탄 — 먼저 닿은 전사의 편이 가짐
var ITEM_KINDS = ['steel', 'supply', 'shield', 'split', 'fire'];
var ITEM_NAME = { steel: '강철 보강', supply: '보급 낙하', shield: '왕 보호막', split: '분열탄', fire: '화염탄' };
function updateItems(dt) {
  if (S.phase !== 'fight') return;
  var it = S.item;
  if (!it) {
    S.itemT -= dt;
    if (S.itemT <= 0) {
      var kind = ITEM_KINDS[Math.floor(Math.random() * ITEM_KINDS.length)];
      S.item = { kind: kind, x: W / 2 + rnd(-230, 230), y: -60, vy: 1.2, st: 'fall', t: 0, sway: rnd(0, 6) };
      mkWord(ITEM_NAME[kind] + ' 상자!', W / 2, 250, false); sfx('reload', 0);
    }
    return;
  }
  it.t += dt;
  if (it.st === 'fall') {
    it.y += it.vy * dt; it.vy = Math.min(3.2, it.vy + 0.02 * dt);
    var top = G;
    S.blocks.forEach(function (b) { var gd = b.gd; if (gd.dead) return; if (Math.abs(b.position.x - it.x) < gd.w / 2 + 20 && b.position.y - gd.h / 2 > it.y - 10) top = Math.min(top, b.position.y - gd.h / 2); });
    if (it.y >= top - 2) { it.y = top - 2; it.st = 'ground'; it.t = 0; sfx('land', 0.05); }
  } else if (it.t > 720) { S.item = null; S.itemT = rnd(780, 1080); return; }
  // 줍기
  for (var i = 0; i < S.fighters.length; i++) {
    var f = S.fighters[i];
    if (f.dead || f.state === 'rag' || f.state === 'cannon') continue;
    if (Math.abs(f.x - it.x) < 56 && f.y > it.y - 60 && f.y - f.bh < it.y + 30) { applyItem(f.team, it.kind, f); S.item = null; S.itemT = rnd(780, 1080); return; }
  }
}
function mySide(team, x) { return team === 0 ? x < W / 2 : x > W / 2; }
function applyItem(team, kind, f) {
  mkWord(ITEM_NAME[kind] + '!', f.x, f.y - 300, true); sfx('select', 0);
  for (var i = 0; i < 14; i++) S.parts.push({ k: 'spark', x: f.x, y: f.y - 150, vx: rnd(-8, 8), vy: rnd(-10, 2), life: 18, max: 18, c: '#ffd23c', w: rnd(2, 4) });
  if (kind === 'steel') {
    // 내 성의 나무(없으면 돌) 블록 5개를 쇠로
    var mine = S.blocks.filter(function (b) { return !b.gd.dead && mySide(team, b.position.x) && (b.gd.mat === 'wood' || b.gd.mat === 'stone'); });
    mine.sort(function (a, b) { return (a.gd.mat === 'wood' ? 0 : 1) - (b.gd.mat === 'wood' ? 0 : 1) || Math.random() - 0.5; });
    mine.slice(0, 5).forEach(function (b) {
      var gd = b.gd; gd.mat = 'iron'; gd.hp = gd.max = MAT.iron.hp; gd.burn = 0; gd.hitT = 10;
      if (b.parent === b) { if (!b.isStatic) Body.setDensity(b, MAT.iron.density); wake(b); } else { S.dirty.push(b.parent); wake(b.parent); }   // 붙은 덩어리는 다시 만들어 무게 반영
      for (var j = 0; j < 8; j++) S.parts.push({ k: 'spark', x: b.position.x + rnd(-gd.w / 2, gd.w / 2), y: b.position.y + rnd(-gd.h / 2, gd.h / 2), vx: rnd(-3, 3), vy: rnd(-5, 0), life: 20, max: 20, c: '#d8e4f0', w: 3 });
    });
    sfx('iron', 0);
  } else if (kind === 'supply') {
    // 내 성 위로 돌 블록 4개가 떨어짐 (왕 바로 위는 피함)
    var kx = S.kings[team].x, cand = S.blocks.filter(function (b) { return !b.gd.dead && mySide(team, b.position.x) && Math.abs(b.position.x - kx) > 120; }).map(function (b) { return b.position.x; });
    if (!cand.length) cand = [kx - 160, kx + 160, kx - 220, kx + 220];
    for (var n = 0; n < 4; n++) {
      (function (n2) {
        var x = clamp(cand[Math.floor(Math.random() * cand.length)] + rnd(-12, 12), 40, W - 40);
        S.delayed.push({ t: n2 * 18, fn: function () { var bb = makeBlock(x, -40, U * 1.5 - 0.5, U - 0.3, 'stone'); Body.setVelocity(bb, { x: 0, y: 4 }); } });
      })(n);
    }
    mkWord('보급!', kx, 200, false);
  } else if (kind === 'shield') {
    var k = S.kings[team]; k.shieldT = 600; sfx('shield', 0);
  } else {
    S.cannons[team].special = kind; sfx('reload', 0);
  }
}
// 분열탄: 내려오기 시작하면 3개로 갈라짐
function splitBall(b) {
  var gd = b.gd; gd.didSplit = true;
  var v = getV(b);
  [-0.28, 0.28].forEach(function (da) {
    var c = Math.cos(da), s2 = Math.sin(da);
    var nb = S.matter.add.circle(b.position.x, b.position.y, 12, {
      sleepThreshold: NOSLEEP, density: 0.012, frictionAir: 0, friction: 0.3, restitution: 0.25,
      collisionFilter: { group: TEAMGROUP[gd.team], category: CAT.BALL, mask: CAT.GROUND | CAT.BLOCK | CAT.FIGHTER | CAT.RAG | CAT.BALL | CAT.DEBRIS | CAT.KING | CAT.CANNON | CAT.PROJ }
    });
    Body.setVelocity(nb, { x: (v.x * c - v.y * s2) * 0.97, y: (v.x * s2 + v.y * c) * 0.97 });
    addBody(nb, { kind: 'ball', bomb: true, small: true, fire: gd.fire, team: gd.team, age: 0, rest: 0, trail: [], r: 12 });
    S.balls.push(nb);
  });
  S.parts.push({ k: 'ring', x: b.position.x, y: b.position.y, life: 8, max: 8, c: '#ffd23c', sc: 0.4 });
  mkWord('분열!', b.position.x, b.position.y - 60, false); sfx('tick', 0);
}
// 화염탄: 주변 나무 블록에 불을 붙임 (돌·쇠는 안 탐)
function igniteAround(x, y, r) {
  S.blocks.forEach(function (b) {
    var gd = b.gd; if (gd.dead || gd.mat !== 'wood' || gd.frozen > 0) return;
    if (Math.abs(b.position.x - x) < r + gd.w / 2 && Math.abs(b.position.y - y) < r + gd.h / 2) { if (!(gd.burn > 0)) mkWord('활활', b.position.x, b.position.y - 50, false); gd.burn = 360; }
  });
  for (var i = 0; i < 10; i++) S.parts.push({ k: 'flame', x: x + rnd(-20, 20), y: y + rnd(-20, 20), vx: rnd(-2, 2), vy: rnd(-3, -1), life: 22, max: 22, c: Math.random() < 0.5 ? '#ff5a1e' : '#ffd23c', s: rnd(10, 16) });
  sfx('boom_s', 0.05);
}
function burnTick(b, dt) {
  var gd = b.gd;
  if (gd.frozen > 0 || gd.mat !== 'wood') { gd.burn = 0; return; }
  gd.burn -= dt; gd.hp -= 0.2 * dt;
  if (S.frame % 3 === 0) S.parts.push({ k: 'flame', x: b.position.x + rnd(-gd.w / 2, gd.w / 2), y: b.position.y + rnd(-gd.h / 2, gd.h / 4), vx: rnd(-0.6, 0.6), vy: rnd(-2.5, -1), life: 20, max: 20, c: Math.random() < 0.5 ? '#ff7a1e' : '#ffd23c', s: rnd(7, 12) });
  // 옆 나무로 번짐
  if (S.frame % 30 === 0) S.blocks.forEach(function (o) {
    var og = o.gd; if (o === b || og.dead || og.mat !== 'wood' || og.burn > 0 || og.frozen > 0) return;
    if (Math.abs(o.position.x - b.position.x) < (gd.w + og.w) / 2 + 8 && Math.abs(o.position.y - b.position.y) < (gd.h + og.h) / 2 + 8 && Math.random() < 0.3) og.burn = 360;
  });
  if (gd.hp <= 0) breakBlock(b);
}
// 왕 보호막: 10초 동안 데미지 무시, 상대 포탄을 튕겨냄
function updateShields(dt) {
  S.kings.forEach(function (k) {
    if (!(k.shieldT > 0)) return;
    k.shieldT -= dt;
    if (k.shieldT <= 0) { k.shieldT = 0; mkWord('보호막 끝', k.x, k.y - 230, false); return; }
    var c = shieldCenter(k), R = 150;
    S.balls.forEach(function (b) {
      var gd = b.gd; if (gd.dead || gd.team === k.team) return;
      var dx = b.position.x - c.x, dy = b.position.y - c.y, d = Math.hypot(dx, dy);
      if (d > R + gd.r || d < 1) return;
      var nx = dx / d, ny = dy / d, v = getV(b), dot = v.x * nx + v.y * ny;
      if (dot < 0) Body.setVelocity(b, { x: v.x - 2 * dot * nx, y: v.y - 2 * dot * ny });
      Body.setPosition(b, { x: c.x + nx * (R + gd.r + 1), y: c.y + ny * (R + gd.r + 1) });
      gd.hit = true; k.shieldHit = 8;
      if (gd.bomb && !gd.exploded) { gd.exploded = true; explode(b.position.x, b.position.y, 150, { blockDmg: 95, actorDmg: 34, push: 15, team: -1, ragR: 110, word: '콰광!', color: '#ff5a1e' }); killBall(b); }
      else sfx('clang', 0.05);
    });
    if (k.shieldHit > 0) k.shieldHit -= dt;
  });
}
function shieldCenter(k) { var p = k.rag ? k.rag.segs[0].position : { x: k.x, y: k.y - 90 }; return { x: p.x, y: p.y }; }
function drawShields(g) {
  S.kings.forEach(function (k) {
    if (!(k.shieldT > 0)) return;
    var c = shieldCenter(k), R = 150, blink = k.shieldT < 120 && Math.floor(S.frame / 5) % 2 === 0;
    if (blink) return;
    g.fillStyle(0x6ac8ff, k.shieldHit > 0 ? 0.28 : 0.14); g.fillCircle(c.x, c.y, R);
    g.lineStyle(k.shieldHit > 0 ? 6 : 4, 0x2a8ae8, 0.85); g.strokeCircle(c.x, c.y, R);
    g.lineStyle(2, 0xffffff, 0.7); g.beginPath(); g.arc(c.x, c.y, R - 12, -2.6, -1.6); g.strokePath();
  });
}
function drawItem(g) {
  var it = S.item; if (!it) return;
  var x = it.x + (it.st === 'fall' ? Math.sin(it.t * 0.05 + it.sway) * 10 : 0), y = it.y;
  if (it.st === 'ground' && it.t > 600 && Math.floor(S.frame / 5) % 2 === 0) return;
  if (it.st === 'fall') {
    g.lineStyle(2, 0x333333, 1); g.lineBetween(x - 24, y - 50, x - 50, y - 120); g.lineBetween(x + 24, y - 50, x + 50, y - 120); g.lineBetween(x, y - 50, x, y - 128);
    g.fillStyle(0xffffff, 1); g.beginPath(); g.arc(x, y - 112, 60, Math.PI, 0); g.closePath(); g.fillPath();
    g.lineStyle(3, 0x222222, 1); g.beginPath(); g.arc(x, y - 112, 60, Math.PI, 0); g.closePath(); g.strokePath();
    g.fillStyle(0xe8321e, 1); g.beginPath(); g.arc(x, y - 112, 60, Math.PI * 1.4, Math.PI * 1.6); g.lineTo(x, y - 112); g.closePath(); g.fillPath();
  } else {
    var gl = 0.25 + 0.2 * Math.sin(S.frame * 0.15); g.fillStyle(0xffd23c, gl); g.fillCircle(x, y - 25, 52);
  }
  g.fillStyle(0x8a5a2a, 1); g.fillRect(x - 28, y - 52, 56, 52); g.lineStyle(3, 0x2a1a0a, 1); g.strokeRect(x - 28, y - 52, 56, 52);
  g.lineStyle(2, 0x5a3a1a, 1); g.lineBetween(x - 28, y - 26, x + 28, y - 26);
  var cx = x, cy = y - 26;
  if (it.kind === 'steel') { g.fillStyle(0x9aa4b2, 1); g.fillRect(cx - 16, cy - 14, 32, 28); g.fillStyle(0x3a4048, 1); [[-11, -9], [11, -9], [-11, 9], [11, 9]].forEach(function (q) { g.fillCircle(cx + q[0], cy + q[1], 3); }); }
  else if (it.kind === 'supply') { g.fillStyle(0xcfccc2, 1); g.fillRect(cx - 18, cy + 2, 17, 12); g.fillRect(cx + 1, cy + 2, 17, 12); g.fillRect(cx - 9, cy - 12, 17, 12); g.lineStyle(2, 0x1a1a1a, 1); g.strokeRect(cx - 18, cy + 2, 17, 12); g.strokeRect(cx + 1, cy + 2, 17, 12); g.strokeRect(cx - 9, cy - 12, 17, 12); }
  else if (it.kind === 'shield') { g.fillStyle(0x6ac8ff, 0.8); g.beginPath(); g.arc(cx, cy + 12, 20, Math.PI, 0); g.closePath(); g.fillPath(); g.lineStyle(3, 0x2a8ae8, 1); g.beginPath(); g.arc(cx, cy + 12, 20, Math.PI, 0); g.strokePath(); g.fillStyle(0xffd23c, 1); g.fillRect(cx - 5, cy + 2, 10, 10); }
  else if (it.kind === 'split') { g.fillStyle(0x222222, 1); g.fillCircle(cx, cy - 8, 7); g.fillCircle(cx - 12, cy + 9, 6); g.fillCircle(cx + 12, cy + 9, 6); g.lineStyle(2, 0xffd23c, 1); g.lineBetween(cx, cy - 1, cx - 10, cy + 4); g.lineBetween(cx, cy - 1, cx + 10, cy + 4); }
  else if (it.kind === 'fire') { g.fillStyle(0xff5a1e, 1); g.fillTriangle(cx - 13, cy + 14, cx + 13, cy + 14, cx, cy - 18); g.fillStyle(0xffd23c, 1); g.fillTriangle(cx - 7, cy + 14, cx + 7, cy + 14, cx, cy - 4); }
}

// ---------------------------------------------------------------- 공성 무기: 투석기 · 공성 망치 수레
var SIEGE_MASK = CAT.GROUND | CAT.BLOCK | CAT.BALL | CAT.FIGHTER | CAT.DEBRIS | CAT.RAG | CAT.KING;
var CAT_R = 92, CAT_REL = 145, CAT_STOP = 95, CAT_REST = 200, CAT_ELEV = 55;
function makeCatapult(team, q, dir) {
  var b = S.matter.add.rectangle(q.x, q.y - 16, 84, 30, { sleepThreshold: NOSLEEP, density: 0.008, friction: 0.9, frictionStatic: 1.2, frictionAir: 0.01, collisionFilter: { group: TEAMGROUP[team], category: CAT.CANNON, mask: SIEGE_MASK } });
  Body.setInertia(b, Infinity);
  var o = { type: 'catapult', team: team, dir: dir, body: b, th: CAT_REST, swing: false, recover: false, loaded: true, cd: 0, charging: false, power: 12, chDir: 1, user: null, shots: 0, rockPow: 0 };
  addBody(b, { kind: 'catapult', ref: o });
  return o;
}
function catPivot(o) { return { x: o.body.position.x - o.dir * 6, y: o.body.position.y - 36 }; }
function catBucket(o, th) { var q = catPivot(o), t = (th === undefined ? o.th : th) * DEG; return { x: q.x + o.dir * Math.cos(t) * CAT_R, y: q.y - Math.sin(t) * CAT_R }; }
function catVel(o, pow) { return { x: o.dir * Math.cos(CAT_ELEV * DEG) * pow, y: -Math.sin(CAT_ELEV * DEG) * pow }; }
function launchRock(o) {
  var bk = catBucket(o, CAT_REL), v = catVel(o, o.rockPow);
  var b = S.matter.add.circle(bk.x, bk.y, 16, {
    sleepThreshold: NOSLEEP, density: 0.011, frictionAir: 0, friction: 0.6, restitution: 0.15,
    collisionFilter: { group: TEAMGROUP[o.team], category: CAT.BALL, mask: CAT.GROUND | CAT.BLOCK | CAT.FIGHTER | CAT.RAG | CAT.BALL | CAT.DEBRIS | CAT.KING | CAT.CANNON | CAT.PROJ }
  });
  Body.setVelocity(b, v);
  addBody(b, { kind: 'ball', boulder: true, bomb: false, team: o.team, age: 0, rest: 0, trail: [], r: 16 });
  S.balls.push(b);
  o.loaded = false; o.cd = 300; o.shots++; S.stats.rocks++;
  mkWord('휘익!', bk.x, bk.y - 60, false); sfx('whoosh', 0);
}
function makeRam(team, q, dir) {
  var cart = M.Bodies.rectangle(q.x, q.y - 18, 110, 36, { density: 0.004 });
  var log = M.Bodies.rectangle(q.x + dir * 45, q.y - 44, 140, 16, { density: 0.003 });
  var filt = { group: TEAMGROUP[team], category: CAT.CANNON, mask: SIEGE_MASK };
  var b = Body.create({ parts: [cart, log], friction: 0, frictionStatic: 0, frictionAir: 0.004, restitution: 0.05, sleepThreshold: NOSLEEP, collisionFilter: filt });
  cart.collisionFilter = filt; log.collisionFilter = filt;
  Body.setInertia(b, Infinity);
  S.matter.world.add(b);
  var o = { type: 'ram', team: team, dir: dir, body: b, cart: cart, log: log, user: null };
  addBody(b, { kind: 'ram', ref: o });
  return o;
}
function mySiege(f, type) {
  var best = null, bd = 1e9;
  S.siege.forEach(function (o) { if (o.team !== f.team || o.type !== type) return; var d = Math.abs(o.body.position.x - f.x); if (d < bd) { bd = d; best = o; } });
  return best;
}
function nearSiege(f) {
  if (!f.grounded) return null;
  var best = null, bd = 1e9, c = S.cannons[f.team];
  if (c && !c.user) { var cp = c.body.position, cd2 = Math.abs(f.x - cp.x); if (cd2 < 62 && Math.abs(f.y - (cp.y + 16)) < 46) { best = { k: 'cannon', o: c }; bd = cd2; } }
  S.siege.forEach(function (o) {
    if (o.team !== f.team || o.user) return;
    var b = o.body.bounds, cx = (b.min.x + b.max.x) / 2, d = Math.abs(f.x - cx);
    if (d < (b.max.x - b.min.x) / 2 + 45 && Math.abs(f.y - b.max.y) < 50 && d < bd) { best = { k: o.type, o: o }; bd = d; }
  });
  return best;
}
function mountSiege(f, o) { o.user = f; f.siege = o; f.state = o.type; f.sf = 0; f.vx = 0; f.facing = o.dir; o.charging = false; sfx('reload'); }
function catapultControl(f, inp, dt) {
  var o = f.siege, q = o.body.position;
  Body.setPosition(f.body, { x: q.x + o.dir * 58, y: q.y + 15 - f.bh / 2 });
  Body.setVelocity(f.body, { x: 0, y: 0 });
  f.facing = -o.dir;
  if (inp.h && o.loaded && !o.swing && !o.recover) {
    if (!o.charging) { o.charging = true; o.power = 12; o.chDir = 1; }
    o.power += o.chDir * 0.3 * dt;
    if (o.power >= 27) { o.power = 27; o.chDir = -1; }
    if (o.power <= 12) { o.power = 12; o.chDir = 1; }
  } else if (o.charging) { o.charging = false; o.swing = true; o.rockPow = o.power; sfx('whoosh', 0); }
  if ((inp.pleft || inp.pright || inp.pdown) && f.sf > 6 && !o.charging) leaveCannon(f);
}
function ramControl(f, inp, dt) {
  var o = f.siege, v = getV(o.body), bb = o.body.bounds;
  var rx = o.dir > 0 ? bb.min.x : bb.max.x;
  var fwd = ((inp.right ? 1 : 0) - (inp.left ? 1 : 0)) * o.dir, vx = v.x * o.dir;
  // 앞이 블록에 붙어 있으면 더 밀지 않고 뒤로 물러났다가 다시 들이받음 (성을 통째로 밀지 않게)
  var front = o.dir > 0 ? bb.max.x : bb.min.x, fb = { min: { x: Math.min(front, front + o.dir * 5), y: bb.min.y }, max: { x: Math.max(front, front + o.dir * 5), y: bb.max.y - 4 } };
  var blocked = S.blocks.some(function (b) { return !b.gd.dead && M.Bounds.overlaps(b.bounds, fb); });
  if (fwd > 0 && blocked && vx < 1.8) { o.backT = 14; }
  if (o.backT > 0) { o.backT -= dt; vx = -2.6; }
  else if (fwd > 0) vx = Math.min(6.5, vx + 0.2 * dt); else if (fwd < 0) vx = Math.max(-3, vx - 0.18 * dt); else vx *= Math.pow(0.95, dt);
  Body.setVelocity(o.body, { x: vx * o.dir, y: v.y });
  Body.setPosition(f.body, { x: rx - o.dir * 20, y: bb.max.y - f.bh / 2 - 1 });
  Body.setVelocity(f.body, { x: vx * o.dir, y: 0 });
  f.facing = o.dir; f.ramMove = Math.abs(vx);
  if ((inp.pdown || inp.pup) && f.sf > 6) leaveCannon(f);
}
function updateSiege(dt) {
  S.siege.forEach(function (o) {
    if (o.user && (o.user.siege !== o || o.user.dead || o.user.state === 'rag')) { o.user = null; o.charging = false; }
    if (o.type === 'catapult') {
      if (o.swing) {
        o.th -= o.rockPow / CAT_R / DEG * dt;
        if (o.loaded && o.th <= CAT_REL) launchRock(o);
        if (o.th <= CAT_STOP) { o.th = CAT_STOP; o.swing = false; o.recover = true; sfx('thud', 0); shake(3); }
      } else if (o.recover) { o.th = Math.min(CAT_REST, o.th + 1.6 * dt); if (o.th >= CAT_REST) o.recover = false; }
      if (!o.loaded) { o.cd -= dt; if (o.cd <= 0 && !o.swing && !o.recover) { o.loaded = true; sfx('reload'); } }
    } else { if (o.hitCd > 0) o.hitCd -= dt; if (!o.user) { var v = getV(o.body); Body.setVelocity(o.body, { x: v.x * Math.pow(0.985, dt), y: v.y }); } }
  });
}
function drawGauge(g, x, y, fr) {
  var gw = 100, gx = x - gw / 2;
  g.fillStyle(0x000000, 0.75); g.fillRoundedRect(gx - 4, y - 4, gw + 8, 22, 6);
  g.fillStyle(fr < 0.5 ? 0x3cdc5a : fr < 0.8 ? 0xffd23c : 0xf03c28, 1); g.fillRect(gx, y, gw * fr, 14);
  g.lineStyle(2, 0xffffff, 0.8); for (var ti = 1; ti < 4; ti++) g.lineBetween(gx + gw * ti / 4, y, gx + gw * ti / 4, y + 14);
  g.lineStyle(2, 0xffffff, 1); g.strokeRect(gx, y, gw, 14);
}
function drawCatapult(g, o) {
  var b = o.body, q = b.position, d = o.dir, pv = catPivot(o), col = C(S.teamColor[o.team]);
  g.fillStyle(0x7a4a22, 1); g.fillPoints(b.vertices, true); g.lineStyle(3, 0x111111, 1); g.strokePoints(b.vertices, true, true);
  g.lineStyle(7, 0x5a3416, 1); g.lineBetween(q.x - 26, q.y - 12, pv.x, pv.y); g.lineBetween(q.x + 26, q.y - 12, pv.x, pv.y);
  // 멈춤 막대
  var st = { x: pv.x + d * Math.cos(CAT_STOP * DEG) * 70, y: pv.y - Math.sin(CAT_STOP * DEG) * 70 };
  g.lineStyle(6, 0x5a3416, 1); g.lineBetween(q.x + d * 30, q.y - 12, st.x + d * 10, st.y);
  // 팔
  var bk = catBucket(o), back = { x: pv.x - d * Math.cos(o.th * DEG) * 26, y: pv.y + Math.sin(o.th * DEG) * 26 };
  g.lineStyle(10, 0x111111, 1); g.lineBetween(back.x, back.y, bk.x, bk.y);
  g.lineStyle(6, 0xb07a40, 1); g.lineBetween(back.x, back.y, bk.x, bk.y);
  g.fillStyle(0x3a2a1a, 1); g.fillCircle(bk.x, bk.y, 13); g.lineStyle(3, 0x111111, 1); g.strokeCircle(bk.x, bk.y, 13);
  if (o.loaded && !(o.swing && o.th <= CAT_REL)) { g.fillStyle(0x8a8a86, 1); g.fillCircle(bk.x, bk.y - 6, 13); g.lineStyle(3, 0x111111, 1); g.strokeCircle(bk.x, bk.y - 6, 13); }
  g.fillStyle(0x111111, 1); g.fillCircle(pv.x, pv.y, 5);
  [-28, 28].forEach(function (ox) { g.fillStyle(0x3a2a1a, 1); g.fillCircle(q.x + ox, q.y + 8, 9); g.lineStyle(3, 0x111111, 1); g.strokeCircle(q.x + ox, q.y + 8, 9); });
  g.fillStyle(col, 1); g.fillTriangle(q.x - d * 40, q.y - 15, q.x - d * 40, q.y - 50, q.x - d * 62, q.y - 42);
  g.lineStyle(2, 0x111111, 1); g.lineBetween(q.x - d * 40, q.y - 15, q.x - d * 40, q.y - 52);
  if (!o.loaded) { var fr = 1 - clamp(o.cd / 300, 0, 1); g.lineStyle(5, 0x000000, 0.25); g.strokeCircle(q.x, q.y - 100, 10); g.lineStyle(5, col, 1); g.beginPath(); g.arc(q.x, q.y - 100, 10, -Math.PI / 2, -Math.PI / 2 + fr * Math.PI * 2); g.strokePath(); }
  if (o.charging) drawGauge(g, q.x + d * 58, q.y - 175, clamp((o.power - 12) / 15, 0, 1));
}
function drawRam(g, o) {
  var col = C(S.teamColor[o.team]), cv = o.cart.vertices, lv = o.log.vertices, cp = o.cart.position, d = o.dir;
  g.fillStyle(0x7a4a22, 1); g.fillPoints(cv, true); g.lineStyle(3, 0x111111, 1); g.strokePoints(cv, true, true);
  g.lineStyle(5, 0x5a3416, 1); g.lineBetween(cp.x - 40, cp.y - 18, cp.x - 30, cp.y - 34); g.lineBetween(cp.x + 40, cp.y - 18, cp.x + 30, cp.y - 34);
  g.fillStyle(0x9a6232, 1); g.fillPoints(lv, true); g.lineStyle(3, 0x111111, 1); g.strokePoints(lv, true, true);
  var lp = o.log.position, tip = { x: lp.x + d * 70, y: lp.y };
  g.fillStyle(0x6c7480, 1); g.fillRect(tip.x - (d > 0 ? 16 : 0), tip.y - 10, 16, 20); g.lineStyle(3, 0x111111, 1); g.strokeRect(tip.x - (d > 0 ? 16 : 0), tip.y - 10, 16, 20);
  g.fillStyle(col, 1); g.fillRect(cp.x - 50, cp.y - 4, 100, 7);
  var spin = cp.x / 10;
  [-36, 0, 36].forEach(function (ox) {
    var wx = cp.x + ox, wy = cp.y + 8;
    g.fillStyle(0x3a2a1a, 1); g.fillCircle(wx, wy, 10); g.lineStyle(3, 0x111111, 1); g.strokeCircle(wx, wy, 10);
    g.lineStyle(2, 0xb07a40, 1); g.lineBetween(wx + Math.cos(spin) * 8, wy + Math.sin(spin) * 8, wx - Math.cos(spin) * 8, wy - Math.sin(spin) * 8);
  });
}

// ---------------------------------------------------------------- cannon
function makeCannon(team, pos, dir) {
  var x = pos.x, bottom = pos.y;
  var b = S.matter.add.rectangle(x, bottom - 17, 58, 32, {
    sleepThreshold: NOSLEEP, density: 0.012, friction: 0.9, frictionStatic: 1.2, frictionAir: 0.01,
    collisionFilter: { group: TEAMGROUP[team], category: CAT.CANNON, mask: CAT.GROUND | CAT.BLOCK | CAT.BALL | CAT.FIGHTER | CAT.PROJ | CAT.DEBRIS | CAT.RAG }
  });
  Body.setInertia(b, Infinity);
  addBody(b, { kind: 'cannon' });
  return { team: team, dir: dir, body: b, ang: 32, power: 20, lastPow: 21, charging: false, chDir: 1, ammo: 'bomb', cd: 90, user: null, recoil: 0, shots: 0 };
}
function cannonPivot(c) { return { x: c.body.position.x - c.dir * 4, y: c.body.position.y - 9 }; }
function muzzle(c, ang) {
  var p = cannonPivot(c), a = (ang === undefined ? c.ang : ang) * DEG;
  return { x: p.x + c.dir * Math.cos(a) * 50, y: p.y - Math.sin(a) * 50 };
}
function nearCannon(f) {
  var c = S.cannons[f.team];
  if (!c || c.user || !f.grounded) return null;
  var p = c.body.position;
  if (Math.abs(f.x - p.x) < 62 && Math.abs(f.y - (p.y + 16)) < 46) return c;
  return null;
}
function mountCannon(f, c) {
  c.user = f; f.cannon = c; f.state = 'cannon'; f.sf = 0; f.vx = 0; c.charging = false; f.facing = c.dir;
  sfx('reload');
}
function leaveCannon(f) {
  if (f.siege) { var so = f.siege; so.user = null; so.charging = false; f.siege = null; if (f.state === 'catapult' || f.state === 'ram') { f.state = 'idle'; f.sf = 0; } }
  var c = f.cannon; if (!c) return;
  c.user = null; c.charging = false; f.cannon = null;
  if (f.state === 'cannon') { f.state = 'idle'; f.sf = 0; }
}
function cannonControl(f, inp, dt) {
  var c = f.cannon;
  if (!c) { toNeutral(f); return; }
  var p = c.body.position;
  Body.setPosition(f.body, { x: p.x - c.dir * 42, y: p.y + 16 - f.bh / 2 });
  Body.setVelocity(f.body, { x: 0, y: 0 });
  f.facing = c.dir;
  if (inp.up) c.ang = Math.min(75, c.ang + 1.1 * dt);
  if (inp.down && f.sf > 8) c.ang = Math.max(-5, c.ang - 1.1 * dt);
  if (inp.pl && !c.charging) { c.ammo = AMMOS[(AMMOS.indexOf(c.ammo) + 1) % AMMOS.length]; sfx('tick', 0); }
  if (inp.h && c.cd <= 0) {
    if (!c.charging) { c.charging = true; c.power = 10; c.chDir = 1; }
    c.power += c.chDir * 0.32 * dt;
    if (c.power >= 28) { c.power = 28; c.chDir = -1; }
    if (c.power <= 10) { c.power = 10; c.chDir = 1; }
  } else if (c.charging) {
    c.charging = false; c.lastPow = c.power; fireCannon(c);
  }
  var mvIn = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), cv2 = getV(c.body);
  if (mvIn && !c.charging) {
    var nx = p.x + mvIn * 2.4 * dt;
    if (nx > 40 && nx < W - 40) Body.setVelocity(c.body, { x: mvIn * 2.4, y: cv2.y });
    c.roll = (c.roll || 0) + mvIn * 0.12 * dt;
  } else if (Math.abs(cv2.x) > 0.05 && !c.recoil) Body.setVelocity(c.body, { x: cv2.x * 0.7, y: cv2.y });
  if ((inp.ps || inp.psp) && f.sf > 6) leaveCannon(f);
}
var AMMOS = ['bomb', 'human'], AMMO_NAME = { ball: '일반탄', bomb: '폭탄', human: '인간 포탄' }, AMMO_CD = { ball: 225, bomb: 225, human: 180 };   // 장전 시간 절반 (폭탄 3.75초, 인간 3초)
// 인간 포탄: 대포에 탄 전사가 래그돌로 날아감. 날아가는 동안은 다치지 않고, 부딪힌 블록·왕에게 큰 피해
function fireHuman(c) {
  var f = c.user; if (!f) return;
  var a = c.ang * DEG, m = muzzle(c), pw = c.power;
  leaveCannon(f);
  Body.setPosition(f.body, { x: m.x + c.dir * 8, y: m.y - f.bh * 0.25 }); Body.setVelocity(f.body, { x: 0, y: 0 });
  f.x = f.body.position.x; f.y = f.body.position.y + f.bh / 2; f.pts = worldPts(f);
  ragdollify(f, c.dir * Math.cos(a) * pw, -Math.sin(a) * pw, false);
  f.humanT = 170; S.stats.human++;
  if (f.rag) f.rag.parts.forEach(function (q) { q.frictionAir = 0.001; });
  var cv = getV(c.body); Body.setVelocity(c.body, { x: -c.dir * 0.8, y: cv.y });
  c.recoil = 10; c.cd = AMMO_CD.human; c.shots++;
  for (var i = 0; i < 10; i++) S.parts.push({ k: 'dust', x: m.x, y: m.y, vx: c.dir * Math.cos(a) * rnd(1, 5), vy: -Math.sin(a) * rnd(1, 4), life: 30, max: 30, s: rnd(0.5, 1.0) });
  sfx('cannon', 0); shake(6); mkWord('인간 포탄!', m.x + c.dir * 60, m.y - 80, true);
  S.stats.shots++;
}
function fireCannon(c) {
  if (c.ammo === 'human') { fireHuman(c); return; }
  var bomb = c.ammo !== 'human', a = c.ang * DEG, m = muzzle(c), r = bomb ? 17 : 15;
  var b = S.matter.add.circle(m.x, m.y, r, {
    sleepThreshold: NOSLEEP, density: bomb ? 0.008 : 0.012, frictionAir: 0, friction: 0.3, restitution: bomb ? 0.1 : 0.25,
    collisionFilter: { group: TEAMGROUP[c.team], category: CAT.BALL, mask: CAT.GROUND | CAT.BLOCK | CAT.FIGHTER | CAT.RAG | CAT.BALL | CAT.DEBRIS | CAT.KING | CAT.CANNON | CAT.PROJ }
  });
  Body.setVelocity(b, { x: c.dir * Math.cos(a) * c.power, y: -Math.sin(a) * c.power });
  addBody(b, { kind: 'ball', bomb: bomb, team: c.team, age: 0, rest: 0, trail: [], r: r });
  S.balls.push(b);
  if (c.special) { b.gd[c.special] = true; mkWord(c.special === 'split' ? '분열탄!' : '화염탄!', m.x + c.dir * 60, m.y - 90, false); c.special = null; }
  var cv = getV(c.body);
  Body.setVelocity(c.body, { x: -c.dir * 0.8, y: cv.y });
  c.recoil = 10; c.cd = AMMO_CD[c.ammo]; c.shots++;
  for (var i = 0; i < 10; i++) S.parts.push({ k: 'dust', x: m.x, y: m.y, vx: c.dir * Math.cos(a) * rnd(1, 5) + rnd(-1, 1), vy: -Math.sin(a) * rnd(1, 4) + rnd(-1, 1), life: 30, max: 30, s: rnd(0.5, 1.0) });
  S.parts.push({ k: 'ring', x: m.x, y: m.y, life: 7, max: 7, c: '#ffb030', sc: 0.45 });
  sfx('cannon', 0); shake(5);
  mkWord('펑!', m.x + c.dir * 40, m.y - 50, false);
  S.stats.shots++;
}
function simShot(x, y, vx, vy, n, every) {
  var pts = [];
  for (var i = 0; i < n; i++) {
    vy += GF; x += vx; y += vy;
    if (i % (every || 1) === 0) pts.push(x, y);
    if (y > G + 20 || x < -50 || x > W + 50) break;
  }
  return pts;
}

// ---------------------------------------------------------------- skills (필살기)
var SPAWN = {
  flameRing: function (f) {
    explode(f.x, f.y - 60, 190, { blockDmg: 46, actorDmg: 16, push: 13, team: f.team, ragR: 140, word: '쾅', color: '#ff5a1e' });
  },
  crystalWall: function (f) {
    S.blocks.forEach(function (b) { if (b.gd.mat === 'crystal' && b.gd.owner === f.team && !b.gd.dead) breakBlock(b); });
    var x = clamp(f.x + f.facing * 82, 30, W - 30);
    makeBlock(x, f.y - 86, 26, 170, 'crystal', { isStatic: true, life: 420, owner: f.team });
    for (var i = 0; i < 10; i++) S.parts.push({ k: 'chip', x: x + rnd(-14, 14), y: f.y - rnd(0, 170), vx: rnd(-3, 3), vy: rnd(-6, -1), life: 22, max: 22, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(5, 9), c: '#ffffff' });
    mkWord('결정 방패!', x, f.y - 210, false); sfx('shield');
  },
  frostNova: function (f) {
    var cx = f.x, cy = f.y - 60, R = 230;
    S.actors.forEach(function (a) {
      if (a.team === f.team || a.dead) return;
      var p = a.rag ? a.rag.segs[0].position : { x: a.x, y: a.y - 60 };
      if (Math.hypot(p.x - cx, p.y - cy) < R) { freezeActor(a, 120); damageActor(a, 8); }
    });
    S.blocks.forEach(function (b) { if (!b.gd.dead && Math.hypot(b.position.x - cx, b.position.y - cy) < R) freezeBlock(b, 480); });
    S.parts.push({ k: 'ring', x: cx, y: cy, life: 14, max: 14, c: '#8fd0ff', sc: 1.4 });
    S.parts.push({ k: 'ring', x: cx, y: cy, life: 10, max: 10, c: '#ffffff', sc: 1.0 });
    for (var i = 0; i < 26; i++) { var an = rnd(0, Math.PI * 2), s = rnd(4, 12); S.parts.push({ k: 'chip', x: cx, y: cy, vx: Math.cos(an) * s, vy: Math.sin(an) * s - 3, life: 30, max: 30, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(5, 10), c: '#cfeeff' }); }
    mkWord('빙결!', cx, cy - 150, true); sfx('freeze', 0); sfx('crunch'); shake(6);
  }
};
function freezeActor(a, t) {
  if (a.dead) return;
  a.frozen = t;
  if (!a.isKing && !a.rag) {
    if (a.cannon || a.siege) leaveCannon(a);
    a.frozenPose = actorPose(a); a.state = 'frozen'; a.sf = 0; a.move = null; a.mkey = null;
  }
  if (a.isKing && a.body) { a.body.friction = 0.02; }
  sfx('freeze');
}
function shatterIce(x, y) {
  for (var i = 0; i < 10; i++) S.parts.push({ k: 'chip', x: x + rnd(-20, 20), y: y + rnd(-40, 40), vx: rnd(-6, 6), vy: rnd(-8, -1), life: 24, max: 24, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(5, 9), c: '#cfeeff' });
  sfx('crunch');
}
function explode(x, y, R, o) {
  var hitActors = {};
  wakeAround(x, y, R + 60);
  var kicks = [];
  S.blocks.forEach(function (b) {
    var gd = b.gd; if (gd.dead) return;
    var dx = b.position.x - x, dy = b.position.y - y, d = Math.hypot(dx, dy);
    if (d > R) return;
    var f = Math.max(0.15, 1 - d / R), nx = d < 1 ? 0 : dx / d, ny = d < 1 ? -1 : dy / d;
    ny -= 0.35; var nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    damageBlock(b, o.blockDmg * f); bondDamage(b, o.blockDmg * f * 0.8);
    var P = b.parent; if (P.isStatic || (P === b && gd.dead)) return;
    var J = o.push * f * Math.sqrt(3 / Math.max(b.mass, 1)) * b.mass, k = null;
    for (var i = 0; i < kicks.length; i++) if (kicks[i].P === P) k = kicks[i];
    if (!k) { k = { P: P, jx: 0, jy: 0, t: 0 }; kicks.push(k); }
    k.jx += nx * J; k.jy += ny * J; k.t += ((b.position.x - P.position.x) * ny - (b.position.y - P.position.y) * nx) * J;
  });
  kicks.forEach(function (k) {
    var P = k.P; wake(P); var v = getV(P);
    Body.setVelocity(P, { x: v.x + k.jx / P.mass, y: v.y + k.jy / P.mass });
    if (P.inertia && isFinite(P.inertia)) Body.setAngularVelocity(P, Body.getAngularVelocity(P) + clamp(k.t / P.inertia * 0.5, -0.25, 0.25));
  });
  allBodies().forEach(function (b) {
    var gd = b.gd; if (!gd) return;
    var dx = b.position.x - x, dy = b.position.y - y, d = Math.hypot(dx, dy);
    if (d > R) return;
    var f = Math.max(0.15, 1 - d / R);
    var nx = d < 1 ? 0 : dx / d, ny = d < 1 ? -1 : dy / d;
    ny -= 0.35; var nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    var kick = function (mul) { wake(b); var v = getV(b); Body.setVelocity(b, { x: v.x + nx * mul, y: v.y + ny * mul }); };
    if (gd.kind === 'block' || gd.kind === 'cluster') {
      return;
    } else if (gd.kind === 'debris' || gd.kind === 'ball') {
      if (!b.isStatic) kick(o.push * f * 1.2);
    } else if (gd.kind === 'cannon' || gd.kind === 'ram' || gd.kind === 'catapult') {
      kick(o.push * f * 0.25);
    } else if (gd.kind === 'fighter' || gd.kind === 'king' || gd.kind === 'rag') {
      var a = gd.actor;
      if (a.team === o.team) return;
      if (gd.kind === 'rag') kick(o.push * f * 1.5);
      if (hitActors[a.id]) return; hitActors[a.id] = true;
      var close = d < (o.ragR || 0);
      if (gd.kind !== 'rag' && guarding(a) && !close) { damageActor(a, o.actorDmg * f * 0.3); fxBlock(a.x, a.y - 60); return; }
      damageActor(a, o.actorDmg * f, { ragdoll: close, vx: nx * o.push * f * 1.3, vy: ny * o.push * f * 1.3 - 3 });
      if (!close && !a.dead && !a.isKing && a.state !== 'rag' && a.state !== 'frozen') {
        if (a.cannon || a.siege) leaveCannon(a);
        a.state = 'hit'; a.sf = 0; a.stun = 18; a.vx = nx * o.push * f * 0.8; a.move = null;
      }
    }
  });
  var big = !o.small;
  S.parts.push({ k: 'blast', x: x, y: y, life: big ? 16 : 11, max: big ? 16 : 11, sc: R / 160 });
  S.parts.push({ k: 'ring', x: x, y: y, life: 12, max: 12, c: o.color || '#ff5a1e', sc: R / 150 });
  for (var i = 0; i < (big ? 30 : 14); i++) {
    var an = rnd(0, Math.PI * 2), sp = rnd(4, 16) * R / 150;
    S.parts.push({ k: Math.random() < 0.6 ? 'spark' : 'dust', x: x, y: y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 2, life: 22, max: 22, c: o.color || '#ff7a1e', w: rnd(3, 6), s: rnd(0.5, 1.1) });
  }
  if (o.word) mkWord(o.word, x, y - R * 0.8, big);
  sfx(big ? 'boom' : 'boom_s', 0.02); shake(big ? 12 : 5);
  if (big) hitstop(4);
}

/*@@CHARS2@@*/
/*@@DEFENSE@@*/
// ---------------------------------------------------------------- fighter update
function requested(f, inp) {
  var air = !f.grounded;
  if (inp.psp && f.cdSp <= 0 && !air && f.def.sp) return 'sp';
  if (inp.ps && air && f.def.airSp) { var ak = f.def.airSp(f, inp); if (ak && f.def[ak] && !(f.cdK[ak] > 0)) return ak; }
  if (inp.ps && !air) { var sk = inp.up ? 'us' : inp.down ? 'ds' : 's'; if (!f.def[sk]) sk = 's'; if (f.def[sk] && !(f.cdK[sk] > 0)) return sk; }
  if (inp.ph) return air ? 'jh' : 'h';
  if (inp.pl) return air ? 'jl' : 'l';
  return null;
}
function startMove(f, key) {
  var mv = f.def[key];
  if (key === 'l') f.chainN++; else f.chainN = 0;
  f.state = 'attack'; f.sf = 0; f.move = mv; f.mkey = key; f.mf = 0; f.hitSet = {}; f.hitConfirm = false; f.spawned = false; f.trail = [];
  f.altAnim = !!mv.anim2 && f.chainN % 2 === 0;
  if (key === 'sp') f.cdSp = mv.cd;
  if (mv.cd && key !== 'sp') f.cdK[key] = mv.cd;
  f.riseDone = {}; f.multiI = -1;
  if (!mv.air) f.vx = 0;
  if (mv.startSfx) sfx(mv.startSfx);
  if (mv.voice) voice(mv.voice);
  if (mv.super) { mkWord(mv.title + '!', f.x, f.y - 250, true); shake(5); sfx('select', 0); S.parts.push({ k: 'ring', x: f.x, y: f.y - 70, life: 14, max: 14, c: f.def.hud, sc: 1.2 }); }
}
function tryAttack(f, inp) { var r = requested(f, inp); if (!r) return false; startMove(f, r); return true; }
function runMove(f, inp, dt) {
  var mv = f.move, mf = f.mf;
  if (mv.vx) {
    var moved = false;
    for (var i = 0; i < mv.vx.length; i++) if (mf >= mv.vx[i][0] && mf < mv.vx[i][1]) { f.vx = mv.vx[i][2] * f.facing; moved = true; }
    if (!moved && f.grounded) f.vx *= Math.pow(0.6, dt);
  } else if (f.grounded) f.vx *= Math.pow(0.6, dt);
  if (mv.invul && mf >= mv.invul[0] && mf < mv.invul[1]) f.invul = Math.max(f.invul, 2);
  if (mv.rises) for (var ri = 0; ri < mv.rises.length; ri++) if (mf >= mv.rises[ri][0] && !f.riseDone[ri]) { f.riseDone[ri] = 1; f.riseV = mv.rises[ri][1]; }
  if (mv.hover && mf >= mv.hover[0] && mf < mv.hover[1]) f.hoverNow = true;
  if (mv.jet && mf >= mv.jet[0] && mf < mv.jet[1] && S.frame % 2 === 0) S.parts.push({ k: 'flame', x: f.x - f.facing * 6 + rnd(-4, 4), y: f.y - 4, vx: rnd(-1, 1), vy: rnd(1, 3), life: 14, max: 14, c: Math.random() < 0.5 ? '#ffd23c' : '#ff6a1e', s: rnd(8, 12) });
  if (mv.phase && !f.phased) { f.phased = true; f.body.collisionFilter = { group: f.body.collisionFilter.group, category: CAT.FIGHTER, mask: actorFilter(f).mask & ~CAT.FIGHTER & ~CAT.KING }; }
  if (mv.spawn && !f.spawned && mf >= mv.spawn.f) { f.spawned = true; SPAWN[mv.spawn.fn](f); }
  if (mv.multi) {
    var wi = -1; for (var mi = 0; mi < mv.multi.length; mi++) if (mf >= mv.multi[mi][0] && mf < mv.multi[mi][1]) wi = mi;
    if (wi >= 0) { if (f.multiI !== wi) { f.multiI = wi; f.hitSet = {}; } checkMelee(f, (mv.parts && mv.parts[wi]) || mv); }
  } else if (mv.hit && mf >= mv.hit[0] && mf < mv.hit[1]) checkMelee(f);
  if (f.state !== 'attack') return;
  if (f.hitConfirm && mv.chain && mf >= mv.cancel) {
    var r = requested(f, inp);
    if (r && mv.chain.indexOf(r) >= 0 && !(r === 'l' && f.chainN >= 3)) { startMove(f, r); return; }
  }
  f.mf += dt;
  if (f.mf >= mv.total) { if (mv.air && !f.grounded) { f.move = null; setState(f, 'jump'); } else toNeutral(f); }
  else if (mv.air && f.grounded && f.mf > 4) { if (mv.landFn) SPAWN[mv.landFn](f); sfx('land'); toNeutral(f); }
}
function moveBox(f, mv) {
  var b = (mv || f.move).box, k = f.k;
  return f.facing === 1 ? [f.x + b[0] * k, f.y + b[1] * k, b[2] * k, b[3] * k] : [f.x - (b[0] + b[2]) * k, f.y + b[1] * k, b[2] * k, b[3] * k];
}
function checkMelee(f, mvo) {
  var mv = mvo || f.move, box = moveBox(f, mv);
  var bounds = { min: { x: box[0], y: box[1] }, max: { x: box[0] + box[2], y: box[1] + box[3] } };
  var cand = Query.region(allBodies(), bounds).filter(function (b) { return b.gd && b.gd.kind !== 'block' && b.gd.kind !== 'cluster'; })
    .concat(S.blocks.filter(function (b) { return !b.gd.dead && M.Bounds.overlaps(b.bounds, bounds); }));
  cand.forEach(function (b) {
    if (f.hitSet[b.id] || !b.gd) return; f.hitSet[b.id] = 1;
    var gd = b.gd;
    var hx = clamp(b.position.x, box[0], box[0] + box[2]), hy = clamp(b.position.y, box[1], box[1] + box[3]);
    if (gd.kind === 'fighter' || gd.kind === 'king') {
      if (gd.actor.team === f.team || gd.actor === f) return;
      if (meleeHitActor(f, gd.actor, mv, hx, hy) !== 'none') f.hitConfirm = true;
    } else if (gd.kind === 'rag') {
      var a = gd.actor; if (a.team === f.team || f.hitSet['a' + a.id]) return;
      f.hitSet['a' + a.id] = 1;
      a.rag.parts.forEach(function (p) { var v = getV(p); Body.setVelocity(p, { x: v.x + f.facing * mv.push * 1.4, y: v.y - mv.push * 1.1 }); });
      if (!a.dead) damageActor(a, mv.dmg * 0.5);
      a.ragT = Math.min(a.ragT, 40);
      f.hitConfirm = true; hitstop(mv.stop); fxHit(hx, hy, mv.word, false); sfx(mv.sfx);
    } else if (gd.kind === 'block') {
      damageBlock(b, mv.blockDmg); bondDamage(b, mv.blockDmg * 0.6);
      var P2 = b.parent;
      if (!P2.isStatic && !(P2 === b && gd.dead)) { wake(P2); var v2 = getV(P2), pm = mv.push / Math.sqrt(Math.max(b.mass, 0.5)) * b.mass / P2.mass; Body.setVelocity(P2, { x: v2.x + f.facing * pm, y: v2.y - pm * 0.3 }); }
      f.hitConfirm = true;
      for (var i = 0; i < 6; i++) S.parts.push({ k: 'spark', x: hx, y: hy, vx: rnd(-6, 6), vy: rnd(-7, 2), life: 12, max: 12, c: '#ffb41e', w: rnd(2, 4) });
      sfx(MAT[gd.mat].sfx, 0.05); hitstop(2);
    } else if (gd.kind === 'ball') {
      wake(b); var v3 = getV(b), sp = Math.max(spd(v3), 15);
      Body.setVelocity(b, { x: f.facing * sp * 0.92, y: -sp * 0.35 });
      gd.team = f.team; b.collisionFilter.group = TEAMGROUP[f.team];
      mkWord('받아치기!', hx, hy - 60, false); sfx('clang'); hitstop(6); f.hitConfirm = true;
    } else if (gd.kind === 'debris') {
      wake(b); var v4 = getV(b); Body.setVelocity(b, { x: v4.x + f.facing * mv.push * 1.5, y: v4.y - 3 });
    }
  });
}
function checkGround(a) {
  var b = a.body, x = b.position.x, fy = b.position.y + a.bh / 2 + 3, sol = S.solids;
  var xs = [x - a.bw / 2 + 5, x, x + a.bw / 2 - 5];
  for (var i = 0; i < 3; i++) {
    var hits = Query.point(sol, { x: xs[i], y: fy });
    for (var j = 0; j < hits.length; j++) if (hits[j] !== b) return true;
  }
  return false;
}
function updateFighter(f, inp, dt) {
  f.sf += dt;
  if (f.invul > 0) f.invul -= dt;
  if (f.flash > 0) f.flash -= dt;
  if (f.cdS > 0) f.cdS -= dt;
  if (f.cdSp > 0) f.cdSp -= dt;
  statusTick(f, dt);
  for (var ck in f.cdK) if (f.cdK[ck] > 0) f.cdK[ck] -= dt;
  if (f.phased && !(f.state === 'attack' && f.move && f.move.phase)) { f.phased = false; if (f.body) f.body.collisionFilter = actorFilter(f); }
  if (f.impactCd > 0) f.impactCd -= dt;
  if (f.humanT > 0) { f.humanT -= dt; if (f.rag && S.frame % 2 === 0) { var tp = f.rag.segs[0].position; S.parts.push({ k: 'dust', x: tp.x, y: tp.y, vx: 0, vy: 0, life: 16, max: 16, s: 0.5 }); } if (f.humanT <= 0 && f.rag) f.rag.parts.forEach(function (q) { q.frictionAir = 0.012; }); }
  if (f.frozen > 0) { f.frozen -= dt; if (f.frozen <= 0) { f.frozen = 0; if (f.state === 'frozen') { shatterIce(f.x, f.y - 60); toNeutral(f); } } }
  if (f.state === 'rag') { updateRag(f, dt); return; }
  f.x = f.body.position.x; f.y = f.body.position.y + f.bh / 2;
  var v = getV(f.body);
  f.grounded = checkGround(f) && v.y > -1.5;
  var dirIn = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), vy = v.y;
  switch (f.state) {
    case 'idle': case 'walk': case 'guard':
      if (f.state !== 'guard' || !inp.down) f.comboTaken = 0;
      if (tryAttack(f, inp)) break;
      if (inp.pdown) { var ns = nearSiege(f); if (ns) { if (ns.k === 'cannon') mountCannon(f, ns.o); else mountSiege(f, ns.o); return; } }
      if (inp.up && f.grounded) { setState(f, 'jump'); vy = f.def.jump; f.vx = dirIn * f.def.walk; if (dirIn) f.facing = dirIn; sfx('jump'); break; }
      if (!f.grounded) { setState(f, 'jump'); break; }
      if (inp.down) { setState(f, 'guard'); f.vx = 0; break; }
      if (dirIn) { setState(f, 'walk'); f.facing = dirIn; f.vx = dirIn * f.def.walk; } else { setState(f, 'idle'); f.vx = 0; }
      break;
    case 'jump':
      if (tryAttack(f, inp)) break;
      if (dirIn) f.facing = dirIn;
      f.vx = lerp(f.vx, dirIn * f.def.walk, Math.min(1, 0.14 * dt));
      if (f.grounded && f.sf > 4) { sfx('land'); toNeutral(f); }
      break;
    case 'attack': runMove(f, inp, dt); break;
    case 'hit': f.vx *= Math.pow(0.85, dt); if (f.sf >= f.stun) toNeutral(f); break;
    case 'getup': f.vx = 0; if (f.sf >= 18) toNeutral(f); break;
    case 'cannon': cannonControl(f, inp, dt); return;
    case 'catapult': catapultControl(f, inp, dt); return;
    case 'ram': ramControl(f, inp, dt); return;
    case 'frozen': Body.setVelocity(f.body, { x: v.x * Math.pow(0.992, dt), y: v.y }); return;
    case 'win': f.vx = 0; break;
  }
  if (f.state === 'rag') return;
  if (f.riseV) { if (f.state === 'attack') vy = f.riseV; f.riseV = 0; }
  if (f.hoverNow) { f.hoverNow = false; if (f.state === 'attack') vy = Math.min(vy, 0.5); }
  Body.setVelocity(f.body, { x: f.vx * (f.slowT > 0 ? 0.55 : 1), y: vy });
}
function updateKing(k, dt) {
  if (k.flash > 0) k.flash -= dt;
  if (k.flinch > 0) k.flinch -= dt;
  if (k.impactCd > 0) k.impactCd -= dt;
  if (k.invul > 0) k.invul -= dt;
  if (k.frozen > 0) { k.frozen -= dt; if (k.frozen <= 0 && k.body) { k.frozen = 0; k.body.friction = 0.6; } }
  if (k.state === 'rag') { updateRag(k, dt); return; }
  k.x = k.body.position.x; k.y = k.body.position.y + k.bh / 2;
  if (k.y > H + 200 || k.x < -100 || k.x > W + 100) { k.hp = 0; die(k, 0, 0); }
  var o = S.def ? defThreat() : S.fighters[1 - k.team];
  k.facing = o && o.x < k.x ? -1 : 1;
}

// ---------------------------------------------------------------- impacts (충격량 데미지)
function onCollision(ev) {
  var pairs = ev.pairs;
  for (var i = 0; i < pairs.length; i++) {
    var pr = pairs[i], a = pr.bodyA.gd ? pr.bodyA : pr.bodyA.parent, b = pr.bodyB.gd ? pr.bodyB : pr.bodyB.parent;
    if (!a.gd || !b.gd) continue;
    var ka = a.gd.kind, kb = b.gd.kind;
    if ((ka === 'ground' || ka === 'wall') && (kb === 'ground' || kb === 'wall')) continue;
    var va = getV(a.parent), vb = getV(b.parent), n = pr.collision.normal;
    var rel = Math.abs((va.x - vb.x) * n.x + (va.y - vb.y) * n.y);
    var sp0 = pr.collision.supports && pr.collision.supports[0];
    S.impacts.push({ a: a, b: b, relN: rel, va: va, vb: vb, x: sp0 ? sp0.x : (a.position.x + b.position.x) / 2, y: sp0 ? sp0.y : (a.position.y + b.position.y) / 2 });
  }
}
function processImpacts() {
  var list = S.impacts; S.impacts = [];
  for (var i = 0; i < list.length; i++) { var im = list[i]; side(im.a, im.b, im.vb, im); side(im.b, im.a, im.va, im); }
}
function side(self, other, ov, im) {
  var g = self.gd, og = other.gd; if (!g || g.dead) return;
  switch (g.kind) {
    case 'pbomb': if (og.kind === 'block') g.hitBlock = other; return;
    case 'block': {
      if (og.kind === 'fighter' || og.kind === 'king') return;
      if (og.kind === 'ram') {
        var ro = og.ref, rsp = Math.abs(ov.x);
        if (rsp < 1.8 || (self.position.x - other.position.x) * ov.x <= 0 || ro.hitCd > 0) return;
        ro.hitCd = 10;
        var rd = (rsp - 1.2) * 16;
        Body.setVelocity(other, { x: -sgn(ov.x) * Math.max(2.4, Math.min(3.5, rsp * 0.55)), y: ov.y });   // 쿵 하고 튕겨 나옴
        damageBlock(self, rd); bondDamage(self, rd * 1.2); sfx(MAT[g.mat].sfx, 0.05); S.stats.ram++;
        if (rd > 40 && S.frame - (S.lastRam || -99) > 20) { S.lastRam = S.frame; fxHit(im.x, im.y, '들이받기!', false); shake(5); }
        return;
      }
      var thr = MAT[g.mat].thr; if (im.relN < thr) return;
      var mterm = other.isStatic ? Math.min(self.mass, 8) * 0.6 : og.kind === 'rag' ? (og.actor.humanT > 0 ? 7 : Math.min(other.mass, 2)) : Math.min(other.mass, 10);
      var dmg = (im.relN - thr * 0.5) * mterm * 0.55;
      if (og.kind === 'ball') S.stats.ballHits++;
      damageBlock(self, dmg); bondDamage(self, dmg * 0.9);
      if (dmg > 6) {
        sfx(MAT[g.mat].sfx, 0.06);
        if (dmg > 14) S.parts.push({ k: 'dust', x: im.x, y: im.y, vx: rnd(-1, 1), vy: rnd(-1.5, 0), life: 18, max: 18, s: rnd(0.4, 0.7) });
      }
      break;
    }
    case 'ball':
      if (og.kind !== 'ground' && og.kind !== 'wall') g.hit = true;   // 땅·벽 말고 무언가에 맞음
      if (g.fire && (g.fireN || 0) < 4 && im.relN > 2) { g.fireN = (g.fireN || 0) + 1; igniteAround(im.x, im.y, og.kind === 'block' ? 80 : 60); }
      if (g.bomb && g.age > 2 && !g.exploded) {
        g.exploded = true;
        if (g.small) explode(self.position.x, self.position.y, 100, { blockDmg: 55, actorDmg: 20, push: 11, team: -1, ragR: 70, word: '쾅', color: '#ff5a1e', small: true });
        else explode(self.position.x, self.position.y, 150, { blockDmg: 95, actorDmg: 34, push: 15, team: -1, ragR: 110, word: '콰광!', color: '#ff5a1e' });
        killBall(self);
      } else if (im.relN > 7) sfx('thud', 0.08);
      break;
    case 'fighter': case 'king': impactActor(g.actor, other, ov, im, false); break;
    case 'rag': impactActor(g.actor, other, ov, im, true); break;
  }
}
function impactActor(a, other, ov, im, isRagPart) {
  if (a.dead || a.impactCd > 0 || a.invul > 0) return;
  var og = other.gd || {};
  if (og.kind === 'rag' && og.actor === a) return;
  if (isRagPart && a.humanT > 0) return;
  var osp = spd(ov), dmg = 0;
  var mover = og.kind === 'ball' || og.kind === 'block' || og.kind === 'debris' || og.kind === 'rag' || og.kind === 'cannon' || og.kind === 'ram' || og.kind === 'catapult';
  if (mover && osp > 4.5) dmg = im.relN * Math.min(other.mass, 10) * 0.3;
  if (og.kind === 'debris') dmg *= 0.5;
  if (og.kind === 'rag') dmg *= og.actor.humanT > 0 ? 2.2 : 0.6;
  if (isRagPart && (other.isStatic || og.kind === 'block') && im.relN > 11) dmg = Math.max(dmg, (im.relN - 11) * 1.4);
  if (dmg < 2.5) return;
  a.impactCd = 8;
  var k = Math.min(osp, 20) * 0.45, nl = osp || 1;
  var big = dmg >= 14;
  damageActor(a, dmg, { ragdoll: big, vx: ov.x / nl * k, vy: ov.y / nl * k - 3, physicsDid: isRagPart });
  if (big) {
    fxHit(im.x, im.y, og.kind === 'ball' ? '쾅' : '쿵!', true);
    hitstop(5); shake(8);
    if (a.isKing && S.phase === 'fight' && !a.dead) slowmo(0.45, 22, a);
    if (og.kind === 'ball') S.stats.ballActor++;
  } else if (dmg > 5) { sfx('punch', 0.06); }
}
function killBall(b) { if (b.gd.dead) return; b.gd.dead = true; S.matter.world.remove(b); }

// ---------------------------------------------------------------- effects
function hitstop(n) { S.hitstop = Math.max(S.hitstop, n); }
function shake(px) { S.cameras.main.shake(Math.min(420, 60 + px * 16), Math.min(0.02, px / 1300)); }
function slowmo(ts, frames, focus) {
  S.ts = ts; S.slowT = frames;
  if (focus) { var cam = S.cameras.main, p = focus.rag ? focus.rag.segs[0].position : { x: focus.x, y: focus.y - 50 }; cam.pan(clamp(p.x, 700, W - 700), clamp(p.y, 420, H - 420), 160, 'Sine.easeOut', true); cam.zoomTo(1.18, 160, 'Sine.easeOut', true); S.camBack = frames + 10; }
}
function mkWord(text, x, y, big) {
  if (!S || S.words.length > 14) return;
  var st = WSTYLE[text] || ['#ffffff', '#000000'];
  var w = new OText(S, clamp(x, 140, W - 140), clamp(y, 160, H - 120), big ? 74 : 54, st[0], st[1]);
  S.uiCam.ignore([w.back, w.front]); w.setDepth(20);
  S.words.push({ o: w, t: 0, max: 30, rot: rnd(-0.2, 0.2) });
}
function fxHit(x, y, word, big) {
  var n = big ? 22 : 12;
  for (var i = 0; i < n; i++) {
    var a = rnd(0, Math.PI * 2), sp = rnd(5, 15) * (big ? 1.3 : 1);
    if (Math.random() < 0.65) S.parts.push({ k: 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 3, life: 16, max: 16, c: '#ffb41e', w: rnd(2, 5) });
    else S.parts.push({ k: 'dust', x: x, y: y, vx: Math.cos(a) * sp * 0.4, vy: Math.sin(a) * sp * 0.4 - 1, life: 20, max: 20, s: rnd(0.4, 0.8) });
  }
  S.parts.push({ k: 'ring', x: x, y: y, life: 8, max: 8, sc: 0.5 });
  if (big) S.lines.push({ x: x, y: y, t: 0, max: 9, seed: Math.floor(rnd(1, 99999)) });
  if (word) { var side2 = x > W / 2 ? -1 : 1; mkWord(word, x + side2 * rnd(50, 90), y - rnd(50, 90), big); }
}
function fxBlock(x, y) {
  for (var i = 0; i < 8; i++) { var a = rnd(0, Math.PI * 2), s = rnd(4, 9); S.parts.push({ k: 'spark', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 10, max: 10, c: '#9ad8ff', w: 3 }); }
  S.parts.push({ k: 'ring', x: x, y: y, life: 6, max: 6, c: '#9ad8ff', sc: 0.4 });
  mkWord('막기!', x, y - 60, false);
}
function updateFx(dt) {
  S.parts.forEach(function (p) {
    p.life -= dt;
    if (p.k === 'spark') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.6 * dt; p.vx *= Math.pow(0.96, dt); }
    else if (p.k === 'dust') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(0.9, dt); p.vy *= Math.pow(0.9, dt); }
    else if (p.k === 'chip') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.6 * dt; p.rot += p.sp * dt; if (p.y > G - 3) { p.y = G - 3; p.vy *= -0.3; p.vx *= 0.6; } }
    else if (p.k === 'flame') { p.x += p.vx * dt; p.y += p.vy * dt; }
  });
  S.parts = S.parts.filter(function (p) { return p.life > 0; });
  if (S.parts.length > 500) S.parts.splice(0, S.parts.length - 500);
  S.lines.forEach(function (l) { l.t += dt; }); S.lines = S.lines.filter(function (l) { return l.t < l.max; });
}
function updateWords() {
  S.words.forEach(function (w) {
    w.t++;
    var sc = w.t < 4 ? 1.7 - 0.7 * (w.t / 4) : 1 + 0.004 * (w.t - 4);
    var al = w.t < w.max - 7 ? 1 : (w.max - w.t) / 7;
    w.o.setScale(sc).setAlpha(al).setRotation(w.rot);
    if (w.t >= w.max) w.o.destroy();
  });
  S.words = S.words.filter(function (w) { return w.t < w.max; });
}

// ---------------------------------------------------------------- outlined text (본판 outlinedText를 Phaser 텍스트 두 겹으로)
function OText(scene, x, y, size, fill, stroke, align) {
  var base = { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color: fill, align: 'center' };
  this.back = scene.add.text(x, y, '', Object.assign({}, base, { stroke: '#000000', strokeThickness: Math.max(3, Math.round(size / 4.2)) }));
  this.front = scene.add.text(x, y, '', Object.assign({}, base, { stroke: stroke, strokeThickness: Math.max(2, Math.round(size / 8.5)) }));
  var ox = align === 'left' ? 0 : align === 'right' ? 1 : 0.5;
  this.back.setOrigin(ox, 0.5); this.front.setOrigin(ox, 0.5);
  this.s = null;
}
OText.prototype.set = function (s) { s = String(s); if (this.s !== s) { this.s = s; this.back.setText(s); this.front.setText(s); } return this; };
OText.prototype.setPos = function (x, y) { this.back.setPosition(x, y); this.front.setPosition(x, y); return this; };
OText.prototype.setScale = function (s) { this.back.setScale(s); this.front.setScale(s); return this; };
OText.prototype.setAlpha = function (a) { this.back.setAlpha(a); this.front.setAlpha(a); return this; };
OText.prototype.setRotation = function (r) { this.back.setRotation(r); this.front.setRotation(r); return this; };
OText.prototype.setVisible = function (v) { this.back.setVisible(v); this.front.setVisible(v); return this; };
OText.prototype.setDepth = function (d) { this.back.setDepth(d); this.front.setDepth(d + 0.1); return this; };
OText.prototype.setFill = function (c) { this.front.setColor(c); this.back.setColor(c); return this; };
OText.prototype.destroy = function () { this.back.destroy(); this.front.destroy(); };

// ---------------------------------------------------------------- drawing helpers (Graphics)
var STICK_LINES = [[2, 10], [10, 12], [0, 18], [18, 20], [0, 2], [0, 14], [14, 16], [2, 6], [6, 8]];
var STICK_JOINTS = [0, 2, 6, 8, 10, 12, 14, 16, 18, 20];
function drawStick(g, p, col, lw, headR, alpha) {
  var c = C(col), a = alpha === undefined ? 1 : alpha;
  g.lineStyle(lw, c, a);
  for (var i = 0; i < STICK_LINES.length; i++) { var q = STICK_LINES[i]; g.lineBetween(p[q[0]], p[q[0] + 1], p[q[1]], p[q[1] + 1]); }
  g.fillStyle(c, a);
  for (var j = 0; j < STICK_JOINTS.length; j++) g.fillCircle(p[STICK_JOINTS[j]], p[STICK_JOINTS[j] + 1], lw / 2);
  g.fillStyle(0xffffff, a); g.fillCircle(p[4], p[5], headR);
  g.lineStyle(lw, c, a); g.strokeCircle(p[4], p[5], headR);
}
function drawWeapon(g, p, w, k) {
  var ex = p[6], ey = p[7], hx = p[8], hy = p[9], dx = hx - ex, dy = hy - ey, L = Math.hypot(dx, dy) || 1;
  dx /= L; dy /= L; var nx = -dy, ny = dx;
  function Q(a, b) { return { x: hx + dx * a * k + nx * b * k, y: hy + dy * a * k + ny * b * k }; }
  function line(a, b, w2, col) { var A = Q(a[0], a[1]), B = Q(b[0], b[1]); g.lineStyle(w2 * k, col, 1); g.lineBetween(A.x, A.y, B.x, B.y); }
  function poly(pts, fill, stroke, lw) { var P2 = pts.map(function (q) { return Q(q[0], q[1]); }); g.fillStyle(fill, 1); g.fillPoints(P2, true); if (stroke !== null) { g.lineStyle(lw * k, stroke, 1); g.strokePoints(P2, true, true); } }
  if (w === 'sword') {
    line([-26, 0], [8, 0], 8, 0x1a1a1a); line([10, 24], [10, -24], 8, 0x1a1a1a);
    poly([[14, 12], [173, 12], [205, 0], [173, -12], [14, -12]], 0x5c0e12, 0x111111, 3);
    for (var s = 42; s < 171; s += 34) poly([[s + 11, 0], [s, 6], [s - 11, 0], [s, -6]], 0xe3262b, null, 0);
  } else if (w === 'crystal') {
    poly([[0, 0], [70, 18], [190, 0], [70, -18]], 0xffffff, 0x111111, 4);
    line([20, 0], [170, 0], 2, 0x111111);
  } else if (w === 'bolt') {
    var zz = [[0, 0], [40, -14], [62, 10], [104, -12], [128, 8], [170, -4]].map(function (q) { return Q(q[0], q[1]); });
    g.lineStyle(12 * k, 0xffe23c, 0.4); g.strokePoints(zz, false); g.lineStyle(5 * k, 0xffffff, 1); g.strokePoints(zz, false);
  } else if (w === 'spear') {
    line([-70, 0], [168, 0], 9, 0x0a2a6e); line([-70, 0], [168, 0], 5, 0x6fb4e8);
    poly([[158, 12], [228, 0], [158, -12], [148, 0]], 0xdff4ff, 0x0a2a6e, 3);
    poly([[60, 7], [74, 0], [60, -7], [46, 0]], 0xdff4ff, 0x0a2a6e, 2);
  }
}
function weaponTip(p, w, k) {
  var ex = p[6], ey = p[7], hx = p[8], hy = p[9], dx = hx - ex, dy = hy - ey, L = Math.hypot(dx, dy) || 1;
  dx /= L; dy /= L; var len = (w === 'sword' ? 205 : w === 'spear' ? 228 : 190) * k;
  return [hx + dx * len, hy + dy * len, hx + dx * 55 * k, hy + dy * 55 * k];
}
function drawFigureAt(g, poseName, x, y, s, col, facing, wpn, outline, def) {
  var pose = PO[poseName], pts = [x, y - pose.hy * s];
  for (var i = 0; i < 20; i += 2) pts.push(x + pose.p[i] * facing * s, y - pose.hy * s + pose.p[i + 1] * s);
  if (outline) drawStick(g, pts, '#ffffff', 17 * s, 28 * s + 5 * s);
  drawStick(g, pts, col, 9 * s, 28 * s);
  if (def && def.look === 'enemy') drawEnemyLook(g, { isEnemy: true, def: def, facing: facing, shield: def.shield || 0, maxHits: Infinity, rag: null }, pts, s, 1);
  else if (def && def.look) drawLook(g, { def: def, facing: facing, state: 'win', id: 0 }, pts, s, 1);
  if (wpn) drawWeapon(g, pts, wpn, s);
}
function drawBlock(g, b) {
  var gd = b.gd, m = MAT[gd.mat], v = b.vertices;
  var fill = gd.frozen > 0 ? 0xd6f1ff : C(m.fill);
  if (gd.hitT > 0) fill = 0xffffff;
  g.fillStyle(fill, 1); g.fillPoints(v, true);
  var ang = partAngle(b), cx = b.position.x, cy = b.position.y, ca = Math.cos(ang), sa = Math.sin(ang);
  function Lp(lx, ly) { return { x: cx + lx * ca - ly * sa, y: cy + lx * sa + ly * ca }; }
  function ln(x1, y1, x2, y2) { var A = Lp(x1, y1), B = Lp(x2, y2); g.lineBetween(A.x, A.y, B.x, B.y); }
  var w = gd.w / 2, h = gd.h / 2;
  if (gd.mat === 'wood') {
    g.lineStyle(1.5, 0x9a6a3a, 1);
    if (gd.w >= gd.h) { ln(-w + 4, -h / 3, w - 4, -h / 3); if (gd.h > 12) ln(-w + 6, h / 3, w - 8, h / 3); }
    else { ln(-w / 3, -h + 4, -w / 3, h - 4); if (gd.w > 12) ln(w / 3, -h + 6, w / 3, h - 8); }
  } else if (gd.mat === 'stone') {
    g.fillStyle(0xa9a59a, 1); var r = seeded(gd.seed);
    for (var i = 0; i < 3; i++) { var P1 = Lp((r() - 0.5) * gd.w * 0.7, (r() - 0.5) * gd.h * 0.7); g.fillCircle(P1.x, P1.y, 1.6); }
  } else if (gd.mat === 'iron') {
    g.fillStyle(0x3a4048, 1);
    [[-w + 6, -h + 5], [w - 6, -h + 5], [-w + 6, h - 5], [w - 6, h - 5]].forEach(function (q) { var P2 = Lp(q[0], q[1]); g.fillCircle(P2.x, P2.y, 2.2); });
    g.lineStyle(2, 0xa8b2be, 1); ln(-w + 4, -h + 2.5, w - 4, -h + 2.5);
  } else if (gd.mat === 'crystal') {
    g.lineStyle(3, 0x111111, 1);
    [-h * 0.6, -h * 0.2, h * 0.2, h * 0.6].forEach(function (yy) { var A = Lp(0, yy - 9), B = Lp(w * 0.6, yy), C2 = Lp(0, yy + 9), D = Lp(-w * 0.6, yy); g.strokePoints([A, B, C2, D], true, true); });
  }
  var ratio = gd.hp / gd.max;
  if (ratio < 0.7) {
    g.lineStyle(2, 0x111111, 1);
    var rr = seeded(gd.seed + 7), n = ratio < 0.4 ? 3 : 1;
    for (var c = 0; c < n; c++) {
      var x = (rr() - 0.5) * gd.w, y = -h, pts = [Lp(x, y)];
      for (var s = 0; s < 3; s++) { x += (rr() - 0.5) * gd.w * 0.5; y += gd.h / 3 * (0.5 + rr() * 0.6); pts.push(Lp(clamp(x, -w, w), clamp(y, -h, h))); }
      for (var t = 0; t < pts.length - 1; t++) g.lineBetween(pts[t].x, pts[t].y, pts[t + 1].x, pts[t + 1].y);
    }
  }
  if (gd.frozen > 0) { g.lineStyle(2, 0xffffff, 0.9); ln(-w + 3, -h + 3, w - 3, -h + 3); }
  if (gd.burn > 0) { g.fillStyle(0xff5a1e, 0.25 + 0.15 * Math.sin(S.frame * 0.3 + gd.seed)); g.fillPoints(v, true); }
  g.lineStyle(gd.mat === 'crystal' ? 4 : 3, C(m.stroke), 1); g.strokePoints(v, true, true);
}
function drawCannon(g, c, showAim) {
  var p = c.body.position, d = c.dir, a = c.ang * DEG, pv = cannonPivot(c);
  var bx = d * Math.cos(a), by = -Math.sin(a), nx = -by, ny = bx;
  var rc = c.recoil * 0.9;
  function B(t, s) { return { x: pv.x + bx * (t - rc) + nx * s, y: pv.y + by * (t - rc) + ny * s }; }
  // 바퀴와 받침
  g.fillStyle(0x6a4020, 1); g.fillPoints(c.body.vertices, true); g.lineStyle(3, 0x111111, 1); g.strokePoints(c.body.vertices, true, true);
  // 포신
  var barrel = [B(-14, 12), B(50, 9), B(50, -9), B(-14, -12)];
  g.fillStyle(0x2a2a2a, 1); g.fillPoints(barrel, true); g.lineStyle(3, 0x111111, 1); g.strokePoints(barrel, true, true);
  var band = [B(38, 10), B(46, 10), B(46, -10), B(38, -10)];
  g.fillStyle(C(S.teamColor[c.team]), 1); g.fillPoints(band, true);
  var m1 = B(50, 0); g.fillStyle(0x111111, 1); g.fillCircle(m1.x, m1.y, 6);
  [-15, 15].forEach(function (ox) { g.fillStyle(0x3a2a1a, 1); g.fillCircle(p.x + ox, p.y + 10, 10); g.lineStyle(3, 0x111111, 1); g.strokeCircle(p.x + ox, p.y + 10, 10); g.fillStyle(0x111111, 1); g.fillCircle(p.x + ox, p.y + 10, 3); });
  // 쿨다운 / 탄 종류
  var ix = p.x, iy = p.y - 46;
  if (c.cd > 0) {
    var tot = AMMO_CD[c.ammo], fr = 1 - clamp(c.cd / tot, 0, 1);
    g.lineStyle(5, 0x000000, 0.25); g.strokeCircle(ix, iy, 11);
    g.lineStyle(5, C(S.teamColor[c.team]), 1); g.beginPath(); g.arc(ix, iy, 11, -Math.PI / 2, -Math.PI / 2 + fr * Math.PI * 2); g.strokePath();
  } else {
    if (c.ammo === 'human') { g.fillStyle(0xffffff, 1); g.fillCircle(ix, iy, 9); g.lineStyle(3, C(S.teamColor[c.team]), 1); g.strokeCircle(ix, iy, 9); }
    else { if (c.ammo === 'bomb') { g.fillStyle(0xd02a1a, 1); g.fillCircle(ix, iy, 9); } else { g.fillStyle(0x222222, 1); g.fillCircle(ix, iy, 8); }
    g.lineStyle(2, 0x111111, 1); g.strokeCircle(ix, iy, c.ammo === 'bomb' ? 9 : 8); }
  }
  // 힘 게이지 (발사 키를 누르고 있을 때만)
  if (c.charging) drawGauge(g, p.x, p.y - 158, clamp((c.power - 10) / 18, 0, 1));
}
function drawActor(g, a) {
  var pts = a.rag ? ragPts(a) : a.pts; if (!pts) return;
  var k = a.k, col = a.def.color;
  if (a.isKing) col = S.teamColor[a.team];
  if (a.flash > 0 && Math.floor(a.flash) % 4 < 2) col = '#ff2a2a';
  var alpha = 1;
  if (a.invul > 0 && !a.dead && Math.floor(S.frame / 4) % 2 === 0 && a.state !== 'attack') alpha = 0.45;
  if (a.dead && !a.isKing) alpha = clamp(a.respawnT / 60, 0.25, 1);
  if (a.frozen > 0 && !a.bubble) drawStick(g, pts, '#bfe9ff', 26 * k, 28 * k + 8, 0.75 * alpha);
  if (!a.isKing && a.state === 'guard') { g.lineStyle(4, 0x7fc8ff, 0.6); g.strokeCircle(a.x, a.y - a.bh * 0.55, a.bh * 0.62); }
  for (var gi = a.ghosts.length - 1; gi >= 0; gi--) drawStick(g, a.ghosts[gi], col, 7 * k, 28 * k, (0.28 - gi * 0.06) * alpha);
  if (a.trail && a.trail.length > 1) {
    var poly = [];
    for (var i = 0; i < a.trail.length; i++) poly.push({ x: a.trail[i][0], y: a.trail[i][1] });
    for (var j = a.trail.length - 1; j >= 0; j--) poly.push({ x: a.trail[j][2], y: a.trail[j][3] });
    g.fillStyle(0x8c8c9b, 0.32); g.fillPoints(poly, true);
  }
  if (a.move && a.move.aura && a.mf >= a.move.aura[0] && a.mf < a.move.aura[1]) {
    var r = (120 + Math.min(a.mf - a.move.aura[0], 6) * 10) * k, acx = pts[0], acy = pts[1] - 40 * k;
    g.fillStyle(0xff6a2a, 0.18); g.fillCircle(acx, acy, r);
    g.lineStyle(9 * k, 0xe8321e, 1); g.strokeCircle(acx, acy, r);
    g.lineStyle(3 * k, 0xe8321e, 1); g.strokeCircle(acx, acy, r + 18 * k);
  }
  drawStick(g, pts, col, Math.max(3, 7 * k), 28 * k, alpha);
  drawLook(g, a, pts, k, alpha);
  if (!a.rag && a.state === 'attack' && a.move && a.move.wpn) drawWeapon(g, pts, a.def.wpn, k);
  if (!a.rag && a.state === 'win') drawWeapon(g, pts, a.def.wpn, k);
  if (a.isKing) {
    var hx = pts[4], hy = pts[5] - 28 * k - 2;
    var crown = [{ x: hx - 11, y: hy + 4 }, { x: hx - 12, y: hy - 9 }, { x: hx - 5, y: hy - 3 }, { x: hx, y: hy - 13 }, { x: hx + 5, y: hy - 3 }, { x: hx + 12, y: hy - 9 }, { x: hx + 11, y: hy + 4 }];
    g.fillStyle(0xffd23c, alpha); g.fillPoints(crown, true); g.lineStyle(2, 0x111111, alpha); g.strokePoints(crown, true, true);
  }
  if (!a.rag && !a.isKing && !a.isEnemy) {
    var mx = pts[4], my = pts[5] - 28 * k - 14;
    g.fillStyle(C(S.teamColor[a.team]), alpha); g.fillTriangle(mx - 7, my - 8, mx + 7, my - 8, mx, my);
    var bw = 48, frac = a.hp / a.max;
    g.fillStyle(0x000000, 0.55 * alpha); g.fillRect(mx - bw / 2 - 1, my - 17, bw + 2, 6);
    g.fillStyle(frac > 0.5 ? 0x3cdc5a : frac > 0.25 ? 0xfac828 : 0xf03c28, alpha); g.fillRect(mx - bw / 2, my - 16, bw * frac, 4);
  }
}
function drawParts(g, parts) {
  parts.forEach(function (p) {
    var a = clamp(p.life / p.max, 0, 1), sc = p.sc || 1;
    if (p.k === 'spark') { g.lineStyle(p.w, C(p.c), a); g.lineBetween(p.x, p.y, p.x - p.vx * 1.5, p.y - p.vy * 1.5); }
    else if (p.k === 'dust') { g.fillStyle(0x9a948a, a * 0.55); g.fillCircle(p.x, p.y, (8 + (p.max - p.life) * 1.6) * p.s); }
    else if (p.k === 'blast') { var br = (40 + (p.max - p.life) * 9) * sc; g.fillStyle(0xffb030, a * 0.75); g.fillCircle(p.x, p.y, br); g.fillStyle(0xfff3c0, a); g.fillCircle(p.x, p.y, br * 0.5); }
    else if (p.k === 'ring') { g.lineStyle(8 * Math.min(1, sc + 0.3), C(p.c || '#ffd060'), a); g.strokeCircle(p.x, p.y, (30 + (p.max - p.life) * 20) * sc); }
    else if (p.k === 'chip') {
      var s = p.s, cs = Math.cos(p.rot), sn = Math.sin(p.rot);
      var q = [[-s / 2, -s / 3], [s / 2, -s / 2], [s / 3, s / 2], [-s / 2, s / 3]].map(function (v) { return { x: p.x + v[0] * cs - v[1] * sn, y: p.y + v[0] * sn + v[1] * cs }; });
      g.fillStyle(C(p.c || '#ffffff'), Math.min(1, a * 2)); g.fillPoints(q, true); g.lineStyle(2, 0x111111, Math.min(1, a * 2)); g.strokePoints(q, true, true);
    } else if (p.k === 'flame') { g.fillStyle(C(p.c), a * 0.6); g.fillCircle(p.x, p.y, p.s * a + 1); }
  });
}
function drawLines(g, lines) {
  lines.forEach(function (l) {
    var r = seeded(l.seed), a = 1 - l.t / l.max;
    g.fillStyle(0x000000, 0.85 * a);
    for (var i = 0; i < 70; i++) {
      var ang = r() * Math.PI * 2, r0 = 200 + r() * 160, wd = 0.004 + r() * 0.01;
      g.fillTriangle(l.x + Math.cos(ang) * r0, l.y + Math.sin(ang) * r0, l.x + Math.cos(ang - wd) * 1500, l.y + Math.sin(ang - wd) * 1500, l.x + Math.cos(ang + wd) * 1500, l.y + Math.sin(ang + wd) * 1500);
    }
  });
}

// ---------------------------------------------------------------- AI
function makeAI(f) { return { f: f, goal: 'raid', think: 0, plan: null, out: mkInput(), prev: mkInput(), stuck: 0, jumpCd: 0, atkCd: 0, guardT: 0, seq: null, seqT: 0, shots: 0, lastX: f.x, raidT: 0, lastShots: 0, pressGap: 0 }; }
function aiPlanShot(c, target) {
  var tx = target.x, ty = target.y - 40, best = null;
  for (var ang = 8; ang <= 70; ang += 1) {
    var m = muzzle(c, ang);
    for (var pow = 14; pow <= 28; pow += 0.5) {
      var vx = c.dir * Math.cos(ang * DEG) * pow, vy = -Math.sin(ang * DEG) * pow, x = m.x, y = m.y, err = 1e9;
      for (var i = 0; i < 260; i++) {
        vy += GF; x += vx; y += vy;
        if ((x - tx) * c.dir >= 0) { err = Math.abs(y - ty); break; }
        if (y > G) { err = 600 + Math.abs(x - tx); break; }
      }
      var score = err + Math.abs(ang - 35) * 0.4;
      if (!best || score < best.score) best = { ang: ang, pow: pow, score: score };
    }
  }
  best.ang = clamp(best.ang + rnd(-3.4, 3.4), -5, 75);   // AI 조준 오차 (난이도)
  best.pow = clamp(best.pow + rnd(-0.9, 0.9), 10.5, 27.5);
  var rr = Math.random(), u = c.user;
  best.ammo = rr < 0.12 && u && u.hp > 50 ? 'human' : 'bomb';
  return best;
}
function aiPlanCat(o, target) {
  var st = catBucket(o, CAT_REL), tx = target.x, ty = target.y - 40, best = null, be = 1e9;
  for (var pow = 12; pow <= 27; pow += 0.25) {
    var v = catVel(o, pow), x = st.x, y = st.y, vx = v.x, vy = v.y, err = 1e9;
    for (var i = 0; i < 300; i++) { vy += GF; x += vx; y += vy; if ((x - tx) * o.dir >= 0) { err = Math.abs(y - ty); break; } if (y > G) { err = 600 + Math.abs(x - tx); break; } }
    if (err < be) { be = err; best = pow; }
  }
  return clamp(best + rnd(-0.6, 0.6), 12, 27);
}
function aiTick(ai, dt) {
  if (S.def) return aiDefendTick(ai, dt);
  var f = ai.f, out = ai.out;
  BTN.forEach(function (b) { out[b] = false; });
  var o = S.fighters[1 - f.team], myK = S.kings[f.team], enK = S.kings[1 - f.team], c = S.cannons[f.team];
  if (S.phase === 'fight' && !f.dead && f.state !== 'rag') {
    ai.think -= dt; ai.cBan = (ai.cBan || 0) - dt; ai.atkCd -= dt; ai.jumpCd -= dt; ai.seqT -= dt; ai.guardT -= dt; ai.pressGap -= dt;
    var oAlive = o && !o.dead && o.state !== 'rag';
    if (ai.think <= 0) {
      ai.think = rnd(10, 22);
      var threat = oAlive && Math.abs(o.x - myK.x) < 360;
      var near = oAlive && Math.abs(o.x - f.x) < 220 && Math.abs(o.y - f.y) < 140;
      ai.commit = (ai.commit || 0) - 20;
      ai.shotT = (ai.shotT || 0) + 20; if (ai.shotT > 600) { ai.shotT = 0; ai.shots = 0; }   // 10초마다 다시 대포를 쓰도록
      var catO = mySiege(f, 'catapult'), ramO = mySiege(f, 'ram');
      if (f.state === 'cannon') ai.goal = (threat && Math.random() < 0.7) || ai.shots >= 3 ? 'fight' : 'cannon';
      else if (f.state === 'catapult') ai.goal = threat && Math.random() < 0.7 ? 'fight' : 'catapult';
      else if (f.state === 'ram') ai.goal = (threat && Math.random() < 0.6) || ai.ramT > 900 ? 'fight' : 'ram';
      else if (threat || near) ai.goal = 'fight';
      else if ((ai.goal === 'catapult' || ai.goal === 'ram') && ai.commit > 0) { /* 하던 일 계속 */ }
      else if (c && !c.user && c.cd < 50 && ai.shots < 3 && ai.cBan <= 0) ai.goal = 'cannon';
      else if (catO && catO.loaded && !catO.user && Math.random() < 0.5) { ai.goal = 'catapult'; ai.commit = 400; }
      else if (ramO && !ramO.user && Math.abs(ramO.body.position.x - f.x) < 420 && Math.random() < 0.45) { ai.goal = 'ram'; ai.commit = 400; ai.ramT = 0; }
      else ai.goal = 'raid';
      if (ai.goal === 'raid') { ai.raidT += 20; if (ai.raidT > 700) { ai.shots = 0; ai.raidT = 0; } }
    }
    var itemGo = S.item && S.item.st === 'ground' && f.state !== 'cannon' && f.state !== 'catapult' && f.state !== 'ram' && f.grounded !== undefined && Math.abs(S.item.x - f.x) < 1000 && !(oAlive && Math.abs(o.x - f.x) < 200 && Math.abs(o.y - f.y) < 140);
    if (itemGo) { aiWalkTo(ai, S.item.x, 14, dt); }
    else if (f.state === 'catapult') {
      var co = f.siege;
      if (ai.goal !== 'catapult' || ai.catFired) {
        if (ai.pressGap <= 0 && !co.charging) { out[co.dir > 0 ? 'left' : 'right'] = true; ai.pressGap = 8; ai.catFired = false; ai.goal = 'raid'; ai.commit = 0; }
      } else if (co.loaded && !co.swing && !co.recover) {
        if (!ai.catPow) ai.catPow = aiPlanCat(co, enK.rag ? { x: enK.rag.segs[0].position.x, y: enK.rag.segs[0].position.y + 40 } : enK);
        out.h = true;
        if (co.charging && co.chDir === 1 && co.power >= ai.catPow - 0.15) out.h = false;
      }
      if (co.shots !== ai.lastCat) { ai.lastCat = co.shots; ai.catPow = null; ai.catFired = true; }
    }
    else if (f.state === 'ram') {
      var ro = f.siege, rsp = Math.abs(getV(ro.body).x);
      ai.ramT = (ai.ramT || 0) + dt;
      if (ai.goal !== 'ram') { if (ai.pressGap <= 0) { out.down = true; ai.pressGap = 8; } }
      else if (ai.backT > 0) { ai.backT -= dt; out[ro.dir > 0 ? 'left' : 'right'] = true; }
      else {
        out[ro.dir > 0 ? 'right' : 'left'] = true;
        if (rsp < 0.4 && ai.ramT > 30) ai.ramStill = (ai.ramStill || 0) + dt; else ai.ramStill = 0;
        if (ai.ramStill > 25) { ai.backT = 40; ai.ramStill = 0; }
      }
    }
    else if (ai.goal === 'catapult') {
      var co2 = mySiege(f, 'catapult');
      if (!co2 || co2.user || !co2.loaded) ai.goal = 'raid';
      else if (aiWalkTo(ai, co2.body.position.x + co2.dir * 58, 16, dt) && f.grounded && ai.pressGap <= 0) { out.down = true; ai.pressGap = 8; ai.catFired = false; ai.lastCat = co2.shots; }
    }
    else if (ai.goal === 'ram') {
      var ro2 = mySiege(f, 'ram');
      if (!ro2 || ro2.user) ai.goal = 'raid';
      else { var rb2 = ro2.body.bounds, rx2 = (ro2.dir > 0 ? rb2.min.x : rb2.max.x) - ro2.dir * 22; if (aiWalkTo(ai, rx2, 16, dt) && f.grounded && ai.pressGap <= 0) { out.down = true; ai.pressGap = 8; ai.ramT = 0; ai.backT = 0; } }
    }
    else if (f.state === 'cannon') {
      ai.cWalk = 0;
      if (ai.goal !== 'cannon') { if (ai.pressGap <= 0) { out.s = true; ai.pressGap = 8; } ai.plan = null; }
      else {
        if (!ai.plan) ai.plan = aiPlanShot(c, enK.rag ? { x: enK.rag.segs[0].position.x, y: enK.rag.segs[0].position.y + 40 } : enK);
        var p = ai.plan, da = p.ang - c.ang;
        if (p.ammo !== c.ammo && !c.charging && ai.pressGap <= 0) { out.l = true; ai.pressGap = 6; }
        else if (Math.abs(da) > 0.7) { if (da > 0) out.up = true; else out.down = true; }
        else if (c.cd <= 0) {
          out.h = true;
          if (c.charging && c.chDir === 1 && c.power >= p.pow - 0.15) out.h = false;
        }
        if (c.shots !== ai.lastShots) { ai.lastShots = c.shots; ai.shots++; ai.plan = null; }
      }
    } else if (ai.goal === 'cannon') {
      var tx = c.body.position.x - c.dir * 42;
      ai.cWalk = (ai.cWalk || 0) + dt;
      if (ai.cWalk > 300) { ai.cWalk = 0; ai.cBan = 720; ai.goal = 'raid'; ai.think = 60; }   // 5초 안에 못 올라타면 12초간 대포 포기
      else if (aiWalkTo(ai, tx, 12, dt) && f.grounded && ai.pressGap <= 0) { out.down = true; ai.pressGap = 8; }
    } else if (ai.goal === 'fight' && oAlive) {
      aiFight(ai, o, dt);
    } else {
      var tgt = enK.rag ? enK.rag.segs[0].position.x : enK.x;
      var dx = tgt - f.x;
      if (Math.abs(dx) < 90 && !enK.dead) { aiFaceAndHit(ai, dx, 'h'); }
      else {
        aiWalkTo(ai, tgt, 60, dt);
        if (ai.stuck > 40 && ai.atkCd <= 0) { out.h = true; ai.atkCd = 26; }
      }
    }
    ai.spCd = (ai.spCd || 0) - dt;
    if (!itemGo && S.phase === 'fight') aiSpecial(ai, f, o, oAlive);
    if (ai.seq && ai.seqT <= 0) {
      var nx2 = ai.seq.shift(); if (nx2) { out[nx2] = true; ai.seqT = 9; } if (!ai.seq.length) ai.seq = null;
    }
    if (ai.guardT > 0 && !nearSiege(f)) { out.down = true; out.left = out.right = false; }
    var busy = f.state === 'attack' || f.state === 'cannon' || f.state === 'catapult' || f.state === 'ram' || Math.abs(f.x - ai.lastX) > 0.5;
    ai.idleT = busy ? 0 : (ai.idleT || 0) + dt;
    if (ai.idleT > 120) { ai.idleT = 0; ai.goal = Math.random() < 0.5 || ai.cBan > 0 ? 'raid' : 'cannon'; ai.think = 120; }
    ai.lastX = f.x;
  }
  BTN.forEach(function (b) { out['p' + b] = out[b] && !ai.prev[b]; ai.prev[b] = out[b]; });
  return out;
}
function aiWalkTo(ai, tx, tol, dt) {
  var f = ai.f, out = ai.out, dx = tx - f.x;
  if (Math.abs(dx) <= tol) { ai.stuck = 0; return true; }
  out[dx > 0 ? 'right' : 'left'] = true;
  if (Math.abs(f.x - ai.lastX) < 0.6 && f.state !== 'attack') ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - 2 * dt);
  if (ai.stuck > 8 && ai.jumpCd <= 0 && f.grounded) { out.up = true; ai.jumpCd = 34; }
  return false;
}
function aiFaceAndHit(ai, dx, btn) {
  var f = ai.f, out = ai.out;
  if (sgn(dx) !== f.facing) { out[dx > 0 ? 'right' : 'left'] = true; return; }
  if (ai.atkCd <= 0 && !ai.seq) { out[btn] = true; ai.atkCd = 24; }
}
function aiFight(ai, o, dt) {
  var f = ai.f, out = ai.out, dx = o.x - f.x, dy = o.y - f.y, adx = Math.abs(dx);
  // 높이 차이로 닿지 않으면 잠시 다른 목표로
  if (adx < 140 && Math.abs(dy) >= 90) ai.vstuck = (ai.vstuck || 0) + dt; else ai.vstuck = Math.max(0, (ai.vstuck || 0) - dt);
  if (ai.vstuck > 50) { ai.vstuck = 0; ai.goal = 'raid'; ai.think = 150; return; }
  if (dy > 90 && adx < 140) { out[f.facing > 0 ? 'right' : 'left'] = true; return; }
  if (o.state === 'attack' && adx < 140 && o.facing === sgn(-dx) && ai.guardT <= 0 && Math.random() < 0.06) { ai.guardT = 18; return; }
  if (adx < 95 && Math.abs(dy) < 90) {
    if (sgn(dx) !== f.facing) { out[dx > 0 ? 'right' : 'left'] = true; return; }
    if (ai.atkCd <= 0 && !ai.seq) {
      if (f.cdSp <= 0 && Math.random() < 0.25 && f.def.key !== 'stoner' && !f.def.sName) { out.sp = true; ai.atkCd = 40; }
      else { ai.seq = Math.random() < 0.6 ? ['l', 'l', 'h'] : ['h']; ai.seqT = 0; ai.atkCd = 44; }
    }
  } else if (f.def.key === 'stoner' && !f.def.sName && f.cdSp <= 0 && adx > 160 && adx < 400 && Math.random() < 0.01) {
    if (sgn(dx) === f.facing) out.sp = true;
  } else {
    aiWalkTo(ai, o.x, 70, dt);
    if (dy < -90 && adx < 160 && ai.jumpCd <= 0 && f.grounded) { out.up = true; ai.jumpCd = 40; }
  }
}

// =====================================================================
//  Title scene
// =====================================================================
var MODES = [['ai', '1인 vs AI'], ['2p', '2인 대전'], ['watch', 'AI 관전'], ['boss', '보스전'], ['wave', '웨이브']];
var menuState = { mode: 0, p1: 0, p2: 1, build: true, ruins: true, party: 0 };
try { var mo = JSON.parse(localStorage.getItem('sfcb_opts') || 'null'); if (mo) { menuState.build = mo.build !== false; menuState.ruins = mo.ruins !== false; menuState.party = mo.party || 0; } } catch (e) {}
// ---------------------------------------------------------------- 업데이트 노트 (새 패치는 맨 아래에 추가 → 화면에서는 맨 위에 보임)
var PATCHES = [
  ['물리 프로토타입', ['공성전: 상대 성을 부수고 왕 쓰러뜨리기 (3판 2선승)', '파이로·스토너·아이스, 1인 vs AI · 2인 대전 · AI 관전', 'KO되면 래그돌로 날아감, 대포 조작']],
  ['원거리 공격 제거 · 배경 편집기', ['캐릭터 원거리 공격 삭제', '배경 편집기 (기본 배경 보존, 새로 만들기·수정·복제·JSON)']],
  ['붙어 있는 벽돌', ['닿은 벽돌은 서로 붙고 내구도가 다하면 깨짐', '포탄 궤적 표시 삭제, 발사할 때 힘 게이지 표시']],
  ['공성 무기 · 건설 · 폐허', ['인간 포탄 · 투석기 · 공성 망치 수레', '큰 충격에 이음새가 끊어짐', '건설 단계: 60초 동안 예산으로 성 짓기', '폐허 이어하기: 부서진 성을 60초 보수 후 다음 판']],
  ['아이템 상자', ['하늘에서 떨어지는 상자: 강철 보강 · 보급 낙하 · 왕 보호막 · 분열탄 · 화염탄']],
  ['성 안정화 · 대포 손질', ['땅에 닿은 성은 고정, 기초가 부서지면 쓰러짐', '대포 장전 시간 절반', '일반탄 삭제, 기본 탄은 폭탄']],
  ['새 캐릭터 1차', ['볼트 · 메카 · 하야테 · 봄버', '특수기 H (그냥/↑/↓) + 필살기 R', '투사체가 성 블록과 왕도 때림']],
  ['새 캐릭터 2차', ['네이처 · 플레어 · 겜블러 · 워터']],
  ['새 캐릭터 3차 (13명)', ['레플리카 · 어쌔신', '파이로·스토너·아이스 원래 특수기 3개 + 필살기 복원']],
  ['대포 이동 · 기본 맵 수정', ['대포에 탄 채로 ←→ 굴려서 옮기기, 특수 키로 내리기', '경기 끝 승리 음성 삭제', '배경 편집에서 기본 맵도 직접 수정 (처음 상태로 되돌리기)']],
  ['업데이트 노트', ['처음 화면 왼쪽 위에 패치 기록 (최신이 위, 마우스 휠로 넘기기)']],
  ['보스전 · 웨이브', ['보스전: 쓰러뜨릴 수 없는 흑기사 대왕을 막기 (30초마다 분노) · 버틴 시간·대미지 기록', '웨이브: 단검병·검병·철퇴 방패병, 10웨이브마다 대검 기사 · 최고 웨이브 기록', '맞은 횟수로 쓰러지는 적 (방패는 2번 맞으면 부러짐)', '혼자 · AI와 협동 · 2인 협동 · AI 관전 (C 키)', '왕이 쓰러지면 게임 오버 · R 다시 하기']],
  ['인원 고르기 창', ['보스전·웨이브를 시작하면 혼자 하기 · AI와 함께 · 2인 협동 · AI 구경 중에서 고르기 (↑↓ · 숫자 1~4 · 클릭)']],
  ['네트워크 대전', ['처음 화면에서 N → 방 만들기 · 6자리 코드나 초대 링크로 친구 참가', '친구는 2P: 2인 대전 · 보스전/웨이브 2인 협동을 인터넷으로', '방장 컴퓨터가 계산하고 친구 화면에 그대로 보내 줌 · 네트워크 중엔 건설·폐허 단계 꺼짐']]
];
function patchText() {
  var out = [];
  for (var i = PATCHES.length - 1; i >= 0; i--) {
    out.push('#' + (i + 1) + '  ' + PATCHES[i][0]);
    PATCHES[i][1].forEach(function (l) { out.push('   · ' + l); });
    if (i) out.push('');
  }
  return out.join('\n');
}
function charInfo(c) { return '무기: ' + c.wName + ' · 필살: ' + c.spName + (c.sName ? '\n특수: ' + c.sName.join(' · ') : ''); }
function saveOpts() { try { localStorage.setItem('sfcb_opts', JSON.stringify({ build: menuState.build, ruins: menuState.ruins, party: menuState.party })); } catch (e) {} }
var MODE_Y0 = 462, MODE_DY = 50, PICK_Y0 = 450, PICK_DY = 112;
class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }
  create(data) {
    S = null;
    this.pendingEd = data && data.openEditor ? data.openEditor : null;
    this.g = this.add.graphics();
    this.t = 0; this.acc = 0; this.click = null;
    var self = this;
    this.input.on('pointerdown', function (p) { self.click = { x: p.x, y: p.y }; });
    this.title = new OText(this, W / 2, 96, 104, '#ffffff', '#c01e00');
    this.sub = new OText(this, W / 2, 182, 40, '#ffe23c', '#000000');
    this.vs = new OText(this, W / 2, 330, 150, '#ffdc32', '#b41400');
    this.n1 = new OText(this, 430, 770, 76, '#ffffff', '#000000'); this.n2 = new OText(this, 1490, 770, 76, '#ffffff', '#000000');
    this.i1 = this.add.text(430, 830, '', { fontFamily: FONT, fontSize: '28px', fontStyle: '700', color: '#ffffff', align: 'center' }).setOrigin(0.5, 0);
    this.i2 = this.add.text(1490, 830, '', { fontFamily: FONT, fontSize: '28px', fontStyle: '700', color: '#ffffff', align: 'center' }).setOrigin(0.5, 0);
    this.t1 = new OText(this, 430, 250, 40, '#ffffff', '#000000'); this.t2 = new OText(this, 1490, 250, 40, '#ffffff', '#000000');
    this.modeT = MODES.map(function (m, i) { return new OText(self, W / 2, MODE_Y0 + i * MODE_DY, 40, '#ffffff', '#000000'); });
    this.layT = new OText(this, W / 2, 728, 32, '#ffffff', '#000000');
    this.edT = new OText(this, W / 2, 770, 28, '#9ae6ff', '#000000');
    this.optT = new OText(this, W / 2, 812, 26, '#ffffff', '#000000');
    this.start = new OText(this, W / 2, 884, 44, '#ffe23c', '#000000');
    this.help = this.add.text(W / 2, 960, '', { fontFamily: FONT, fontSize: '26px', fontStyle: '700', color: '#ffffff', align: 'center', lineSpacing: 10 }).setOrigin(0.5, 0);
    this.help.setAlpha(0.9);
    this.netT = new OText(this, W - 28, 34, 28, '#9ae6ff', '#000000', 'right');
    this.netS = new OText(this, W - 28, 74, 22, '#ffffff', '#000000', 'right');
    // 보스전·웨이브 시작 전 인원 고르기 창
    this.pick = null;
    this.pkG = this.add.graphics().setDepth(30);
    this.pkTitle = new OText(this, W / 2, 330, 56, '#ffe23c', '#000000').setDepth(31);
    this.pkRows = PARTIES.map(function (q, i) { return new OText(self, W / 2, PICK_Y0 + i * PICK_DY, 46, '#ffffff', '#000000').setDepth(31); });
    this.pkSubs = PARTIES.map(function (q, i) { return self.add.text(W / 2, PICK_Y0 + i * PICK_DY + 38, '', { fontFamily: FONT, fontSize: '24px', fontStyle: '700', color: '#cfcfcf', align: 'center' }).setOrigin(0.5, 0.5).setDepth(31); });
    this.pkHint = this.add.text(W / 2, PICK_Y0 + 4 * PICK_DY + 10, '', { fontFamily: FONT, fontSize: '26px', fontStyle: '700', color: '#ffffff', align: 'center' }).setOrigin(0.5, 0.5).setDepth(31);
    // 업데이트 노트 (왼쪽 위 작은 상자 · 휠로 넘기기)
    var PN = this.pn = { x: 16, y: 16, w: 392, h: 214, scroll: 0 };
    this.pnG = this.add.graphics().setDepth(5);
    this.pnHead = this.add.text(PN.x + 12, PN.y + 8, '업데이트 노트', { fontFamily: FONT, fontSize: '20px', fontStyle: '900', color: '#ffe23c' }).setDepth(6);
    this.pnBody = this.add.text(PN.x + 12, PN.y + 38, patchText(), { fontFamily: FONT, fontSize: '15px', fontStyle: '700', color: '#ffffff', lineSpacing: 3, wordWrap: { width: PN.w - 28 } }).setDepth(6);
    var mg = this.make.graphics({ x: 0, y: 0, add: false }); mg.fillRect(PN.x + 4, PN.y + 34, PN.w - 8, PN.h - 40);
    this.pnBody.setMask(mg.createGeometryMask());
    this.input.on('wheel', function (ptr, objs, dx, dy) {
      if (ptr.x < PN.x || ptr.x > PN.x + PN.w || ptr.y < PN.y || ptr.y > PN.y + PN.h) return;
      var max = Math.max(0, self.pnBody.height - (PN.h - 44));
      PN.scroll = clamp(PN.scroll + dy * 0.5, 0, max); self.pnBody.y = PN.y + 38 - PN.scroll;
    });
  }
  update(time, delta) {
    this.acc += Math.min(delta, 100);
    var n = 0;
    while (this.acc >= STEP && n < 4) { this.tick(); this.acc -= STEP; n++; }
    if (n >= 4) this.acc = 0;
    this.draw();
  }
  openEditor(editId) {
    var self = this;
    if (!window.SFED) return;
    this.scene.pause();
    window.SFED.openManager({
      editId: editId || null,
      onClose: function () { window.__SF_UI_OPEN = false; keys = {}; self.scene.resume(); },
      onTest: function (id) { window.__SF_UI_OPEN = false; keys = {}; setSel(id); self.scene.resume(); self.startBattle(id, true); }
    });
  }
  startBattle(layoutId, fromEditor) {
    var ms = menuState, self = this;
    initAudio(); sfx('select', 0); voice('vs');
    var md = MODES[ms.mode][0], dm = isDefMode(md);
    var data = { mode: md, p1: CH_KEYS[ms.p1], p2: CH_KEYS[ms.p2], wins: [0, 0], round: 1, layout: layoutId, fromEditor: !!fromEditor, party: PARTIES[ms.party][0],
      opts: { build: !dm && !fromEditor && ms.build && !netHost(), ruins: !dm && !fromEditor && ms.ruins && !netHost() } };
    if (data.opts.build) {
      prepareRound('build', toFull(getLayout(layoutId)), data, this, function (L) {
        data.layoutData = L; data.builtRef = L; self.scene.resume(); self.scene.start('Battle', data);
      });
    } else this.scene.start('Battle', data);
  }
  cycleLayout(d) {
    var all = allLayouts(), cur = getSel(), i = 0;
    for (var j = 0; j < all.length; j++) if (all[j].id === cur) i = j;
    setSel(all[(i + d + all.length) % all.length].id); sfx('tick', 0);
  }
  tick() {
    this.t++;
    if (this.pendingEd) { var pe = this.pendingEd; this.pendingEd = null; this.openEditor(pe); return; }
    pollHuman();
    if (this.pick) { this.pickTick(); return; }
    if (sysPressed('KeyN')) { sysClear(); netOpenUI(); return; }
    if (sysPressed('KeyB')) this.cycleLayout(1);
    if (sysPressed('KeyE')) { sysClear(); this.openEditor(null); return; }
    var ms = menuState, mv = 0, dmode = isDefMode(MODES[ms.mode][0]);
    if (sysPressed('KeyC') && !dmode) { ms.build = !ms.build; saveOpts(); sfx('tick', 0); }
    if (sysPressed('KeyV') && !dmode) { ms.ruins = !ms.ruins; saveOpts(); sfx('tick', 0); }
    if (INP[0].pup || INP[1].pup) mv = -1; if (INP[0].pdown || INP[1].pdown) mv = 1;
    if (mv) { ms.mode = (ms.mode + mv + MODES.length) % MODES.length; sfx('tick', 0); }
    var NC = CH_KEYS.length; function cyc(cur, other, d) { var v = cur; for (var i = 0; i < NC; i++) { v = (v + d + NC) % NC; if (v !== other) return v; } return cur; }
    if (INP[0].pleft) { ms.p1 = cyc(ms.p1, ms.p2, -1); sfx('tick', 0); } if (INP[0].pright) { ms.p1 = cyc(ms.p1, ms.p2, 1); sfx('tick', 0); }
    if (INP[1].pleft) { ms.p2 = cyc(ms.p2, ms.p1, -1); sfx('tick', 0); } if (INP[1].pright) { ms.p2 = cyc(ms.p2, ms.p1, 1); sfx('tick', 0); }
    var go = sysPressed('Enter') || sysPressed('Space') || sysPressed('PadStart') || INP[0].pl;
    if (this.click) {
      var c = this.click;
      MODES.forEach(function (m, i) { if (Math.abs(c.x - W / 2) < 200 && Math.abs(c.y - (MODE_Y0 + i * MODE_DY)) < 22) { ms.mode = i; sfx('tick', 0); } });
      if (Math.abs(c.x - W / 2) < 260 && Math.abs(c.y - 884) < 34) go = true;
      if (c.x > W - 420 && c.y < 96) { this.click = null; sysClear(); netOpenUI(); return; }
      if (Math.abs(c.y - 812) < 20 && Math.abs(c.x - W / 2) < 290 && !isDefMode(MODES[ms.mode][0])) { if (c.x < W / 2) ms.build = !ms.build; else ms.ruins = !ms.ruins; saveOpts(); sfx('tick', 0); }
      if (Math.abs(c.x - W / 2) < 300 && Math.abs(c.y - 728) < 22) this.cycleLayout(c.x < W / 2 ? -1 : 1);
      if (Math.abs(c.x - W / 2) < 230 && Math.abs(c.y - 770) < 22) { this.click = null; sysClear(); this.openEditor(null); return; }
      if (c.x < 760 && c.y > 300 && c.y < 900) { ms.p1 = cyc(ms.p1, ms.p2, 1); sfx('tick', 0); }
      if (c.x > 1160 && c.y > 300 && c.y < 900) { ms.p2 = cyc(ms.p2, ms.p1, 1); sfx('tick', 0); }
      this.click = null;
    }
    sysClear();
    if (go) {
      if (isDefMode(MODES[ms.mode][0])) { this.pick = { sel: ms.party, t: 0 }; initAudio(); sfx('select', 0); }
      else this.startBattle(getSel(), false);
    }
  }
  pickTick() {
    var pk = this.pick, ms = menuState, n = PARTIES.length;
    pk.t++;
    if (INP[0].pup || INP[1].pup) { pk.sel = (pk.sel + n - 1) % n; sfx('tick', 0); }
    if (INP[0].pdown || INP[1].pdown) { pk.sel = (pk.sel + 1) % n; sfx('tick', 0); }
    for (var k = 0; k < n; k++) if (sysPressed('Digit' + (k + 1))) { pk.sel = k; pk.go = true; }
    var go = pk.go || (pk.t > 6 && (sysPressed('Enter') || sysPressed('Space') || sysPressed('PadStart') || INP[0].pl));
    var back = sysPressed('Escape') || sysPressed('Backspace') || INP[0].ph;
    if (this.click) {
      var c = this.click; this.click = null;
      var hit = -1;
      for (var i = 0; i < n; i++) if (Math.abs(c.x - W / 2) < 380 && Math.abs(c.y - (PICK_Y0 + i * PICK_DY + 16)) < 48) hit = i;
      if (hit >= 0) { if (hit === pk.sel) go = true; else { pk.sel = hit; sfx('tick', 0); } }
      else if (Math.abs(c.x - W / 2) > 470 || c.y < 260 || c.y > 960) back = true;
    }
    sysClear();
    if (back) { this.pick = null; sfx('tick', 0); return; }
    if (go) { ms.party = pk.sel; saveOpts(); this.pick = null; this.startBattle(getSel(), false); }
  }
  drawPick(c1, c2, md) {
    var pk = this.pick, on = !!pk, pg = this.pkG, self = this;
    pg.clear();
    this.pkTitle.setVisible(on); this.pkHint.setVisible(on);
    this.pkRows.forEach(function (o) { o.setVisible(on); }); this.pkSubs.forEach(function (o) { o.setVisible(on); });
    if (!on) return;
    pg.fillStyle(0x000000, 0.62); pg.fillRect(0, 0, W, H);
    pg.fillStyle(0x0f0f14, 0.96); pg.fillRoundedRect(W / 2 - 460, 270, 920, 690, 22);
    pg.lineStyle(5, 0xffe23c, 1); pg.strokeRoundedRect(W / 2 - 460, 270, 920, 690, 22);
    this.pkTitle.set((md === 'boss' ? '보스전' : '웨이브') + ' — 누구와 할까요?');
    var desc = [
      '1P ' + c1.name + ' 혼자서 막기',
      '1P ' + c1.name + '  +  AI ' + c2.name + ' (컴퓨터 동료)',
      '1P ' + c1.name + '  +  2P ' + c2.name + ' (한 키보드로 둘이)',
      'AI ' + c1.name + '  +  AI ' + c2.name + ' 싸우는 걸 구경'
    ];
    var names = ['혼자 하기', 'AI와 함께', '2인 협동', 'AI 구경'];
    this.pkRows.forEach(function (o, i) {
      var sel = i === pk.sel, y = PICK_Y0 + i * PICK_DY;
      if (sel) { pg.fillStyle(0xffe23c, 0.16); pg.fillRoundedRect(W / 2 - 400, y - 36, 800, 96, 14); pg.lineStyle(3, 0xffe23c, 1); pg.strokeRoundedRect(W / 2 - 400, y - 36, 800, 96, 14); }
      o.set((sel ? '▶ ' : '') + (i + 1) + '. ' + names[i] + (sel ? ' ◀' : '')).setFill(sel ? '#ffe23c' : '#dddddd').setScale(sel ? 1.04 : 0.92);
      self.pkSubs[i].setText(desc[i]).setColor(sel ? '#ffffff' : '#9a9a9a');
    });
    this.pkHint.setText('↑ ↓ 고르기   ·   Enter / F / 클릭: 시작   ·   숫자 1~4 바로 시작   ·   Esc / G: 뒤로\n동료 캐릭터는 처음 화면에서 ← → 로 고를 수 있어요');
  }
  draw() {
    var g = this.g, t = this.t, ms = menuState, c1 = CH[CH_KEYS[ms.p1]], c2 = CH[CH_KEYS[ms.p2]];
    g.clear();
    var sh = Math.sin(t / 30) * 40;
    g.fillStyle(C(c1.bg), 1); g.fillPoints([{ x: 0, y: 0 }, { x: 1060 + sh, y: 0 }, { x: 860 + sh, y: H }, { x: 0, y: H }], true);
    g.fillStyle(C(c2.bg), 1); g.fillPoints([{ x: 1060 + sh, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 860 + sh, y: H }], true);
    g.lineStyle(24, 0xffffff, 0.07);
    var off = (t * 6) % 90;
    for (var s = -H; s < W; s += 90) g.lineBetween(s + off, H, s + H + off, 0);
    g.lineStyle(10, 0xfff2c8, 1); g.lineBetween(1060 + sh, 0, 860 + sh, H);
    // 작은 성 실루엣
    g.fillStyle(0x000000, 0.18);
    [[120, 640, 90, 90], [210, 680, 140, 50], [1570, 640, 90, 90], [1430, 680, 140, 50]].forEach(function (r) { g.fillRect(r[0], r[1], r[2], r[3]); });
    drawFigureAt(g, c1.win, 430, 700, 1.25, c1.color, 1, c1.wpn, true, c1);
    var md = MODES[ms.mode][0], dm = isDefMode(md), pty = PARTIES[ms.party][0], soloD = false;
    if (soloD) { var en = CH[md === 'boss' ? 'e_titan' : 'e_mace']; drawFigureAt(g, 'IDLE', 1490, 700, md === 'boss' ? 1.6 : 1.4, '#17171c', -1, null, true, en); }
    else drawFigureAt(g, c2.win, 1490, 700, 1.25, c2.color, -1, c2.wpn, true, c2);
    // 모드 상자
    var pn = this.pn, pg = this.pnG; pg.clear(); pg.fillStyle(0x0f0f14, 0.9); pg.fillRoundedRect(pn.x, pn.y, pn.w, pn.h, 10); pg.lineStyle(2, 0xffe23c, 0.8); pg.strokeRoundedRect(pn.x, pn.y, pn.w, pn.h, 10);
    var maxS = Math.max(1, this.pnBody.height - (pn.h - 44));
    if (this.pnBody.height > pn.h - 44) { pg.fillStyle(0xffffff, 0.3); pg.fillRect(pn.x + pn.w - 7, pn.y + 36 + (pn.h - 52) * (pn.scroll / maxS) * 0.8, 3, (pn.h - 52) * 0.2); }
    g.fillStyle(0x0f0f14, 0.82); g.fillRoundedRect(W / 2 - 230, 430, 460, 262, 18);
    g.lineStyle(4, 0xffe23c, 1); g.strokeRoundedRect(W / 2 - 230, 430, 460, 262, 18);
    g.fillStyle(0x0f0f14, 0.82); g.fillRoundedRect(W / 2 - 320, 702, 640, 132, 16);
    var self = this;
    this.title.set('스틱파이터즈');
    this.sub.set('캐슬 브레이크 · 물리 프로토타입');
    this.vs.set(dm ? (md === 'boss' ? 'BOSS' : 'WAVE') : 'VS').setRotation(-0.08);
    this.n1.set(c1.name); this.n2.set(soloD ? (md === 'boss' ? '흑기사 대왕' : '검은 군단') : c2.name);
    var m = md;
    this.t1.set('1P');
    this.t2.set(dm ? '동료' : m === '2p' ? '2P' : 'AI');
    this.i1.setText(charInfo(c1) + '\n◀ A   D ▶  (' + (ms.p1 + 1) + '/' + CH_KEYS.length + ')');
    if (soloD) this.i2.setText(md === 'boss' ? '쓰러뜨릴 수 없는 거대한 흑기사\n30초마다 분노해서 빨라지고 세짐\n오래 버티고 대미지를 많이 넣자' : '단검병 50% (2대) · 검병 35% (3대)\n철퇴 방패병 15% (방패 2대 + 3대)\n10웨이브마다 대검 기사 (10대)');
    else this.i2.setText(charInfo(c2) + '\n◀ ←   → ▶  (' + (ms.p2 + 1) + '/' + CH_KEYS.length + ')');
    this.modeT.forEach(function (o, i) {
      var sel = i === ms.mode;
      o.set((sel ? '▶ ' : '') + MODES[i][1] + (sel ? ' ◀' : '')).setFill(sel ? '#ffe23c' : '#bbbbbb').setScale(sel ? 1.05 : 0.9);
    });
    this.layT.set('◀  배경: ' + getLayout(getSel()).name + '  ▶');
    this.edT.set('[E] 배경 편집 · 새로 만들기');
    if (dm) {
      var rec = loadRecords();
      this.optT.set('최고 기록: ' + (md === 'boss' ? '버틴 시간 ' + fmtTime(rec.bossTime) + ' · 대미지 ' + fmtNum(rec.bossDmg) : rec.wave + '웨이브'));
    } else this.optT.set('[C] 건설 단계: ' + (menuState.build ? '켬' : '끔') + '     [V] 폐허 이어하기: ' + (menuState.ruins ? '켬' : '끔'));
    this.start.set('Enter / F / 클릭: 시작').setAlpha(0.55 + 0.45 * Math.sin(t / 10));
    this.drawPick(c1, c2, md);
    this.netT.set('[N] 네트워크 대전');
    var nl = netStatusLine(); this.netS.set(nl ? nl + (netHost() ? (md === '2p' || (dm) ? '' : '\n(친구가 조작하려면 2인 대전 · 보스전/웨이브 2인 협동)') : '') : '친구와 인터넷으로 1:1 · 협동');
    this.help.setText(dm ? '모드: W S 또는 ↑ ↓   ·   캐릭터: 1P A D / 동료 ← →   ·   시작하면 혼자 · AI와 함께 · 2인 협동 · AI 구경 중에서 고르기   ·   배경: B 바꾸기\n' + (md === 'boss' ? '오른쪽에서 오는 흑기사 대왕을 막아라 · 왕이 쓰러지면 게임 오버 · 버틴 시간과 대미지 기록' : '오른쪽에서 몰려오는 적을 막아라 · 왕이 쓰러지면 게임 오버 · 최고 웨이브 기록')
      : '모드: W S 또는 ↑ ↓   ·   캐릭터: 1P A D / 2P ← →   ·   배경: B 바꾸기 · E 편집 · 건설 C · 폐허 V   ·   화면을 먼저 한 번 클릭하세요\n성을 부수고 상대 왕을 쓰러뜨리면 승리 · 3판 2선승 · 패드 지원 · M 소리 끄기');
  }
}

// =====================================================================
//  Battle scene
// =====================================================================
class BattleScene extends Phaser.Scene {
  constructor() { super('Battle'); }
  init(data) { this.data0 = data; }
  create() {
    S = this;
    var d = this.data0;
    this.mode = d.mode; this.wins = d.wins.slice(); this.round = d.round;
    this.frame = 0; this.acc = 0; this.hitstop = 0; this.ts = 1; this.slowT = 0; this.camBack = 0;
    this.phase = 'intro'; this.phaseT = 0; this.winner = -1; this.paused = false; this.timer = 150 * 60;
    this.blocks = []; this.debris = []; this.balls = []; this.parts = []; this.lines = []; this.words = []; this.ents = []; this.impacts = []; this.delayed = []; this.breaks = [];
    this.lastCrash = -999; this.stats = { blocks: 0, shots: 0, ballHits: 0, ballActor: 0, loose: 0, ram: 0, rocks: 0, human: 0 };
    this.item = null; this.itemT = 480;   // 하늘에서 떨어지는 아이템 (첫 상자는 8초 뒤)
    this.teamColor = [CH[d.p1].color, CH[d.p2].color];
    if (d.p1 === d.p2) this.teamColor[1] = '#7a2ac8';
    this.def = null; this.enemies = [];
    this.uiCam = this.cameras.add(0, 0, W, H);
    // 배경 (본판의 흰 종이 무대)
    var bg = this.add.graphics();
    bg.fillStyle(0xfdfdfb, 1); bg.fillRect(-400, -400, W + 800, H + 800);
    bg.fillStyle(0xefeee9, 1);
    [[260, 300, 120], [700, 220, 90], [1240, 260, 110], [1660, 200, 80]].forEach(function (c) { bg.fillCircle(c[0], c[1], c[2]); bg.fillCircle(c[0] + c[2] * 0.9, c[1] + 20, c[2] * 0.7); bg.fillCircle(c[0] - c[2] * 0.8, c[1] + 24, c[2] * 0.6); });
    bg.lineStyle(2, 0x000000, 0.12);
    for (var hx = -40; hx < W + 40; hx += 26) bg.lineBetween(hx, G + 8, hx - 30, H + 60);
    bg.fillStyle(0xf3f1ea, 1); bg.fillRect(-400, G, W + 800, 6);
    bg.lineStyle(3, 0x222222, 1); bg.lineBetween(-400, G, W + 400, G);
    this.g = this.add.graphics();
    this.uiCam.ignore([bg, this.g]);
    // 물리 세계
    this.matter.world.on('collisionstart', onCollision);
    makeGround();
    var L0 = d.layoutData || toFull(getLayout(d.layout || 'default'));
    this.roundLayout = toFull(L0); this.builtRef = d.builtRef || this.roundLayout;
    var LX = expandLayout(L0);
    if (isDefMode(d.mode)) defSetup(this, d, LX);
    this.layoutName = getLayout(d.layout || 'default').name;
    this.dirty = [];
    this.blocks = LX.blocks.map(function (b) { var q = makePart(b.x, b.y, Math.max(6, b.w - 0.5), Math.max(6, b.h - 0.3), b.mat, (b.a || 0) * DEG); if (b.hp !== undefined) q.gd.hp = clamp(b.hp, 1, q.gd.max); return q; });
    weld(this.blocks);
    this.solids = allBodies().filter(function (b) { return b.gd && (b.gd.kind === 'ground' || b.gd.kind === 'block' || b.gd.kind === 'cluster'); });
    this.spawns = LX.spawns;
    var kx = [LX.kings[0].x, LX.kings[1].x];
    var DEF = !!this.def;
    this.cannons = (DEF ? [0] : [0, 1]).map(function (t) { return makeCannon(t, LX.cannons[t], kx[1 - t] >= LX.cannons[t].x ? 1 : -1); });
    this.siege = [];
    var self0 = this;
    LX.catapults.forEach(function (q) { if (!DEF || q.team === 0) self0.siege.push(makeCatapult(q.team, q, kx[1 - q.team] >= q.x ? 1 : -1)); });
    LX.rams.forEach(function (q) { if (!DEF || q.team === 0) self0.siege.push(makeRam(q.team, q, kx[1 - q.team] >= q.x ? 1 : -1)); });
    if (DEF) defMakeActors(this, d, LX);
    else {
      this.kings = [0, 1].map(function (t) { return makeActorBody(newActor(t, true, t === 0 ? d.p1 : d.p2), LX.kings[t].x, LX.kings[t].y); });
      this.fighters = [0, 1].map(function (t) { var f = makeActorBody(newActor(t, false, t === 0 ? d.p1 : d.p2), LX.spawns[t].x, LX.spawns[t].y); f.facing = kx[1 - t] >= f.x ? 1 : -1; return f; });
      this.actors = this.kings.concat(this.fighters);
      this.ctrl = [this.mode === 'watch' ? makeAI(this.fighters[0]) : null, this.mode === '2p' ? null : makeAI(this.fighters[1])];
    }
    this.actors.forEach(function (a) { a.pts = worldPts(a); });
    // HUD
    this.hud = this.add.graphics().setDepth(100);
    var hudObjs = [this.hud];
    var self = this;
    function ht(x, y, size, col, ox) { var t = self.add.text(x, y, '', { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color: col, stroke: '#000000', strokeThickness: Math.round(size / 5) }).setOrigin(ox, 0).setDepth(101); hudObjs.push(t); return t; }
    this.hName = [ht(40, 18, 40, CH[d.p1].hud, 0), ht(W - 40, 18, 40, CH[d.p2].hud, 1)];
    if (this.def) this.hName[1].setY(20);
    this.hKing = [ht(96, 72, 24, '#ffe9a0', 0), ht(W - 96, 72, 24, '#ffe9a0', 1)];
    this.hStat = [ht(40, 150, 24, '#ffffff', 0), ht(W - 40, 150, 24, '#ffffff', 1)];
    this.hTimer = ht(W / 2, 32, 50, '#ffd23c', 0.5);
    this.hRound = ht(W / 2, 100, 24, '#ffffff', 0.5);
    this.hHelp = this.add.text(W / 2, H - 34, '', { fontFamily: FONT, fontSize: '22px', fontStyle: '700', color: '#333333', align: 'center' }).setOrigin(0.5, 0.5).setDepth(101); hudObjs.push(this.hHelp);
    this.hCan = this.add.text(W / 2, 205, '', { fontFamily: FONT, fontSize: '26px', fontStyle: '900', color: '#ffffff', stroke: '#000000', strokeThickness: 6, align: 'center' }).setOrigin(0.5, 0).setDepth(101); hudObjs.push(this.hCan);
    this.ov = new OText(this, W / 2, 440, 190, '#ffffff', '#1e3cb4'); this.ov.setDepth(110); hudObjs.push(this.ov.back, this.ov.front);
    this.ov2 = new OText(this, W / 2, 600, 64, '#ffffff', '#000000'); this.ov2.setDepth(110); hudObjs.push(this.ov2.back, this.ov2.front);
    this.pauseG = this.add.graphics().setDepth(120); hudObjs.push(this.pauseG);
    this.pauseT = this.add.text(W / 2, 170, '', { fontFamily: FONT, fontSize: '32px', fontStyle: '700', color: '#ffffff', align: 'center', lineSpacing: 14 }).setOrigin(0.5, 0).setDepth(121); hudObjs.push(this.pauseT);
    this.cameras.main.ignore(hudObjs);
    this.ovKind = null; this.ovT = 0;
    window.__sf = { scene: this };
  }
  update(time, delta) {
    this.acc += Math.min(delta, 100);
    var n = 0;
    while (this.acc >= STEP && n < 4) { this.tick(); this.acc -= STEP; n++; }
    if (n >= 4) this.acc = 0;
    this.draw();
  }
  exitBattle() { this.scene.start('Title', this.data0.fromEditor ? { openEditor: this.data0.layout } : {}); }
  showOv(text, kind, sub) { this.ovKind = kind; this.ovT = 0; this.ov.set(text); this.ov2.set(sub || ''); }
  tick() {
    pollHuman();
    if (sysPressed('KeyM')) muted = !muted;
    if (sysPressed('Escape') || sysPressed('KeyP') || sysPressed('PadStart')) { if (this.phase !== 'over') this.paused = !this.paused; }
    if (this.paused) {
      if (sysPressed('KeyQ')) { sysClear(); this.exitBattle(); return; }
      sysClear(); return;
    }
    this.frame++; this.ovT++;
    if (this.phase === 'over') {
      this.phaseT++;
      if (this.phaseT > 60 && (sysPressed('Enter') || sysPressed('Space') || sysPressed('PadStart') || INP[0].pl)) { sysClear(); this.exitBattle(); return; }
      if (this.def && this.phaseT > 30 && sysPressed('KeyR')) { sysClear(); this.scene.restart(this.data0); return; }
    }
    sysClear();
    updateWords();
    if (this.hitstop > 0) { this.hitstop--; return; }
    var dt = this.ts;
    if (this.slowT > 0) { this.slowT--; if (this.slowT <= 0) this.ts = 1; }
    if (this.camBack > 0) { this.camBack--; if (this.camBack === 0) { this.cameras.main.pan(W / 2, H / 2, 300, 'Sine.easeInOut', true); this.cameras.main.zoomTo(1, 300, 'Sine.easeInOut', true); } }
    this.phaseFlow();
    // 입력
    var inps = [EMPTY, EMPTY], nF = this.fighters.length;
    if (this.phase === 'fight') {
      for (var i = 0; i < nF; i++) inps[i] = this.ctrl[i] ? aiTick(this.ctrl[i], dt) : INP[i];
    } else { for (var j = 0; j < nF; j++) if (this.ctrl[j]) aiTick(this.ctrl[j], dt); }
    // 지연 생성물
    for (var di = this.delayed.length - 1; di >= 0; di--) { var dd = this.delayed[di]; dd.t -= dt; if (dd.t <= 0) { this.delayed.splice(di, 1); dd.fn(); } }
    // 고체 목록 (땅 판정용)
    this.solids = allBodies().filter(function (b) { return b.gd && (b.gd.kind === 'ground' || b.gd.kind === 'block' || b.gd.kind === 'cluster' || b.gd.kind === 'cannon' || b.gd.kind === 'fighter' || b.gd.kind === 'king'); });
    // 전사·왕
    for (var f = 0; f < nF; f++) { var fi = this.fighters[f]; if (this.phase === 'over' && this.winner === fi.team && fi.state !== 'rag' && fi.state !== 'win' && fi.grounded) { leaveCannon(fi); setState(fi, 'win'); } updateFighter(fi, inps[f], dt); }
    this.kings.forEach(function (k) { updateKing(k, dt); });
    if (this.def) this.enemies.forEach(function (e) { if (e.hitCd > 0) e.hitCd -= dt; updateFighter(e, enemyTick(e, dt), dt); });
    // 물리 2단계
    rebuildClusters();
    for (var s = 0; s < 2; s++) { this.matter.world.step(STEP / 2 * dt); processImpacts(); rebuildClusters(); }
    this.postPhysics(dt);
  }
  postPhysics(dt) {
    var self = this;
    // 블록
    this.blocks.forEach(function (b) {
      var gd = b.gd; if (gd.dead) return;
      if (gd.hitT > 0) gd.hitT -= dt;
      if (gd.frozen > 0) { gd.frozen -= dt; if (gd.frozen <= 0) { gd.frozen = 0; b.parent.friction = 0.75; b.parent.frictionStatic = 1.1; } }
      if (gd.life > 0) { gd.life -= dt; if (gd.life <= 0) breakBlock(b); }
      if (gd.burn > 0) burnTick(b, dt);
      if (!gd.dead && (b.position.y > H + 300 || b.position.x < -300 || b.position.x > W + 300)) { gd.dead = true; if (b.parent === b) self.matter.world.remove(b); else self.dirty.push(b.parent); }
    });
    rebuildClusters();
    this.blocks = this.blocks.filter(function (b) { return !b.gd.dead; });
    this.debris = this.debris.filter(function (d) { d.gd.life -= dt; if (d.gd.life <= 0 || d.position.y > H + 200) { self.matter.world.remove(d); return false; } return true; });
    // 포탄
    this.balls = this.balls.filter(function (b) {
      var gd = b.gd; if (gd.dead) return false;
      gd.age += dt;
      if (self.frame % 2 === 0) { gd.trail.unshift([b.position.x, b.position.y]); if (gd.trail.length > 8) gd.trail.pop(); }
      var bv = getV(b), v = spd(bv);
      if (v < 0.8) gd.rest += dt; else gd.rest = 0;
      if (gd.split && !gd.didSplit && gd.age > 8 && bv.y > 0) splitBall(b);
      if (gd.fire && self.frame % 2 === 0) S.parts.push({ k: 'flame', x: b.position.x + rnd(-6, 6), y: b.position.y + rnd(-6, 6), vx: rnd(-1, 1), vy: rnd(-2, -0.5), life: 16, max: 16, c: Math.random() < 0.5 ? '#ff7a1e' : '#ffd23c', s: rnd(8, 13) });
      if (gd.bomb && gd.age > 180 && !gd.exploded) { gd.exploded = true; explode(b.position.x, b.position.y, 150, { blockDmg: 95, actorDmg: 34, push: 15, team: -1, ragR: 110, word: '콰광!' }); killBall(b); return false; }
      // 일반탄: 아무것도 못 맞히면 3초 뒤 폭발
      if (!gd.bomb && !gd.boulder && !gd.hit && gd.age >= 180 && !gd.exploded) { gd.exploded = true; explode(b.position.x, b.position.y, 110, { blockDmg: 55, actorDmg: 20, push: 11, team: -1, ragR: 70, word: '펑!', color: '#ff8a1e' }); killBall(b); return false; }
      if ((gd.hit || gd.bomb) && gd.rest > 90 || gd.age > 700 || b.position.y > H + 200 || b.position.x < -200 || b.position.x > W + 200) { killBall(b); return false; }
      return true;
    });
    updateItems(dt);
    updateShields(dt);
    updateSiege(dt);
    // 대포
    this.cannons.forEach(function (c) {
      if (c.cd > 0) c.cd -= dt; if (c.recoil > 0) c.recoil = Math.max(0, c.recoil - dt);
      if (c.user && (c.user.state !== 'cannon' || c.user.dead)) { c.user.cannon = null; c.user = null; c.charging = false; }
    });
    // 와르르!
    var recent = this.breaks.filter(function (b) { return self.frame - b.t < 40; });
    this.breaks = recent;
    if (recent.length >= 5 && this.frame - this.lastCrash > 90) {
      this.lastCrash = this.frame;
      var ax = 0, ay = 0; recent.forEach(function (b) { ax += b.x; ay += b.y; });
      mkWord('와르르!', ax / recent.length, ay / recent.length - 80, true); shake(7);
    }
    // 자세·잔상
    this.actors.forEach(function (a) {
      if (a.rag) return;
      a.x = a.body.position.x; a.y = a.body.position.y + a.bh / 2;
      var pts = worldPts(a); a.pts = pts;
      var fast = a.state === 'attack' && a.move && (a.move.wpn || a.move.aura || a.move.ghost || a.move.spin || a.move.super);
      if (fast && self.frame % 2 === 0) { a.ghosts.unshift(pts.slice()); if (a.ghosts.length > 3) a.ghosts.pop(); }
      else if (!fast && self.frame % 2 === 0 && a.ghosts.length) a.ghosts.pop();
      if (a.move && a.move.trail && a.mf >= a.move.hit[0] - 4 && a.mf <= a.move.hit[1] + 2) { a.trail.unshift(weaponTip(pts, a.def.wpn, a.k)); if (a.trail.length > 7) a.trail.pop(); }
      else if (a.trail.length) a.trail.pop();
    });
    updateEnts(dt);
    updateFx(dt);
  }
  phaseFlow() {
    if (this.def) { defPhase(this); return; }
    this.phaseT++;
    if (this.phase === 'intro') {
      if (this.phaseT === 2) {
        var final = this.wins[0] === 1 && this.wins[1] === 1;
        this.showOv(final ? 'FINAL ROUND' : 'ROUND ' + this.round, 'round', '상대 왕을 쓰러뜨려라!');
        voice(final ? 'rf' : this.round === 1 ? 'r1' : 'r2');
      }
      if (this.phaseT === 90) { this.showOv('FIGHT!', 'fight'); voice('fight'); sfx('boom_s', 0); }
      if (this.phaseT >= 118) { this.phase = 'fight'; this.phaseT = 0; }
    } else if (this.phase === 'fight') {
      this.timer--;
      if (this.timer <= 0) {
        var a = this.kings[0].hp, b = this.kings[1].hp;
        this.endRound(a > b ? 0 : b > a ? 1 : -1, 'TIME OVER');
      }
    } else if (this.phase === 'ko') {
      if (this.phaseT === 150 && this.winner >= 0 && this.wins[this.winner] >= 2) {
        this.phase = 'over'; this.phaseT = 0;
        var wc = CH[this.fighters[this.winner].ch];
        this.showOv('WINNER', 'over', teamLabel(this.winner) + ' ' + wc.name + '   ' + this.wins[0] + ' : ' + this.wins[1] + '\nEnter: 처음 화면');
        sfx('select', 0);
      } else if (this.phaseT >= 240) {
        var d0 = this.data0, o0 = d0.opts || {}, self = this;
        var next = { mode: this.mode, p1: d0.p1, p2: d0.p2, wins: this.wins, round: this.round + 1, layout: d0.layout, fromEditor: d0.fromEditor, opts: o0 };
        this.phase = 'prep';
        if (o0.ruins) {
          next.builtRef = this.builtRef;
          prepareRound('repair', this.snapshotRuins(), next, this, function (L) { next.layoutData = L; self.scene.resume(); self.scene.restart(next); });
        } else if (o0.build) {
          prepareRound('build', toFull(getLayout(d0.layout)), next, this, function (L) { next.layoutData = L; next.builtRef = L; self.scene.resume(); self.scene.restart(next); });
        } else this.scene.restart(next);
      }
    }
  }
  snapshotRuins() {
    var L = this.roundLayout;
    var blocks = this.blocks.filter(function (b) { var gd = b.gd; return !gd.dead && gd.mat !== 'crystal' && b.position.x > 10 && b.position.x < W - 10 && b.position.y < G + 5; })
      .map(function (b) { var gd = b.gd; return { x: r1(b.position.x), y: r1(b.position.y), w: r1(gd.w + 0.5), h: r1(gd.h + 0.3), mat: gd.mat, a: r1(partAngle(b) / DEG), hp: Math.max(1, Math.round(gd.hp)) }; });
    return deepc({ id: L.id, name: L.name, mirror: false, blocks: blocks, kings: L.kings, cannons: L.cannons, spawns: L.spawns, catapults: L.catapults, rams: L.rams });
  }
  endRound(winner, text) {
    if (this.def) { defOver(this); return; }
    if (this.phase !== 'fight') return;
    this.phase = 'ko'; this.phaseT = 0; this.winner = winner;
    if (winner >= 0) this.wins[winner]++;
    this.showOv(text, 'ko', winner >= 0 ? teamLabel(winner) + ' 승리' : '무승부');
    this.cannons.forEach(function (c) { c.charging = false; });
    this.siege.forEach(function (o) { o.charging = false; });
  }
  draw() {
    var g = this.g;
    g.clear();
    var showAim = true;
    this.blocks.forEach(function (b) { drawBlock(g, b); });
    this.debris.forEach(function (d) {
      var a = clamp(d.gd.life / 40, 0, 1);
      g.fillStyle(C(MAT[d.gd.mat].fill), a); g.fillPoints(d.vertices, true);
      g.lineStyle(2, 0x111111, a); g.strokePoints(d.vertices, true, true);
    });
    this.siege.forEach(function (o) { if (o.type === 'ram') drawRam(g, o); else drawCatapult(g, o); });
    this.cannons.forEach(function (c) { drawCannon(g, c, showAim && c.user && (!S.ctrl[c.team] || S.mode === 'watch')); });
    this.kings.forEach(function (k) { drawActor(g, k); });
    this.fighters.forEach(function (f) { drawActor(g, f); });
    this.enemies.forEach(function (e) { drawActor(g, e); });
    drawEnts(g);
    this.balls.forEach(function (b) {
      var gd = b.gd, r = gd.r;
      for (var i = gd.trail.length - 1; i >= 1; i--) { g.fillStyle(0x777777, 0.18 * (1 - i / gd.trail.length)); g.fillCircle(gd.trail[i][0], gd.trail[i][1], r * (1 - i * 0.08)); }
      g.fillStyle(gd.bomb ? 0x2a1a1a : 0x222222, 1); g.fillCircle(b.position.x, b.position.y, r);
      g.lineStyle(3, 0x111111, 1); g.strokeCircle(b.position.x, b.position.y, r);
      g.fillStyle(0xffffff, 0.35); g.fillCircle(b.position.x - r * 0.35, b.position.y - r * 0.35, r * 0.3);
      // 못 맞힌 일반탄: 터지기 1초 전부터 빨갛게 깜빡임
      if (!gd.bomb && !gd.boulder && !gd.hit && gd.age > 120 && Math.floor(S.frame / (gd.age > 160 ? 3 : 6)) % 2 === 0) { g.fillStyle(0xff3a1e, 0.55); g.fillCircle(b.position.x, b.position.y, r + 4); }
      if (gd.bomb) {
        g.fillStyle(0xd02a1a, 1); g.fillRect(b.position.x - r * 0.75, b.position.y - 3, r * 1.5, 6);
        if (Math.floor(S.frame / 4) % 2 === 0) { g.fillStyle(0xffd23c, 1); g.fillCircle(b.position.x + Math.cos(b.angle - 1) * r, b.position.y + Math.sin(b.angle - 1) * r, 5); }
      }
    });
    drawShields(g);
    drawItem(g);
    drawParts(g, this.parts);
    drawLines(g, this.lines);
    this.drawHUD();
  }
  drawHUD() {
    var h = this.hud, self = this;
    if (this.def) drawDefHUD(this);
    else {
    h.clear();
    for (var i = 0; i < 2; i++) {
      var f = this.fighters[i], k = this.kings[i], flip = i === 1, x0 = flip ? W - 40 - 640 : 40, ch = CH[f.ch];
      var who = i === 0 ? (this.mode === 'watch' ? 'AI ' : '1P ') : (this.mode === '2p' ? '2P ' : 'AI ');
      this.hName[i].setText(who + ch.name);
      // 왕 체력
      h.fillStyle(0x0f0f14, 0.92); h.fillRoundedRect(x0 - 6, 66, 652, 44, 10);
      h.fillStyle(0x3c1414, 1); h.fillRoundedRect(x0 + 50, 74, 584, 28, 7);
      var kv = k.hp / k.max, kc = kv > 0.5 ? 0x3cdc5a : kv > 0.25 ? 0xfac828 : 0xf03c28;
      if (kv > 0) { h.fillStyle(kc, 1); if (!flip) h.fillRoundedRect(x0 + 50, 74, 584 * kv, 28, 7); else h.fillRoundedRect(x0 + 50 + 584 * (1 - kv), 74, 584 * kv, 28, 7); }
      var cx = flip ? x0 + 640 - 26 : x0 + 22, cy = 88;
      h.fillStyle(0xffd23c, 1); h.fillPoints([{ x: cx - 15, y: cy + 9 }, { x: cx - 16, y: cy - 9 }, { x: cx - 7, y: cy - 1 }, { x: cx, y: cy - 14 }, { x: cx + 7, y: cy - 1 }, { x: cx + 16, y: cy - 9 }, { x: cx + 15, y: cy + 9 }], true);
      this.hKing[i].setText('왕 ' + Math.ceil(k.hp)).setPosition(flip ? W - 96 : 96, 72);
      // 전사 체력
      var fv = f.hp / f.max, fx = flip ? W - 40 - 380 : 40;
      h.fillStyle(0x0f0f14, 0.85); h.fillRoundedRect(fx - 4, 118, 388, 22, 6);
      if (fv > 0) { h.fillStyle(C(ch.hud), 1); if (!flip) h.fillRect(fx, 122, 380 * fv, 14); else h.fillRect(fx + 380 * (1 - fv), 122, 380 * fv, 14); }
      // 승리 점
      for (var w = 0; w < 2; w++) {
        var dx = flip ? W - 40 - 640 - 30 - w * 34 : 40 + 640 + 30 + w * 34;
        h.fillStyle(this.wins[i] > w ? 0xffd23c : 0x000000, this.wins[i] > w ? 1 : 0.25); h.fillCircle(dx, 88, 12); h.lineStyle(3, 0x222222, 1); h.strokeCircle(dx, 88, 12);
      }
      var c = this.cannons[i];
      var cdSp = f.cdSp > 0 ? (f.cdSp / 60).toFixed(1) + '초' : '준비!';
      var cs = c.cd > 0 ? (c.cd / 60).toFixed(1) + '초' : '준비';
      var st = f.dead ? '쓰러짐 · 부활까지 ' + Math.max(0, f.respawnT / 60).toFixed(1) + '초' : ch.spName + ' ' + cdSp + '   대포 ' + cs + ' (' + AMMO_NAME[c.ammo] + ')';
      if (!f.dead && ch.sName) st += '\n특수 ' + SKEYS.map(function (sk, si) { return (si ? (si === 1 ? '↑' : '↓') : '') + ch.sName[si] + (f.cdK[sk] > 0 ? ' ' + Math.ceil(f.cdK[sk] / 60) : ' ●'); }).join(' · ');
      if (!f.dead) { if (c.special) st += '   · 다음 탄: ' + (c.special === 'split' ? '분열탄' : '화염탄'); if (k.shieldT > 0) st += '   · 왕 보호막 ' + Math.ceil(k.shieldT / 60) + '초'; }
      this.hStat[i].setText(st);
    }
    // 타이머
    h.fillStyle(0x0f0f14, 0.94); h.fillCircle(W / 2, 62, 48); h.lineStyle(4, 0xffc83c, 1); h.strokeCircle(W / 2, 62, 48);
    var ts = Math.ceil(this.timer / 60);
    this.hTimer.setText(String(ts)).setColor(ts <= 15 && Math.floor(this.frame / 15) % 2 ? '#ff5a3a' : '#ffd23c');
    this.hRound.setText('ROUND ' + this.round + '  ·  ' + this.layoutName);
    }
    // 대포 탑승 안내
    var onCan = this.fighters.filter(function (f, i2) { return f.cannon && !self.ctrl[i2]; });
    var onSg = this.fighters.filter(function (f, i2) { return f.siege && !self.ctrl[i2]; });
    if (onSg.length) {
      var ps = BIND[this.fighters.indexOf(onSg[0]) === 1 ? 1 : 0];
      this.hCan.setText(onSg[0].siege.type === 'catapult'
        ? '투석기:  ' + keyLabel(ps.h) + ' 꾹 눌러 힘 모으기 → 떼면 발사   ·   ' + keyLabel(ps.left) + ' ' + keyLabel(ps.right) + ' 내리기'
        : '공성 망치:  적 쪽으로 밀기 · 반대로 당기기 · 세게 밀수록 세게 들이받음   ·   ' + keyLabel(ps.down) + ' 내리기');
    } else if (onCan.length) {
      var p = BIND[this.fighters.indexOf(onCan[0]) === 1 ? 1 : 0];
      this.hCan.setText('대포 각도 ' + Math.round(onCan[0].cannon.ang) + '°   ·   ' + keyLabel(p.up) + ' ' + keyLabel(p.down) + ' 각도   ·   ' + keyLabel(p.h) + ' 꾹 눌러 힘 모으기 → 떼면 발사   ·   ' + keyLabel(p.l) + ' 탄 바꾸기   ·   ' + keyLabel(p.left) + ' ' + keyLabel(p.right) + ' 대포 굴리기   ·   ' + keyLabel(p.s) + ' 내리기');
    } else this.hCan.setText('');
    var b0 = BIND[0], b1 = BIND[1];
    var line1 = '1P  ' + keyLabel(b0.left) + keyLabel(b0.right) + ' 이동 · ' + keyLabel(b0.up) + ' 점프 · ' + keyLabel(b0.down) + ' 막기/대포 타기 · ' + keyLabel(b0.l) + ' 약 · ' + keyLabel(b0.h) + ' 강 · ' + keyLabel(b0.s) + ' 특수(↑↓) · ' + keyLabel(b0.sp) + ' 필살';
    var line2 = '2P  ←→ 이동 · ↑ 점프 · ↓ 막기/대포 · ' + keyLabel(b1.l) + '(,) 약 · ' + keyLabel(b1.h) + '(.) 강 · ' + keyLabel(b1.s) + '(/) 특수 · ' + keyLabel(b1.sp) + ' 필살';
    var pty = this.def ? this.def.party : null;
    this.hHelp.setText(this.def ? (pty === '2p' ? line1 + '      ' + line2 : pty === 'watch' ? 'AI 관전 중  ·  Esc 일시정지 → Q 처음 화면' : line1 + '      ·  Esc 일시정지')
      : this.mode === '2p' ? line1 + '      ' + line2 : this.mode === 'ai' ? line1 + '      ·  Esc 일시정지' : 'AI 관전 중  ·  Esc 일시정지 → Q 처음 화면');
    // 오버레이
    var o = this.ov, t = this.ovT;
    if (this.ovKind === 'round') { o.setVisible(t < 80).setScale(Math.max(1, 1.8 - t * 0.12)).setAlpha(t < 70 ? 1 : (80 - t) / 10); o.front.setStroke('#1e3cb4', 22); this.ov2.setVisible(t < 80).setAlpha(t < 70 ? 1 : (80 - t) / 10); }
    else if (this.ovKind === 'fight') { o.setVisible(t < 34).setScale(Math.max(1, 2.6 - t * 0.35)).setAlpha(t < 26 ? 1 : (34 - t) / 8).setRotation(-0.08); o.front.setStroke('#c81e00', 22); o.setFill('#ffdc28'); this.ov2.setVisible(false); }
    else if (this.ovKind === 'ko') { o.setVisible(t < 140).setScale(Math.max(1, 3.0 - t * 0.4)).setAlpha(t < 126 ? 1 : (140 - t) / 14).setRotation(-0.07); o.front.setStroke('#ffe63c', 22); o.setFill('#ff2a1e'); this.ov2.setVisible(t > 20 && t < 140); }
    else if (this.ovKind === 'gover') { o.setVisible(true).setScale(Math.max(0.62, 1.5 - t * 0.09)).setAlpha(1).setRotation(-0.04); o.front.setStroke('#b41400', 22); o.setFill('#ffdc32'); this.ov2.setVisible(t > 20).setScale(0.62).setAlpha(1); }
    else if (this.ovKind === 'over') { o.setVisible(true).setScale(Math.max(1, 2.2 - t * 0.12)).setAlpha(1).setRotation(-0.04); o.front.setStroke('#b41400', 22); o.setFill('#ffdc32'); this.ov2.setVisible(t > 20); }
    else { o.setVisible(false); this.ov2.setVisible(false); }
    // 일시정지
    this.pauseG.clear(); this.pauseT.setText('');
    if (this.paused) {
      this.pauseG.fillStyle(0x0a0a10, 0.9); this.pauseG.fillRect(0, 0, W, H);
      var lines = ['일시정지', '',
        (this.def ? (this.def.kind === 'boss' ? '목표: 쓰러뜨릴 수 없는 흑기사 대왕을 최대한 오래 막고 대미지 넣기 (30초마다 분노)' : '목표: 오른쪽에서 오는 적을 막고 왕 지키기 · 단검병 2대 · 검병 3대 · 철퇴 방패병 방패 2대 + 3대 · 10웨이브마다 대검 기사 10대') + '   ·   왕이 쓰러지면 게임 오버'
          : '목표: 상대 성을 부수고 왕을 쓰러뜨리기 (3판 2선승)') + '   ·   배경: ' + this.layoutName,
        '대포: 자기 대포 옆에서 아래 키 → 위/아래 각도 · 좌우 = 대포 굴려서 옮기기 · 강 꾹 눌렀다 떼면 발사 · 약 = 폭탄/인간 포탄 · 특수 = 내리기',
        '투석기·공성 망치: 옆에서 아래 키로 잡기 · 투석기는 강 꾹 → 떼면 발사 · 망치는 밀어서 들이받기',
        '벽돌은 서로 붙어 있고, 큰 충격을 받으면 이음새가 끊어져 떨어져 나감',
        '아이템: 하늘에서 상자가 떨어지면 먼저 닿기 — 강철 보강 · 보급 낙하 · 왕 보호막 · 분열탄 · 화염탄',
        '약 3번 → 강 = 마무리 (상대가 래그돌로 날아감) · 공중에 뜬 상대에게 강도 마무리',
        '아래 키를 누르고 있으면 막기 · 무기로 포탄을 치면 받아치기 · 블록도 무기로 부술 수 있음',
        '데미지 = 부딪힌 속도 × 무게  (포탄·떨어지는 블록·날아온 래그돌 모두)',
        '언 블록은 미끄럽고 1.5배 잘 부서짐 · 나무 블록은 불에 탐',
        '특수(H · 2P 숫자3 또는 /): 그냥 · ↑+특수 · ↓+특수 · 필살(R): 대기시간 · 투사체는 성 블록과 왕도 때림(내 성벽은 통과)',
        '', 'Esc: 계속하기    Q: ' + (this.data0.fromEditor ? '배경 편집으로' : '처음 화면') + '    M: 소리 ' + (muted ? '켜기' : '끄기')];
      this.pauseT.setText(lines.join('\n'));
    }
  }
}

// ---------------------------------------------------------------- boot
/*@@NET@@*/
var game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'wrap', width: W, height: H, backgroundColor: '#fdfdfb',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'matter', matter: { gravity: { y: GY }, autoUpdate: false, enableSleeping: true, positionIterations: 10, velocityIterations: 8, constraintIterations: 4, debug: false } },
  input: { keyboard: false, gamepad: false },
  render: { antialias: true },
  scene: [TitleScene, BattleScene, NetViewScene]
});
game.events.on('postrender', function () { netHostSend(); });
window.__sfGame = game;
window.__menu = menuState;
window.__sfDbg = { fireCannon: fireCannon, mountSiege: mountSiege, startMove: startMove, requested: requested };
window.__sfStart = function (mode, p1, p2, party) { game.scene.getScenes(true).forEach(function (s) { s.scene.stop(); }); game.scene.start('Battle', { mode: mode, p1: p1, p2: p2, wins: [0, 0], round: 1, party: party || 'solo' }); };
})();

