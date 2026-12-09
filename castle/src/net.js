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

// ---------------------------------------------------------------- 화면 보내기 (호스트)
function netActiveScene() {
  var list = game.scene.getScenes(true);
  for (var i = list.length - 1; i >= 0; i--) if (list[i].sys.settings.key !== 'NetView') return list[i];
  return null;
}
function netSerialize(sc) {
  var objs = [], nums = [], styles = {}, skeys = {}, sid = 0;
  sc.children.list.forEach(function (o) {
    if (o.type === 'Graphics') {
      var cb = o.commandBuffer, n = cb.length;
      for (var i = 0; i < n; i++) { var v = cb[i]; nums.push(v === true ? 1 : v === false ? 0 : v); }
      objs.push(['g', o.depth, o.cameraFilter, o.alpha, o.visible ? 1 : 0, n]);
    } else if (o.type === 'Text') {
      if (o.mask || !o.visible || o.alpha <= 0.01 || !o.text) return;
      var st = o.style, sj = JSON.stringify([st.fontFamily, st.fontSize, st.fontStyle, st.color, st.stroke, st.strokeThickness, st.align, o.lineSpacing, st.wordWrapWidth || 0]);
      if (skeys[sj] === undefined) { skeys[sj] = sid; styles[sid] = JSON.parse(sj); sid++; }
      objs.push(['t', o.depth, o.cameraFilter, o.text, Math.round(o.x * 10) / 10, Math.round(o.y * 10) / 10, o.originX, o.originY, Math.round(o.scaleX * 1000) / 1000, Math.round(o.scaleY * 1000) / 1000, Math.round(o.alpha * 100) / 100, Math.round(o.rotation * 1000) / 1000, skeys[sj]]);
    }
  });
  var cams = sc.cameras.cameras.map(function (c) { var se = c.shakeEffect; return [Math.round(c.scrollX * 10) / 10, Math.round(c.scrollY * 10) / 10, c.zoom, se && se.isRunning ? se._offsetX : 0, se && se.isRunning ? se._offsetY : 0]; });
  var meta = JSON.stringify({ k: sc.sys.settings.key, bg: sc === S || sc.sys.settings.key === 'Battle' ? '#fdfdfb' : '#222', cams: cams, o: objs, st: styles, a: NET.aud });
  NET.aud = [];
  var mb = new TextEncoder().encode(meta), f = new Float32Array(nums);
  var out = new Uint8Array(4 + mb.length + f.byteLength), dv = new DataView(out.buffer);
  dv.setUint32(0, mb.length); out.set(mb, 4); out.set(new Uint8Array(f.buffer), 4 + mb.length);
  return out;
}
function netZip(u8) {
  if (typeof CompressionStream === 'undefined') return Promise.resolve({ z: 0, b: u8 });
  var cs = new CompressionStream('deflate'), w = cs.writable.getWriter(); w.write(u8); w.close();
  return new Response(cs.readable).arrayBuffer().then(function (b) { return { z: 1, b: new Uint8Array(b) }; });
}
function netUnzip(z, u8) {
  if (!z) return Promise.resolve(u8);
  var ds = new DecompressionStream('deflate'), w = ds.writable.getWriter(); w.write(u8); w.close();
  return new Response(ds.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
}
function netHostSend() {
  if (!netHost() || NET.busy) return;
  NET.sendT++; if (NET.sendT % 2) return;                     // 초당 30번
  var dc = NET.conn && NET.conn.dataChannel;
  if (dc && dc.bufferedAmount > 600000) return;                 // 회선이 밀리면 이번 화면은 건너뜀
  var sc = netActiveScene(); if (!sc) return;
  var raw;
  try { raw = netSerialize(sc); } catch (e) { return; }
  NET.busy = true;
  netZip(raw).then(function (r) {
    NET.busy = false;
    if (!netHost()) return;
    var pkt = new Uint8Array(r.b.length + 1); pkt[0] = r.z; pkt.set(r.b, 1);
    try { NET.conn.send(pkt.buffer); } catch (e) {}
  }, function () { NET.busy = false; });
}

// ---------------------------------------------------------------- 화면 받기 (참가자): NetView 장면
class NetViewScene extends Phaser.Scene {
  constructor() { super('NetView'); }
  create() {
    this.uiCam = this.cameras.add(0, 0, W, H);
    this.gPool = []; this.tPool = []; this.stylesK = [];
    this.last = null; this.wait = 0; this.menu = false;
    var self = this;
    this.info = this.add.text(W / 2, H / 2, '호스트 화면을 받는 중…', { fontFamily: FONT, fontSize: '48px', fontStyle: '900', color: '#ffffff', stroke: '#000000', strokeThickness: 8, align: 'center' }).setOrigin(0.5).setDepth(1000);
    this.menuT = this.add.text(W / 2, H / 2, '', { fontFamily: FONT, fontSize: '40px', fontStyle: '900', color: '#ffffff', stroke: '#000000', strokeThickness: 8, align: 'center', backgroundColor: '#000000cc', padding: { x: 40, y: 30 } }).setOrigin(0.5).setDepth(1001).setVisible(false);
    this.badge = this.add.text(W - 12, H - 2, '', { fontFamily: FONT, fontSize: '16px', fontStyle: '700', color: '#ffffff', stroke: '#000000', strokeThickness: 4 }).setOrigin(1, 1).setDepth(1002);
    this.cameras.main.ignore([this.info, this.menuT, this.badge]);
    NET.onFrame = function (fr) { self.last = fr; };
  }
  update(time, delta) {
    pollHuman();
    if (sysPressed('KeyM')) muted = !muted;
    if (sysPressed('Escape')) this.menu = !this.menu;
    if (this.menu && sysPressed('KeyQ')) { sysClear(); closeNet('연결을 끊었어요'); return; }
    sysClear();
    // 입력 보내기 (매 화면)
    if (netGuest() && !this.menu) { try { NET.conn.send(JSON.stringify(netGuestInput())); } catch (e) {} }
    this.menuT.setVisible(this.menu).setText('일시 메뉴 (내 화면만)\n\nEsc: 돌아가기   ·   Q: 연결 끊기   ·   M: 소리');
    var fr = this.last; this.last = null;
    if (fr) { this.apply(fr); this.info.setVisible(false); this.wait = 0; }
    else { this.wait += delta; if (this.wait > 4000) this.info.setVisible(true).setText('호스트 화면을 기다리는 중…\n(호스트 창이 최소화되어 있으면 멈출 수 있어요)'); }
    this.badge.setText('네트워크 · 2P (참가자)   ·   방 ' + NET.code + (NET.ping ? '   ·   ' + NET.ping + 'ms' : '') + '   ·   Esc 메뉴');
  }
  apply(fr) {
    var m = fr.meta, nums = fr.nums, gi = 0, ti = 0, off = 0, self = this;
    this.cameras.main.setBackgroundColor(m.bg || '#fdfdfb');
    var c0 = m.cams[0]; if (c0) { this.cameras.main.setZoom(c0[2]); this.cameras.main.setScroll(c0[0] - (c0[3] || 0), c0[1] - (c0[4] || 0)); }
    m.o.forEach(function (o, idx) {
      var dep = o[1] + idx * 1e-5;
      if (o[0] === 'g') {
        var g = self.gPool[gi]; if (!g) { g = self.gPool[gi] = self.add.graphics(); }
        g.commandBuffer = Array.prototype.slice.call(nums, off, off + o[5]); off += o[5];
        g.setDepth(dep); g.cameraFilter = o[2]; g.setAlpha(o[3]); g.setVisible(!!o[4]);
        gi++;
      } else {
        var t = self.tPool[ti];
        if (!t) { t = self.tPool[ti] = self.add.text(0, 0, '', { fontFamily: FONT }); self.stylesK[ti] = null; }
        var sk = JSON.stringify(m.st[o[12]]);
        if (self.stylesK[ti] !== sk) {
          var s = m.st[o[12]];
          t.setStyle({ fontFamily: s[0], fontSize: s[1], fontStyle: s[2], color: s[3], stroke: s[4], strokeThickness: s[5], align: s[6], wordWrap: s[8] ? { width: s[8] } : null });
          t.setLineSpacing(s[7] || 0); self.stylesK[ti] = sk;
        }
        if (t.text !== o[3]) t.setText(o[3]);
        t.setPosition(o[4], o[5]).setOrigin(o[6], o[7]).setScale(o[8], o[9]).setAlpha(o[10]).setRotation(o[11]).setDepth(dep).setVisible(true);
        t.cameraFilter = o[2];
        ti++;
      }
    });
    for (var i = gi; i < this.gPool.length; i++) this.gPool[i].setVisible(false);
    for (var j = ti; j < this.tPool.length; j++) this.tPool[j].setVisible(false);
    netPlayAudio(m.a);
  }
}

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

// ---------------------------------------------------------------- 로비 창 (HTML)
(function () {
  var css = document.createElement('style');
  css.textContent = '#netUI{position:fixed;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;z-index:50;font-family:' + FONT + ',sans-serif}' +
    '#netUI.hide{display:none}#netBox{background:#15151b;border:4px solid #ffe23c;border-radius:18px;padding:26px 30px;width:min(560px,92vw);color:#fff;box-shadow:0 10px 40px #000}' +
    '#netBox h2{margin:0 0 6px;font-size:28px;color:#ffe23c}#netBox p{margin:6px 0;color:#ccc;font-size:15px;line-height:1.5}' +
    '#netBox .row{display:flex;gap:10px;margin:14px 0;align-items:center;flex-wrap:wrap}#netBox button{font:inherit;font-weight:800;font-size:17px;padding:10px 16px;border-radius:10px;border:0;cursor:pointer;background:#ffe23c;color:#111}' +
    '#netBox button.g{background:#3a3a46;color:#fff}#netBox input{font:inherit;font-size:22px;font-weight:800;letter-spacing:4px;width:170px;padding:8px 10px;border-radius:10px;border:2px solid #555;background:#0d0d10;color:#fff;text-transform:uppercase}' +
    '#netCode{font-size:44px;font-weight:900;letter-spacing:8px;color:#fff;background:#0d0d10;border-radius:12px;padding:6px 16px}#netMsg{min-height:22px;color:#9ae6ff!important;font-weight:700}#netMsg.err{color:#ff8a7a!important}';
  document.head.appendChild(css);
  var d = document.createElement('div'); d.id = 'netUI'; d.className = 'hide';
  d.innerHTML = '<div id="netBox"><h2>네트워크 대전</h2>' +
    '<p>방을 만든 사람이 <b>호스트(1P)</b>, 들어온 사람이 <b>2P</b>예요. 호스트가 모드·배경을 고르고, 2P는 자기 캐릭터를 ← → (또는 A D)로 골라요.</p>' +
    '<p>2인 대전 · 보스전/웨이브의 <b>2인 협동</b>에서 친구가 2P로 싸워요. (네트워크 중에는 건설·폐허 단계는 꺼져요)</p>' +
    '<div class="row"><button id="netHost">방 만들기</button><span id="netCode"></span><button id="netCopy" class="g">초대 링크 복사</button></div>' +
    '<div class="row"><input id="netIn" maxlength="8" placeholder="코드"><button id="netJoin">참가하기</button></div>' +
    '<p id="netMsg"></p><div class="row"><button id="netLeave" class="g">연결 끊기</button><button id="netClose" class="g">닫기</button></div>' +
    '<p style="font-size:13px;color:#888">연결 중개: PeerJS 공개 서버 · 회사 내부망에서는 막힐 수 있어요 · 같은 게임 주소(GitHub Pages)로 접속해야 해요</p></div>';
  document.body.appendChild(d);
  var $ = function (id) { return document.getElementById(id); };
  $('netHost').onclick = function () { hostRoom(); };
  $('netJoin').onclick = function () { joinRoom($('netIn').value); };
  $('netIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') joinRoom($('netIn').value); e.stopPropagation(); });
  $('netCopy').onclick = function () {
    if (!NET.code || NET.role !== 'host') return;
    var link = netInvite();
    (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { NET.msg = '초대 링크를 복사했어요: ' + link; netRender(); }, function () { NET.msg = '복사가 안 돼요. 이 링크를 보내 주세요: ' + link; netRender(); });
  };
  $('netLeave').onclick = function () { closeNet('연결을 끊었어요'); };
  $('netClose').onclick = function () { netCloseUI(); };
  // 링크로 들어오면 바로 참가
  var room = new URLSearchParams(location.search).get('room');
  if (room) setTimeout(function () { netOpenUI(); $('netIn').value = room; joinRoom(room); }, 900);
})();
function netOpenUI() { var d = document.getElementById('netUI'); if (!d) return; d.classList.remove('hide'); window.__SF_UI_OPEN = true; keys = {}; netRender(); }
function netCloseUI() { var d = document.getElementById('netUI'); if (!d) return; d.classList.add('hide'); window.__SF_UI_OPEN = false; keys = {}; }
function netRender() {
  var $ = function (id) { return document.getElementById(id); };
  if (!$('netMsg')) return;
  $('netCode').textContent = NET.role === 'host' && NET.code ? NET.code : '';
  $('netCopy').style.display = NET.role === 'host' && NET.code ? '' : 'none';
  $('netLeave').style.display = NET.role ? '' : 'none';
  $('netMsg').textContent = NET.msg || '';
  $('netMsg').className = NET.status === 'error' ? 'err' : '';
}
function netStatusLine() {
  if (netHost()) return '네트워크: 연결됨 (방 ' + NET.code + ') · 친구 = 2P' + (NET.ping ? ' · ' + NET.ping + 'ms' : '');
  if (NET.role === 'host') return '네트워크: 방 ' + NET.code + ' · 친구를 기다리는 중';
  return '';
}
window.__NET = NET;
