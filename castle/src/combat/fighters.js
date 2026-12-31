function checkGround(a) {
  var b = a.body, x = b.position.x, fy = b.position.y + a.bh / 2 + 3, sol = S.solids;
  var xs = [x - a.bw / 2 + 5, x, x + a.bw / 2 - 5];
  for (var i = 0; i < 3; i++) {
    var hits = Query.point(sol, { x: xs[i], y: fy });
    for (var j = 0; j < hits.length; j++) if (hits[j] !== b) return true;
  }
  return false;
}
function updateFighter(f, inp, dt) {
  f.sf += dt;
  if (f.invul > 0) f.invul -= dt;
  if (f.flash > 0) f.flash -= dt;
  if (f.cdS > 0) f.cdS -= dt;
  if (f.cdSp > 0) f.cdSp -= dt;
  statusTick(f, dt);
  for (var ck in f.cdK) if (f.cdK[ck] > 0) f.cdK[ck] -= dt;
  if (f.phased && !(f.state === 'attack' && f.move && f.move.phase)) { f.phased = false; if (f.body) f.body.collisionFilter = actorFilter(f); }
  if (f.impactCd > 0) f.impactCd -= dt;
  if (f.humanT > 0) { f.humanT -= dt; if (f.rag && S.frame % 2 === 0) { var tp = f.rag.segs[0].position; S.parts.push({ k: 'dust', x: tp.x, y: tp.y, vx: 0, vy: 0, life: 16, max: 16, s: 0.5 }); } if (f.humanT <= 0 && f.rag) f.rag.parts.forEach(function (q) { q.frictionAir = 0.012; }); }
  if (f.frozen > 0) { f.frozen -= dt; if (f.frozen <= 0) { f.frozen = 0; if (f.state === 'frozen') { shatterIce(f.x, f.y - 60); toNeutral(f); } } }
  if (f.state === 'rag') { updateRag(f, dt); return; }
  f.x = f.body.position.x; f.y = f.body.position.y + f.bh / 2;
  var v = getV(f.body);
  f.grounded = checkGround(f) && v.y > -1.5;
  var dirIn = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), vy = v.y;
  switch (f.state) {
    case 'idle': case 'walk': case 'guard':
      if (f.state !== 'guard' || !inp.down) f.comboTaken = 0;
      if (tryAttack(f, inp)) break;
      if (inp.pdown) { var ns = nearSiege(f); if (ns) { if (ns.k === 'cannon') mountCannon(f, ns.o); else mountSiege(f, ns.o); return; } }
      if (inp.up && f.grounded) { setState(f, 'jump'); vy = f.def.jump; f.vx = dirIn * f.def.walk; if (dirIn) f.facing = dirIn; sfx('jump'); break; }
      if (!f.grounded) { setState(f, 'jump'); break; }
      if (inp.down) { setState(f, 'guard'); f.vx = 0; break; }
      if (dirIn) { setState(f, 'walk'); f.facing = dirIn; f.vx = dirIn * f.def.walk; } else { setState(f, 'idle'); f.vx = 0; }
      break;
    case 'jump':
      if (tryAttack(f, inp)) break;
      if (dirIn) f.facing = dirIn;
      f.vx = lerp(f.vx, dirIn * f.def.walk, Math.min(1, 0.14 * dt));
      if (f.grounded && f.sf > 4) { sfx('land'); toNeutral(f); }
      break;
    case 'attack': runMove(f, inp, dt); break;
    case 'hit': f.vx *= Math.pow(0.85, dt); if (f.sf >= f.stun) toNeutral(f); break;
    case 'getup': f.vx = 0; if (f.sf >= 18) toNeutral(f); break;
    case 'cannon': cannonControl(f, inp, dt); return;
    case 'catapult': catapultControl(f, inp, dt); return;
    case 'ram': ramControl(f, inp, dt); return;
    case 'frozen': Body.setVelocity(f.body, { x: v.x * Math.pow(0.992, dt), y: v.y }); return;
    case 'win': f.vx = 0; break;
  }
  if (f.state === 'rag') return;
  if (f.riseV) { if (f.state === 'attack') vy = f.riseV; f.riseV = 0; }
  if (f.hoverNow) { f.hoverNow = false; if (f.state === 'attack') vy = Math.min(vy, 0.5); }
  Body.setVelocity(f.body, { x: f.vx * (f.slowT > 0 ? 0.55 : 1), y: vy });
}
function updateKing(k, dt) {
  if (k.flash > 0) k.flash -= dt;
  if (k.flinch > 0) k.flinch -= dt;
  if (k.impactCd > 0) k.impactCd -= dt;
  if (k.invul > 0) k.invul -= dt;
  if (k.frozen > 0) { k.frozen -= dt; if (k.frozen <= 0 && k.body) { k.frozen = 0; k.body.friction = 0.6; } }
  if (k.state === 'rag') { updateRag(k, dt); return; }
  k.x = k.body.position.x; k.y = k.body.position.y + k.bh / 2;
  if (k.y > H + 200 || k.x < -100 || k.x > W + 100) { k.hp = 0; die(k, 0, 0); }
  var o = S.def ? defThreat() : S.fighters[1 - k.team];
  k.facing = o && o.x < k.x ? -1 : 1;
}

