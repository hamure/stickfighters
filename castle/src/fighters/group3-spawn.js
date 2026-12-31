function figPts(pose, x, y, k, facing) {
  var hx = x, hy = y - pose.hy * k, pts = [hx, hy];
  for (var i = 0; i < 20; i += 2) pts.push(hx + pose.p[i] * facing * k, hy + pose.p[i + 1] * k);
  return pts;
}
// 분신 하나 (그림·이동은 단순하게)
function cloneHit(e, dmg, blockDmg, last) {
  var x = e.x + e.dir * 40, y = G - 110;
  var a = foesIn(e.team, x, y, 46)[0];
  if (a) projHit(a, e.dir, { dmg: dmg, kb: last ? 8 : 2, knock: !!last, hs: 14, stop: 3, word: last ? '퍽!' : '퍽', sfx: 'punch', big: !!last }, x, a.y - 60);
  blocksIn(x, y, 36, e.team).slice(0, 2).forEach(function (b) { hitBlock(b, blockDmg, x, b.position.y, '#8ae6ff'); });
  return !!a;
}
Object.assign(SPAWN, {
  // ── 레플리카
  rcDash: function (f) { E2({ type: 'rclone', team: f.team, mode: 'dash', x: f.x + f.facing * 20, dir: f.facing, t: 0, life: 40, hits: 0 }); },
  rcThrow: function (f) {
    E2({ type: 'rrock', team: f.team, x: f.x + f.facing * 60, y: f.y - 150, vx: 8 * f.facing, vy: -7, t: 0, life: 160, rot: 0 });
    E2({ type: 'rclone', team: f.team, mode: 'pose', pose: 'THROW_H', x: f.x + f.facing * 46, dir: f.facing, t: 0, life: 24 });
    sfx('whoosh');
  },
  rcUp: function (f) { E2({ type: 'rclone', team: f.team, mode: 'drop', x: f.x, y: f.y, vy: 4, dir: f.facing, t: 0, life: 90 }); },
  rcPunch: function (f) { E2({ type: 'rclone', team: f.team, mode: 'flurry', x: f.x + f.facing * 50, dir: f.facing, t: 0, life: 48, hits: 0 }); },
  rcSuper: function (f) {
    for (var i = 0; i < 2; i++) E2({ type: 'rclone', team: f.team, mode: 'ally', x: f.x + f.facing * (40 + i * 40), dir: f.facing, t: -i * 20, life: 560, cd: 20, hits: 0 });
    mkWord('분신 연무!', f.x, f.y - 260, true);
  },
  // ── 어쌔신
  aKnife: function (f) {
    E2({ type: 'aknife', team: f.team, x: f.x + f.facing * 40, y: f.y - 130, vx: 10 * f.facing, vy: -5, t: 0, life: 100, rot: 0 });
    S.delayed.push({ t: 8, fn: function () { if (!f.dead && f.state === 'attack') SPAWN.gShot(f); } });
    sfx('whoosh');
  },
  aRain: function (f) {
    var tg = aimAt(f.team, f.x, 900);
    for (var i = 0; i < 3; i++) E2({ type: 'arain', team: f.team, x: clamp(tg.x + (i - 1) * rnd(40, 90), 30, W - 30), y: -60 - i * 50, vy: 0, t: -20 - i * 6, rot: rnd(0, 6) });
    sfx('whoosh');
  },
  aPunchGun: function (f) { if (f.hitConfirm) { SPAWN.gShot(f); S.delayed.push({ t: 7, fn: function () { if (!f.dead) SPAWN.gShot(f); } }); } },
  aMini: function (f) { E2({ type: 'amini', team: f.team, owner: f, t: 0, n: 0 }); mkWord('미니건!', f.x, f.y - 230, true); }
});
// ── 기존 3명
Object.assign(SPAWN, {
  fireball: function (f) { E2({ type: 'fireball', team: f.team, x: f.x + f.facing * 54, y: f.y - 108, vx: 7.5 * f.facing, r: 15, t: 0, life: 150, trail: [] }); sfx('fire'); },
  shards: function (f) { for (var i = 0; i < 2; i++) E2({ type: 'shard', team: f.team, x: f.x + f.facing * 46, y: f.y - 112 - i * 12, vx: 10 * f.facing, t: -i * 6, life: 110 }); sfx('shard'); },
  cspikes: function (f) { E2({ type: 'cspikes', team: f.team, x0: f.x, dir: f.facing, t: 0, n: 0, done: {} }); },
  cloud: function (f) { var k = foeKing(f.team); E2({ type: 'cloud', team: f.team, x: k.x, t: 0, n: 0 }); mkWord('수정 폭우!', f.x, f.y - 260, true); },
  javelin: function (f) { E2({ type: 'javelin', team: f.team, x: f.x + f.facing * 50, y: f.y - 120, vx: 11 * f.facing, vy: -2.4, t: 0, life: 140 }); sfx('whoosh'); },
  cage: function (f) { var x = spotAt(f, 800, 300); E2({ type: 'cage', team: f.team, x: x, t: 0, warn: 14 }); sfx('shield'); },
  vortex: function (f) { E2({ type: 'vortex', team: f.team, x: clamp(f.x + f.facing * 170, 40, W - 40), y: f.y - 80, t: 0, life: 110 }); sfx('freeze', 0); },
  glacier: function (f) { var k = foeKing(f.team); E2({ type: 'glacier', team: f.team, x: k.x, y: -260, vy: 0, t: 0 }); mkWord('빙하 낙하!', f.x, f.y - 260, true); },
  sigil: function (f) { var k = foeKing(f.team); E2({ type: 'sigil', team: f.team, x: k.x, y: k.y - 140, t: 0 }); mkWord('붉은 눈 문장!', f.x, f.y - 260, true); sfx('fire'); }
});
