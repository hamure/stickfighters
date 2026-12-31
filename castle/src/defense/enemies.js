// ---------------------------------------------------------------- 적 종류
var ENEMY_AN = {
  stab: [[0, 'PUNCH_W'], [4, 'SPEAR_JAB'], [10, 'SPEAR_JAB'], [18, 'IDLE']],
  slash: [[0, 'SLASH_W'], [7, 'SLASH_M'], [10, 'SLASH_H'], [18, 'SLASH_H'], [24, 'IDLE']],
  heavy: [[0, 'SLASH_W'], [12, 'SLASH_W'], [15, 'SLASH_M'], [18, 'SLASH_H'], [30, 'SLASH_H'], [38, 'IDLE']]
};
function enemyDef(key, name, o) {
  return Object.assign({ key: key, name: name, color: '#17171c', hud: '#ff5a5a', bg: '#222', dark: '#000', wpn: null, walk: 2.6, jump: -12, win: 'IDLE', wName: '', spName: '', look: 'enemy', jl: JL }, o);
}
Object.assign(CH, {
  e_dagger: enemyDef('e_dagger', '단검병', { gear: 'dagger', walk: 3.0, hits: 2, scale: 1, reach: 125,
    l: { total: 22, hit: [5, 9], box: [30, -290, 125, 80], dmg: 4, kb: 2, hs: 12, stop: 3, blockDmg: 7, push: 1.5, word: '푹', sfx: 'punch', anim: [[0, 'PUNCH_W'], [5, 'SPEAR_JAB'], [11, 'SPEAR_JAB'], [22, 'IDLE']] } }),
  e_sword: enemyDef('e_sword', '검병', { gear: 'sword', walk: 2.6, hits: 3, scale: 1, reach: 170,
    l: { total: 28, hit: [9, 13], box: [20, -330, 175, 170], dmg: 6, kb: 3, hs: 14, stop: 4, blockDmg: 11, push: 2, word: '서걱', sfx: 'clang', anim: [[0, 'SLASH_W'], [8, 'SLASH_M'], [11, 'SLASH_H'], [20, 'SLASH_H'], [28, 'IDLE']] },
    h: { total: 38, hit: [14, 19], box: [30, -340, 185, 300], dmg: 9, kb: 5, hs: 18, stop: 6, blockDmg: 20, push: 4, word: '서걱!', sfx: 'clang', big: true, anim: [[0, 'SLASH_W'], [12, 'SLASH_W'], [15, 'SLASH_M'], [18, 'SLASH_H'], [28, 'SLASH_H'], [38, 'IDLE']] } }),
  e_mace: enemyDef('e_mace', '철퇴 방패병', { gear: 'mace', walk: 2.1, hits: 3, shield: 2, scale: 1.25, reach: 165,
    l: { total: 36, hit: [13, 18], box: [20, -330, 175, 220], dmg: 9, kb: 6, hs: 18, stop: 6, blockDmg: 30, push: 5, word: '쾅', sfx: 'thud', big: true, anim: [[0, 'SLASH_W'], [11, 'SLASH_W'], [14, 'SLASH_M'], [17, 'SLASH_H'], [27, 'SLASH_H'], [36, 'IDLE']] } }),
  e_boss: enemyDef('e_boss', '대검 기사', { gear: 'gsword', walk: 2.0, hits: 10, scale: 1.5, reach: 230, armor: true, noRag: true, poise: 4,
    l: { total: 42, hit: [15, 21], box: [0, -360, 250, 280], dmg: 13, kb: 7, hs: 20, stop: 8, blockDmg: 46, push: 6, word: '서걱!', sfx: 'clang', big: true, finisher: true, rag: [8, -8], anim: ENEMY_AN.heavy.map(function (q) { return [Math.round(q[0] * 1.1), q[1]]; }) },
    h: { total: 56, hit: [24, 30], box: [20, -320, 250, 320], dmg: 17, kb: 9, hs: 24, stop: 10, blockDmg: 70, push: 8, word: '쾅!', sfx: 'boom_s', big: true, launch: -12, rag: [9, -12], spawn: { f: 26, fn: 'bossQuake' },
      anim: [[0, 'SKY'], [18, 'SKY'], [24, 'SLASH_H'], [44, 'SLASH_H'], [56, 'IDLE']] } }),
  // 보스전 전용: 쓰러뜨릴 수 없는 거대한 흑기사
  e_titan: enemyDef('e_titan', '흑기사 대왕', { gear: 'gsword', walk: 1.5, hits: Infinity, scale: 2.0, reach: 300, armor: true, noRag: true, titan: true, poise: 7,
    l: { total: 44, hit: [16, 22], box: [0, -360, 260, 290], dmg: 11, kb: 8, hs: 20, stop: 8, blockDmg: 34, push: 7, word: '서걱!', sfx: 'clang', big: true, finisher: true, rag: [9, -9], anim: ENEMY_AN.heavy.map(function (q) { return [Math.round(q[0] * 1.15), q[1]]; }) },
    h: { total: 60, hit: [26, 32], box: [20, -320, 260, 320], dmg: 15, kb: 10, hs: 24, stop: 10, blockDmg: 52, push: 9, word: '쾅!', sfx: 'boom_s', big: true, launch: -13, rag: [10, -13], spawn: { f: 28, fn: 'bossQuake' },
      anim: [[0, 'SKY'], [20, 'SKY'], [26, 'SLASH_H'], [46, 'SLASH_H'], [60, 'IDLE']] },
    s: { total: 50, hit: [10, 34], box: [-20, -330, 200, 330], dmg: 9, kb: 9, hs: 18, stop: 6, blockDmg: 24, push: 8, word: '돌진!', sfx: 'thud', big: true, launch: -9, rag: [10, -9], vx: [[8, 34, 8]], cd: 420, startSfx: 'dash',
      anim: [[0, 'CROUCH'], [8, 'DASH'], [34, 'DASH'], [50, 'IDLE']] } })
});
['e_dagger', 'e_sword', 'e_mace', 'e_boss', 'e_titan'].forEach(function (k) { var d = CH[k]; if (!d.h) d.h = d.l; d.jh = d.jl; });
// 땅을 내리쳐 앞으로 퍼지는 충격파
SPAWN.bossQuake = function (f) {
  var sc = f.k / K;
  E2({ type: 'quake', team: f.team, x: f.x + f.facing * 90 * sc, dir: f.facing, t: 0, life: 34, done: {}, sc: sc });
  shake(8 * sc); sfx('boom_s');
};
UPD2.quake = function (e, dt) {
  e.x += e.dir * 9 * dt;
  foesIn(e.team, e.x, G - 30, 44 * e.sc, e.done).forEach(function (a) { e.done[a.id] = 1; projHit(a, e.dir, { dmg: 7, kb: 6, knock: true, launch: -9, hs: 18, stop: 5, word: '쿵!', sfx: 'thud', big: true }, a.x, a.y - 30); });
  blocksIn(e.x, G - 40, 40 * e.sc, -1).forEach(function (b) { if (!e.done['b' + b.id]) { e.done['b' + b.id] = 1; hitBlock(b, 14 * e.sc, b.position.x, b.position.y, '#9a948a'); } });
  if (S.frame % 2 === 0) S.parts.push({ k: 'dust', x: e.x, y: G - 6, vx: 0, vy: -1, life: 18, max: 18, s: 0.8 * e.sc });
  return e.t < e.life;
};
DRW2.quake = function (g, e) {
  var a = 1 - e.t / e.life, h = 46 * e.sc;
  g.fillStyle(0x6a5a3a, 0.7 * a); g.fillTriangle(e.x - e.dir * 40, G, e.x + e.dir * 10, G - h, e.x + e.dir * 30, G);
  g.lineStyle(3, 0x111111, a); g.strokeTriangle(e.x - e.dir * 40, G, e.x + e.dir * 10, G - h, e.x + e.dir * 30, G);
};

// 웨이브가 오를수록 조금씩 세짐 (기술 사본에 배율)
function scaledDef(key, mul, spd) {
  var b = CH[key], d = Object.assign({}, b);
  ['l', 'h', 's'].forEach(function (mk) { if (b[mk]) d[mk] = Object.assign({}, b[mk], { dmg: b[mk].dmg * mul, blockDmg: (b[mk].blockDmg || 0) * mul }); });
  d.jh = d.jl; d.walk = b.walk * spd;
  return d;
}
function spawnEnemy(key, mul, spd) {
  var d = S.def, def = scaledDef(key, mul || 1, spd || 1), sc = def.scale || 1;
  var a = newActor(1, false, key);
  a.def = def; a.k = K * sc; a.bw = Math.round(36 * sc); a.bh = Math.round(318 * a.k);
  a.isEnemy = true; a.hitsLeft = def.hits; a.maxHits = def.hits; a.shield = def.shield || 0; a.armor = !!def.armor; a.noRag = !!def.noRag;
  a.hp = 1e9; a.max = 1e9; a.hitCd = 0; a.facing = -1;
  a.ai = { out: mkInput(), prev: mkInput(), atkCd: rnd(20, 50), think: 0, jumpCd: 0, lastX: W, stuck: 0, sCd: 200 };
  makeActorBody(a, W - 50 - rnd(0, 30), G);
  a.pts = worldPts(a);
  S.enemies.push(a); S.actors.push(a);
  for (var i = 0; i < 10; i++) S.parts.push({ k: 'dust', x: a.x + rnd(-30, 30), y: G - rnd(0, 40), vx: rnd(-2, 2), vy: rnd(-2, 0), life: 22, max: 22, s: rnd(0.5, 1) * sc });
  return a;
}

// ---------------------------------------------------------------- 맞았을 때: 데미지와 상관없이 횟수로 쓰러짐
function enemyShieldHit(a, dir, hx, hy) {
  a.shield--; a.hitCd = 8; a.flash = 6;
  if (a.shield <= 0) { mkWord('방패 부서짐!', a.x, a.y - a.bh - 30, true); sfx('crunch'); for (var i = 0; i < 10; i++) S.parts.push({ k: 'chip', x: hx, y: hy, vx: rnd(-6, 6), vy: rnd(-8, -2), life: 26, max: 26, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(6, 11), c: '#8a6a3a' }); }
  else { mkWord('방패!', a.x, a.y - a.bh - 30, false); sfx('block'); }
  fxBlock(hx, hy); hitstop(3);
  if (!a.rag) { a.vx = dir * 2; }
}
function enemyDamage(a, dmg, o) {
  o = o || {};
  if (a.dead || S.phase === 'over') return false;
  if (a.hitCd > 0 && !o.force) return false;
  var hx = a.x, hy = a.y - a.bh * 0.6;
  if (a.shield > 0) { enemyShieldHit(a, sgn(o.vx || 1), hx, hy); return false; }
  a.hitCd = 8; a.flash = 10;
  if (S.def) S.def.dmg += dmg * 10;
  if (a.hitsLeft !== Infinity) a.hitsLeft--;
  if (a.hitsLeft <= 0) { die(a, (o.vx || 0) * 1.2, (o.vy || -8) - 2, o.physicsDid); return true; }
  if (a.armor && !a.rag) {
    a.poise = (a.poise === undefined ? a.def.poise || 5 : a.poise) - 1;
    if (a.poise <= 0) {
      a.poise = a.def.poise || 5;
      a.state = 'hit'; a.sf = 0; a.stun = 40; a.vx = (sgn(o.vx || 0) || -a.facing) * 3; a.move = null; a.mkey = null;
      mkWord('경직!', a.x, a.y - a.bh - 30, true); sfx('clang', 0);
    }
  }
  if (o.ragdoll && !a.noRag) ragdollify(a, o.vx || 0, o.vy || -6, o.physicsDid);
  return true;
}
function enemyKilled(a) {
  var d = S.def; if (!d) return;
  d.kills++;
  a.respawnT = 120;
  mkWord(a.def.key === 'e_boss' ? '보스 처치!' : '처치!', a.x, a.y - a.bh - 20, a.def.key === 'e_boss');
  if (a.def.key === 'e_boss') { shake(10); hitstop(8); sfx('boom', 0); }
}

