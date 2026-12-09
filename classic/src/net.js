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

// ---- character select (online)
function netOpenLobby() { netClose(); game.mode = 'online'; game.t = 0; NET.ui = 'choose'; NET.sel = 0; NET.msg = ''; }
function netOpenSelect() {
  NET.lock = false; NET.quitAsk = false; NET.pend = null; NET.gen++;
  game.mode = 'oselect'; game.t = 0; game.csT = 0;
  var a = CHARS.indexOf(game.sel[0]), b = CHARS.indexOf(game.sel[1]);
  game.cs = [{ cur: a < 0 ? 0 : a, done: false, msg: 0 }, { cur: b < 0 ? 2 : b, done: false, msg: 0 }];
  if (NET.rcs && NET.rcs.g === NET.gen) netApplyRcs();
  netSendCs();
}
function netSendCs() { var c = game.cs[NET.me]; netSend({ t: 'cs', g: NET.gen, cur: c.cur, done: c.done }); }
function netApplyRcs() {
  var o = game.cs[1 - NET.me], d = NET.rcs;
  if (d.done && !o.done) { sfx('select'); voice(CINFO[CHARS[d.cur]].voice); }
  o.cur = clamp(d.cur | 0, 0, 2); o.done = !!d.done;
  netFixClash();
}
function netFixClash() {
  // 둘 다 같은 캐릭터로 확정하면 플레이어2 쪽 확정을 푼다 (양쪽이 같은 규칙을 적용)
  var a = game.cs[0], b = game.cs[1];
  if (a.done && b.done && a.cur === b.cur) { b.done = false; if (NET.me === 1) { b.msg = 40; sfx('block'); netSendCs(); } }
}
function oselectFrame() {
  game.t++;
  if (sysPressed('Escape')) { netLeave(); return; }
  var me = NET.me, c = game.cs[me], before = c.cur + '|' + c.done;
  var A = INP[0], B = INP[1], inp = {};
  ['pleft', 'pright', 'pup', 'pdown', 'pl', 'ph'].forEach(function (k) { inp[k] = A[k] || B[k]; });
  game.cs.forEach(function (x) { if (x.msg > 0) x.msg--; });
  if (!c.done) {
    if (inp.pleft) { c.cur = (c.cur + 2) % 3; sfx('tick'); }
    if (inp.pright) { c.cur = (c.cur + 1) % 3; sfx('tick'); }
    if (inp.pup || inp.pl) csConfirm(me);
  } else if (inp.pdown || inp.ph) { c.done = false; sfx('tick'); }
  if (game.click) for (var i = 0; i < 3; i++) if (inRect(game.click, csRect(me, i))) {
    if (c.done && c.cur === i) c.done = false; else { c.done = false; c.cur = i; csConfirm(me); }
  }
  if (c.cur + '|' + c.done !== before) netSendCs();
  netFixClash();
  if (game.cs[0].done && game.cs[1].done) {
    game.csT = (game.csT || 0) + 1;
    if (me === 0 && game.csT > 50) {
      var sel = [CHARS[game.cs[0].cur], CHARS[game.cs[1].cur]];
      var seed = (Math.floor(Math.random() * 4294967295) + 1) >>> 0;
      var delay = clamp(Math.ceil((NET.rtt || 30) / 2 / STEP) + 2, 3, 9);
      netSend({ t: 'start', sel: sel, seed: seed, delay: delay });
      netBegin(sel, seed, delay);
    }
  } else game.csT = 0;
}

// ---- lockstep
function netBegin(sel, seed, delay) {
  NET.lock = true; NET.quitAsk = false; NET.delay = delay; NET.simF = 0; NET.locF = delay; NET.rmax = delay - 1;
  NET.inp = [{}, {}]; for (var i = 0; i < delay; i++) { NET.inp[0][i] = 0; NET.inp[1][i] = 0; }
  NET.cur = [0, 0]; NET.hash = {}; NET.rhash = {}; NET.pend = null; NET.lastSnap = -999; NET.stall = 0; NET.toast = 0;
  NET.rs = seed >>> 0; hitSeq = 1;
  game.frame = 0; game.sel = sel.slice(); game.buf = []; game.koIndex = 0; game.replay = null; game.scene = null;
  game.shake = 0; game.flash = 0; game.ov = null; game.hitstop = 0; game.timeScale = 1; game.slowAcc = 0; game.cine = null; game.rev = null;
  latch = [{}, {}]; sysLatch = {};
  startVS();
}
function netSample() {
  var m = 0, p, i;
  for (var k in keys) if (keys[k] && KEYMAP[k]) m |= 1 << BTN.indexOf(KEYMAP[k][1]);
  for (p = 0; p < 2; p++) for (var a in latch[p]) if (latch[p][a]) m |= 1 << BTN.indexOf(a);
  latch = [{}, {}];
  var pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (i = 0; pads && i < pads.length; i++) {
    var gp = pads[i]; if (!gp) continue;
    var b = gp.buttons, ax = gp.axes, pr = function (n) { return b[n] && b[n].pressed; };
    if (ax[0] < -0.5 || pr(14)) m |= 4; if (ax[0] > 0.5 || pr(15)) m |= 8;
    if (ax[1] < -0.5 || pr(12)) m |= 1; if (ax[1] > 0.5 || pr(13)) m |= 2;
    if (pr(0)) m |= 16; if (pr(1)) m |= 32; if (pr(2)) m |= 64; if (pr(3)) m |= 128;
    var st = pr(9); if (st && !NET.padPrev[i] && !NET.quitAsk) m |= 512; NET.padPrev[i] = st;
  }
  for (p = 0; p < 2; p++) [BIND[p].rv, ALT[p].rv].forEach(function (c) { if (c && (keys[c] || sysLatch[c])) m |= 256; });
  if (!NET.quitAsk && (sysLatch.Enter || sysLatch.NumpadEnter || sysLatch.Click)) m |= 512;
  sysLatch = {}; game.click = null;
  return m;
}
function netSetInp(p, m, q) {
  var o = INP[p];
  for (var i = 0; i < BTN.length; i++) { var on = !!(m & (1 << i)); o[BTN[i]] = on; o['p' + BTN[i]] = on && !(q & (1 << i)); }
}
function netMask(p, F) { var v = NET.inp[p][F]; return v === undefined ? 0 : v; }
function netRunFrame(quiet) {
  var F = NET.simF, m0 = netMask(0, F), m1 = netMask(1, F);
  netSetInp(0, m0, F > 0 ? netMask(0, F - 1) : 0); netSetInp(1, m1, F > 0 ? netMask(1, F - 1) : 0);
  NET.cur = [m0, m1];
  sysLatch = {}; game.click = null;
  var mu = muted; if (quiet) muted = true;
  simRng = netRand;
  try { frame(); } finally { simRng = null; if (quiet) muted = mu; }
  NET.simF = F + 1;
  if (!NET.lock) return;
  if (NET_SYNC_MODES[game.mode] && F % 30 === 0) {
    var h = netHash(); NET.hash[F] = h;
    if (NET.me === 1) { if (!quiet) netSend({ t: 'hs', f: F, h: h }); } else netCheckHash(F);
  }
  if (F % 300 === 0) {
    var lim = F - 900;
    [NET.inp[0], NET.inp[1], NET.hash, NET.rhash].forEach(function (o) { for (var k in o) if (+k < lim) delete o[k]; });
  }
}
function netTick() {
  if (sysPressed('KeyM')) { muted = !muted; delete sysLatch.KeyM; }
  if (NET.quitAsk) {
    if (sysPressed('Enter') || sysPressed('NumpadEnter') || sysPressed('KeyY')) { netLeave(); return; }
    if (sysPressed('Escape') || sysPressed('KeyN')) NET.quitAsk = false;
    delete sysLatch.Enter; delete sysLatch.NumpadEnter; delete sysLatch.Escape; delete sysLatch.Click;
  } else if (sysPressed('Escape')) { NET.quitAsk = true; delete sysLatch.Escape; sfx('tick'); }
  var me = NET.me, other = 1 - me;
  if (NET.locF < NET.simF + NET.delay) {
    NET.inp[me][NET.locF] = netSample(); NET.locF++;
    var from = Math.max(0, NET.locF - 4), arr = [];
    for (var F = from; F < NET.locF; F++) arr.push(NET.inp[me][F]);
    netSend({ t: 'i', f: from, m: arr });
  }
  if (NET.pend && NET.simF >= NET.pend.f) netApplySnap();
  if (NET.inp[other][NET.simF] !== undefined && NET.inp[me][NET.simF] !== undefined) {
    netRunFrame(false); NET.stall = 0;
    // 상대보다 2프레임 이상 뒤처졌으면 한 프레임 더 돌려 따라잡는다
    if (NET.lock && NET.rmax >= NET.simF + NET.delay + 1 && NET.inp[other][NET.simF] !== undefined && NET.inp[me][NET.simF] !== undefined) netRunFrame(false);
  } else NET.stall++;
  if (NET.toast > 0) NET.toast--;
}

// ---- desync check & resync
function netHash() {
  var s = [game.mode, game.t, game.timer, NET.rs, hitSeq, game.wins[0], game.wins[1], game.hitstop, game.ents.length];
  game.f.forEach(function (f) { s.push(f.x, f.y, f.vx, f.vy, f.hp, f.gauge, f.state, f.sf, f.mf, f.facing, f.sc, f.giantT, f.rifle ? f.rifle.n : -1); });
  game.ents.forEach(function (e) { s.push(e.type, e.x, e.y); });
  if (game.item) s.push(game.item.kind, game.item.x, game.item.y);
  var str = s.join('|'), h = 2166136261;
  for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function netCheckHash(F) {
  var a = NET.hash[F], b = NET.rhash[F];
  if (a === undefined || b === undefined) return;
  delete NET.hash[F]; delete NET.rhash[F];
  if (a !== b && NET.lock && NET_SYNC_MODES[game.mode] && NET.simF - NET.lastSnap > 120) {
    NET.lastSnap = NET.simF; NET.toast = 90;
    netSend({ t: 'snap', f: NET.simF, s: netEncodeState() });
  }
}
var NREFS = [], NREFMAP = new Map();
function netAddRef(o) { if (o && typeof o === 'object' && !NREFMAP.has(o)) { NREFMAP.set(o, NREFS.length); NREFS.push(o); } }
function netBuildRefs() {
  if (NREFS.length) return;
  Object.keys(DEFS).sort().forEach(function (k) {
    netAddRef(DEFS[k]);
    Object.keys(DEFS[k].moves).sort().forEach(function (m) { netAddRef(DEFS[k].moves[m]); });
  });
  [P_FIREBALL, P_SHARD, P_SPIKE, P_LASER, P_LASER_F, P_BULLET, P_BULLET6, P_BULLET_KB, P_JAV, P_CAGE, P_VORTEX, P_ICESPEAR, P_PILLAR, P_CRYSTAL_F, P_CRYSTAL].forEach(netAddRef);
  Object.keys(PO).sort().forEach(function (k) { netAddRef(PO[k]); });
  netAddRef(EMPTY); netAddRef(INP[0]); netAddRef(INP[1]);
}
function netEnc(v, seen) {
  if (typeof v === 'number') return isFinite(v) ? v : { $n: String(v) };
  if (typeof v === 'function' || v === undefined) return undefined;
  if (v === null || typeof v !== 'object') return v;
  if (NREFMAP.has(v)) return { $r: NREFMAP.get(v) };
  if (seen.has(v)) return { $s: seen.get(v) };
  var id = seen.size;
  if (Array.isArray(v)) {
    var prim = true;
    for (var i = 0; i < v.length && prim; i++) { var x = v[i]; if ((x !== null && typeof x === 'object') || typeof x === 'function' || (typeof x === 'number' && !isFinite(x))) prim = false; }
    if (prim) return v.slice();
    seen.set(v, id);
    return { $a: id, v: v.map(function (x) { var r = netEnc(x, seen); return r === undefined ? null : r; }) };
  }
  seen.set(v, id);
  var o = { '#': id };
  for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)) { var r = netEnc(v[k], seen); if (r !== undefined) o[k] = r; }
  return o;
}
function netDec(v, byId) {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.slice();
  if ('$r' in v) return NREFS[v.$r];
  if ('$s' in v) return byId[v.$s];
  if ('$n' in v) return Number(v.$n);
  if ('$a' in v) { var a = []; byId[v.$a] = a; for (var i = 0; i < v.v.length; i++) a.push(netDec(v.v[i], byId)); return a; }
  var o = {}; byId[v['#']] = o;
  for (var k in v) if (k !== '#') o[k] = netDec(v[k], byId);
  return o;
}
function netEncodeState() {
  netBuildRefs();
  var g = {}; for (var k in game) if (!NET_SKIP[k]) g[k] = game[k];
  return JSON.stringify(netEnc({ g: g, hitSeq: hitSeq, rs: NET.rs }, new Map()));
}
function netApplySnap() {
  var p = NET.pend; NET.pend = null;
  netBuildRefs();
  var st;
  try { st = netDec(JSON.parse(p.s), []); } catch (e) { return; }
  Object.keys(game).forEach(function (k) { if (!NET_SKIP[k]) delete game[k]; });
  for (var k in st.g) game[k] = st.g[k];
  hitSeq = st.hitSeq; NET.rs = st.rs >>> 0;
  var target = NET.simF; NET.simF = p.f;
  while (NET.simF < target && NET.lock) netRunFrame(true);
  NET.toast = 90;
}

// ---- lobby screens
var NET_BTNS = [[400, 420, 520, 190], [1000, 420, 520, 190]];
var NET_COPY = [760, 690, 400, 84], NET_JOINBTN = [760, 730, 400, 100];
function netCodeKey(e) {
  if (game.mode !== 'online' || NET.ui !== 'input' || e.ctrlKey || e.metaKey || e.altKey) return false;
  var ch = null;
  if (/^Key[A-Z]$/.test(e.code)) ch = e.code.charAt(3);
  else if (/^(Digit|Numpad)[0-9]$/.test(e.code)) ch = e.code.slice(-1);
  if (ch) {
    e.preventDefault();
    if (NET_CODECH.indexOf(ch) < 0) { NET.msg = '방 코드에는 ' + ch + ' 글자가 없어요 (I, O, 0, 1은 안 써요)'; sfx('block'); }
    else if (NET.input.length < 5) { NET.input += ch; NET.msg = ''; sfx('tick'); }
    return true;
  }
  if (e.code === 'Backspace') { e.preventDefault(); NET.input = NET.input.slice(0, -1); NET.msg = ''; return true; }
  return false;
}
window.addEventListener('paste', function (e) {
  if (game.mode !== 'online' || NET.ui !== 'input') return;
  var t = ((e.clipboardData || window.clipboardData).getData('text') || '').toUpperCase();
  var s = ''; for (var i = 0; i < t.length && s.length < 5; i++) if (NET_CODECH.indexOf(t[i]) >= 0) s += t[i];
  if (s) { NET.input = s; NET.msg = ''; sfx('tick'); e.preventDefault(); }
});
function onlineFrame() {
  game.t++;
  if (NET.copied > 0) NET.copied--;
  var c = game.click, ui = NET.ui;
  if (ui === 'choose') {
    if (sysPressed('ArrowLeft') || sysPressed('ArrowRight') || sysPressed('KeyA') || sysPressed('KeyD')) { NET.sel = 1 - NET.sel; sfx('tick'); }
    var act = -1;
    if (c) { if (inRect(c, NET_BTNS[0])) act = 0; else if (inRect(c, NET_BTNS[1])) act = 1; }
    if (sysPressed('Enter') || sysPressed('NumpadEnter') || sysPressed('Space')) act = NET.sel;
    if (sysPressed('Escape')) { game.mode = 'menu'; game.t = 0; return; }
    if (act === 0) { sfx('select'); netHost(); }
    else if (act === 1) { sfx('select'); NET.ui = 'input'; NET.input = ''; NET.msg = ''; }
  } else if (ui === 'input') {
    if (sysPressed('Escape')) { NET.ui = 'choose'; NET.msg = ''; return; }
    if (sysPressed('Enter') || sysPressed('NumpadEnter') || (c && inRect(c, NET_JOINBTN))) {
      if (NET.input.length === 5) { sfx('select'); netJoin(NET.input); }
      else { NET.msg = '코드 5자리를 모두 입력해 주세요'; sfx('block'); }
    }
  } else if (ui === 'hosting' || ui === 'connecting') {
    if (ui === 'hosting' && NET.code && ((c && inRect(c, NET_COPY)) || sysPressed('KeyC'))) netCopy();
    if (sysPressed('Escape')) { netClose(); NET.ui = 'choose'; }
  } else if (ui === 'error') {
    if (sysPressed('Enter') || sysPressed('NumpadEnter') || sysPressed('Escape') || c) { NET.ui = 'choose'; NET.msg = ''; }
  }
}
function netDots(t) { return ['', '.', '..', '...'][Math.floor(t / 20) % 4]; }
function drawCodeBoxes(str, y, cursor) {
  var bw = 150, gap = 26, x0 = W / 2 - (bw * 5 + gap * 4) / 2;
  for (var i = 0; i < 5; i++) {
    var x = x0 + i * (bw + gap), on = cursor && i === str.length;
    rrect(x, y, bw, 170, 18); ctx.fillStyle = '#fdfdfb'; ctx.fill();
    ctx.lineWidth = on ? 8 : 4; ctx.strokeStyle = on ? '#ffe23c' : '#4a4c5c'; ctx.stroke();
    if (str[i]) { ctx.font = '900 120px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#16171f'; ctx.fillText(str[i], x + bw / 2, y + 92); }
    else if (on && Math.floor(game.t / 20) % 2 === 0) { ctx.fillStyle = '#16171f'; ctx.fillRect(x + bw / 2 - 30, y + 135, 60, 8); }
  }
}
function netButton(r, label, sub, on, col, colOn) {
  var pul = on ? Math.sin(game.t / 6) * 4 : 0;
  ctx.fillStyle = on ? colOn : col; rrect(r[0] - pul, r[1] - pul, r[2] + pul * 2, r[3] + pul * 2, 18); ctx.fill();
  ctx.lineWidth = on ? 7 : 3; ctx.strokeStyle = on ? '#ffe23c' : '#4a4c5c'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
  ctx.font = '900 ' + (sub ? 58 : 46) + 'px ' + FONT; ctx.fillText(label, r[0] + r[2] / 2, r[1] + r[3] / 2 - (sub ? 22 : 0));
  if (sub) { ctx.font = '700 28px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText(sub, r[0] + r[2] / 2, r[1] + r[3] / 2 + 46); }
}
function drawOnline() {
  var t = game.t, ui = NET.ui;
  ctx.fillStyle = '#16171f'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 30;
  for (var s2 = -H; s2 < W; s2 += 100) { ctx.beginPath(); ctx.moveTo(s2 + (t * 2) % 100, H); ctx.lineTo(s2 + H + (t * 2) % 100, 0); ctx.stroke(); }
  outlinedText('온라인 대전', W / 2, 140, 130, '#ffffff', '#1e3cb4', 'center', -0.03);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '700 34px ' + FONT; ctx.fillStyle = '#9fe0ff';
  ctx.fillText('인터넷으로 멀리 있는 친구와 1:1 대전', W / 2, 250);
  var hint = 'Esc: 뒤로';
  if (ui === 'choose') {
    netButton(NET_BTNS[0], '방 만들기', '코드를 받아 친구에게 알려 줘요', NET.sel === 0, '#c4520f', '#ff7a2a');
    netButton(NET_BTNS[1], '방 참가하기', '친구에게 받은 코드를 입력해요', NET.sel === 1, '#1e4a9a', '#2f6fe0');
    ctx.font = '700 30px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('방을 만든 사람이 플레이어1(왼쪽), 참가한 사람이 플레이어2(오른쪽)가 돼요', W / 2, 720);
    ctx.fillText('조작은 플레이어1 키나 플레이어2 키 중 편한 쪽을 쓰면 돼요 · 두 사람 모두 인터넷 연결이 필요해요', W / 2, 770);
    hint = '← → 로 고르고 Enter · 마우스로 눌러도 돼요 · Esc: 처음 화면';
  } else if (ui === 'hosting') {
    if (!NET.code) {
      outlinedText('방을 만드는 중' + netDots(t), W / 2, 520, 72, '#ffffff', '#000', 'center');
    } else {
      ctx.font = '900 44px ' + FONT; ctx.fillStyle = '#ffe23c'; ctx.fillText('방 코드', W / 2, 360);
      drawCodeBoxes(NET.code, 410, false);
      netButton(NET_COPY, NET.copied > 0 ? '복사했어요!' : '코드 복사 (C)', null, NET.copied > 0, '#2c2e3c', '#2f8a4a');
      outlinedText('친구를 기다리는 중' + netDots(t), W / 2, 850, 56, '#7dff8a', '#000', 'center');
      ctx.font = '700 30px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillText('친구가 메뉴에서 온라인 대전 → 방 참가하기 → 이 코드를 입력하면 시작돼요', W / 2, 930);
    }
    hint = 'Esc: 방 닫기';
  } else if (ui === 'input') {
    ctx.font = '900 44px ' + FONT; ctx.fillStyle = '#ffe23c'; ctx.fillText('친구에게 받은 방 코드 5자리', W / 2, 360);
    drawCodeBoxes(NET.input, 410, true);
    if (NET.msg) outlinedText(NET.msg, W / 2, 660, 38, '#ff8a7a', '#000', 'center');
    netButton(NET_JOINBTN, '참가하기', null, NET.input.length === 5, '#2c2e3c', '#2f6fe0');
    hint = '글자 입력 · Enter: 참가 · Backspace: 지우기 · Ctrl+V: 붙여넣기 · Esc: 뒤로';
  } else if (ui === 'connecting') {
    drawCodeBoxes(NET.code, 360, false);
    outlinedText('연결하는 중' + netDots(t), W / 2, 680, 72, '#ffffff', '#000', 'center');
    ctx.font = '700 30px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('보통 몇 초 안에 연결돼요', W / 2, 780);
    hint = 'Esc: 취소';
  } else if (ui === 'error') {
    outlinedText('연결 안 됨', W / 2, 430, 90, '#ffffff', '#c01e00', 'center');
    outlinedText(NET.msg || '', W / 2, 580, 42, '#ffd0c8', '#000', 'center');
    hint = 'Enter: 돌아가기';
  }
  ctx.font = '700 30px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.textAlign = 'center';
  ctx.fillText(hint, W / 2, 1020);
}
function netPingText() { return NET.rtt ? Math.round(NET.rtt) + 'ms' : '측정 중'; }
function netDrawOverlay() {
  var m = game.mode;
  if (m === 'online' || m === 'oselect' || m === 'menu') return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.font = '700 26px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  var txt = '온라인 · 나: 플레이어' + (NET.me + 1) + ' · 핑 ' + netPingText() + ' · 입력 지연 ' + NET.delay + '프레임';
  var tw = ctx.measureText(txt).width;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; rrect(W / 2 - tw / 2 - 16, H - 56, tw + 32, 42, 10); ctx.fill();
  ctx.fillStyle = '#9fe0ff'; ctx.fillText(txt, W / 2 - tw / 2, H - 35);
  if (m === 'intro' && game.f[NET.me] && game.t < 110) {
    var f = game.f[NET.me], bob = Math.sin(game.t / 5) * 8;
    outlinedText('▼ 나', f.x, f.y - 400 * f.sc + bob, 52, NET.me === 0 ? '#ff9a3a' : '#7fb0ff', '#000', 'center');
  }
  if (NET.toast > 0) outlinedText('동기화 보정', W / 2, 150, 40, '#ffe23c', '#000', 'center', 0, 1, Math.min(1, NET.toast / 20));
  if (NET.lock && NET.stall > 20) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, H / 2 - 70, W, 140);
    outlinedText('상대를 기다리는 중' + netDots(NET.stall), W / 2, H / 2, 60, '#ffffff', '#000', 'center');
  }
  if (NET.quitAsk) {
    ctx.fillStyle = 'rgba(10,10,16,0.85)'; ctx.fillRect(0, 0, W, H);
    outlinedText('온라인 대전에서 나갈까요?', W / 2, 440, 84, '#ffffff', '#1e3cb4', 'center');
    outlinedText('Enter: 나가기    Esc: 계속하기', W / 2, 580, 50, '#ffe23c', '#000', 'center');
    ctx.font = '700 30px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('온라인 대전은 일시정지가 없어요. 이 창이 떠 있는 동안에도 게임은 계속돼요.', W / 2, 680);
  }
}
