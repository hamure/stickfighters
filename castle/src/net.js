// =====================================================================
//  네트워크 대전 (PeerJS · WebRTC 직접 연결)
//  · 방장(호스트)이 게임을 전부 계산하고, 참가자는 키 입력만 보냄 → 참가자는 '2P'로 조작
//  · 호스트는 매 화면의 그리기 명령을 압축해서 보내고, 참가자는 그대로 그림 (두 컴퓨터가 어긋날 일이 없음)
//  · 처음 화면에서 N → 방 만들기 / 참가 · 6자리 코드 · 링크(?room=코드)로 바로 참가
// =====================================================================
var NET_VER = 'castle-1';
var NET_PREFIX = 'sfcastle-v1-';
var NET = { role: null, peer: null, conn: null, code: '', status: 'idle', msg: '', connected: false,
  rem: { h: 0, c: [0, 0, 0, 0, 0, 0, 0, 0], seen: [0, 0, 0, 0, 0, 0, 0, 0] }, aud: [], busy: false, sendT: 0, inT: 0, ping: 0, lastRecv: 0, frames: 0,
  myCnt: [0, 0, 0, 0, 0, 0, 0, 0], prevHeld: 0 };
function netHost() { return NET.role === 'host' && NET.connected; }
function netGuest() { return NET.role === 'guest' && NET.connected; }

// ---------------------------------------------------------------- 소리: 호스트가 낸 소리를 참가자에게도
var _sfx0 = sfx, _voice0 = voice, _tone0 = tone, _noise0 = noise, _inSfx = false;
sfx = function (n, gap) { if (netHost()) NET.aud.push(['s', n, gap]); _inSfx = true; try { _sfx0(n, gap); } finally { _inSfx = false; } };
voice = function (k) { if (netHost()) NET.aud.push(['v', k]); _voice0(k); };
tone = function () { if (netHost() && !_inSfx) NET.aud.push(['t'].concat([].slice.call(arguments))); _tone0.apply(null, arguments); };
noise = function () { if (netHost() && !_inSfx) NET.aud.push(['n'].concat([].slice.call(arguments))); _noise0.apply(null, arguments); };
function netPlayAudio(list) {
  (list || []).forEach(function (a) {
    if (a[0] === 's') _sfx0(a[1], a[2]); else if (a[0] === 'v') _voice0(a[1]);
    else if (a[0] === 't') _tone0.apply(null, a.slice(1)); else if (a[0] === 'n') _noise0.apply(null, a.slice(1));
  });
}

// ---------------------------------------------------------------- 입력: 참가자 키 → 호스트의 2P
function netApplyRemote() {
  if (!netHost()) return;
  var o = INP[1], r = NET.rem;
  BTN.forEach(function (b, i) {
    var pressed = r.c[i] !== r.seen[i];
    o[b] = !!(r.h & (1 << i)) || pressed;
    o['p' + b] = pressed;
    r.seen[i] = r.c[i];
  });
}
function netGuestInput() {
  // 참가자는 어느 키 세트로 눌러도 됨 (WASD 쪽이든 방향키 쪽이든)
  var h = 0;
  BTN.forEach(function (b, i) {
    var on = INP[0][b] || INP[1][b], p = INP[0]['p' + b] || INP[1]['p' + b];
    if (on) h |= 1 << i;
    if (p) NET.myCnt[i] = (NET.myCnt[i] + 1) % 1000;
  });
  return { t: 'in', h: h, c: NET.myCnt.slice() };
}

