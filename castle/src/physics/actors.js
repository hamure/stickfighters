// ---------------------------------------------------------------- actors (전사·왕)
var actorSeq = 1;
function newActor(team, isKing, ch) {
  var k = isKing ? KK : K;
  return {
    id: actorSeq++, team: team, isKing: isKing, ch: ch, def: CH[ch], k: k, bw: isKing ? 28 : 36, bh: Math.round(318 * k),
    body: null, x: 0, y: G, facing: team === 0 ? 1 : -1, hp: 100, max: 100, state: 'idle', sf: 0,
    move: null, mkey: null, mf: 0, hitSet: null, hitConfirm: false, chainN: 0, comboTaken: 0, stun: 0, vx: 0,
    invul: 0, flash: 0, rag: null, ragT: 0, dead: false, respawnT: 0, frozen: 0, frozenPose: null, cdS: 0, cdSp: (!isKing && CH[ch].sp && CH[ch].sp.cd0) || 0, cdK: {},
    grounded: false, ghosts: [], trail: [], pts: null, impactCd: 0, cannon: null, flinch: 0, spawned: false, altAnim: false, jumpNow: false
  };
}
function actorFilter(a) {
  if (a.isKing) return { group: TEAMGROUP[a.team], category: CAT.KING, mask: CAT.GROUND | CAT.BLOCK | CAT.BALL | CAT.FIGHTER | CAT.PROJ | CAT.RAG | CAT.DEBRIS };
  return { group: TEAMGROUP[a.team], category: CAT.FIGHTER, mask: CAT.GROUND | CAT.BLOCK | CAT.FIGHTER | CAT.BALL | CAT.PROJ | CAT.CANNON | CAT.KING | CAT.WALL };
}
function makeActorBody(a, x, feetY) {
  feetY = feetY === undefined ? G : feetY;
  var opts = a.isKing ? { density: 0.0015, friction: 0.6, frictionStatic: 0.8, frictionAir: 0.02, restitution: 0 } : { density: 0.0008, friction: 0, frictionStatic: 0, frictionAir: 0, restitution: 0 };
  opts.chamfer = { radius: a.isKing ? 8 : 14 }; opts.sleepThreshold = NOSLEEP;
  opts.collisionFilter = actorFilter(a);
  if (S.solids && S.solids.length) feetY = freeSpot(x, feetY, a);
  var b = S.matter.add.rectangle(x, feetY - a.bh / 2 - 1, a.bw, a.bh, opts);
  Body.setInertia(b, Infinity);
  addBody(b, { kind: a.isKing ? 'king' : 'fighter', actor: a });
  a.body = b; a.x = x; a.y = feetY;
  return a;
}
function worldPts(a, pose) {
  pose = pose || actorPose(a);
  var k = a.k, hx = a.x, hy = a.y - pose.hy * k, pts = [hx, hy];
  for (var i = 0; i < 20; i += 2) pts.push(hx + pose.p[i] * a.facing * k, hy + pose.p[i + 1] * k);
  return pts;
}
function actorPose(a) {
  var s = a.state, fr = S ? S.frame : 0;
  if (a.isKing) {
    if (a.flinch > 0) return PO.HIT;
    if (S && S.phase === 'ko' && S.winner === a.team) return lerpPose(PO.IDLE, PO.WIN_O, 0.5 + 0.5 * Math.sin(fr / 8));
    return lerpPose(PO.IDLE, PO.IDLE2, (Math.sin(fr / 9) + 1) / 2);
  }
  if (s === 'idle') return lerpPose(PO.IDLE, PO.IDLE2, (Math.sin(fr / 9) + 1) / 2);
  if (s === 'walk') {
    var seq = ['WALK1', 'WALK2', 'WALK3', 'WALK4'], ph = (a.sf / 5) % 4, i = Math.floor(ph);
    return lerpPose(PO[seq[i]], PO[seq[(i + 1) % 4]], ph - i);
  }
  if (s === 'guard') return PO.BLOCK;
  if (s === 'jump') return PO.JUMP;
  if (s === 'attack' && a.move) return poseAt(a.altAnim && a.move.anim2 ? a.move.anim2 : a.move.anim, a.mf);
  if (s === 'hit') return lerpPose(PO.HIT, PO.IDLE, ease(clamp((a.sf - 4) / Math.max(1, a.stun - 4), 0, 1)));
  if (s === 'getup') return a.sf < 9 ? lerpPose(PO.DOWN, PO.CROUCH, ease(a.sf / 9)) : lerpPose(PO.CROUCH, PO.IDLE, ease((a.sf - 9) / 9));
  if (s === 'cannon') return a.cannon && a.cannon.charging ? lerpPose(PO.PUSH, PO.CROUCH, 0.25 + 0.15 * Math.sin(fr / 2)) : PO.PUSH;
  if (s === 'catapult') return a.siege && a.siege.charging ? lerpPose(PO.THROW_W, PO.CROUCH, 0.3 + 0.15 * Math.sin(fr / 2)) : PO.BLOCK;
  if (s === 'ram') {
    if (!(a.ramMove > 0.3)) return PO.PUSH;
    var sq = ['WALK1', 'WALK2', 'WALK3', 'WALK4'], ph2 = (a.sf / 5) % 4, i2 = Math.floor(ph2), wk = lerpPose(PO[sq[i2]], PO[sq[(i2 + 1) % 4]], ph2 - i2);
    return { hy: wk.hy, p: PO.PUSH.p.slice(0, 12).concat(wk.p.slice(12)) };
  }
  if (s === 'frozen') return a.frozenPose || PO.IDLE;
  if (s === 'win') return lerpPose(PO.IDLE, PO[a.def.win], ease(clamp(a.sf / 14, 0, 1)));
  return PO.IDLE;
}
function setState(a, s) { if (a.state !== s) { a.state = s; a.sf = 0; } }
function toNeutral(a) { a.move = null; a.mkey = null; a.chainN = 0; a.state = a.grounded ? 'idle' : 'jump'; a.sf = 0; }

