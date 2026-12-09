// =====================================================================
//  방어 모드 — 보스전 · 웨이브
//  · 내 성(왼쪽)만 있고, 적은 오른쪽 끝에서 나와 전사와 싸운 뒤 왕을 죽이러 감
//  · 왕이 쓰러지면 게임 오버 (기록: 버틴 시간 · 넣은 대미지 · 웨이브)
//  · 혼자 / AI와 협동 / 2인 협동 / AI 관전
// =====================================================================
var PARTIES = [['solo', '혼자'], ['ai', 'AI와 협동'], ['2p', '2인 협동'], ['watch', 'AI 관전']];
var REC_KEY = 'sfcb_records_v1';
function loadRecords() { try { return Object.assign({ bossDmg: 0, bossTime: 0, wave: 0 }, JSON.parse(localStorage.getItem(REC_KEY) || '{}')); } catch (e) { return { bossDmg: 0, bossTime: 0, wave: 0 }; } }
function saveRecords(r) { try { localStorage.setItem(REC_KEY, JSON.stringify(r)); } catch (e) {} }
function fmtTime(fr) { var s = Math.floor(fr / 60); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
function fmtNum(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function isDefMode(m) { return m === 'boss' || m === 'wave'; }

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

// ---------------------------------------------------------------- 대상 고르기
var VIRT_FOE = { id: -1, x: 0, y: G, bh: 120, k: K, rag: null, dead: false, team: 1, hp: 1, max: 1, isVirtual: true };
function defThreat() {
  var k = S.kings[0], best = null, bd = 1e9;
  S.enemies.forEach(function (e) { if (e.dead) return; var c = actorCenter(e), d = Math.abs(c.x - k.x) - (e.def.key === 'e_titan' || e.def.key === 'e_boss' ? 120 : 0); if (d < bd) { bd = d; best = e; } });
  return best;
}
function defNearest(x, y) {
  var best = null, bd = 1e9;
  S.enemies.forEach(function (e) { if (e.dead) return; var c = actorCenter(e), d = Math.abs(c.x - x) + (y === undefined ? 0 : Math.abs(c.y - y) * 0.5); if (d < bd) { bd = d; best = e; } });
  return best;
}
function defFoeFighter(team, x) {
  if (team === 1) {
    var best = null, bd = 1e9;
    S.fighters.forEach(function (f) { if (f.dead) return; var d = Math.abs(f.x - (x === undefined ? W : x)); if (d < bd) { bd = d; best = f; } });
    return best;
  }
  return x === undefined ? defThreat() : defNearest(x);
}
function defFoeKing(team) {
  if (team === 1) return S.kings[0];
  var t = defThreat(); if (t) return t;
  VIRT_FOE.x = W - 140; VIRT_FOE.y = G; return VIRT_FOE;
}

// ---------------------------------------------------------------- 적 AI: 가까운 전사와 싸우고, 없으면 왕에게
function enemyTick(e, dt) {
  var ai = e.ai, out = ai.out;
  BTN.forEach(function (b) { out[b] = false; });
  if (S.phase === 'fight' && !e.dead && e.state !== 'rag' && e.state !== 'frozen') {
    ai.atkCd -= dt; ai.jumpCd -= dt; ai.sCd -= dt;
    var def = e.def, reach = def.reach * e.k, k = S.kings[0];
    var aggro = def.titan ? 520 : def.key === 'e_boss' ? 420 : 300;
    var tgt = null, td = 1e9;
    S.fighters.forEach(function (f) {
      if (f.dead || f.state === 'rag') return;
      var dx = Math.abs(f.x - e.x), dy = Math.abs(f.y - e.y);
      if (dx < aggro && dy < 170 + (e.bh - 134) && dx < td) { td = dx; tgt = f; }
    });
    var goal = tgt || k, gx = goal.rag ? goal.rag.segs[0].position.x : goal.x, dx = gx - e.x, adx = Math.abs(dx);
    var busy = e.state === 'attack' || e.state === 'hit' || e.state === 'getup';
    if (!busy) {
      if (adx > reach * 0.8) {
        out[dx > 0 ? 'right' : 'left'] = true;
        // 벽에 막히면 부수기 · 가끔 뛰어넘기
        if (Math.abs(e.x - ai.lastX) < 0.25) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt);
        if (ai.stuck > 14) {
          if (!def.titan && def.scale < 1.3 && ai.jumpCd <= 0 && Math.random() < 0.25 && e.grounded) { out.up = true; ai.jumpCd = 90; }
          else if (ai.atkCd <= 0) { e.facing = sgn(dx) || e.facing; out.left = out.right = false; if (def.h !== def.l && Math.random() < 0.5) out.h = true; else out.l = true; ai.atkCd = rnd(26, 46); }
        }
        if (def.s && ai.sCd <= 0 && tgt && adx > 300 && adx < 520 && Math.random() < 0.03) { out.s = true; ai.sCd = 420; }
      } else {
        ai.stuck = 0;
        if (sgn(dx) && sgn(dx) !== e.facing) out[dx > 0 ? 'right' : 'left'] = true;
        else if (ai.atkCd <= 0) {
          if (def.h !== def.l && Math.random() < (def.titan ? 0.4 : 0.35)) out.h = true; else out.l = true;
          ai.atkCd = (def.titan ? rnd(45, 80) : def.key === 'e_boss' ? rnd(40, 70) : rnd(35, 75)) / (1 + (e.rage || 0) * 0.12);
        }
      }
    }
    ai.lastX = e.x;
  }
  BTN.forEach(function (b) { out['p' + b] = out[b] && !ai.prev[b]; ai.prev[b] = out[b]; });
  return out;
}

// ---------------------------------------------------------------- 같은 편 AI: 왕을 지키며 적 막기
function aiDefendTick(ai, dt) {
  var f = ai.f, out = ai.out;
  BTN.forEach(function (b) { out[b] = false; });
  var k = S.kings[0], c = S.cannons[0];
  if (S.phase === 'fight' && !f.dead && f.state !== 'rag') {
    ai.think -= dt; ai.cBan = (ai.cBan || 0) - dt; ai.atkCd -= dt; ai.jumpCd -= dt; ai.seqT -= dt; ai.guardT -= dt; ai.pressGap -= dt;
    var threat = defThreat(), near = defNearest(f.x, f.y);
    var o = threat && Math.abs(threat.x - k.x) < 520 ? threat : near;
    var oAlive = o && !o.dead && o.state !== 'rag';
    var farFoes = S.enemies.filter(function (e) { return !e.dead && e.x - k.x > 520; }).length;
    var closeFoes = S.enemies.filter(function (e) { return !e.dead && Math.abs(e.x - k.x) < 420; }).length;
    if (ai.think <= 0) {
      ai.think = rnd(10, 22);
      ai.shotT = (ai.shotT || 0) + 20; if (ai.shotT > 600) { ai.shotT = 0; ai.shots = 0; }
      if (f.state === 'cannon') ai.goal = closeFoes && Math.random() < 0.7 ? 'fight' : farFoes ? 'cannon' : 'fight';
      else if (!closeFoes && farFoes && c && !c.user && c.cd < 60 && ai.cBan <= 0 && ai.shots < 4) ai.goal = 'cannon';
      else ai.goal = o ? 'fight' : 'guard';
    }
    var itemGo = S.item && S.item.st === 'ground' && f.state !== 'cannon' && Math.abs(S.item.x - f.x) < 700 && !closeFoes;
    if (itemGo) aiWalkTo(ai, S.item.x, 14, dt);
    else if (f.state === 'cannon') {
      ai.cWalk = 0;
      var tg = defNearest(c.body.position.x + 600);
      if (ai.goal !== 'cannon' || !tg) { if (ai.pressGap <= 0) { out.s = true; ai.pressGap = 8; } ai.plan = null; }
      else {
        if (!ai.plan) { var tc = actorCenter(tg); ai.plan = aiPlanShot(c, { x: tc.x - (tg.def.walk || 2) * 40, y: tc.y + 40 }); }
        var p = ai.plan, da = p.ang - c.ang;
        if (p.ammo !== c.ammo && !c.charging && ai.pressGap <= 0) { out.l = true; ai.pressGap = 6; }
        else if (Math.abs(da) > 0.7) { if (da > 0) out.up = true; else out.down = true; }
        else if (c.cd <= 0) { out.h = true; if (c.charging && c.chDir === 1 && c.power >= p.pow - 0.15) out.h = false; }
        if (c.shots !== ai.lastShots) { ai.lastShots = c.shots; ai.shots = (ai.shots || 0) + 1; ai.plan = null; }
      }
    } else if (ai.goal === 'cannon' && c) {
      var tx = c.body.position.x - c.dir * 42;
      ai.cWalk = (ai.cWalk || 0) + dt;
      if (ai.cWalk > 300 || c.user) { ai.cWalk = 0; ai.cBan = 720; ai.goal = 'fight'; ai.think = 60; }
      else if (aiWalkTo(ai, tx, 12, dt) && f.grounded && ai.pressGap <= 0) { out.down = true; ai.pressGap = 8; }
    } else if (oAlive) {
      aiFight(ai, o, dt);
    } else {
      // 적이 없으면 왕 앞에서 대기
      var gx = k.x + 150 + (S.fighters.indexOf(f) * 70);
      if (!aiWalkTo(ai, gx, 30, dt)) {} else if (f.facing < 0) out.right = true;
    }
    ai.spCd = (ai.spCd || 0) - dt;
    if (!itemGo && oAlive && f.state !== 'cannon') aiSpecial(ai, f, o, oAlive);
    if (ai.seq && ai.seqT <= 0) { var nx2 = ai.seq.shift(); if (nx2) { out[nx2] = true; ai.seqT = 9; } if (!ai.seq.length) ai.seq = null; }
    if (ai.guardT > 0 && !nearSiege(f)) { out.down = true; out.left = out.right = false; }
    ai.lastX = f.x;
  }
  BTN.forEach(function (b) { out['p' + b] = out[b] && !ai.prev[b]; ai.prev[b] = out[b]; });
  return out;
}

// ---------------------------------------------------------------- 판 만들기·진행
function defSetup(sc, d, LX) {
  var party = d.party || 'solo';
  sc.def = { kind: d.mode, party: party, time: 0, dmg: 0, kills: 0, wave: 0, queue: [], spawnT: 0, breakT: 0, rec: loadRecords(), newRec: {} };
  sc.enemies = [];
  var keep = function (x) { return x < W / 2; };
  LX.blocks = LX.blocks.filter(function (b) { return keep(b.x); });
  return party;
}
function defMakeActors(sc, d, LX) {
  var party = sc.def.party;
  sc.kings = [makeActorBody(newActor(0, true, d.p1), LX.kings[0].x, LX.kings[0].y)];
  var chars = party === 'solo' ? [d.p1] : [d.p1, d.p2];
  sc.fighters = chars.map(function (ch, i) { var f = makeActorBody(newActor(0, false, ch), LX.spawns[0].x + i * 70, LX.spawns[0].y); f.facing = 1; return f; });
  sc.actors = sc.kings.concat(sc.fighters);
  sc.ctrl = sc.fighters.map(function (f, i) {
    if (party === 'watch') return makeAI(f);
    if (party === 'ai' && i === 1) return makeAI(f);
    return null;
  });
  sc.teamColor = [CH[d.p1].color, '#17171c'];
}
function waveList(w) {
  var n = 2 + Math.round(w * 1.6), list = [];
  for (var i = 0; i < n; i++) { var r = Math.random(); list.push(r < 0.5 ? 'e_dagger' : r < 0.85 ? 'e_sword' : 'e_mace'); }
  if (w % 10 === 0) list.push('e_boss');
  return list;
}
function defStartWave(sc, quiet) {
  var d = sc.def; d.wave++;
  d.queue = waveList(d.wave); d.spawnT = 30;
  d.mul = 1 + (d.wave - 1) * 0.04; d.spd = Math.min(1.35, 1 + (d.wave - 1) * 0.015);
  if (quiet) return;
  sc.showOv('WAVE ' + d.wave, 'round', d.wave % 10 === 0 ? '보스 웨이브! 대검 기사가 온다' : '적 ' + d.queue.length + '명');
  voice('r2');
}
function defPhase(sc) {
  var d = sc.def;
  sc.phaseT++;
  if (sc.phase === 'intro') {
    if (sc.phaseT === 2) {
      if (d.kind === 'boss') sc.showOv('BOSS', 'round', '흑기사 대왕을 막고 왕을 지켜라!');
      else sc.showOv('WAVE 1', 'round', '오른쪽에서 오는 적을 막고 왕을 지켜라!');
      voice('r1');
    }
    if (sc.phaseT === 90) { sc.showOv('FIGHT!', 'fight'); voice('fight'); sfx('boom_s', 0); }
    if (sc.phaseT >= 118) {
      sc.phase = 'fight'; sc.phaseT = 0;
      if (d.kind === 'boss') { d.boss = spawnEnemy('e_titan', 1, 1); mkWord('흑기사 대왕!', d.boss.x - 120, d.boss.y - d.boss.bh - 40, true); shake(10); sfx('boom', 0); }
      else { d.wave = 0; defStartWave(sc, true); }
    }
  } else if (sc.phase === 'fight') {
    d.time++;
    if (d.kind === 'boss') {
      // 30초마다 분노: 빨라지고 세짐
      var b = d.boss, lv = Math.floor(d.time / 1800);
      if (b && lv > (b.rage || 0)) {
        b.rage = lv; var mul = Math.pow(1.15, lv), spd = Math.min(1.8, Math.pow(1.08, lv));
        var nd = scaledDef('e_titan', mul, spd); b.def = nd;
        mkWord('분노 ' + lv + '단계!', b.x, b.y - b.bh - 40, true); shake(8); sfx('boom_s', 0);
      }
    } else {
      if (d.queue.length) {
        d.spawnT -= 1;
        if (d.spawnT <= 0) { spawnEnemy(d.queue.shift(), d.mul, d.spd); d.spawnT = Math.max(28, rnd(60, 105) - d.wave * 2); }
      } else if (!sc.enemies.some(function (e) { return !e.dead; })) {
        if (d.breakT <= 0) { d.breakT = 170; mkWord('WAVE ' + d.wave + ' 클리어!', W * 0.62, G - 380, true); sfx('select', 0); }
        else { d.breakT--; if (d.breakT <= 1) { d.breakT = 0; defStartWave(sc); } }
      }
    }
    // 쓰러진 적 치우기
    sc.enemies = sc.enemies.filter(function (e) {
      if (e.gone || (e.dead && (e.rag ? e.rag.segs[0].position.y > H + 200 : false))) { removeRag(e); if (e.body) sc.matter.world.remove(e.body); sc.actors.splice(sc.actors.indexOf(e), 1); return false; }
      return true;
    });
  }
}
function defOver(sc) {
  if (sc.phase === 'over') return;
  var d = sc.def, r = d.rec;
  sc.phase = 'over'; sc.phaseT = 0; sc.winner = -1;
  var lines;
  if (d.kind === 'boss') {
    if (d.time > r.bossTime) { r.bossTime = d.time; d.newRec.time = true; }
    if (d.dmg > r.bossDmg) { r.bossDmg = d.dmg; d.newRec.dmg = true; }
    lines = '버틴 시간 ' + fmtTime(d.time) + (d.newRec.time ? ' (신기록!)' : '') + '   ·   넣은 대미지 ' + fmtNum(d.dmg) + (d.newRec.dmg ? ' (신기록!)' : '');
  } else {
    if (d.wave > r.wave) { r.wave = d.wave; d.newRec.wave = true; }
    lines = '도달 웨이브 ' + d.wave + (d.newRec.wave ? ' (신기록!)' : '') + '   ·   처치 ' + d.kills + '   ·   버틴 시간 ' + fmtTime(d.time);
  }
  saveRecords(r);
  sc.showOv('GAME OVER', 'gover', lines + '\nEnter: 처음 화면   ·   R: 다시 하기');
  sc.cannons.forEach(function (c) { c.charging = false; });
  sfx('boom', 0);
}

// ---------------------------------------------------------------- HUD
function drawDefHUD(sc) {
  var h = sc.hud, d = sc.def, k = sc.kings[0];
  h.clear();
  // 왼쪽: 왕 체력 + 1P
  var x0 = 40;
  h.fillStyle(0x0f0f14, 0.92); h.fillRoundedRect(x0 - 6, 66, 652, 44, 10);
  h.fillStyle(0x3c1414, 1); h.fillRoundedRect(x0 + 50, 74, 584, 28, 7);
  var kv = k.hp / k.max, kc = kv > 0.5 ? 0x3cdc5a : kv > 0.25 ? 0xfac828 : 0xf03c28;
  if (kv > 0) { h.fillStyle(kc, 1); h.fillRoundedRect(x0 + 50, 74, 584 * kv, 28, 7); }
  var cx = x0 + 22, cy = 88;
  h.fillStyle(0xffd23c, 1); h.fillPoints([{ x: cx - 15, y: cy + 9 }, { x: cx - 16, y: cy - 9 }, { x: cx - 7, y: cy - 1 }, { x: cx, y: cy - 14 }, { x: cx + 7, y: cy - 1 }, { x: cx + 16, y: cy - 9 }, { x: cx + 15, y: cy + 9 }], true);
  sc.hKing[0].setText('왕 ' + Math.ceil(k.hp)).setPosition(96, 72); sc.hKing[1].setText('');
  var who = function (i) { var p = d.party; if (p === 'watch') return 'AI '; if (p === 'ai' && i === 1) return 'AI '; return (i + 1) + 'P '; };
  for (var i = 0; i < 2; i++) {
    var f = sc.fighters[i];
    if (!f) { sc.hName[i].setText(''); sc.hStat[i].setText(''); continue; }
    var ch = CH[f.ch], flip = i === 1, c = sc.cannons[0];
    sc.hName[i].setText(who(i) + ch.name);
    var fv = f.hp / f.max, fx = flip ? W - 40 - 380 : 40, fy = flip ? 74 : 118;
    h.fillStyle(0x0f0f14, 0.85); h.fillRoundedRect(fx - 4, fy, 388, 22, 6);
    if (fv > 0) { h.fillStyle(C(ch.hud), 1); if (!flip) h.fillRect(fx, fy + 4, 380 * fv, 14); else h.fillRect(fx + 380 * (1 - fv), fy + 4, 380 * fv, 14); }
    var cdSp = f.cdSp > 0 ? (f.cdSp / 60).toFixed(1) + '초' : '준비!';
    var st = f.dead ? '쓰러짐 · 부활까지 ' + Math.max(0, f.respawnT / 60).toFixed(1) + '초' : ch.spName + ' ' + cdSp + (i === 0 ? '   대포 ' + (c.cd > 0 ? (c.cd / 60).toFixed(1) + '초' : '준비') : '');
    if (!f.dead && ch.sName) st += '\n특수 ' + SKEYS.map(function (sk, si) { return (si ? (si === 1 ? '↑' : '↓') : '') + ch.sName[si] + (f.cdK[sk] > 0 ? ' ' + Math.ceil(f.cdK[sk] / 60) : ' ●'); }).join(' · ');
    if (i === 0 && k.shieldT > 0) st += '   · 왕 보호막 ' + Math.ceil(k.shieldT / 60) + '초';
    sc.hStat[i].setText(st).setPosition(flip ? W - 40 : 40, flip ? 106 : 150);
  }
  // 가운데 위: 기록
  var r = d.rec;
  h.fillStyle(0x0f0f14, 0.9); h.fillRoundedRect(W / 2 - 300, 8, 600, 124, 14); h.lineStyle(3, 0xffc83c, 1); h.strokeRoundedRect(W / 2 - 300, 8, 600, 124, 14);
  if (d.kind === 'boss') {
    sc.hTimer.setText('버틴 시간 ' + fmtTime(d.time) + '  ·  대미지 ' + fmtNum(d.dmg)).setFontSize(36).setColor('#ffd23c').setPosition(W / 2, 20);
    sc.hRound.setText('최고 기록   버틴 시간 ' + fmtTime(r.bossTime) + '  ·  대미지 ' + fmtNum(r.bossDmg) + (d.boss && d.boss.rage ? '\n보스 분노 ' + d.boss.rage + '단계' : '')).setPosition(W / 2, 74).setAlign('center').setFontSize(22);
  } else {
    var left = d.queue.length + sc.enemies.filter(function (e) { return !e.dead; }).length;
    sc.hTimer.setText('WAVE ' + Math.max(1, d.wave)).setFontSize(48).setColor('#ffd23c').setPosition(W / 2, 16);
    sc.hRound.setText('최고 웨이브 ' + r.wave + '   ·   남은 적 ' + left + '   ·   처치 ' + d.kills + '\n버틴 시간 ' + fmtTime(d.time)).setPosition(W / 2, 74).setAlign('center').setFontSize(20);
    // 보스 남은 횟수
    var bs = sc.enemies.filter(function (e) { return e.def.key === 'e_boss' && !e.dead; })[0];
    if (bs) {
      h.fillStyle(0x0f0f14, 0.9); h.fillRoundedRect(W / 2 - 260, 140, 520, 30, 8);
      for (var q = 0; q < bs.maxHits; q++) { h.fillStyle(q < bs.hitsLeft ? 0xe8321e : 0x3a1a1a, 1); h.fillRect(W / 2 - 250 + q * 50, 147, 44, 16); }
    }
  }
}

// ---------------------------------------------------------------- 적 생김새 (검은 몸 · 빨간 눈 · 무기)
function drawEnemyLook(g, a, pts, k, alpha) {
  var hx = pts[4], hy = pts[5], f = a.facing, s = k;
  g.fillStyle(0x17171c, alpha); g.fillCircle(hx, hy, 29 * s);
  g.fillStyle(0xff3a2a, alpha); g.fillRect(hx + f * 6 * s - 5 * s, hy - 6 * s, 10 * s, 5 * s); g.fillRect(hx + f * 18 * s - 4 * s, hy - 6 * s, 8 * s, 5 * s);
  if (a.def.titan || a.def.key === 'e_boss') {
    var crown = [[-22, -22], [-26, -44], [-12, -32], [0, -50], [12, -32], [26, -44], [22, -22]].map(function (q) { return { x: hx + q[0] * s, y: hy + q[1] * s }; });
    g.fillStyle(a.def.titan ? 0x8a1a1a : 0x4a4a52, alpha); g.fillPoints(crown, true); g.lineStyle(2, 0x111111, alpha); g.strokePoints(crown, true, true);
  }
  if (a.rag) return;
  var ex = pts[6], ey = pts[7], wx = pts[8], wy = pts[9], dx = wx - ex, dy = wy - ey, L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
  var gear = a.def.gear;
  function blade(len, w, col) {
    var tx = wx + dx * len * s, ty = wy + dy * len * s;
    g.lineStyle(w * s + 4, 0x111111, alpha); g.lineBetween(wx, wy, tx, ty);
    g.lineStyle(w * s, col, alpha); g.lineBetween(wx, wy, tx, ty);
    g.lineStyle(8 * s, 0x111111, alpha); g.lineBetween(wx - dy * 14 * s, wy + dx * 14 * s, wx + dy * 14 * s, wy - dx * 14 * s);
  }
  if (gear === 'dagger') blade(70, 7, 0xcfcfd6);
  else if (gear === 'sword') blade(150, 9, 0xcfcfd6);
  else if (gear === 'gsword') blade(250, 16, 0xa8a8b4);
  else if (gear === 'mace') {
    var mx = wx + dx * 120 * s, my = wy + dy * 120 * s;
    g.lineStyle(9 * s, 0x5a3a1a, alpha); g.lineBetween(wx, wy, mx, my);
    g.fillStyle(0x4a4a52, alpha); g.fillCircle(mx, my, 24 * s); g.lineStyle(3, 0x111111, alpha); g.strokeCircle(mx, my, 24 * s);
    for (var i = 0; i < 6; i++) { var an = i * Math.PI / 3; g.fillStyle(0x2a2a30, alpha); g.fillTriangle(mx + Math.cos(an) * 20 * s, my + Math.sin(an) * 20 * s, mx + Math.cos(an + 0.3) * 20 * s, my + Math.sin(an + 0.3) * 20 * s, mx + Math.cos(an + 0.15) * 36 * s, my + Math.sin(an + 0.15) * 36 * s); }
  }
  if (a.shield > 0) {
    var sx = pts[12] + f * 18 * s, sy = pts[13] - 10 * s;
    g.fillStyle(a.shield === 1 ? 0x7a5a32 : 0x8a6a3a, alpha); g.fillRoundedRect(sx - 20 * s, sy - 60 * s, 40 * s, 120 * s, 12 * s);
    g.lineStyle(5 * s, 0x2a1a08, alpha); g.strokeRoundedRect(sx - 20 * s, sy - 60 * s, 40 * s, 120 * s, 12 * s);
    g.fillStyle(0x4a4a52, alpha); g.fillCircle(sx, sy, 9 * s);
    if (a.shield === 1) { g.lineStyle(3 * s, 0x111111, alpha); g.lineBetween(sx - 14 * s, sy - 40 * s, sx + 6 * s, sy - 4 * s); g.lineBetween(sx + 6 * s, sy - 4 * s, sx - 8 * s, sy + 30 * s); }
  }
  // 남은 횟수 (머리 위 점)
  if (a.maxHits !== Infinity && a.maxHits > 0 && !a.dead) {
    var n = a.maxHits, w = 9;
    for (var j = 0; j < n; j++) { g.fillStyle(j < a.hitsLeft ? 0xff4a3a : 0x444444, alpha); g.fillCircle(hx - (n - 1) * w / 2 + j * w, hy - 40 * s - 10, 3.5); }
  }
}
