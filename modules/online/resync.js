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
