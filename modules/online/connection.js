// ---------------------------------------------------------------- online (WebRTC, delay-based lockstep)
// 두 사람이 키 입력만 주고받고, 같은 시뮬레이션을 똑같이 돌린다. 30프레임마다 상태 해시를 비교해서
// 어긋나면 방장(플레이어1) 상태를 통째로 보내 맞춘다.
var NET_VER = 'sf-online-1', NET_PREFIX = 'stickfighters-ltj-v1-', NET_CODECH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
var NET_LIBS = ['https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'];
var NET_SYNC_MODES = { intro: 1, fight: 1, ko: 1, revive: 1 };
var NET_SKIP = { buf: 1, scene: 1, replay: 1, click: 1, kb: 1, cs: 1 };
var NET = {
  on: false, connected: false, ui: 'choose', sel: 0, code: '', input: '', msg: '', copied: 0, peer: null, conn: null, me: 0,
  lock: false, rtt: 0, gen: 0, rcs: null, lastMsg: 0, toast: 0, quitAsk: false, pingT: null, padPrev: {},
  delay: 3, simF: 0, locF: 0, rmax: -1, inp: [{}, {}], cur: [0, 0], hash: {}, rhash: {}, pend: null, lastSnap: -999, stall: 0, rs: 1
};
function netRand() { NET.rs = (Math.imul(NET.rs, 1664525) + 1013904223) >>> 0; return NET.rs / 4294967296; }

// ---- connection
function netLoadLib(cb) {
  if (window.Peer) { cb(); return; }
  var i = 0;
  (function next() {
    if (i >= NET_LIBS.length) { netFail('온라인 기능을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
    var s = document.createElement('script'); s.src = NET_LIBS[i++]; s.async = true;
    s.onload = function () { if (window.Peer) cb(); else next(); };
    s.onerror = next;
    document.head.appendChild(s);
  })();
}
function netErrText(err) {
  var t = err && err.type;
  if (t === 'peer-unavailable') return '그 코드의 방을 찾을 수 없어요. 코드를 다시 확인해 주세요.';
  if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return '연결 서버에 접속할 수 없어요. 인터넷 연결을 확인해 주세요.';
  if (t === 'browser-incompatible') return '이 브라우저는 온라인 대전을 지원하지 않아요. 크롬이나 엣지로 열어 주세요.';
  if (t === 'webrtc') return '상대와 직접 연결하지 못했어요. 네트워크(방화벽) 문제일 수 있어요.';
  return '연결 오류가 났어요 (' + (t || '알 수 없음') + ')';
}
function netHost() {
  netClose();
  NET.ui = 'hosting'; NET.code = ''; NET.me = 0; NET.msg = ''; NET.copied = 0;
  netLoadLib(function () {
    var tries = 0;
    (function attempt() {
      var code = ''; for (var i = 0; i < 5; i++) code += NET_CODECH[Math.floor(Math.random() * NET_CODECH.length)];
      var p;
      try { p = new Peer(NET_PREFIX + code, { debug: 0 }); } catch (e) { netFail(netErrText({ type: 'browser-incompatible' })); return; }
      NET.peer = p;
      p.on('open', function () { if (NET.peer === p) NET.code = code; });
      p.on('connection', function (c) {
        if (NET.peer !== p) return;
        if (NET.conn && NET.connected) { c.on('open', function () { c.send({ t: 'full' }); setTimeout(function () { try { c.close(); } catch (e) {} }, 400); }); return; }
        // 아직 연결이 끝나지 않은(멈춘) 이전 시도는 버리고 새 시도를 받는다
        var old = NET.conn; NET.conn = null; try { if (old) old.close(); } catch (e) {}
        netSetupConn(c);
      });
      p.on('error', function (err) {
        if (NET.peer !== p || NET.connected) return;
        if (err && err.type === 'unavailable-id' && tries++ < 5) { try { p.destroy(); } catch (e) {} attempt(); return; }
        if (err && err.type === 'peer-unavailable') return;
        netFail(netErrText(err));
      });
    })();
  });
}
function netJoin(code) {
  netClose();
  NET.ui = 'connecting'; NET.code = code; NET.me = 1; NET.msg = '';
  netLoadLib(function () {
    var p;
    try { p = new Peer({ debug: 0 }); } catch (e) { netFail(netErrText({ type: 'browser-incompatible' })); return; }
    NET.peer = p;
    var jid = NET.joinId = (NET.joinId || 0) + 1;
    var to = setTimeout(function () { if (NET.joinId === jid && game.mode === 'online' && NET.ui === 'connecting' && !NET.connected) netFail('연결 시간이 지났어요. 코드를 확인하고 다시 시도해 주세요.'); }, 20000);
    p.on('disconnected', function () { if (NET.peer === p && !NET.connected) { clearTimeout(to); netFail('연결 서버와 연결이 끊겼어요. 다시 시도해 주세요.'); } });
    p.on('open', function () {
      if (NET.peer !== p) return;
      netSetupConn(p.connect(NET_PREFIX + code, { reliable: true, serialization: 'json' }));
    });
    p.on('error', function (err) { if (NET.peer !== p || NET.connected) return; clearTimeout(to); netFail(netErrText(err)); });
  });
}
function netSetupConn(c) {
  NET.conn = c;
  c.on('open', function () { if (NET.conn !== c) return; NET.lastMsg = performance.now(); c.send({ t: 'hello', v: NET_VER }); });
  c.on('data', function (d) { if (NET.conn === c && d && typeof d === 'object') { NET.lastMsg = performance.now(); netRecv(d); } });
  c.on('close', function () { if (NET.conn === c) netLost('상대와 연결이 끊겼어요.'); });
  c.on('error', function () { if (NET.conn === c) netLost('상대와 연결이 끊겼어요.'); });
}
function netSend(o) { try { if (NET.conn && NET.conn.open) NET.conn.send(o); } catch (e) {} }
function netRecv(d) {
  var other = 1 - NET.me;
  switch (d.t) {
    case 'hello':
      if (d.v !== NET_VER) { netSend({ t: 'badver' }); netFail('두 사람의 게임 파일 버전이 달라요. 같은 파일로 접속해 주세요.'); return; }
      if (!NET.connected) {
        NET.connected = true; NET.on = true; NET.gen = 0; NET.rtt = 0; NET.rcs = null;
        if (NET.pingT) clearInterval(NET.pingT);
        NET.pingT = setInterval(function () { netSend({ t: 'ping', ts: performance.now() }); }, 1000);
        netSend({ t: 'ping', ts: performance.now() });
        sfx('select'); netOpenSelect();
      }
      break;
    case 'badver': netFail('두 사람의 게임 파일 버전이 달라요. 같은 파일로 접속해 주세요.'); break;
    case 'full': netFail('이미 다른 사람이 들어가 있는 방이에요.'); break;
    case 'ping': netSend({ t: 'pong', ts: d.ts }); break;
    case 'pong': var r = performance.now() - d.ts; NET.rtt = NET.rtt ? NET.rtt * 0.7 + r * 0.3 : r; break;
    case 'cs': NET.rcs = d; if (game.mode === 'oselect' && d.g === NET.gen) netApplyRcs(); break;
    case 'start': if (NET.me === 1 && game.mode === 'oselect') netBegin(d.sel, d.seed, d.delay); break;
    case 'i':
      if (!NET.lock) break;
      for (var j = 0; j < d.m.length; j++) {
        var F = d.f + j;
        if (NET.inp[other][F] === undefined) NET.inp[other][F] = d.m[j];
        if (F > NET.rmax) NET.rmax = F;
      }
      break;
    case 'hs': if (NET.me === 0 && NET.lock) { NET.rhash[d.f] = d.h; netCheckHash(d.f); } break;
    case 'snap': if (NET.me === 1 && NET.lock) NET.pend = d; break;
    case 'bye': netLost('상대가 온라인 대전에서 나갔어요.'); break;
  }
}
function netLost(msg) {
  if (!NET.connected && NET.me === 0 && NET.ui === 'hosting' && NET.peer && !NET.peer.destroyed) { NET.conn = null; return; }
  netFail(msg);
}
function netFail(msg) {
  netClose();
  game.mode = 'online'; game.t = 0; NET.ui = 'error'; NET.msg = msg; sysLatch = {};
  sfx('block');
}
function netClose() {
  NET.lock = false; NET.on = false; NET.connected = false; NET.quitAsk = false; NET.pend = null;
  if (NET.pingT) { clearInterval(NET.pingT); NET.pingT = null; }
  var c = NET.conn, p = NET.peer; NET.conn = null; NET.peer = null;
  try { if (c) c.close(); } catch (e) {}
  try { if (p) p.destroy(); } catch (e) {}
}
function netLeave() {
  netSend({ t: 'bye' });
  var c = NET.conn, p = NET.peer; NET.conn = null; NET.peer = null;
  netClose();
  setTimeout(function () { try { if (c) c.close(); } catch (e) {} try { if (p) p.destroy(); } catch (e) {} }, 400);
  game.mode = 'menu'; game.t = 0; sysLatch = {};
}
function netCopy() {
  var txt = NET.code, done = function () { NET.copied = 90; sfx('tick'); };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(done, function () { netCopyOld(txt) && done(); }); return; }
  } catch (e) {}
  if (netCopyOld(txt)) done();
}
function netCopyOld(txt) {
  try { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); cv.focus(); return ok; } catch (e) { return false; }
}

