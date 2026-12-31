// ---------------------------------------------------------------- moves
function requested(f, inp) {
  var air = !grounded(f) && f.state !== 'attack' || (f.state === 'attack' && f.move && f.move.air);
  if (inp.psp || (inp.ph && inp.s) || (inp.ps && inp.h)) {
    if (f.gauge >= 1000 && grounded(f)) return 'sp';
  }
  if (inp.ps && inp.up) return 'us';
  if (inp.ps && !air) return inp.up ? 'us' : inp.down ? 'ds' : 's';
  if (inp.ph) return air ? 'jh' : inp.down ? 'ch' : 'h';
  if (inp.pl) return air ? 'jl' : inp.down ? 'cl' : 'l';
  return null;
}
function startMove(f, key) {
  var mv = f.def.moves[key];
  if (key === 'l' || key === 'cl') f.chainN++; else f.chainN = 0;
  setState(f, 'attack'); f.state = 'attack'; f.sf = 0;
  f.move = mv; f.mkey = key; f.mf = 0; f.hitDone = false; f.hitConfirm = false; f.hitId = ++hitSeq; f.trail = [];
  f.altAnim = mv.anim2 && f.chainN % 2 === 0;
  if (!mv.air) f.vx = 0;
  if (mv.startSfx) sfx(mv.startSfx);
  if (key === 'sp') {
    f.gauge = 0; game.cine = { owner: f.idx, t: 0, len: mv.cine, title: mv.title };
    sfx('super'); game.flash = 6;
  }
}
var BUSY = { orange: { s: 'fireball' }, grey: { s: 'shard', ds: 'spikewave' }, ice: { s: 'javelin', us: 'cage', ds: 'vortex' } };
function projBusy(f, r) { var b = BUSY[f.key]; return !!(b && b[r] && countEnts(b[r], f.idx) > 0); }
function tryAttack(f, o, inp) {
  var r = requested(f, inp);
  if (!r) return false;
  if (projBusy(f, r)) return false;
  startMove(f, r); return true;
}
function runMove(f, o, inp) {
  var mv = f.move, mf = f.mf;
  if (mv.vx) {
    var moved = false;
    for (var i = 0; i < mv.vx.length; i++) if (mf >= mv.vx[i][0] && mf < mv.vx[i][1]) { f.vx = mv.vx[i][2] * f.facing; moved = true; }
    if (!moved && grounded(f)) f.vx *= 0.6;
  } else if (grounded(f)) f.vx *= 0.6;
  if (mv.spawn && mf === mv.spawn.f) SPAWN[mv.spawn.fn](f, o);
  if (mv.hit && !f.hitDone && mf >= mv.hit[0] && mf < mv.hit[1]) { checkMelee(f, o); if (f.state !== 'attack') return; }
  if (f.hitConfirm && mv.chain && mf >= mv.cancel) {
    var r = requested(f, inp);
    if (r && mv.chain.indexOf(r) >= 0 && !((r === 'l' || r === 'cl') && f.chainN >= 3)) {
      if (!projBusy(f, r)) {
        startMove(f, r); return;
      }
    }
  }
  f.mf++;
  if (f.mf >= mv.total) { if (mv.air && !grounded(f)) { f.move = null; setState(f, 'jump'); } else toNeutral(f); }
}
function moveBox(f) {
  var b = f.move.box, k = f.sc;
  return f.facing === 1 ? [f.x + b[0] * k, f.y + b[1] * k, b[2] * k, b[3] * k] : [f.x - (b[0] + b[2]) * k, f.y + b[1] * k, b[2] * k, b[3] * k];
}
function hurtbox(f) {
  var r = hurtbox0(f); if (!r || f.sc === 1) return r;
  var k = f.sc; return [f.x + (r[0] - f.x) * k, f.y + (r[1] - f.y) * k, r[2] * k, r[3] * k];
}
function hurtbox0(f) {
  var s = f.state;
  if (s === 'down' || s === 'getup' || s === 'ko') return null;
  if (s === 'crouch' || (s === 'block' && f.crouchBlock) || (s === 'attack' && f.move && f.move.crouch)) return [f.x - 45, f.y - 190, 90, 190];
  if (s === 'air') return [f.x - 70, f.y - 270, 140, 220];
  if (s === 'jump' || (s === 'attack' && f.move && f.move.air)) return [f.x - 42, f.y - 300, 84, 250];
  if (s === 'attack' && f.mkey === 'ds' && f.key === 'orange') return [f.x - 40, f.y - 250, 110, 250];
  return [f.x - 45, f.y - 325, 90, 325];
}
function isInvul(f) {
  if (f.invul > 0 || f.airInvul) return true;
  if (f.state === 'down' || f.state === 'getup' || f.state === 'ko') return true;
  if (f.state === 'attack' && f.move && f.move.invul && f.mf >= f.move.invul[0] && f.mf < f.move.invul[1]) return true;
  return false;
}
function checkMelee(f, o) {
  var hb = hurtbox(o); if (!hb) return;
  var ab = moveBox(f);
  if (!rectHit(ab, hb)) return;
  var x0 = Math.max(ab[0], hb[0]), x1 = Math.min(ab[0] + ab[2], hb[0] + hb[2]);
  var y0 = Math.max(ab[1], hb[1]), y1 = Math.min(ab[1] + ab[3], hb[1] + hb[3]);
  var r = resolveHit(f, o, f.move, f.x, (x0 + x1) / 2, (y0 + y1) / 2);
  if (r !== 'none') { f.hitDone = true; if (r !== 'parry') f.hitConfirm = true; }
}
function counterStrike(def, att) {
  def.facing = att.x > def.x ? 1 : -1;
  def.move = def.def.moves.h; def.mkey = 'h'; def.state = 'attack'; def.sf = 0; def.mf = 10; def.hitDone = true; def.hitConfirm = false; def.vx = 0; def.trail = [];
  if (att.hp <= 0 || game.mode !== 'fight') return;
  att.hp = Math.max(0, att.hp - 90); att.flash = 10; att.move = null; att.mkey = null;
  var ax = att.x, ay = att.y - 220 * att.sc;
  game.hitstop = Math.max(game.hitstop, 18); game.flash = 4; game.shake = Math.max(game.shake, 16);
  fxHit(ax, ay, '', true);
  if (def.state !== 'cdash') game.words.push(mkWord('반격!', (def.x + att.x) / 2, Math.min(def.y, att.y) - 430, true));
  sfx('clang'); sfx('boom_s');
  if (att.hp <= 0) { setState(att, 'air'); att.vy = -15; att.vx = (att.x > def.x ? 1 : -1) * 8; koStart(def, att); }
  else { setState(att, 'dizzy'); att.sf = 0; att.stun = 120; att.vx = 0; var gw = mkWord('그로기!', att.x, att.y - 120, false); gw.max = 60; game.words.push(gw); }
}
function resolveHit(att, def, p, srcX, hx, hy) {
  if (game.mode !== 'fight' || isInvul(def)) return 'none';
  var fromRight = srcX > def.x;
  var holdBack = fromRight ? def.inp.left : def.inp.right;
  var dirAway = fromRight ? -1 : 1;
  var canGuard = grounded(def) && (def.state === 'idle' || def.state === 'walk' || def.state === 'crouch' || def.state === 'block') &&
    holdBack && !(p.low && !def.inp.down);
  var cNeutral = def.state === 'idle' || def.state === 'walk' || def.state === 'crouch' || def.state === 'block' || def.state === 'dash';
  var canCounter = att !== def && def.state === 'counter' && def.sf <= 13;
  if (canCounter) {
    def.lastBackPress = def.lastAtkPress = -99; def.invul = 30; def.comboTaken = 0;
    def.facing = att.x > def.x ? 1 : -1;
    def.gauge = Math.min(1000, def.gauge + 100);
    var far = Math.abs(att.x - def.x) > 280 * def.sc;
    att.move = null; att.mkey = null;
    if (far) {
      // ranged attack countered: dash to the attacker first
      setState(att, 'hit'); att.sf = 0; att.stun = 40; att.vx = 0;
      setState(def, 'cdash'); def.sf = 0; def.vx = 0; def.cdTarget = att.x - def.facing * 125 * Math.max(def.sc, att.sc); def.cdAtt = att.idx;
      game.hitstop = Math.max(game.hitstop, 8); game.flash = 3;
      game.words.push(mkWord('반격!', def.x, def.y - 430 * def.sc, true));
      for (var dq = 0; dq < 10; dq++) game.parts.push({ k: 'dust', x: def.x - def.facing * rnd(10, 60), y: GROUND - rnd(5, 30), vx: -def.facing * rnd(3, 9), vy: rnd(-3, 0), life: 22, max: 22, s: rnd(0.8, 1.5) });
      sfx('dash'); sfx('whoosh');
    } else counterStrike(def, att);
    return 'parry';
  }
  var canParry = game.frame - def.lastBackPress <= 24 && grounded(def) &&
    (def.state === 'idle' || def.state === 'walk' || def.state === 'crouch' || def.state === 'block' || def.state === 'dash');
  if (canParry) {
    def.lastBackPress = -99; def.invul = 12; def.comboTaken = 0;
    def.crouchBlock = def.inp.down; setState(def, 'block'); def.sf = 0; def.stun = 8; def.vx = 0;
    def.gauge = Math.min(1000, def.gauge + 60);
    if (p === att.move && att !== def) { att.move = null; att.mkey = null; setState(att, 'hit'); att.sf = 0; att.stun = 28; att.vx = -dirAway * 5; att.flash = 6; }
    game.hitstop = Math.max(game.hitstop, 14); game.flash = 3;
    for (var pi = 0; pi < 22; pi++) { var pa = rnd(0, Math.PI * 2), ps = rnd(8, 24); game.parts.push({ k: 'spark', x: hx, y: hy, vx: Math.cos(pa) * ps, vy: Math.sin(pa) * ps, life: 16, max: 16, c: '#7fe6ff', w: 6 }); }
    game.parts.push({ k: 'ring', x: hx, y: hy, life: 10, max: 10, c: '#7fe6ff' });
    game.words.push(mkWord('패리!', hx, hy - 150, true));
    tone('triangle', 1500, 1500, 0.35, 0.35); tone('triangle', 2250, 2250, 0.45, 0.25, 0.04); noise(0.06, 0.4, 'highpass', 4000, 4000, 1);
    return 'parry';
  }
  if (canGuard) {
    var chip = p.chip || 0;
    def.hp = Math.max(1, def.hp - chip);
    def.crouchBlock = def.inp.down;
    setState(def, 'block'); def.sf = 0; def.stun = p.bs || 10; def.vx = dirAway * (p.kb || 6) * 0.8;
    att.gauge = Math.min(1000, att.gauge + 14); def.gauge = Math.min(1000, def.gauge + 10);
    def.comboTaken = 0;
    game.hitstop = Math.max(game.hitstop, 3);
    fxBlock(hx, hy); sfx('block');
    return 'block';
  }
  var scale = p.noScale ? 1 : Math.max(p.superHit ? 0.8 : 0.4, 1 - 0.12 * def.comboTaken);
  var dmg = Math.round(p.dmg * scale * (att.sc > 1.5 ? 1.3 : 1) * (att.revived ? 1.2 : 1));
  def.hp = Math.max(0, def.hp - dmg);
  def.comboTaken++;
  if (def.comboTaken >= 2) { att.comboN = def.comboTaken; att.comboT = 80; }
  att.gauge = Math.min(1000, att.gauge + dmg * 0.9); def.gauge = Math.min(1000, def.gauge + dmg * 0.6);
  def.flash = 8; def.move = null; def.mkey = null;
  var wasAir = !grounded(def);
  if (def.state === 'dizzy' && !p.wallBlast && def.hp > 0) {
    def.vx = 0;
  } else if (wasAir || p.launch || p.knock || p.wallBlast || def.hp <= 0) {
    setState(def, 'air');
    def.vy = p.launch || (wasAir ? Math.min(def.vy, -8) : -9);
    if (def.hp <= 0) def.vy = Math.min(def.vy, -15);
    def.vx = dirAway * (p.kb || 6) * 0.75;
    def.juggle++; if (def.juggle >= 4) def.airInvul = true;
    def.y = Math.min(def.y, GROUND - 1);
    if (p.wallBlast) { def.wallBlast = true; def.airInvul = true; def.vx = (Math.abs(def.x - att.x) < 1 ? dirAway : sgn(def.x - att.x)) * 44; def.vy = -9; game.words.push(mkWord('날아간다!', hx, hy - 160, false)); }
  } else {
    setState(def, 'hit'); def.sf = 0; def.stun = p.hs || 14; def.vx = dirAway * (p.kb || 6);
  }
  if (p.freeze && def.hp > 0) { setState(def, 'dizzy'); def.sf = 0; def.stun = p.freeze; def.vx = 0; def.frozen = true; }
  game.hitstop = Math.max(game.hitstop, p.stop || 5);
  game.shake = Math.max(game.shake, p.big ? 16 : 5);
  fxHit(hx, hy, p.word, !!p.big);
  sfx(p.sfx || 'punch');
  if (def.hp <= 0) koStart(att, def);
  return 'hit';
}

