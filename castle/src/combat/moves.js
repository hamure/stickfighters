// ---------------------------------------------------------------- fighter update
function requested(f, inp) {
  var air = !f.grounded;
  if (inp.psp && f.cdSp <= 0 && !air && f.def.sp) return 'sp';
  if (inp.ps && air && f.def.airSp) { var ak = f.def.airSp(f, inp); if (ak && f.def[ak] && !(f.cdK[ak] > 0)) return ak; }
  if (inp.ps && !air) { var sk = inp.up ? 'us' : inp.down ? 'ds' : 's'; if (!f.def[sk]) sk = 's'; if (f.def[sk] && !(f.cdK[sk] > 0)) return sk; }
  if (inp.ph) return air ? 'jh' : 'h';
  if (inp.pl) return air ? 'jl' : 'l';
  return null;
}
function startMove(f, key) {
  var mv = f.def[key];
  if (key === 'l') f.chainN++; else f.chainN = 0;
  f.state = 'attack'; f.sf = 0; f.move = mv; f.mkey = key; f.mf = 0; f.hitSet = {}; f.hitConfirm = false; f.spawned = false; f.trail = [];
  f.altAnim = !!mv.anim2 && f.chainN % 2 === 0;
  if (key === 'sp') f.cdSp = mv.cd;
  if (mv.cd && key !== 'sp') f.cdK[key] = mv.cd;
  f.riseDone = {}; f.multiI = -1;
  if (!mv.air) f.vx = 0;
  if (mv.startSfx) sfx(mv.startSfx);
  if (mv.voice) voice(mv.voice);
  if (mv.super) { mkWord(mv.title + '!', f.x, f.y - 250, true); shake(5); sfx('select', 0); S.parts.push({ k: 'ring', x: f.x, y: f.y - 70, life: 14, max: 14, c: f.def.hud, sc: 1.2 }); }
}
function tryAttack(f, inp) { var r = requested(f, inp); if (!r) return false; startMove(f, r); return true; }
function runMove(f, inp, dt) {
  var mv = f.move, mf = f.mf;
  if (mv.vx) {
    var moved = false;
    for (var i = 0; i < mv.vx.length; i++) if (mf >= mv.vx[i][0] && mf < mv.vx[i][1]) { f.vx = mv.vx[i][2] * f.facing; moved = true; }
    if (!moved && f.grounded) f.vx *= Math.pow(0.6, dt);
  } else if (f.grounded) f.vx *= Math.pow(0.6, dt);
  if (mv.invul && mf >= mv.invul[0] && mf < mv.invul[1]) f.invul = Math.max(f.invul, 2);
  if (mv.rises) for (var ri = 0; ri < mv.rises.length; ri++) if (mf >= mv.rises[ri][0] && !f.riseDone[ri]) { f.riseDone[ri] = 1; f.riseV = mv.rises[ri][1]; }
  if (mv.hover && mf >= mv.hover[0] && mf < mv.hover[1]) f.hoverNow = true;
  if (mv.jet && mf >= mv.jet[0] && mf < mv.jet[1] && S.frame % 2 === 0) S.parts.push({ k: 'flame', x: f.x - f.facing * 6 + rnd(-4, 4), y: f.y - 4, vx: rnd(-1, 1), vy: rnd(1, 3), life: 14, max: 14, c: Math.random() < 0.5 ? '#ffd23c' : '#ff6a1e', s: rnd(8, 12) });
  if (mv.phase && !f.phased) { f.phased = true; f.body.collisionFilter = { group: f.body.collisionFilter.group, category: CAT.FIGHTER, mask: actorFilter(f).mask & ~CAT.FIGHTER & ~CAT.KING }; }
  if (mv.spawn && !f.spawned && mf >= mv.spawn.f) { f.spawned = true; SPAWN[mv.spawn.fn](f); }
  if (mv.multi) {
    var wi = -1; for (var mi = 0; mi < mv.multi.length; mi++) if (mf >= mv.multi[mi][0] && mf < mv.multi[mi][1]) wi = mi;
    if (wi >= 0) { if (f.multiI !== wi) { f.multiI = wi; f.hitSet = {}; } checkMelee(f, (mv.parts && mv.parts[wi]) || mv); }
  } else if (mv.hit && mf >= mv.hit[0] && mf < mv.hit[1]) checkMelee(f);
  if (f.state !== 'attack') return;
  if (f.hitConfirm && mv.chain && mf >= mv.cancel) {
    var r = requested(f, inp);
    if (r && mv.chain.indexOf(r) >= 0 && !(r === 'l' && f.chainN >= 3)) { startMove(f, r); return; }
  }
  f.mf += dt;
  if (f.mf >= mv.total) { if (mv.air && !f.grounded) { f.move = null; setState(f, 'jump'); } else toNeutral(f); }
  else if (mv.air && f.grounded && f.mf > 4) { if (mv.landFn) SPAWN[mv.landFn](f); sfx('land'); toNeutral(f); }
}
function moveBox(f, mv) {
  var b = (mv || f.move).box, k = f.k;
  return f.facing === 1 ? [f.x + b[0] * k, f.y + b[1] * k, b[2] * k, b[3] * k] : [f.x - (b[0] + b[2]) * k, f.y + b[1] * k, b[2] * k, b[3] * k];
}
function checkMelee(f, mvo) {
  var mv = mvo || f.move, box = moveBox(f, mv);
  var bounds = { min: { x: box[0], y: box[1] }, max: { x: box[0] + box[2], y: box[1] + box[3] } };
  var cand = Query.region(allBodies(), bounds).filter(function (b) { return b.gd && b.gd.kind !== 'block' && b.gd.kind !== 'cluster'; })
    .concat(S.blocks.filter(function (b) { return !b.gd.dead && M.Bounds.overlaps(b.bounds, bounds); }));
  cand.forEach(function (b) {
    if (f.hitSet[b.id] || !b.gd) return; f.hitSet[b.id] = 1;
    var gd = b.gd;
    var hx = clamp(b.position.x, box[0], box[0] + box[2]), hy = clamp(b.position.y, box[1], box[1] + box[3]);
    if (gd.kind === 'fighter' || gd.kind === 'king') {
      if (gd.actor.team === f.team || gd.actor === f) return;
      if (meleeHitActor(f, gd.actor, mv, hx, hy) !== 'none') f.hitConfirm = true;
    } else if (gd.kind === 'rag') {
      var a = gd.actor; if (a.team === f.team || f.hitSet['a' + a.id]) return;
      f.hitSet['a' + a.id] = 1;
      a.rag.parts.forEach(function (p) { var v = getV(p); Body.setVelocity(p, { x: v.x + f.facing * mv.push * 1.4, y: v.y - mv.push * 1.1 }); });
      if (!a.dead) damageActor(a, mv.dmg * 0.5);
      a.ragT = Math.min(a.ragT, 40);
      f.hitConfirm = true; hitstop(mv.stop); fxHit(hx, hy, mv.word, false); sfx(mv.sfx);
    } else if (gd.kind === 'block') {
      damageBlock(b, mv.blockDmg); bondDamage(b, mv.blockDmg * 0.6);
      var P2 = b.parent;
      if (!P2.isStatic && !(P2 === b && gd.dead)) { wake(P2); var v2 = getV(P2), pm = mv.push / Math.sqrt(Math.max(b.mass, 0.5)) * b.mass / P2.mass; Body.setVelocity(P2, { x: v2.x + f.facing * pm, y: v2.y - pm * 0.3 }); }
      f.hitConfirm = true;
      for (var i = 0; i < 6; i++) S.parts.push({ k: 'spark', x: hx, y: hy, vx: rnd(-6, 6), vy: rnd(-7, 2), life: 12, max: 12, c: '#ffb41e', w: rnd(2, 4) });
      sfx(MAT[gd.mat].sfx, 0.05); hitstop(2);
    } else if (gd.kind === 'ball') {
      wake(b); var v3 = getV(b), sp = Math.max(spd(v3), 15);
      Body.setVelocity(b, { x: f.facing * sp * 0.92, y: -sp * 0.35 });
      gd.team = f.team; b.collisionFilter.group = TEAMGROUP[f.team];
      mkWord('받아치기!', hx, hy - 60, false); sfx('clang'); hitstop(6); f.hitConfirm = true;
    } else if (gd.kind === 'debris') {
      wake(b); var v4 = getV(b); Body.setVelocity(b, { x: v4.x + f.facing * mv.push * 1.5, y: v4.y - 3 });
    }
  });
}
