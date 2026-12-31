// ---------------------------------------------------------------- 연결
function netPeerOpts() {
  var q = new URLSearchParams(location.search).get('peer');
  if (!q) return { debug: 1 };
  var hp = q.split(':');
  return { host: hp[0], port: +(hp[1] || 9000), path: '/', secure: false, debug: 1 };
}
var NET_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function netNewCode() { var s = ''; for (var i = 0; i < 6; i++) s += NET_CH[Math.floor(Math.random() * NET_CH.length)]; return s; }
function netInvite() { var u = new URL(location.href); u.searchParams.set('room', NET.code); return u.toString(); }
function netSet(status, msg) { NET.status = status; NET.msg = msg; netRender(); }
function hostRoom() {
  closeNet(null, true);
  if (typeof Peer === 'undefined') { netSet('error', '네트워크 라이브러리를 불러오지 못했어요'); return; }
  NET.role = 'host'; NET.code = netNewCode(); netSet('opening', '방을 여는 중…');
  var peer = NET.peer = new Peer(NET_PREFIX + NET.code, netPeerOpts());
  peer.on('open', function () { netSet('waiting', '친구를 기다리는 중… 아래 코드나 링크를 친구에게 보내 주세요'); });
  peer.on('connection', function (c) {
    if (NET.conn) { c.on('open', function () { c.send(JSON.stringify({ t: 'full' })); setTimeout(function () { c.close(); }, 300); }); return; }
    netAttach(c);
  });
  peer.on('error', function (e) { if (e.type === 'unavailable-id') { hostRoom(); return; } netFail(e); });
  peer.on('disconnected', function () { if (!NET.connected && NET.peer) try { NET.peer.reconnect(); } catch (e) {} });
}
function joinRoom(code) {
  closeNet(null, true);
  if (typeof Peer === 'undefined') { netSet('error', '네트워크 라이브러리를 불러오지 못했어요'); return; }
  NET.role = 'guest'; NET.code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (NET.code.length < 4) { netSet('error', '방 코드를 확인해 주세요'); return; }
  netSet('opening', '연결하는 중…');
  var peer = NET.peer = new Peer(netPeerOpts());
  peer.on('open', function () {
    var c = peer.connect(NET_PREFIX + NET.code, { reliable: true, serialization: 'raw' });
    netAttach(c);
    setTimeout(function () { if (!NET.connected && NET.role === 'guest' && NET.status === 'opening') netSet('error', '방을 찾지 못했어요 (코드 확인 · 호스트가 방을 열어 두었는지 확인)'); }, 12000);
  });
  peer.on('error', function (e) { netFail(e); });
}
function netFail(e) {
  var t = e && e.type;
  netSet('error', t === 'peer-unavailable' ? '방을 찾지 못했어요 (코드를 다시 확인해 주세요)'
    : t === 'network' || t === 'server-error' || t === 'socket-error' ? '연결 중개 서버에 닿지 않아요 (인터넷 · 회사망 차단 여부 확인)'
    : t === 'browser-incompatible' ? '이 브라우저는 네트워크 대전을 지원하지 않아요' : '연결 오류: ' + (t || e));
}
function netAttach(c) {
  NET.conn = c;
  c.on('open', function () {
    NET.connected = true; NET.lastRecv = performance.now();
    c.send(JSON.stringify({ t: 'hello', ver: NET_VER, role: NET.role }));
    if (NET.role === 'host') {
      netSet('connected', '연결됐어요! 친구가 2P로 조작해요');
      NET.rem = { h: 0, c: [0, 0, 0, 0, 0, 0, 0, 0], seen: [0, 0, 0, 0, 0, 0, 0, 0] };
      menuState.build = false; menuState.ruins = false;
      setTimeout(function () { netCloseUI(); }, 900);
    } else {
      netSet('connected', '연결됐어요!');
      netCloseUI();
      game.scene.getScenes(true).forEach(function (s) { s.scene.stop(); });
      game.scene.start('NetView');
    }
  });
  c.on('data', netOnData);
  c.on('close', function () { netLost('상대와 연결이 끊어졌어요'); });
  c.on('error', function () { netLost('연결 오류로 끊어졌어요'); });
}
function netOnData(d) {
  NET.lastRecv = performance.now();
  if (typeof d === 'string') {
    var m; try { m = JSON.parse(d); } catch (e) { return; }
    if (m.t === 'in') { NET.rem.h = m.h; NET.rem.c = m.c; }
    else if (m.t === 'hello') { if (m.ver !== NET_VER) { netSet('error', '게임 버전이 달라요. 두 사람 모두 새로고침해 주세요'); closeNet('게임 버전이 달라요 (새로고침)'); } }
    else if (m.t === 'full') { closeNet('그 방은 이미 두 명이 들어가 있어요'); }
    else if (m.t === 'ping') { try { NET.conn.send(JSON.stringify({ t: 'pong', at: m.at })); } catch (e) {} }
    else if (m.t === 'pong') { NET.ping = Math.round(performance.now() - m.at); }
    return;
  }
  // 화면 묶음 (참가자)
  if (NET.role !== 'guest') return;
  var u8 = d instanceof ArrayBuffer ? new Uint8Array(d) : d.buffer ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : null;
  if (!u8) return;
  netUnzip(u8[0], u8.subarray(1)).then(function (raw) {
    var dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), ml = dv.getUint32(0);
    var meta = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + ml)));
    var fb = raw.slice(4 + ml).buffer;
    if (NET.onFrame) NET.onFrame({ meta: meta, nums: new Float32Array(fb) });
  }).catch(function () {});
}
function netLost(msg) {
  if (!NET.role || NET.closing) return;
  closeNet(msg);
}
function closeNet(msg, quiet) {
  if (NET.closing) return;
  NET.closing = true;
  var wasGuest = NET.role === 'guest', conn = NET.conn, peer = NET.peer;
  NET.conn = null; NET.peer = null; NET.connected = false; NET.role = null; NET.busy = false; NET.onFrame = null;
  try { if (conn) conn.close(); } catch (e) {}
  try { if (peer) peer.destroy(); } catch (e) {}
  NET.closing = false;
  if (!quiet) { NET.status = msg ? 'error' : 'idle'; NET.msg = msg || ''; netRender(); if (msg) netOpenUI(); }
  if (wasGuest && (game.scene.isActive('NetView') || game.scene.isPaused('NetView'))) { game.scene.stop('NetView'); game.scene.start('Title'); }
}
// 핑 (2초마다) · 호스트 화면 보내기
setInterval(function () { if (NET.connected && NET.conn) try { NET.conn.send(JSON.stringify({ t: 'ping', at: performance.now() })); } catch (e) {} }, 2000);

