// ---------------------------------------------------------------- cannon
function makeCannon(team, pos, dir) {
  var x = pos.x, bottom = pos.y;
  var b = S.matter.add.rectangle(x, bottom - 17, 58, 32, {
    sleepThreshold: NOSLEEP, density: 0.012, friction: 0.9, frictionStatic: 1.2, frictionAir: 0.01,
    collisionFilter: { group: TEAMGROUP[team], category: CAT.CANNON, mask: CAT.GROUND | CAT.BLOCK | CAT.BALL | CAT.FIGHTER | CAT.PROJ | CAT.DEBRIS | CAT.RAG }
  });
  Body.setInertia(b, Infinity);
  addBody(b, { kind: 'cannon' });
  return { team: team, dir: dir, body: b, ang: 32, power: 20, lastPow: 21, charging: false, chDir: 1, ammo: 'bomb', cd: 90, user: null, recoil: 0, shots: 0 };
}
function cannonPivot(c) { return { x: c.body.position.x - c.dir * 4, y: c.body.position.y - 9 }; }
function muzzle(c, ang) {
  var p = cannonPivot(c), a = (ang === undefined ? c.ang : ang) * DEG;
  return { x: p.x + c.dir * Math.cos(a) * 50, y: p.y - Math.sin(a) * 50 };
}
function nearCannon(f) {
  var c = S.cannons[f.team];
  if (!c || c.user || !f.grounded) return null;
  var p = c.body.position;
  if (Math.abs(f.x - p.x) < 62 && Math.abs(f.y - (p.y + 16)) < 46) return c;
  return null;
}
function mountCannon(f, c) {
  c.user = f; f.cannon = c; f.state = 'cannon'; f.sf = 0; f.vx = 0; c.charging = false; f.facing = c.dir;
  sfx('reload');
}
function leaveCannon(f) {
  if (f.siege) { var so = f.siege; so.user = null; so.charging = false; f.siege = null; if (f.state === 'catapult' || f.state === 'ram') { f.state = 'idle'; f.sf = 0; } }
  var c = f.cannon; if (!c) return;
  c.user = null; c.charging = false; f.cannon = null;
  if (f.state === 'cannon') { f.state = 'idle'; f.sf = 0; }
}
function cannonControl(f, inp, dt) {
  var c = f.cannon;
  if (!c) { toNeutral(f); return; }
  var p = c.body.position;
  Body.setPosition(f.body, { x: p.x - c.dir * 42, y: p.y + 16 - f.bh / 2 });
  Body.setVelocity(f.body, { x: 0, y: 0 });
  f.facing = c.dir;
  if (inp.up) c.ang = Math.min(75, c.ang + 1.1 * dt);
  if (inp.down && f.sf > 8) c.ang = Math.max(-5, c.ang - 1.1 * dt);
  if (inp.pl && !c.charging) { c.ammo = AMMOS[(AMMOS.indexOf(c.ammo) + 1) % AMMOS.length]; sfx('tick', 0); }
  if (inp.h && c.cd <= 0) {
    if (!c.charging) { c.charging = true; c.power = 10; c.chDir = 1; }
    c.power += c.chDir * 0.32 * dt;
    if (c.power >= 28) { c.power = 28; c.chDir = -1; }
    if (c.power <= 10) { c.power = 10; c.chDir = 1; }
  } else if (c.charging) {
    c.charging = false; c.lastPow = c.power; fireCannon(c);
  }
  var mvIn = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), cv2 = getV(c.body);
  if (mvIn && !c.charging) {
    var nx = p.x + mvIn * 2.4 * dt;
    if (nx > 40 && nx < W - 40) Body.setVelocity(c.body, { x: mvIn * 2.4, y: cv2.y });
    c.roll = (c.roll || 0) + mvIn * 0.12 * dt;
  } else if (Math.abs(cv2.x) > 0.05 && !c.recoil) Body.setVelocity(c.body, { x: cv2.x * 0.7, y: cv2.y });
  if ((inp.ps || inp.psp) && f.sf > 6) leaveCannon(f);
}
var AMMOS = ['bomb', 'human'], AMMO_NAME = { ball: '일반탄', bomb: '폭탄', human: '인간 포탄' }, AMMO_CD = { ball: 225, bomb: 225, human: 180 };   // 장전 시간 절반 (폭탄 3.75초, 인간 3초)
// 인간 포탄: 대포에 탄 전사가 래그돌로 날아감. 날아가는 동안은 다치지 않고, 부딪힌 블록·왕에게 큰 피해
function fireHuman(c) {
  var f = c.user; if (!f) return;
  var a = c.ang * DEG, m = muzzle(c), pw = c.power;
  leaveCannon(f);
  Body.setPosition(f.body, { x: m.x + c.dir * 8, y: m.y - f.bh * 0.25 }); Body.setVelocity(f.body, { x: 0, y: 0 });
  f.x = f.body.position.x; f.y = f.body.position.y + f.bh / 2; f.pts = worldPts(f);
  ragdollify(f, c.dir * Math.cos(a) * pw, -Math.sin(a) * pw, false);
  f.humanT = 170; S.stats.human++;
  if (f.rag) f.rag.parts.forEach(function (q) { q.frictionAir = 0.001; });
  var cv = getV(c.body); Body.setVelocity(c.body, { x: -c.dir * 0.8, y: cv.y });
  c.recoil = 10; c.cd = AMMO_CD.human; c.shots++;
  for (var i = 0; i < 10; i++) S.parts.push({ k: 'dust', x: m.x, y: m.y, vx: c.dir * Math.cos(a) * rnd(1, 5), vy: -Math.sin(a) * rnd(1, 4), life: 30, max: 30, s: rnd(0.5, 1.0) });
  sfx('cannon', 0); shake(6); mkWord('인간 포탄!', m.x + c.dir * 60, m.y - 80, true);
  S.stats.shots++;
}
function fireCannon(c) {
  if (c.ammo === 'human') { fireHuman(c); return; }
  var bomb = c.ammo !== 'human', a = c.ang * DEG, m = muzzle(c), r = bomb ? 17 : 15;
  var b = S.matter.add.circle(m.x, m.y, r, {
    sleepThreshold: NOSLEEP, density: bomb ? 0.008 : 0.012, frictionAir: 0, friction: 0.3, restitution: bomb ? 0.1 : 0.25,
    collisionFilter: { group: TEAMGROUP[c.team], category: CAT.BALL, mask: CAT.GROUND | CAT.BLOCK | CAT.FIGHTER | CAT.RAG | CAT.BALL | CAT.DEBRIS | CAT.KING | CAT.CANNON | CAT.PROJ }
  });
  Body.setVelocity(b, { x: c.dir * Math.cos(a) * c.power, y: -Math.sin(a) * c.power });
  addBody(b, { kind: 'ball', bomb: bomb, team: c.team, age: 0, rest: 0, trail: [], r: r });
  S.balls.push(b);
  if (c.special) { b.gd[c.special] = true; mkWord(c.special === 'split' ? '분열탄!' : '화염탄!', m.x + c.dir * 60, m.y - 90, false); c.special = null; }
  var cv = getV(c.body);
  Body.setVelocity(c.body, { x: -c.dir * 0.8, y: cv.y });
  c.recoil = 10; c.cd = AMMO_CD[c.ammo]; c.shots++;
  for (var i = 0; i < 10; i++) S.parts.push({ k: 'dust', x: m.x, y: m.y, vx: c.dir * Math.cos(a) * rnd(1, 5) + rnd(-1, 1), vy: -Math.sin(a) * rnd(1, 4) + rnd(-1, 1), life: 30, max: 30, s: rnd(0.5, 1.0) });
  S.parts.push({ k: 'ring', x: m.x, y: m.y, life: 7, max: 7, c: '#ffb030', sc: 0.45 });
  sfx('cannon', 0); shake(5);
  mkWord('펑!', m.x + c.dir * 40, m.y - 50, false);
  S.stats.shots++;
}
function simShot(x, y, vx, vy, n, every) {
  var pts = [];
  for (var i = 0; i < n; i++) {
    vy += GF; x += vx; y += vy;
    if (i % (every || 1) === 0) pts.push(x, y);
    if (y > G + 20 || x < -50 || x > W + 50) break;
  }
  return pts;
}

