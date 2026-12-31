// ---------------------------------------------------------------- 기술 만들기
Object.assign(SPAWN, {
  // ── 볼트
  ballbolt: function (f) {
    E2({ type: 'ballbolt', team: f.team, x: f.x + f.facing * 52, y: f.y - 108, vx: 8.5 * f.facing, r: 13, t: 0, life: 120, seed: rnd(0, 99) });
    sfx('zap');
  },
  thunder: function (f) {
    var tg = aimAt(f.team, f.x, 1100);
    E2({ type: 'thunder', team: f.team, x: clamp(tg.x, 30, W - 30), t: 0, warn: 22, seed: Math.floor(rnd(1, 9999)) });
    sfx('zap');
  },
  storm: function (f) {
    var k = foeKing(f.team), o = foeFighter(f.team, f.x);
    E2({ type: 'storm', team: f.team, t: 0, n: 0, kx: k.x, ox: o ? o.x : k.x, dir: f.facing });
    mkWord('천둥 폭풍!', f.x, f.y - 260, true); shake(6); sfx('boom', 0);
  },
  // ── 메카
  drone: function (f) {
    S.ents.forEach(function (e) { if (e.type === 'drone' && e.team === f.team) e.t = Math.max(e.t, 150); });
    E2({ type: 'drone', team: f.team, owner: f, x: f.x + f.facing * 40, y: f.y - 120, t: 0, shots: 0, dir: f.facing, beam: null });
    tone('square', 500, 900, 0.15, 0.08);
  },
  mine: function (f) {
    var mines = S.ents.filter(function (e) { return e.type === 'mine' && e.team === f.team && !e.dead; });
    if (mines.length >= 3) mines[0].dead = true;
    var mx = clamp(f.x + f.facing * 72, 30, W - 30);
    E2({ type: 'mine', team: f.team, x: f.x + f.facing * 20, y: f.y - 18, sx: f.x + f.facing * 20, sy: f.y - 18, tx: mx, ty: floorY(mx, f.y - 60), t: 0 });
    tone('square', 300, 200, 0.1, 0.08);
  },
  orbital: function (f) {
    var tg = aimAt(f.team, f.x, 700);
    E2({ type: 'orbital', team: f.team, x: tg.x, tx: foeKing(f.team).x, t: 0 });
    mkWord('궤도 포격!', f.x, f.y - 260, true); tone('sine', 900, 1500, 0.6, 0.1);
  },
  // ── 하야테
  hadoken: function (f) {
    E2({ type: 'hadoken', team: f.team, x: f.x + f.facing * 56, y: f.y - 104, vx: 8.2 * f.facing, r: 17, t: 0, life: 150, trail: [] });
    sfx('whoosh');
  },
  shinku: function (f) {
    E2({ type: 'hadoken', team: f.team, x: f.x + f.facing * 60, y: f.y - 104, vx: 9.5 * f.facing, r: 34, t: 0, life: 200, trail: [], big: true, done: {} });
    mkWord('진공 장풍!', f.x + f.facing * 120, f.y - 220, true); sfx('boom', 0); shake(8);
  },
  // ── 봄버
  bRocket: function (f) {
    var air = !f.grounded;
    E2({ type: 'brocket', team: f.team, x: f.x + f.facing * 40, y: f.y - (air ? 90 : 110), vx: 2.2 * f.facing, vy: air ? 1.6 : -0.4, sp: 2.2, t: 0, life: 150 });
    sfx('whoosh');
  },
  bBomb: function (f) { pBomb(f.team, f.x + f.facing * 46, f.y - 70, f.facing * 6.5, -4, 160); sfx('whoosh'); },
  bScatter: function (f) {
    for (var i = 0; i < 3; i++) pBomb(f.team, f.x + (i - 1) * 16, f.y - 40, (i - 1) * 2.6 + f.facing * 1.4, -3 - i * 0.6, 75 + i * 14);
    sfx('whoosh');
  },
  bChain: function (f) { E2({ type: 'bchain', team: f.team, x0: f.x, y: f.y, dir: f.facing, t: 0, n: 0 }); sfx('crunch'); },
  bNuke: function (f) {
    var k = foeKing(f.team);
    E2({ type: 'nuke', team: f.team, x: k.x, t: 0, fall: 300, y: -200 });
    mkWord('핵폭탄!', f.x, f.y - 260, true); sfx('boom_s', 0);
  }
});
function pBomb(team, x, y, vx, vy, fuse) {
  var b = S.matter.add.circle(x, y, 12, { density: 0.004, friction: 0.04, frictionAir: 0.004, restitution: 0.3, sleepThreshold: NOSLEEP,
    collisionFilter: { group: 0, category: CAT.DEBRIS, mask: CAT.GROUND | CAT.BLOCK | CAT.DEBRIS } });
  addBody(b, { kind: 'pbomb', team: team });
  Body.setVelocity(b, { x: vx, y: vy }); Body.setAngularVelocity(b, vx * 0.04);
  return E2({ type: 'pbomb', team: team, body: b, fuse: fuse, t: 0, r: 12 });
}
function boomAt(team, x, y, R, blockDmg, actorDmg, word, small) {
  explode(x, y, R, { blockDmg: blockDmg, actorDmg: actorDmg, push: small ? 9 : 14, team: team, ragR: R * 0.7, word: word || '펑!', color: '#ff6a1e', small: !!small });
}

