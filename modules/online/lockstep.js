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

