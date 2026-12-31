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

