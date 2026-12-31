// ---------------------------------------------------------------- fighter update
function updateFighter(f, o, inp) {
  f.sf++;
  if (f.invul > 0) f.invul--;
  if (f.flash > 0) f.flash--;
  if (f.giantT > 0) { f.giantT--; if (f.giantT === 0) { tone('sine', 900, 200, 0.4, 0.3); game.words.push(mkWord('원래대로', f.x, f.y - 420, false)); } }
  f.sc += ((f.giantT > 0 ? 2 : 1) - f.sc) * 0.15; if (Math.abs(f.sc - Math.round(f.sc)) < 0.003) f.sc = Math.round(f.sc);
  var fwdP = f.facing === 1 ? inp.pright : inp.pleft, backP = f.facing === 1 ? inp.pleft : inp.pright;
  if (backP) f.lastBackPress = game.frame;
  if (inp.pl || inp.ph) f.lastAtkPress = game.frame;
  var cStart = grounded(f) && game.frame - f.lastBackPress <= 6 && game.frame - f.lastAtkPress <= 6 && (inp.pl || inp.ph || backP);
  if (cStart && (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch' ||
      (f.state === 'attack' && f.mf <= 6 && f.move && !f.move.super && !f.move.air && !f.move.spawn))) {
    f.move = null; f.mkey = null; setState(f, 'counter'); f.sf = 0; f.vx = 0; f.lastAtkPress = -99;
    tone('triangle', 900, 1400, 0.08, 0.15);
  }
  switch (f.state) {
    case 'idle': case 'walk': case 'crouch':
      faceOpp(f, o);
      f.comboTaken = 0; f.juggle = 0; f.airInvul = false;
      if (tryAttack(f, o, inp)) break;
      var fwd = f.facing === 1 ? inp.right : inp.left, back = f.facing === 1 ? inp.left : inp.right;
      if (inp.up) {
        setState(f, 'jump'); f.vy = f.def.jump; f.vx = fwd ? 7.5 * f.facing : back ? -6.5 * f.facing : 0; f.y -= 1; sfx('jump'); break;
      }
      if (fwdP) { if (game.frame - f.lastFwd < 14) { setState(f, 'dash'); f.dashDir = 1; f.vx = 19 * f.facing; sfx('dash'); f.lastFwd = -99; break; } f.lastFwd = game.frame; }
      if (backP) { if (game.frame - f.lastBack < 14) { setState(f, 'dash'); f.dashDir = -1; f.vx = -17 * f.facing; f.invul = 8; sfx('dash'); f.lastBack = -99; break; } f.lastBack = game.frame; }
      if (inp.down) { setState(f, 'crouch'); f.vx = 0; }
      else if (fwd) { setState(f, 'walk'); f.vx = f.def.walk * f.facing; f.walkDir = 1; }
      else if (back) { setState(f, 'walk'); f.vx = -f.def.back * f.facing; f.walkDir = -1; }
      else { setState(f, 'idle'); f.vx = 0; }
      break;
    case 'dash':
      f.vx *= 0.88;
      if (f.dashDir === 1 && f.sf > 6 && tryAttack(f, o, inp)) break;
      if (f.sf >= (f.dashDir === 1 ? 16 : 14)) toNeutral(f);
      break;
    case 'jump':
      tryAttack(f, o, inp);
      break;
    case 'attack':
      runMove(f, o, inp);
      break;
    case 'hit':
      f.vx *= 0.82;
      if (f.sf >= f.stun) toNeutral(f);
      break;
    case 'block':
      f.vx *= 0.8;
      if (f.sf >= f.stun) toNeutral(f);
      break;
    case 'air':
      break;
    case 'down':
      f.vx *= 0.8;
      if (f.sf >= 42) { setState(f, 'getup'); }
      break;
    case 'getup':
      if (f.sf >= 18) { f.invul = 6; f.juggle = 0; f.airInvul = false; f.comboTaken = 0; toNeutral(f); }
      break;
    case 'counter': f.vx = 0; if (f.sf >= 26) toNeutral(f); break;
    case 'cdash':
      var tgt = game.f[f.cdAtt], dxx = f.cdTarget - f.x, spd = Math.max(55, Math.abs(dxx) / 6);
      f.vx = 0;
      if (Math.abs(dxx) <= spd || f.sf > 16) { f.x = f.cdTarget; game.lines.push({ x: tgt.x, y: tgt.y - 200, t: 0, max: 10, seed: Math.floor(rnd(1, 99999)) }); counterStrike(f, tgt); }
      else { f.x += sgn(dxx) * spd; if (f.sf % 2 === 0) game.parts.push({ k: 'dust', x: f.x - sgn(dxx) * 40, y: GROUND - rnd(5, 40), vx: -sgn(dxx) * 4, vy: rnd(-2, 0), life: 16, max: 16, s: rnd(0.6, 1.2) }); }
      break;
    case 'dizzy': f.vx = 0; if (f.sf >= f.stun) { f.comboTaken = 0; toNeutral(f); } break;
    case 'ko': f.vx *= 0.85; break;
    case 'win': f.vx = 0; break;
  }
  // physics
  if (!grounded(f) || f.vy < 0) {
    f.vy += f.wallBlast ? 0.3 : GRAV; f.y += f.vy;
    if (f.y >= GROUND) {
      f.y = GROUND; f.vy = 0;
      if (f.state === 'air') {
        if (f.hp <= 0) setState(f, 'ko'); else setState(f, 'down');
        f.vx *= 0.4; sfx('thud'); game.shake = Math.max(game.shake, 6);
        for (var i = 0; i < 8; i++) game.parts.push({ k: 'dust', x: f.x + rnd(-80, 80), y: GROUND - 10, vx: rnd(-4, 4), vy: rnd(-3, 0), life: 22, max: 22, s: rnd(0.8, 1.4) });
      } else if (f.state === 'jump' || (f.state === 'attack' && f.move && f.move.air)) {
        sfx('land'); f.move = null; toNeutral(f);
      }
    }
  }
  f.x += f.vx;
  if (f.wallBlast) {
    var lim = 45 * (f.sc - 1);
    if (f.x <= WALL_L + lim || f.x >= WALL_R - lim) {
      var side = f.x <= WALL_L + lim ? -1 : 1;
      f.x = side < 0 ? WALL_L + lim : WALL_R - lim;
      f.wallBlast = false; f.vx = -side * 7; f.vy = -13;
      var wy = f.y - 180 * f.sc, wx = side < 0 ? 8 : W - 8;
      game.hitstop = Math.max(game.hitstop, 10); game.shake = Math.max(game.shake, 24); game.flash = 3;
      burst(wx, wy, 26, '#ffb41e'); shatter(wx, wy, 10);
      game.lines.push({ x: wx, y: wy, t: 0, max: 12, seed: Math.floor(rnd(1, 99999)) });
      game.words.push(mkWord('쾅', side < 0 ? 260 : W - 260, wy - 60, true));
      game.cracks.push({ side: side, y: wy, t: 0, seed: Math.floor(rnd(1, 99999)) });
      sfx('boom'); sfx('crunch');
    }
  }
  if (f.state === 'ko' || f.state === 'down') f.vx *= 0.9;
}
function separate() {
  var a = game.f[0], b = game.f[1];
  var solidA = a.state !== 'down' && a.state !== 'ko' && a.state !== 'getup' && a.state !== 'cdash';
  var solidB = b.state !== 'down' && b.state !== 'ko' && b.state !== 'getup' && b.state !== 'cdash';
  if (solidA && solidB && Math.abs(a.y - b.y) < 230) {
    var dx = b.x - a.x, ov = 42 * (a.sc + b.sc) - Math.abs(dx);
    if (ov > 0) {
      var s = Math.abs(dx) < 1 ? (a.facing) : sgn(dx);
      a.x -= s * ov / 2; b.x += s * ov / 2;
    }
  }
  game.ents.forEach(function (e) {
    if (e.type !== 'shield' || e.dead) return;
    var f = game.f[1 - e.owner];
    if (f.state !== 'cdash' && f.y > GROUND - 330 && Math.abs(f.x - e.x) < 72) {
      var side = Math.abs(f.x - e.x) < 1 ? e.dir : sgn(f.x - e.x);
      f.x = e.x + side * 72;
    }
  });
  [a, b].forEach(function (f) { if (!f.wallBlast) f.x = clamp(f.x, WALL_L + 45 * (f.sc - 1), WALL_R - 45 * (f.sc - 1)); });
  // corner: if both squeezed, push attacker
  var gap = 42 * (a.sc + b.sc);
  if (Math.abs(a.x - b.x) < gap && Math.abs(a.y - b.y) < 230 && solidA && solidB) {
    if (a.x <= WALL_L + 45 * (a.sc - 1) + 1) b.x = a.x + gap; else if (b.x <= WALL_L + 45 * (b.sc - 1) + 1) a.x = b.x + gap;
    if (a.x >= WALL_R - 45 * (a.sc - 1) - 1) b.x = a.x - gap; else if (b.x >= WALL_R - 45 * (b.sc - 1) - 1) a.x = b.x - gap;
  }
}

