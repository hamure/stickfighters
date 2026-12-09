// =====================================================================
//  추가 캐릭터 — '스틱파이터즈 v2'에서 옮겨 옴 (1차: 볼트 · 메카 · 하야테 · 봄버)
//  · H(특수)  : 그냥 / ↑+H / ↓+H  — 기술마다 따로 재사용 대기시간
//  · R(필살)  : 긴 대기시간
//  · 투사체는 상대 전사·왕·성 블록을 모두 때림 (내 쪽 성벽은 통과, 폭발은 예외)
// =====================================================================
/* @@POSES@@ */

// sf2 기술 값 → 캐슬 브레이크 크기 (캐릭터 크기 0.42배, 체력 1000 → 100)
function cvm(m, o) {
  var r = Object.assign({}, m);
  if (m.dmg) {
    r.dmg = Math.round(m.dmg / 8 * 10) / 10; r.kb = (m.kb || 5) * 0.45; r.hs = m.hs || 16; r.stop = m.stop || 5;
    r.blockDmg = Math.round(m.dmg * 0.27); r.push = r.kb * 0.8;
    if (m.launch) r.rag = [r.kb * 1.2 + 3, Math.max(-15, m.launch * 0.48)];
    else if (m.knock) r.rag = [r.kb * 1.3 + 3, -5];
  }
  if (m.rise) { r.rises = [[m.rise[0], m.rise[1] * 0.42]]; delete r.rise; }
  if (m.vx) r.vx = m.vx.map(function (v) { return [v[0], v[1], v[2] * 0.42]; });
  if (m.parts) r.parts = m.parts.map(function (p) { return p ? cvm(Object.assign({}, m, p, { parts: null, multi: null })) : null; });
  return Object.assign(r, o || {});
}
var PUNCH_L = function (dmg, word, sfx2) {
  return cvm({ total: 15, hit: [4, 7], box: [35, -295, 125, 75], dmg: dmg, hs: 15, kb: 7, stop: 5, word: word, sfx: sfx2,
    anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [15, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [15, 'IDLE']], cancel: 5, chain: ['l', 'h', 's', 'us', 'ds', 'sp'] });
};
var DP_AN = function (n) { return [[0, 'UPPER_W'], [3, 'UPPER'], [n - 12, 'UPPER'], [n - 4, 'JUMP'], [n, 'JUMP']]; };

Object.assign(CH, {
  volt: {
    key: 'volt', name: '볼트', color: '#e0b000', hud: '#ffe23c', bg: '#7a5e00', dark: '#3a2a00', wpn: 'bolt', walk: 5.2, jump: -13.6,
    win: 'SKY', winVoice: 'wv', nameVoice: 'n_volt', wName: '번개 · 전기 주먹', spName: '천둥 폭풍', look: 'volt',
    sName: ['번개 구슬', '낙뢰', '번쩍 대시'],
    l: PUNCH_L(38, '찌릿!', 'zap'),
    h: cvm({ total: 30, hit: [9, 16], box: [40, -320, 290, 120], dmg: 84, hs: 22, kb: 12, stop: 9, word: '지지직!', sfx: 'zap', big: true, finisher: true, zapArm: [9, 18],
      anim: [[0, 'THROW_W'], [8, 'THROW_W'], [10, 'PUSH'], [18, 'PUSH'], [30, 'IDLE']], cancel: 16, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'zap' }, { rag: [8, -8] }),
    jl: JL,
    jh: cvm({ air: true, total: 26, hit: [6, 14], box: [10, -200, 240, 140], dmg: 76, hs: 18, kb: 9, stop: 7, word: '지지직!', sfx: 'zap', finisher: true, zapArm: [5, 16],
      anim: [[0, 'THROW_W'], [5, 'PUSH'], [26, 'PUSH']] }, { rag: [7, -6] }),
    s: { total: 30, spawn: { f: 10, fn: 'ballbolt' }, cd: 70, anim: [[0, 'THROW_W'], [9, 'THROW_H'], [22, 'THROW_H'], [30, 'IDLE']] },
    us: { total: 32, spawn: { f: 8, fn: 'thunder' }, cd: 150, anim: [[0, 'IDLE'], [7, 'SKY'], [24, 'SKY'], [32, 'IDLE']] },
    ds: cvm({ total: 34, hit: [6, 16], box: [-30, -310, 150, 310], dmg: 72, hs: 20, kb: 10, knock: true, launch: -8, stop: 7, word: '번쩍!', sfx: 'zap', big: true,
      vx: [[6, 15, 40]], invul: [3, 17], phase: true, ghost: true, startSfx: 'dash', anim: [[0, 'CROUCH'], [5, 'DASH'], [16, 'DASH'], [34, 'IDLE']] }, { cd: 120 }),
    sp: { total: 70, super: true, title: '천둥 폭풍', spawn: { f: 10, fn: 'storm' }, cd: 1500, cd0: 900, invul: [0, 40], anim: [[0, 'CROUCH'], [8, 'SKY'], [62, 'SKY'], [70, 'IDLE']] }
  },
  mecha: {
    key: 'mecha', name: '메카', color: '#8a4ae0', hud: '#c8a8ff', bg: '#3e2470', dark: '#1a0a3a', wpn: null, walk: 4.6, jump: -13,
    win: 'SKY', winVoice: 'wm', nameVoice: 'n_mecha', wName: '강철 슈트 · 드론', spName: '궤도 포격', look: 'mecha',
    sName: ['드론', '제트팩 킥', '전기 지뢰'],
    l: PUNCH_L(40, '깡!', 'punch'),
    h: cvm({ total: 32, hit: [10, 16], box: [40, -320, 330, 90], dmg: 90, hs: 22, kb: 15, stop: 9, word: '철컥!', sfx: 'clang', big: true, finisher: true, piston: [10, 22],
      anim: [[0, 'PUNCH_W'], [8, 'PUNCH_W'], [10, 'PUNCH_H'], [20, 'PUNCH_H'], [32, 'IDLE']], cancel: 16, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' }, { rag: [9, -7], blockDmg: 32 }),
    jl: JL,
    jh: cvm({ air: true, total: 26, hit: [6, 14], box: [20, -230, 270, 150], dmg: 78, hs: 18, kb: 9, stop: 7, word: '철컥!', sfx: 'clang', finisher: true, piston: [5, 20],
      anim: [[0, 'PUNCH_W'], [5, 'PUNCH_H'], [26, 'PUNCH_H']] }, { rag: [7, -6] }),
    s: { total: 30, spawn: { f: 10, fn: 'drone' }, cd: 200, anim: [[0, 'THROW_W'], [9, 'THROW_H'], [22, 'THROW_H'], [30, 'IDLE']] },
    us: cvm({ total: 36, hit: [5, 18], box: [0, -310, 175, 270], dmg: 78, hs: 22, kb: 8, launch: -18, stop: 8, word: '쾅', sfx: 'boom_s', big: true,
      rise: [4, -22], jet: [3, 22], vx: [[4, 16, 9]], invul: [0, 8], startSfx: 'dash', anim: [[0, 'CROUCH'], [4, 'AIRK'], [24, 'AIRK'], [36, 'JUMP']] }, { cd: 110 }),
    ds: { total: 28, spawn: { f: 10, fn: 'mine' }, cd: 90, anim: [[0, 'CROUCH'], [8, 'PALM'], [20, 'PALM'], [28, 'IDLE']] },
    sp: { total: 60, super: true, title: '궤도 포격', spawn: { f: 12, fn: 'orbital' }, cd: 1500, cd0: 900, invul: [0, 40], anim: [[0, 'IDLE'], [8, 'SKY'], [52, 'SKY'], [60, 'IDLE']] }
  },
  hayate: {
    key: 'hayate', name: '하야테', color: '#2a2a2e', hud: '#ffffff', bg: '#2a3a6a', dark: '#0a1430', wpn: null, walk: 4.6, jump: -13,
    win: 'UPPER', winVoice: 'wh', nameVoice: 'n_hayate', wName: '맨주먹 · 기공', spName: '오류겐', look: 'hayate', stance: true,
    sName: ['장풍', '승룡권', '용권선풍각'],
    l: PUNCH_L(40, '퍽', 'punch'),
    h: cvm({ total: 30, hit: [10, 15], box: [30, -280, 200, 110], dmg: 90, hs: 22, kb: 13, stop: 9, word: '퍽!', sfx: 'punch', big: true, finisher: true,
      anim: [[0, 'KICK_W'], [8, 'KICK_W'], [10, 'KICK_H'], [18, 'KICK_H'], [30, 'IDLE']], vx: [[8, 12, 4]], cancel: 14, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' }, { rag: [9, -7] }),
    jl: JL,
    jh: cvm({ air: true, total: 24, hit: [5, 15], box: [20, -170, 170, 110], dmg: 72, hs: 17, kb: 9, stop: 7, word: '퍽!', sfx: 'punch', finisher: true,
      anim: [[0, 'JUMP'], [4, 'AIRK'], [24, 'AIRK']] }, { rag: [7, -6] }),
    s: { total: 42, spawn: { f: 14, fn: 'hadoken' }, cd: 75, voice: 'v_hado', kiCharge: [2, 14], anim: [[0, 'HADO_W'], [12, 'HADO_W'], [14, 'HADO'], [32, 'HADO'], [42, 'IDLE']] },
    us: cvm({ total: 52, hit: [2, 6], box: [10, -330, 130, 330], dmg: 40, hs: 16, kb: 2, stop: 5, word: '퍽!', sfx: 'punch',
      invul: [0, 12], rise: [3, -33], vx: [[2, 18, 5]], voice: 'v_shoryu', fist: [3, 30], anim: DP_AN(52),
      multi: [[2, 6], [7, 16]], parts: [null, { dmg: 75, hs: 24, kb: 7, launch: -22, stop: 10, word: '쇼류!', big: true, box: [0, -380, 140, 380] }] }, { cd: 100 }),
    ds: cvm({ total: 92, hit: [6, 12], box: [-160, -310, 320, 140], dmg: 22, hs: 14, kb: 3, stop: 3, word: '퍽', sfx: 'punch',
      rise: [4, -11], hover: [10, 80], vx: [[4, 80, 9]], spin: [4, 80], voice: 'v_tatsu', startSfx: 'whoosh',
      multi: [[6, 12], [18, 24], [30, 36], [42, 48], [54, 60], [66, 76]], parts: [null, null, null, null, null, { dmg: 45, hs: 22, kb: 12, knock: true, launch: -12, stop: 9, word: '퍽!', big: true }],
      anim: [[0, 'CROUCH'], [4, 'TATSU'], [80, 'TATSU'], [92, 'JUMP']] }, { cd: 150 }),
    // 필살 「오류겐」: 승룡권 3연발 → 거대한 진공 장풍 (성벽을 뚫고 지나감)
    sp: cvm({ total: 150, super: true, title: '오류겐', cd: 1500, cd0: 900, invul: [0, 150], voice: 'v_oryu', fist: [4, 100], dmg: 50, hs: 20, kb: 4, stop: 6, word: '쇼류!', sfx: 'punch', big: true,
      box: [0, -360, 150, 360], rise: [4, -10], multi: [[4, 12], [38, 46], [72, 82]],
      parts: [{ launch: -20 }, { launch: -24 }, { dmg: 70, launch: -34, kb: 10 }], spawn: { f: 118, fn: 'shinku' }, kiCharge: [100, 118],
      anim: [[0, 'UPPER_W'], [4, 'UPPER'], [30, 'UPPER'], [36, 'UPPER_W'], [40, 'UPPER'], [66, 'UPPER'], [70, 'UPPER_W'], [74, 'UPPER'], [96, 'JUMP'], [104, 'HADO_W'], [118, 'HADO'], [140, 'HADO'], [150, 'IDLE']] },
      { rises: [[4, -10], [38, -10.5], [72, -11]], hover: [96, 140] })
  },
  bomber: {
    key: 'bomber', name: '봄버', color: '#1a1a1e', hud: '#ff8a2a', bg: '#3a1a10', dark: '#1a0800', wpn: null, walk: 4.5, jump: -13,
    win: 'ARMS_OUT', winVoice: 'wb', nameVoice: 'n_bomber', wName: '폭죽 · 폭탄 · 핵폭탄', spName: '핵폭탄', look: 'bomber',
    sName: ['굴러가는 폭탄', '폭탄 뿌리기', '땅속 연쇄 폭발'],
    l: PUNCH_L(42, '퍽', 'punch'),
    h: { total: 28, spawn: { f: 9, fn: 'bRocket' }, anim: [[0, 'THROW_W'], [8, 'THROW_H'], [20, 'THROW_H'], [28, 'IDLE']], cancel: 14, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' },
    jl: JL,
    jh: { air: true, total: 24, spawn: { f: 6, fn: 'bRocket' }, anim: [[0, 'JUMP'], [4, 'THROW_H'], [24, 'THROW_H']] },
    s: { total: 30, spawn: { f: 10, fn: 'bBomb' }, cd: 100, anim: [[0, 'THROW_W'], [9, 'THROW_H'], [24, 'THROW_H'], [30, 'IDLE']] },
    us: { total: 34, rises: [[3, -10.5]], invul: [0, 10], spawn: { f: 8, fn: 'bScatter' }, cd: 170, anim: [[0, 'CROUCH'], [3, 'SKY'], [28, 'ARMS_OUT'], [34, 'JUMP']] },
    ds: { total: 40, spawn: { f: 12, fn: 'bChain' }, cd: 160, anim: [[0, 'CROUCH'], [10, 'PALM'], [30, 'PALM'], [40, 'IDLE']] },
    sp: { total: 60, super: true, title: '핵폭탄', spawn: { f: 14, fn: 'bNuke' }, cd: 1700, cd0: 1000, invul: [0, 40], anim: [[0, 'SKY'], [40, 'SKY'], [60, 'ARMS_OUT']] }
  }
});
CH.pyro.nameVoice = 'n_pyro'; CH.stoner.nameVoice = 'n_stoner'; CH.ice.nameVoice = 'n_ice'; CH.ice.winVoice = CH.ice.winVoice || 'wi';
CH_KEYS.push('volt', 'mecha', 'hayate', 'bomber');
var SKEYS = ['s', 'us', 'ds'];

// ---------------------------------------------------------------- 공통 도우미
function foeFighter(team, x) { if (S.def) return defFoeFighter(team, x); var o = S.fighters[1 - team]; return o && !o.dead ? o : null; }
function foeKing(team) { if (S.def) return defFoeKing(team); return S.kings[1 - team]; }
function actorCenter(a) {
  if (a.rag) { var p = a.rag.segs[0].position, q = a.rag.segs[1] ? a.rag.segs[1].position : p; return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; }
  return { x: a.x, y: a.y - a.bh * 0.55 };
}
function hurtRect(a) {
  if (a.rag) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    a.rag.parts.forEach(function (p) { x0 = Math.min(x0, p.position.x); x1 = Math.max(x1, p.position.x); y0 = Math.min(y0, p.position.y); y1 = Math.max(y1, p.position.y); });
    return { x0: x0 - 12, y0: y0 - 14, x1: x1 + 12, y1: y1 + 10 };
  }
  return { x0: a.x - a.bw / 2 - 8, y0: a.y - a.bh, x1: a.x + a.bw / 2 + 8, y1: a.y };
}
function circRect(x, y, r, R) { var cx = clamp(x, R.x0, R.x1), cy = clamp(y, R.y0, R.y1); return (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r; }
function foesIn(team, x, y, r, set) {
  return S.actors.filter(function (a) { return a.team !== team && !a.dead && !(set && set[a.id]) && circRect(x, y, r, hurtRect(a)); });
}
function foesInCol(team, x, hw, set) {
  return S.actors.filter(function (a) { if (a.team === team || a.dead || (set && set[a.id])) return false; var R = hurtRect(a); return R.x1 > x - hw && R.x0 < x + hw; });
}
function blocksIn(x, y, r, team) {
  var bb = { min: { x: x - r, y: y - r }, max: { x: x + r, y: y + r } };
  return S.blocks.filter(function (b) { return !b.gd.dead && M.Bounds.overlaps(b.bounds, bb) && !(team >= 0 && mySide(team, b.position.x)); });
}
function hitBlock(b, dmg, x, y, col) {
  damageBlock(b, dmg); bondDamage(b, dmg * 0.7); wake(b.parent);
  for (var i = 0; i < 5; i++) S.parts.push({ k: 'spark', x: x, y: y, vx: rnd(-6, 6), vy: rnd(-7, 2), life: 12, max: 12, c: col || '#ffb41e', w: rnd(2, 4) });
  sfx(MAT[b.gd.mat].sfx, 0.05);
}
// 투사체·기술이 사람(전사·왕)을 맞힘. p: {dmg, kb, launch, hs, stop, word, sfx, big, freeze, unblock}
function projHit(a, dir, p, hx, hy) {
  if (a.dead || a.invul > 0) return false;
  if (a.isEnemy) {
    if (a.hitCd > 0) return false;
    if (a.shield > 0) { enemyShieldHit(a, dir, hx, hy); return 'block'; }
  }
  if (!a.isKing && guarding(a) && !p.unblock && a.facing === -dir) {
    damageActor(a, p.dmg * 0.15); a.vx = dir * (p.kb || 3) * 0.5; hitstop(2); fxBlock(hx, hy); sfx('block'); return 'block';
  }
  var toRag = !!(p.launch || p.knock) || a.state === 'rag';
  if (a.isKing && !p.launch && !p.knock) toRag = false;
  if (a.noRag) toRag = false;
  damageActor(a, p.dmg, { ragdoll: toRag, vx: dir * (p.kb || 4) * 1.3, vy: p.launch || -5 });
  if (!toRag && !a.dead && !a.isKing && a.state !== 'rag' && a.state !== 'frozen' && !a.armor) {
    if (a.cannon || a.siege) leaveCannon(a);
    a.state = 'hit'; a.sf = 0; a.stun = p.hs || 14; a.vx = dir * (p.kb || 3); a.move = null; a.mkey = null;
  }
  if (p.freeze && !a.dead) freezeActor(a, p.freeze);
  hitstop(p.stop || 3); if (p.big) shake(6);
  fxHit(hx, hy, p.word || '퍽', !!p.big); sfx(p.sfx || 'punch');
  return 'hit';
}
function aimAt(team, x, maxD) {
  var o = foeFighter(team, x);
  if (o && Math.abs(o.x - x) < maxD) return actorCenter(o);
  return actorCenter(foeKing(team));
}
// 땅(또는 블록 위) 높이
function floorY(x, fromY) {
  var y0 = fromY === undefined ? -200 : fromY;
  var hits = M.Query.ray(S.blocks.filter(function (b) { return !b.gd.dead; }), { x: x, y: y0 }, { x: x, y: G }, 4);
  var best = G;
  hits.forEach(function (h) { var b = h.bodyA.gd ? h.bodyA : h.bodyB; if (b.bounds.min.y < best && b.bounds.min.y >= y0) best = b.bounds.min.y; });
  return best;
}
// 위에서 내리치는 번개·광선: 기둥 안의 블록을 위에서부터 차례로 때림
function strikeColumn(team, x, hw, p, blockDmgs) {
  var col = S.blocks.filter(function (b) { return !b.gd.dead && b.bounds.max.x > x - hw && b.bounds.min.x < x + hw; })
    .sort(function (a, b) { return a.bounds.min.y - b.bounds.min.y; });
  var stopY = G;
  for (var i = 0; i < col.length && i < blockDmgs.length; i++) { hitBlock(col[i], blockDmgs[i], x, col[i].bounds.min.y, p.color); if (i === blockDmgs.length - 1) stopY = col[i].bounds.min.y; }
  foesInCol(team, x, hw).forEach(function (a) { var c = actorCenter(a); if (c.y < stopY + 40) projHit(a, sgn(c.x - x) || 1, p, c.x, c.y); });
  return col.length ? col[0].bounds.min.y : G;
}
function zap(x, y, n, col) { for (var i = 0; i < n; i++) S.parts.push({ k: 'spark', x: x, y: y, vx: rnd(-8, 8), vy: rnd(-8, 4), life: 12, max: 12, c: col || '#fff27a', w: rnd(2, 4) }); }
function E2(e) { S.ents.push(e); return e; }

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

// ---------------------------------------------------------------- 기술 움직임
var UPD2 = {
  ballbolt: function (e, dt) {
    e.x += e.vx * dt; e.y += Math.sin(e.t * 0.3) * 0.8;
    var hit = foesIn(e.team, e.x, e.y, e.r)[0];
    if (hit) { projHit(hit, sgn(e.vx), { dmg: 7, kb: 3, hs: 22, stop: 4, word: '찌릿!', sfx: 'zap' }, e.x, e.y); zap(e.x, e.y, 12); return false; }
    var bl = blocksIn(e.x, e.y, e.r, e.team);
    if (bl.length) { bl.forEach(function (b) { hitBlock(b, 26, e.x, e.y, '#fff27a'); }); zap(e.x, e.y, 12); return false; }
    return e.t < e.life && e.x > -40 && e.x < W + 40;
  },
  thunder: function (e, dt) {
    if (e.t >= e.warn && !e.struck) {
      e.struck = true;
      e.topY = strikeColumn(e.team, e.x, 30, { dmg: 10, kb: 4, launch: -9, hs: 20, stop: 8, word: '콰르릉!', sfx: 'boom', big: true, color: '#fff27a' }, [44, 22, 10]);
      zap(e.x, e.topY, 20); sfx('zap'); shake(6);
    }
    return e.t < e.warn + 12;
  },
  storm: function (e, dt) {
    var every = 11;
    if (e.t >= e.n * every + 6 && e.n < 9) {
      // 상대 성(왕 근처)과 전사를 번갈아 노림
      var x = e.n % 3 === 2 ? e.ox + rnd(-60, 60) : e.kx + rnd(-260, 260);
      E2({ type: 'thunder', team: e.team, x: clamp(x, 30, W - 30), t: 0, warn: 16, seed: Math.floor(rnd(1, 9999)), storm: true });
      var o = foeFighter(e.team); if (o) e.ox = o.x;
      e.n++;
    }
    return e.n < 9 || e.t < 9 * every + 40;
  },
  drone: function (e, dt) {
    var f = e.owner, tx = f.x - f.facing * 30, ty = f.y - 150 + Math.sin(e.t * 0.12) * 8;
    if (e.t > 150) { ty = -200; e.y -= 6 * dt; return e.y > -100; }
    e.x = lerp(e.x, tx, Math.min(1, 0.08 * dt)); e.y = lerp(e.y, ty, Math.min(1, 0.08 * dt));
    if (e.beam) { e.beam.t += dt; if (e.beam.t > 10) e.beam = null; }
    if (e.t >= 30 + e.shots * 40 && e.shots < 3) {
      e.shots++;
      var tg = aimAt(e.team, e.x, 900), dx = tg.x - e.x, dy = tg.y - e.y, L = Math.hypot(dx, dy) || 1;
      dx /= L; dy /= L;
      var px = e.x, py = e.y, end = null;
      for (var s = 0; s < 1400 && !end; s += 12) {
        px = e.x + dx * s; py = e.y + dy * s;
        if (py > G || px < 0 || px > W) { end = 'ground'; break; }
        var a = foesIn(e.team, px, py, 6)[0];
        if (a) { projHit(a, sgn(dx) || 1, { dmg: 4, kb: 2, hs: 12, stop: 2, word: '지잉!', sfx: 'zap' }, px, py); end = 'actor'; break; }
        var bl = blocksIn(px, py, 5, e.team);
        if (bl.length) { hitBlock(bl[0], 20, px, py, '#c8a8ff'); end = 'block'; break; }
      }
      e.beam = { x2: px, y2: py, t: 0 };
      tone('sawtooth', 1400, 600, 0.12, 0.06);
    }
    return true;
  },
  mine: function (e, dt) {
    if (e.t < 16) { var q = e.t / 16; e.x = lerp(e.sx, e.tx, q); e.y = lerp(e.sy, e.ty, q) - Math.sin(q * Math.PI) * 40; return true; }
    e.x = e.tx; e.y = e.ty;
    if (e.t < 40) return true;
    var a = S.actors.filter(function (q2) { return q2.team !== e.team && !q2.dead && !q2.rag && Math.abs(q2.x - e.x) < 30 && Math.abs(q2.y - e.y) < 24; })[0];
    if (a) {
      projHit(a, sgn(a.x - e.x) || 1, { dmg: 7, kb: 1, hs: 70, stop: 8, word: '빠직!', sfx: 'zap', unblock: true }, a.x, a.y - 40);
      zap(e.x, e.y - 10, 24, '#c8ffff'); return false;
    }
    return e.t < 1200;
  },
  orbital: function (e, dt) {
    var aimT = 50, fire = 70;
    if (e.t < aimT) { e.x = lerp(e.x, e.tx, Math.min(1, 0.03 * dt)); return true; }
    if (e.t < aimT + fire) {
      if (Math.floor(e.t) % 5 === 0 && !e['f' + Math.floor(e.t)]) {
        e['f' + Math.floor(e.t)] = 1;
        var last = e.t + 5 >= aimT + fire;
        strikeColumn(e.team, e.x, 34, { dmg: last ? 12 : 2.5, kb: last ? 6 : 1, launch: last ? -14 : 0, hs: 10, stop: last ? 10 : 1, word: last ? '콰광!' : '', sfx: last ? 'boom' : 'zap', big: last, color: '#c8a8ff' }, [16, 10, 6]);
        if (Math.random() < 0.5) shake(3);
      }
      return true;
    }
    return e.t < aimT + fire + 14;
  },
  hadoken: function (e, dt) {
    e.x += e.vx * dt;
    if (S.frame % 2 === 0) { e.trail.unshift([e.x, e.y]); if (e.trail.length > 6) e.trail.pop(); }
    var p = e.big ? { dmg: 14, kb: 7, launch: -13, hs: 24, stop: 9, word: '파앗!', sfx: 'boom', big: true, unblock: true } : { dmg: 9, kb: 4, hs: 18, stop: 6, word: '파앗!', sfx: 'boom_s' };
    var hits = foesIn(e.team, e.x, e.y, e.r, e.done);
    for (var i = 0; i < hits.length; i++) { projHit(hits[i], sgn(e.vx), p, e.x, e.y); if (!e.big) return false; e.done[hits[i].id] = 1; }
    var bl = blocksIn(e.x, e.y, e.r, e.team);
    if (bl.length) {
      if (!e.big) { bl.forEach(function (b) { hitBlock(b, 32, e.x, e.y, '#8fd8ff'); }); S.parts.push({ k: 'ring', x: e.x, y: e.y, life: 10, max: 10, c: '#8fd8ff', sc: 0.5 }); return false; }
      bl.forEach(function (b) { if (!e.done['b' + b.id]) { e.done['b' + b.id] = 1; hitBlock(b, 70, e.x, e.y, '#8fd8ff'); } });
    }
    return e.t < e.life && e.x > -60 && e.x < W + 60;
  },
  brocket: function (e, dt) {
    e.sp = Math.min(17, e.sp * Math.pow(1.075, dt));
    var a = Math.atan2(e.vy, e.vx); e.vx = Math.cos(a) * e.sp; e.vy = Math.sin(a) * e.sp + 0.02;
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (S.frame % 2 === 0) S.parts.push({ k: 'flame', x: e.x - Math.cos(a) * 18, y: e.y - Math.sin(a) * 18, vx: rnd(-0.5, 0.5), vy: rnd(-0.5, 0.5), life: 12, max: 12, c: Math.random() < 0.5 ? '#ffd23c' : '#ff6a1e', s: rnd(6, 10) });
    var hit = foesIn(e.team, e.x, e.y, 14).length || blocksIn(e.x, e.y, 10, e.team).length || e.y >= G - 4;
    if (hit) { boomAt(e.team, e.x, e.y, 80, 38, 9, '펑!', true); return false; }
    return e.t < e.life && e.x > -60 && e.x < W + 60;
  },
  pbomb: function (e, dt) {
    var b = e.body, p = b.position;
    if (b.gd.dead) return false;
    var near = foesIn(e.team, p.x, p.y, 26).length;
    var hitB = b.gd.hitBlock && !mySide(e.team, b.gd.hitBlock.position.x);
    if (near || hitB || e.t >= e.fuse || p.y > H + 100) {
      S.matter.world.remove(b); b.gd.dead = true;
      if (p.y < H) boomAt(e.team, p.x, p.y, 110, 70, 14, '쾅!', false);
      return false;
    }
    return true;
  },
  bchain: function (e, dt) {
    if (e.t >= e.n * 9 && e.n < 6) {
      var x = e.x0 + e.dir * (70 + e.n * 62);
      if (x > 20 && x < W - 20) {
        var y = floorY(x, e.y - 40);
        boomAt(e.team, x, y - 6, 66, 40, 7, e.n === 5 ? '쾅쾅!' : '', true);
        for (var i = 0; i < 6; i++) S.parts.push({ k: 'chip', x: x + rnd(-12, 12), y: y, vx: rnd(-3, 3), vy: rnd(-9, -4), life: 26, max: 26, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(5, 9), c: '#8a6a3a' });
      }
      e.n++;
    }
    return e.n < 6;
  },
  nuke: function (e, dt) {
    var k = foeKing(e.team);
    if (e.t < e.fall) { e.x = lerp(e.x, k.rag ? k.rag.segs[0].position.x : k.x, Math.min(1, 0.02 * dt)); if (Math.floor(e.t) % 60 === 0 && !e['s' + Math.floor(e.t)]) { e['s' + Math.floor(e.t)] = 1; tone('square', 880, 660, 0.25, 0.07); } return true; }
    e.y += (14 + (e.t - e.fall) * 1.4) * dt;
    var gy = floorY(e.x, -100);
    if (e.y >= gy - 20) {
      explode(e.x, gy - 20, 300, { blockDmg: 150, actorDmg: 40, push: 20, team: e.team, ragR: 260, word: '핵폭발!', color: '#ff3a1e' });
      S.parts.push({ k: 'blast', x: e.x, y: gy - 60, life: 26, max: 26, sc: 3.2 });
      shake(22); hitstop(8);
      return false;
    }
    return true;
  }
};
function updateEnts(dt) {
  if (!S.ents) S.ents = [];
  S.ents = S.ents.filter(function (e) {
    if (e.dead) { if (e.body && !e.body.gd.dead) { S.matter.world.remove(e.body); e.body.gd.dead = true; } return false; }
    e.t += dt;
    return UPD2[e.type] ? UPD2[e.type](e, dt) !== false : false;
  });
}

// ---------------------------------------------------------------- 그리기
function drawBolt2(g, x1, y1, x2, y2, seed, w, col, a) {
  var r = seeded(seed), n = Math.max(4, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 40)), pts = [{ x: x1, y: y1 }];
  var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  for (var i = 1; i < n; i++) { var t = i / n, o = (r() - 0.5) * 46; pts.push({ x: x1 + dx * t + nx * o, y: y1 + dy * t + ny * o }); }
  pts.push({ x: x2, y: y2 });
  g.lineStyle(w + 8, C(col), 0.35 * a); g.strokePoints(pts, false);
  g.lineStyle(w, 0xffffff, a); g.strokePoints(pts, false);
}
var DRW2 = {
  ballbolt: function (g, e) {
    g.fillStyle(0xffe23c, 0.35); g.fillCircle(e.x, e.y, e.r + 8);
    g.fillStyle(0xfff6b0, 1); g.fillCircle(e.x, e.y, e.r); g.lineStyle(3, 0x7a5e00, 1); g.strokeCircle(e.x, e.y, e.r);
    var r = seeded(Math.floor(e.t / 2) + e.seed);
    g.lineStyle(2, 0xffffff, 1);
    for (var i = 0; i < 4; i++) { var an = r() * 6.28, l = e.r + 6 + r() * 10; g.lineBetween(e.x + Math.cos(an) * e.r * 0.6, e.y + Math.sin(an) * e.r * 0.6, e.x + Math.cos(an + 0.3) * l, e.y + Math.sin(an + 0.3) * l); }
  },
  thunder: function (g, e) {
    if (!e.struck) {
      var a = 0.4 + 0.4 * Math.sin(e.t * 0.8);
      g.lineStyle(3, 0xffe23c, a); g.strokeCircle(e.x, floorY(e.x, -100) - 4, 26); g.lineBetween(e.x, 0, e.x, 40);
      return;
    }
    var q = 1 - (e.t - e.warn) / 12;
    drawBolt2(g, e.x + rnd(-6, 6), -40, e.x, e.topY, e.seed + Math.floor(e.t / 3), 7, '#ffe23c', q);
    g.fillStyle(0xffffff, 0.5 * q); g.fillCircle(e.x, e.topY, 34 * q + 8);
  },
  storm: function (g, e) { var a = Math.min(1, e.t / 12) * (e.n >= 9 ? Math.max(0, 1 - (e.t - 9 * 11) / 40) : 1); g.fillStyle(0x1a1a30, 0.22 * a); g.fillRect(-200, -200, W + 400, H + 400); },
  drone: function (g, e) {
    if (e.beam) { var a = 1 - e.beam.t / 10; g.lineStyle(7, 0xb890ff, 0.5 * a); g.lineBetween(e.x, e.y, e.beam.x2, e.beam.y2); g.lineStyle(3, 0xffffff, a); g.lineBetween(e.x, e.y, e.beam.x2, e.beam.y2); }
    g.fillStyle(0x3e2470, 1); g.fillRoundedRect(e.x - 18, e.y - 7, 36, 14, 6); g.lineStyle(3, 0x111111, 1); g.strokeRoundedRect(e.x - 18, e.y - 7, 36, 14, 6);
    g.fillStyle(0x6af0ff, 1); g.fillCircle(e.x + e.dir * 8, e.y, 4);
    var sp = Math.sin(e.t * 1.7) * 14;
    g.lineStyle(3, 0x111111, 1); g.lineBetween(e.x - 14, e.y - 8, e.x - 14, e.y - 13); g.lineBetween(e.x + 14, e.y - 8, e.x + 14, e.y - 13);
    g.lineStyle(3, 0xc8a8ff, 1); g.lineBetween(e.x - 14 - sp, e.y - 14, e.x - 14 + sp, e.y - 14); g.lineBetween(e.x + 14 - sp, e.y - 14, e.x + 14 + sp, e.y - 14);
  },
  mine: function (g, e) {
    g.fillStyle(0x2a2a3a, 1); g.fillEllipse(e.x, e.y - 4, 30, 12); g.lineStyle(3, 0x111111, 1); g.strokeEllipse(e.x, e.y - 4, 30, 12);
    var on = e.t > 40 && Math.floor(e.t / 15) % 2 === 0;
    g.fillStyle(on ? 0x6af0ff : 0x335566, 1); g.fillCircle(e.x, e.y - 9, 4);
  },
  orbital: function (g, e) {
    var aimT = 50, fire = 70, gy = floorY(e.x, -100);
    if (e.t < aimT) {
      var a = 0.5 + 0.5 * Math.sin(e.t * 0.6);
      g.lineStyle(3, 0xb890ff, a); g.strokeCircle(e.x, gy - 40, 40); g.lineBetween(e.x - 56, gy - 40, e.x + 56, gy - 40); g.lineBetween(e.x, gy - 96, e.x, gy + 16);
      g.lineStyle(1, 0xb890ff, 0.35); g.lineBetween(e.x, 0, e.x, gy);
      return;
    }
    var q = e.t < aimT + fire ? 1 : 1 - (e.t - aimT - fire) / 14, w = 34 + Math.sin(e.t * 1.3) * 6;
    g.fillStyle(0xb890ff, 0.35 * q); g.fillRect(e.x - w - 14, -50, (w + 14) * 2, G + 50);
    g.fillStyle(0xffffff, 0.85 * q); g.fillRect(e.x - w * 0.5, -50, w, G + 50);
    g.fillStyle(0xffffff, 0.6 * q); g.fillEllipse(e.x, G - 4, w * 4, 26);
  },
  hadoken: function (g, e) {
    for (var i = e.trail.length - 1; i >= 0; i--) { g.fillStyle(0x6aa8ff, 0.18 * (1 - i / e.trail.length)); g.fillCircle(e.trail[i][0], e.trail[i][1], e.r * (1 - i * 0.1)); }
    g.fillStyle(0x6aa8ff, 0.4); g.fillCircle(e.x, e.y, e.r + 8 + Math.sin(e.t) * 3);
    g.fillStyle(0x8fd8ff, 1); g.fillCircle(e.x, e.y, e.r); g.fillStyle(0xffffff, 1); g.fillCircle(e.x + sgn(e.vx) * e.r * 0.2, e.y, e.r * 0.55);
  },
  brocket: function (g, e) {
    var a = Math.atan2(e.vy, e.vx), c = Math.cos(a), s = Math.sin(a);
    function P2(x, y) { return { x: e.x + x * c - y * s, y: e.y + x * s + y * c }; }
    g.fillStyle(S.frame % 4 < 2 ? 0xffd23c : 0xff6a1e, 1); g.fillPoints([P2(-12, -4), P2(-12 - 8 - Math.min(18, e.sp), 0), P2(-12, 4)], true);
    var body = [P2(-12, -5), P2(9, -5), P2(17, 0), P2(9, 5), P2(-12, 5)];
    g.fillStyle(0xe8321e, 1); g.fillPoints(body, true); g.lineStyle(2, 0x111111, 1); g.strokePoints(body, true, true);
  },
  pbomb: function (g, e) {
    var p = e.body.position, r = e.r, blink = e.fuse - e.t < 40 && Math.floor((e.fuse - e.t) / 5) % 2 === 0;
    g.fillStyle(blink ? 0xc82a1e : 0x22222a, 1); g.fillCircle(p.x, p.y, r); g.lineStyle(3, 0x111111, 1); g.strokeCircle(p.x, p.y, r);
    g.fillStyle(0xffffff, 0.35); g.fillCircle(p.x - r * 0.35, p.y - r * 0.35, r * 0.28);
    var an = e.body.angle - 1.2, fx = p.x + Math.cos(an) * (r + 6), fy = p.y + Math.sin(an) * (r + 6);
    g.lineStyle(3, 0xc8a060, 1); g.lineBetween(p.x + Math.cos(an) * r, p.y + Math.sin(an) * r, fx, fy);
    if (S.frame % 4 < 2) { g.fillStyle(0xffd23c, 1); g.fillCircle(fx, fy, 4); }
  },
  bchain: function () {},
  nuke: function (g, e) {
    var gy = floorY(e.x, -100);
    if (e.t < e.fall) {
      var left = Math.ceil((e.fall - e.t) / 60), a = 0.5 + 0.5 * Math.sin(e.t * 0.3);
      g.lineStyle(4, 0xff3a1e, a); g.strokeCircle(e.x, gy - 30, 70); g.strokeCircle(e.x, gy - 30, 40 + (e.t % 30));
      g.fillStyle(0xff3a1e, a * 0.15); g.fillCircle(e.x, gy - 30, 70);
      if (!e.txt) { e.txt = S.add.text(0, 0, '', { fontFamily: FONT, fontSize: '54px', fontStyle: '900', color: '#ff3a1e', stroke: '#000000', strokeThickness: 8 }).setOrigin(0.5); S.uiCam.ignore(e.txt); }
      e.txt.setPosition(e.x, gy - 150).setText('☢ ' + left);
      return;
    }
    if (e.txt) { e.txt.destroy(); e.txt = null; }
    g.fillStyle(0x3a4a2a, 1); g.fillEllipse(e.x, e.y, 34, 64); g.lineStyle(4, 0x111111, 1); g.strokeEllipse(e.x, e.y, 34, 64);
    g.fillStyle(0xffd23c, 1); g.fillCircle(e.x, e.y + 4, 9);
    g.fillStyle(0x3a4a2a, 1); g.fillTriangle(e.x - 18, e.y - 40, e.x + 18, e.y - 40, e.x, e.y - 22);
  }
};
function drawEnts(g) {
  if (!S.ents) return;
  S.ents.forEach(function (e) { if (DRW2[e.type]) DRW2[e.type](g, e); });
}
function clearEnts() {
  (S.ents || []).forEach(function (e) { if (e.txt) e.txt.destroy(); if (e.body && !e.body.gd.dead) { S.matter.world.remove(e.body); e.body.gd.dead = true; } });
  S.ents = [];
}

// ---------------------------------------------------------------- 생김새
function drawLook(g, a, pts, k, alpha) {
  if (a.isEnemy) { drawEnemyLook(g, a, pts, k, alpha); return; }
  var L = a.def.look; if (!L || a.isKing) return;
  drawLook2(g, a, pts, k, alpha);
  var hx = pts[4], hy = pts[5], f = a.facing, s = k;
  if (L === 'mecha') {
    // 강철 헬멧 + 하늘색 바이저
    g.fillStyle(0x26346e, alpha); g.fillCircle(hx, hy - 2 * s, 32 * s); g.fillRect(hx - 32 * s, hy - 2 * s, 64 * s, 30 * s);
    g.lineStyle(4 * s, 0x0e1430, alpha); g.strokeCircle(hx, hy - 2 * s, 32 * s);
    g.fillStyle(0x050a1c, alpha); g.fillRoundedRect(hx + (f > 0 ? -2 : -36) * s, hy - 10 * s, 38 * s, 17 * s, 7 * s);
    g.fillStyle(0x6af0ff, alpha); g.fillRoundedRect(hx + (f > 0 ? 3 : -33) * s, hy - 6 * s, 30 * s, 9 * s, 4 * s);
    g.fillStyle(0x4a5c9e, alpha); g.fillCircle(hx - f * 16 * s, hy + 10 * s, 8 * s);
  } else if (L === 'hayate') {
    // 흰 도복 (몸통·허리띠) + 빨간 머리띠
    g.lineStyle(13 * s, 0xffffff, alpha); g.lineBetween(pts[2], pts[3], pts[0], pts[1]);
    g.lineStyle(3 * s, 0x111111, alpha); g.lineBetween(pts[2] - 6 * s, pts[3], pts[0] - 6 * s, pts[1]); g.lineBetween(pts[2] + 6 * s, pts[3], pts[0] + 6 * s, pts[1]);
    g.lineStyle(6 * s, 0x111111, alpha); g.lineBetween(pts[0] - 9 * s, pts[1] - 6 * s, pts[0] + 9 * s, pts[1] - 6 * s);
    g.lineStyle(7 * s, 0xe8321e, alpha); g.lineBetween(hx - 29 * s, hy - 10 * s, hx + 29 * s, hy - 10 * s);
    var fr = S ? S.frame : 0;
    for (var r = 0; r < 2; r++) { var x1 = hx - f * 28 * s, y1 = hy - 10 * s; g.lineStyle((5 - r) * s, 0xe8321e, alpha); g.lineBetween(x1, y1, x1 - f * (40 + r * 12) * s, y1 + (6 + r * 10 + Math.sin(fr * 0.3 + r) * 6) * s); }
  } else if (L === 'bomber') {
    // 폭탄 머리 + 심지 불꽃
    g.fillStyle(0x2a2a30, alpha); g.fillCircle(hx, hy, 29 * s); g.lineStyle(5 * s, 0x111111, alpha); g.strokeCircle(hx, hy, 29 * s);
    g.fillStyle(0xffffff, alpha); g.fillEllipse(hx + f * 10 * s, hy - 2 * s, 8 * s, 12 * s); g.fillEllipse(hx + f * 21 * s, hy - 2 * s, 8 * s, 12 * s);
    g.fillStyle(0x7a7a86, alpha); g.fillRect(hx - 8 * s, hy - 36 * s, 16 * s, 10 * s);
    var sw = Math.sin((S ? S.frame : 0) * 0.15) * 4 * s;
    g.lineStyle(4 * s, 0xc8a060, alpha); g.lineBetween(hx, hy - 36 * s, hx - f * 10 * s, hy - 54 * s); g.lineBetween(hx - f * 10 * s, hy - 54 * s, hx - f * 22 * s + sw, hy - 62 * s);
    if (S && S.frame % 6 < 3) { g.fillStyle(0xffd23c, alpha); g.fillCircle(hx - f * 22 * s + sw, hy - 64 * s, 6 * s); }
  } else if (L === 'volt') {
    // 번개 머리카락
    g.fillStyle(0xffe23c, alpha);
    g.fillTriangle(hx - 20 * s, hy - 18 * s, hx - 4 * s, hy - 52 * s, hx + 2 * s, hy - 22 * s);
    g.fillTriangle(hx - 4 * s, hy - 24 * s, hx + 18 * s, hy - 56 * s, hx + 16 * s, hy - 20 * s);
    g.fillTriangle(hx + 8 * s, hy - 22 * s, hx + 34 * s, hy - 38 * s, hx + 24 * s, hy - 10 * s);
  }
  // 기술 연출
  var mv = a.state === 'attack' ? a.move : null;
  if (!mv) return;
  if (mv.zapArm && a.mf >= mv.zapArm[0] && a.mf < mv.zapArm[1]) {
    var dir = f, x0 = pts[8], y0 = pts[9];
    drawBolt2(g, x0, y0, x0 + dir * (mv.box[2] * k + 20), y0 + rnd(-10, 10), Math.floor(a.mf / 2) + a.id * 7, 4, '#ffe23c', alpha);
  }
  if (mv.piston && a.mf >= mv.piston[0] && a.mf < mv.piston[1]) {
    var ex = pts[8] + f * 60 * k * Math.min(1, (a.mf - mv.piston[0]) / 3);
    g.lineStyle(10 * k, 0x8a4ae0, alpha); g.lineBetween(pts[8], pts[9], ex, pts[9]);
    g.fillStyle(0xd8dce6, alpha); g.fillRoundedRect(ex - 2, pts[9] - 13 * k, 26 * k, 26 * k, 5 * k); g.lineStyle(3, 0x111111, alpha); g.strokeRoundedRect(ex - 2, pts[9] - 13 * k, 26 * k, 26 * k, 5 * k);
  }
  if (mv.kiCharge && a.mf >= mv.kiCharge[0] && a.mf < mv.kiCharge[1]) {
    var cx = (pts[8] + pts[12]) / 2, cy = (pts[9] + pts[13]) / 2, q = (a.mf - mv.kiCharge[0]) / (mv.kiCharge[1] - mv.kiCharge[0]);
    g.fillStyle(0x8fd8ff, 0.5 * alpha); g.fillCircle(cx, cy, 8 + q * 14); g.fillStyle(0xffffff, alpha); g.fillCircle(cx, cy, 4 + q * 7);
  }
  if (mv.fist && a.mf >= mv.fist[0] && a.mf < mv.fist[1]) { g.fillStyle(0x8fd8ff, 0.45 * alpha); g.fillCircle(pts[8], pts[9], 22 * k + 6); }
  if (mv.spin && a.mf >= mv.spin[0] && a.mf < mv.spin[1]) {
    g.lineStyle(4, 0xbfe9ff, 0.5 * alpha); g.strokeEllipse(a.x, a.y - 70 * k, 330 * k, 90 * k);
    g.lineStyle(2, 0xffffff, 0.6 * alpha); g.strokeEllipse(a.x, a.y - 120 * k, 260 * k, 60 * k);
  }
}

// ---------------------------------------------------------------- AI: 특수기 고르기
function aiSpecial(ai, f, o, oAlive) {
  var out = ai.out, k = foeKing(f.team), key = f.def.key;
  if (!f.def.sName || !f.grounded || (f.state !== 'idle' && f.state !== 'walk' && f.state !== 'guard') || ai.spCd > 0) return false;
  var dxo = oAlive ? o.x - f.x : 1e9, adxo = Math.abs(dxo), dyo = oAlive ? Math.abs(o.y - f.y) : 1e9;
  var dxk = k.x - f.x, front = function (dx) { return sgn(dx) === f.facing; };
  var ready = function (sk) { return !(f.cdK[sk] > 0); };
  var pick = null, R = Math.random();
  var tgtFront = (oAlive && front(dxo) && adxo < 850 && dyo < 120) || (front(dxk) && Math.abs(dxk) < 900);
  if (f.cdSp <= 0 && R < 0.02) pick = 'sp';
  else if (key === 'volt') {
    if (ready('ds') && oAlive && front(dxo) && adxo > 60 && adxo < 260 && dyo < 80 && R < 0.08) pick = 'ds';
    else if (ready('us') && oAlive && adxo > 220 && adxo < 1000 && R < 0.03) pick = 'us';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  } else if (key === 'mecha') {
    var drones = S.ents.filter(function (e) { return e.type === 'drone' && e.team === f.team; }).length;
    if (ready('us') && oAlive && adxo < 130 && dyo < 100 && R < 0.12) pick = 'us';
    else if (ready('ds') && oAlive && front(dxo) && adxo > 120 && adxo < 320 && R < 0.04) pick = 'ds';
    else if (ready('s') && !drones && R < 0.04) pick = 's';
  } else if (key === 'hayate') {
    if (ready('us') && oAlive && adxo < 115 && dyo < 140 && R < 0.12) pick = 'us';
    else if (ready('ds') && oAlive && front(dxo) && adxo < 300 && dyo < 90 && R < 0.05) pick = 'ds';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  } else if (key === 'bomber') {
    var nearCastle = S.blocks.some(function (b) { return !b.gd.dead && !mySide(f.team, b.position.x) && front(b.position.x - f.x) && Math.abs(b.position.x - f.x) < 360; });
    if (ready('us') && oAlive && adxo < 150 && R < 0.08) pick = 'us';
    else if (ready('ds') && ((oAlive && front(dxo) && adxo < 380 && dyo < 80) || nearCastle) && R < 0.05) pick = 'ds';
    else if (ready('s') && (tgtFront || nearCastle) && R < 0.05) pick = 's';
  } else if (key === 'nature') {
    if (ready('us') && oAlive && adxo < 700 && adxo > 120 && R < 0.04) pick = 'us';
    else if (ready('ds') && oAlive && adxo < 560 && R < 0.03) pick = 'ds';
    else if (ready('s') && oAlive && front(dxo) && adxo < 300 && R < 0.04) pick = 's';
    else if (ready('ds') && !oAlive && R < 0.02) pick = 'ds';
  } else if (key === 'flare') {
    if (ready('s') && oAlive && front(dxo) && adxo < 240 && dyo < 80 && R < 0.08) pick = 's';
    else if (ready('ds') && oAlive && adxo < 150 && R < 0.08) pick = 'ds';
  } else if (key === 'gambler') {
    if (ready('ds') && oAlive && front(dxo) && adxo > 150 && adxo < 420 && R < 0.03) pick = 'ds';
    else if (ready('us') && R < 0.025) pick = 'us';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  } else if (key === 'water') {
    if (ready('us') && oAlive && adxo > 120 && adxo < 720 && R < 0.04) pick = 'us';
    else if (ready('s') && oAlive && front(dxo) && adxo < 600 && dyo < 100 && R < 0.04) pick = 's';
    else if (ready('ds') && ((oAlive && front(dxo) && adxo < 500) || front(dxk)) && R < 0.03) pick = 'ds';
  } else if (key === 'replica') {
    if (ready('ds') && oAlive && front(dxo) && adxo < 130 && dyo < 80 && R < 0.08) pick = 'ds';
    else if (ready('us') && oAlive && adxo < 160 && R < 0.04) pick = 'us';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  } else if (key === 'assassin') {
    if (ready('ds') && oAlive && front(dxo) && adxo < 110 && dyo < 80 && R < 0.08) pick = 'ds';
    else if (ready('us') && R < 0.03) pick = 'us';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  } else if (key === 'pyro') {
    if (ready('us') && oAlive && adxo < 170 && dyo < 120 && R < 0.08) pick = 'us';
    else if (ready('ds') && oAlive && front(dxo) && adxo < 300 && dyo < 80 && R < 0.05) pick = 'ds';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  } else if (key === 'stoner') {
    if (ready('us') && oAlive && adxo > 180 && adxo < 500 && R < 0.01) pick = 'us';
    else if (ready('ds') && ((oAlive && front(dxo) && adxo < 380 && dyo < 80) || (front(dxk) && Math.abs(dxk) < 420)) && R < 0.04) pick = 'ds';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  } else if (key === 'ice') {
    if (ready('ds') && oAlive && adxo < 300 && R < 0.04) pick = 'ds';
    else if (ready('us') && oAlive && adxo > 150 && adxo < 760 && R < 0.03) pick = 'us';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  }
  if (!pick) return false;
  if (pick !== 'sp' && pick !== 'us' && pick !== 'ds' && !front(oAlive && adxo < 900 ? dxo : dxk)) { out[f.facing > 0 ? 'left' : 'right'] = true; return true; }
  out.left = out.right = false;
  if (pick === 'sp') out.sp = true;
  else { out.s = true; out.up = pick === 'us'; out.down = pick === 'ds'; }
  ai.spCd = 20; ai.atkCd = 30;
  return true;
}

// =====================================================================
//  2차: 네이처 · 플레어 · 겜블러 · 워터
// =====================================================================
Object.assign(CH, {
  nature: {
    key: 'nature', name: '네이처', color: '#4ec41a', hud: '#a8ff6a', bg: '#2f7a16', dark: '#0a3a00', wpn: null, walk: 4.5, jump: -13,
    win: 'ARMS_OUT', winVoice: 'wn', nameVoice: 'n_nature', wName: '덩굴 · 독 그물', spName: '숲의 분노', look: 'nature',
    sName: ['독 그물', '덩굴 가시', '거대 나무'],
    l: PUNCH_L(40, '퍽', 'punch'),
    h: cvm({ total: 30, hit: [10, 20], box: [40, -300, 390, 90], dmg: 82, hs: 22, kb: 12, stop: 9, word: '휙!', sfx: 'whoosh', big: true, finisher: true, vine: [10, 22],
      anim: [[0, 'VINE_W'], [8, 'VINE_W'], [11, 'VINE_H'], [22, 'VINE_H'], [30, 'IDLE']], cancel: 18, chain: ['s', 'us', 'ds', 'sp'] }, { rag: [8, -7] }),
    jl: JL,
    jh: cvm({ air: true, total: 26, hit: [6, 14], box: [10, -200, 260, 120], dmg: 76, hs: 18, kb: 9, stop: 7, word: '휙!', sfx: 'whoosh', finisher: true, vine: [5, 16],
      anim: [[0, 'VINE_W'], [5, 'VINE_H'], [26, 'VINE_H']] }, { rag: [7, -6] }),
    s: { total: 30, spawn: { f: 10, fn: 'net' }, cd: 150, anim: [[0, 'THROW_W'], [6, 'THROW_W'], [10, 'THROW_H'], [22, 'THROW_H'], [30, 'IDLE']] },
    us: { total: 32, spawn: { f: 8, fn: 'vspike' }, cd: 110, anim: [[0, 'IDLE'], [7, 'SKY'], [24, 'SKY'], [32, 'IDLE']] },
    ds: { total: 36, spawn: { f: 10, fn: 'tree' }, cd: 200, anim: [[0, 'CROUCH'], [9, 'PALM'], [28, 'PALM'], [36, 'IDLE']] },
    sp: { total: 70, super: true, title: '숲의 분노', spawn: { f: 12, fn: 'wrath' }, cd: 1500, cd0: 900, invul: [0, 40], anim: [[0, 'CROUCH'], [10, 'ARMS_OUT'], [62, 'ARMS_OUT'], [70, 'IDLE']] }
  },
  flare: {
    key: 'flare', name: '플레어', color: '#1a3a9a', hud: '#8ab4ff', bg: '#0e1e5a', dark: '#000a30', wpn: null, walk: 5, jump: -13.4,
    win: 'ARMS_OUT', winVoice: 'wf', nameVoice: 'n_flare', wName: '팔에 솟은 일본도', spName: '천공 44연참', look: 'flare',
    sName: ['돌진 참격', '순간 도약(공중 특수: 하강 참격)', '원형 참격'],
    airSp: function (f, inp) { return inp.up ? 'us' : 'dive'; },
    l: cvm({ total: 14, hit: [4, 7], box: [30, -300, 150, 90], dmg: 40, hs: 15, kb: 7, stop: 5, word: '슥', sfx: 'clang',
      anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [14, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [14, 'IDLE']], cancel: 5, chain: ['l', 'h', 's', 'us', 'ds', 'sp'] }),
    h: { total: 28, spawn: { f: 9, fn: 'fwave' }, startSfx: 'whoosh', anim: [[0, 'SLASH_W'], [7, 'SLASH_M'], [9, 'SLASH_H'], [20, 'SLASH_H'], [28, 'IDLE']], cancel: 14, chain: ['s', 'us', 'ds', 'sp'] },
    jl: JL,
    jh: cvm({ air: true, total: 24, hit: [5, 15], box: [0, -220, 220, 200], dmg: 72, hs: 17, kb: 9, stop: 7, word: '슥!', sfx: 'clang', finisher: true,
      anim: [[0, 'SLASH_W'], [5, 'SLASH_M'], [8, 'SLASH_H'], [24, 'SLASH_H']] }, { rag: [7, -6] }),
    // 돌진 참격: 지나가며 3번 벰 (상대를 뚫고 지나감)
    s: cvm({ total: 26, box: [-60, -300, 200, 300], dmg: 26, hs: 14, kb: 2, stop: 2, word: '참!', sfx: 'clang', invul: [2, 14], phase: true, ghost: true,
      vx: [[3, 14, 48]], multi: [[4, 8], [8, 12], [12, 16]], parts: [null, null, { dmg: 40, kb: 9, knock: true, word: '참격!', big: true }],
      startSfx: 'dash', anim: [[0, 'CROUCH'], [3, 'LUNGE'], [18, 'LUNGE'], [26, 'IDLE']] }, { cd: 90 }),
    us: { air: true, airOk: true, total: 12, rises: [[0, -11.5]], ghost: true, cd: 45, startSfx: 'whoosh', anim: [[0, 'JUMP'], [12, 'JUMP']] },
    dive: cvm({ air: true, airOk: true, total: 60, hit: [2, 60], box: [-60, -200, 200, 230], dmg: 60, hs: 18, kb: 8, knock: true, stop: 7, word: '참!', sfx: 'clang', big: true,
      ghost: true, landFn: 'flLand', anim: [[0, 'CROUCH'], [3, 'ARMS_OUT'], [60, 'ARMS_OUT']] }, { rises: [[1, 15]], cd: 40 }),
    ds: { total: 36, spawn: { f: 6, fn: 'flRing' }, cd: 140, anim: [[0, 'CROUCH'], [5, 'ARMS_OUT'], [28, 'ARMS_OUT'], [36, 'IDLE']] },
    sp: { total: 60, super: true, title: '천공 44연참', spawn: { f: 10, fn: 'flSuper' }, cd: 1500, cd0: 900, invul: [0, 40], anim: [[0, 'STANCE'], [10, 'LUNGE'], [52, 'LUNGE'], [60, 'IDLE']] }
  },
  gambler: {
    key: 'gambler', name: '겜블러', color: '#7a4a22', hud: '#ffd23c', bg: '#3a2a14', dark: '#1a0a00', wpn: null, walk: 4.8, jump: -13,
    win: 'FLIP', winVoice: 'wg', nameVoice: 'n_gambler', wName: '권총 · 동전', spName: '코인 저격', look: 'gambler',
    sName: ['동전 튕기기', '리코셰', '동전 덫'],
    l: PUNCH_L(40, '퍽', 'punch'),
    h: { total: 26, spawn: { f: 8, fn: 'gShot' }, gun: [4, 22], anim: [[0, 'GUN_W'], [6, 'GUN'], [18, 'GUN'], [26, 'IDLE']], cancel: 14, chain: ['s', 'us', 'ds', 'sp'] },
    jl: JL,
    jh: { air: true, total: 22, spawn: { f: 6, fn: 'gShot' }, gun: [3, 20], anim: [[0, 'JUMP'], [4, 'GUN'], [22, 'GUN']] },
    s: { total: 30, spawn: { f: 10, fn: 'gCoin' }, cd: 70, anim: [[0, 'IDLE'], [6, 'FLIP'], [24, 'FLIP'], [30, 'IDLE']] },
    us: { total: 44, spawn: { f: 6, fn: 'gRico' }, cd: 130, gun: [14, 40], anim: [[0, 'IDLE'], [4, 'FLIP'], [16, 'GUN_UP'], [38, 'GUN_UP'], [44, 'IDLE']] },
    ds: { total: 30, spawn: { f: 8, fn: 'gMines' }, cd: 200, anim: [[0, 'CROUCH'], [6, 'THROW_H'], [24, 'THROW_H'], [30, 'IDLE']] },
    sp: { total: 110, super: true, title: '코인 저격', spawn: { f: 10, fn: 'gUlt' }, cd: 1500, cd0: 900, invul: [0, 110], gun: [10, 104], anim: [[0, 'FLIP'], [10, 'GUN'], [104, 'GUN'], [110, 'IDLE']] }
  },
  water: {
    key: 'water', name: '워터', color: '#1e78e6', hud: '#6ac8ff', bg: '#0e3a7a', dark: '#001a40', wpn: null, walk: 4.8, jump: -13,
    win: 'ARMS_OUT', winVoice: 'ww', nameVoice: 'n_water', wName: '물대포 · 거품 · 해일', spName: '쓰나미', look: 'water',
    sName: ['거품 감옥', '물기둥', '파도'],
    l: PUNCH_L(42, '촥', 'punch'),
    h: { total: 32, spawn: { f: 8, fn: 'wJet' }, anim: [[0, 'HADO_W'], [6, 'HADO'], [28, 'HADO'], [32, 'IDLE']], cancel: 22, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' },
    jl: JL,
    jh: { air: true, total: 22, spawn: { f: 6, fn: 'wDrop' }, anim: [[0, 'JUMP'], [4, 'THROW_H'], [22, 'THROW_H']] },
    s: { total: 30, spawn: { f: 10, fn: 'wBubble' }, cd: 150, anim: [[0, 'HADO_W'], [8, 'HADO'], [24, 'HADO'], [30, 'IDLE']] },
    us: { total: 36, spawn: { f: 10, fn: 'wGeyser' }, cd: 120, anim: [[0, 'CROUCH'], [8, 'SKY'], [30, 'SKY'], [36, 'IDLE']] },
    ds: { total: 34, spawn: { f: 10, fn: 'wWave' }, cd: 150, anim: [[0, 'CROUCH'], [8, 'SWEEP'], [26, 'SWEEP'], [34, 'IDLE']] },
    sp: { total: 70, super: true, title: '쓰나미', spawn: { f: 14, fn: 'wTsunami' }, cd: 1600, cd0: 900, invul: [0, 50], anim: [[0, 'SKY'], [30, 'ARMS_OUT'], [70, 'ARMS_OUT']] }
  }
});
CH_KEYS.push('nature', 'flare', 'gambler', 'water');

// 상대 발밑(가까우면) 또는 앞쪽 지점
function spotAt(f, maxD, ahead) {
  var o = foeFighter(f.team, f.x);
  if (o && Math.abs(o.x - f.x) < maxD) return clamp(o.rag ? o.rag.segs[0].position.x : o.x, 30, W - 30);
  return clamp(f.x + f.facing * ahead, 30, W - 30);
}
// 땅에서 솟는 공격: 아래 블록부터 차례로
function strikeUp(team, x, hw, p, blockDmgs, height) {
  var gy = floorY(x, G - 400 > 0 ? -200 : -200);
  var col = S.blocks.filter(function (b) { return !b.gd.dead && b.bounds.max.x > x - hw && b.bounds.min.x < x + hw && b.bounds.max.y > G - (height || 400); })
    .sort(function (a, b) { return b.bounds.max.y - a.bounds.max.y; });
  for (var i = 0; i < col.length && i < blockDmgs.length; i++) hitBlock(col[i], blockDmgs[i], x, col[i].bounds.max.y, p.color);
  S.actors.forEach(function (a) {
    if (a.team === team || a.dead) return;
    var R = hurtRect(a); if (R.x1 < x - hw || R.x0 > x + hw || R.y1 < G - (height || 400) - 40) return;
    var c = actorCenter(a); projHit(a, sgn(c.x - x) || 1, p, c.x, c.y);
  });
  return gy;
}
function statusTick(a, dt) {
  if (a.poisonT > 0) { a.poisonT -= dt; if (!a.dead && S.frame % 20 === 0) { a.hp = Math.max(1, a.hp - 0.8); a.flash = Math.max(a.flash, 3); S.parts.push({ k: 'flame', x: a.x + rnd(-10, 10), y: a.y - rnd(40, 120), vx: 0, vy: -1, life: 18, max: 18, c: '#b45aff', s: 6 }); } }
  if (a.slowT > 0) a.slowT -= dt;
  if (a.bubble && !(a.frozen > 0)) a.bubble = false;
}

Object.assign(SPAWN, {
  // ── 네이처
  net: function (f) {
    var x = clamp(f.x + f.facing * 150, 40, W - 40);
    E2({ type: 'net', team: f.team, x: x, y: floorY(x, f.y - 120), t: 0, life: 180, done: {} }); sfx('whoosh');
  },
  vspike: function (f) { var x = spotAt(f, 760, 300); E2({ type: 'vspike', team: f.team, x: x, t: 0, warn: 18 }); },
  tree: function (f) { var x = spotAt(f, 600, 260); E2({ type: 'tree', team: f.team, x: x, t: 0, warn: 22 }); sfx('crunch'); },
  wrath: function (f) {
    var k = foeKing(f.team);
    E2({ type: 'wrath', team: f.team, t: 0, n: 0, kx: k.x, dir: sgn(k.x - f.x) || 1 });
    mkWord('숲의 분노!', f.x, f.y - 260, true); shake(6);
  },
  // ── 플레어
  fwave: function (f) { E2({ type: 'fwave', team: f.team, x: f.x + f.facing * 50, y: f.y - 100, vx: 13 * f.facing, t: 0, life: 32, done: {} }); sfx('whoosh'); },
  flLand: function (f) {
    S.parts.push({ k: 'ring', x: f.x, y: f.y - 10, life: 12, max: 12, c: '#8ab4ff', sc: 0.9 });
    foesIn(f.team, f.x, f.y - 30, 110).forEach(function (a) { projHit(a, sgn(a.x - f.x) || 1, { dmg: 6, kb: 6, knock: true, hs: 18, stop: 6, word: '쾅', sfx: 'boom_s', big: true }, a.x, a.y - 40); });
    blocksIn(f.x, f.y - 20, 70, -1).forEach(function (b) { hitBlock(b, 26, b.position.x, b.position.y, '#8ab4ff'); });
    shake(5); sfx('boom_s');
  },
  flRing: function (f) { E2({ type: 'flring', team: f.team, x: f.x, y: f.y - 70, t: 0, done: {} }); sfx('whoosh'); },
  flSuper: function (f) {
    var o = foeFighter(f.team, f.x), k = foeKing(f.team);
    var tg = o && Math.abs(o.x - f.x) < 900 ? actorCenter(o) : actorCenter(k);
    E2({ type: 'flsuper', team: f.team, x: tg.x, y: tg.y, t: 0, n: 0, seed: Math.floor(rnd(1, 9999)) });
    mkWord('천공 44연참!', f.x, f.y - 260, true); shake(5);
  },
  // ── 겜블러
  gShot: function (f) {
    var air = !f.grounded;
    E2({ type: 'gshot', team: f.team, x: f.x + f.facing * 60, y: f.y - (air ? 96 : 116), vx: 24 * f.facing, vy: air ? 3 : 0, t: 0, life: 70 });
    sfx('gun'); S.parts.push({ k: 'flame', x: f.x + f.facing * 64, y: f.y - 116, vx: 0, vy: 0, life: 6, max: 6, c: '#ffd23c', s: 10 });
  },
  gCoin: function (f) {
    var heads = Math.random() < 0.5;
    E2({ type: 'gcoin', team: f.team, x: f.x + f.facing * 40, y: f.y - 130, vx: 9 * f.facing, vy: -6, t: 0, life: 110, heads: heads, spin: 0 });
    mkWord(heads ? '앞면!' : '뒷면…', f.x, f.y - 210, false); sfx('coin');
  },
  gRico: function (f) { E2({ type: 'grico', team: f.team, owner: f, x: f.x + f.facing * 20, y: f.y - 140, vy: -13, t: 0, shot: false }); sfx('coin'); },
  gMines: function (f) {
    S.ents.forEach(function (e) { if (e.type === 'gmine' && e.team === f.team) e.dead = true; });
    for (var i = 0; i < 3; i++) { var x = clamp(f.x + f.facing * (70 + i * 60), 30, W - 30); E2({ type: 'gmine', team: f.team, x: x, y: floorY(x, f.y - 60), t: -i * 4 }); }
    sfx('coin');
  },
  gUlt: function (f) { E2({ type: 'gult', team: f.team, owner: f, t: 0, n: 0 }); mkWord('코인 저격!', f.x, f.y - 260, true); },
  // ── 워터
  wJet: function (f) { E2({ type: 'wjet', team: f.team, owner: f, t: 0, done: {} }); sfx('whoosh'); },
  wDrop: function (f) { E2({ type: 'wdrop', team: f.team, x: f.x + f.facing * 40, y: f.y - 100, vx: 7 * f.facing, vy: 2, t: 0, life: 90 }); },
  wBubble: function (f) { E2({ type: 'wbubble', team: f.team, x: f.x + f.facing * 56, y: f.y - 110, vx: 4.6 * f.facing, t: 0, life: 170, r: 22 }); sfx('boing'); },
  wGeyser: function (f) { var x = spotAt(f, 760, 300); E2({ type: 'geyser', team: f.team, x: x, t: 0, warn: 20 }); },
  wWave: function (f) { E2({ type: 'wwave', team: f.team, x: f.x + f.facing * 40, dir: f.facing, t: 0, life: 80, done: {} }); sfx('whoosh'); },
  wTsunami: function (f) {
    var dir = sgn(foeKing(f.team).x - f.x) || 1;
    E2({ type: 'tsunami', team: f.team, x: dir > 0 ? f.x - 120 : f.x + 120, dir: dir, t: 0, done: {} });
    mkWord('쓰나미!', f.x, f.y - 260, true); shake(8); sfx('boom', 0);
  }
});

Object.assign(UPD2, {
  net: function (e, dt) {
    if (e.t > 12) foesIn(e.team, e.x, e.y - 50, 60, e.done).forEach(function (a) {
      if (a.isKing) return; e.done[a.id] = 1; a.poisonT = 180; a.slowT = 120; mkWord('독!', a.x, a.y - 160, false); sfx('crunch');
    });
    return e.t < e.life;
  },
  vspike: function (e, dt) {
    if (e.t >= e.warn && !e.hit) { e.hit = true; strikeUp(e.team, e.x, 30, { dmg: 10, kb: 2, launch: -12, hs: 20, stop: 8, word: '쑥!', sfx: 'crunch', big: true, color: '#7ad83a' }, [40, 24, 12], 300); shake(4); }
    return e.t < e.warn + 26;
  },
  tree: function (e, dt) {
    if (e.t >= e.warn && !e.hit) { e.hit = true; strikeUp(e.team, e.x, 60, { dmg: 12, kb: 5, launch: -15, hs: 22, stop: 10, word: '쾅', sfx: 'boom', big: true, color: '#7ad83a' }, [60, 50, 40, 30, 20], 420); shake(8); }
    return e.t < e.warn + 90;
  },
  wrath: function (e, dt) {
    // 상대 성 아래에서 덩굴이 차례로 솟고, 상대 전사는 덩굴에 붙잡혀 내리꽂힘
    if (e.t >= e.n * 9 + 4 && e.n < 7) {
      var x = clamp(e.kx + (e.n - 3) * 70 * e.dir, 30, W - 30);
      E2({ type: 'vspike', team: e.team, x: x, t: 0, warn: 10, big: true });
      e.n++;
    }
    if (Math.floor(e.t) === 20 && !e.grab) {
      e.grab = true; var o = foeFighter(e.team);
      if (o && !o.invul) { projHit(o, e.dir, { dmg: 14, kb: 2, launch: -16, hs: 30, stop: 10, word: '꽉!', sfx: 'crunch', big: true, unblock: true }, o.x, o.y - 60); }
    }
    return e.n < 7 || e.t < 7 * 9 + 40;
  },
  fwave: function (e, dt) {
    e.x += e.vx * dt;
    foesIn(e.team, e.x, e.y, 34, e.done).forEach(function (a) { e.done[a.id] = 1; projHit(a, sgn(e.vx), { dmg: 7, kb: 4, hs: 16, stop: 5, word: '슥!', sfx: 'clang' }, e.x, e.y); });
    var bl = blocksIn(e.x, e.y, 30, e.team);
    if (bl.length) { bl.forEach(function (b) { hitBlock(b, 22, e.x, e.y, '#8ab4ff'); }); return false; }
    return e.t < e.life;
  },
  flring: function (e, dt) {
    if (e.t >= 6 && Math.floor(e.t) % 6 === 0 && !e['h' + Math.floor(e.t)] && e.t < 30) {
      e['h' + Math.floor(e.t)] = 1; var last = e.t >= 24;
      foesIn(e.team, e.x, e.y, 150).forEach(function (a) { projHit(a, sgn(a.x - e.x) || 1, { dmg: last ? 6 : 2.5, kb: last ? 6 : 1, knock: last, hs: 12, stop: 2, word: last ? '참격!' : '슥', sfx: 'clang', big: last }, a.x, a.y - 60); });
      blocksIn(e.x, e.y, 130, -1).forEach(function (b) { hitBlock(b, 9, b.position.x, b.position.y, '#8ab4ff'); });
      sfx('clang', 0.03);
    }
    return e.t < 36;
  },
  flsuper: function (e, dt) {
    if (e.t >= e.n * 2.2 && e.n < 44) {
      var last = e.n === 43, r = seeded(e.seed + e.n), x = e.x + (r() - 0.5) * 200, y = e.y + (r() - 0.5) * 160;
      foesIn(e.team, e.x, e.y, 130).forEach(function (a) {
        if (last) projHit(a, sgn(a.x - e.x) || 1, { dmg: 10, kb: 8, launch: -14, hs: 24, stop: 12, word: '참격!', sfx: 'boom', big: true, unblock: true }, a.x, a.y - 60);
        else if (e.n % 3 === 0) { damageActor(a, 0.9); a.flash = 4; if (!a.isKing && !a.rag && a.state !== 'frozen') { a.state = 'hit'; a.sf = 0; a.stun = 10; a.vx = 0; a.move = null; } }
      });
      if (e.n % 2 === 0) blocksIn(x, y, 40, -1).forEach(function (b) { hitBlock(b, 12, x, y, '#8ab4ff'); });
      if (e.n % 3 === 0) sfx('clang', 0.02);
      e.n++;
    }
    return e.n < 44 || e.t < 44 * 2.2 + 16;
  },
  gshot: function (e, dt) {
    for (var s = 0; s < 3; s++) {
      e.x += e.vx / 3 * dt; e.y += e.vy / 3 * dt;
      var a = foesIn(e.team, e.x, e.y, 6)[0];
      if (a) { projHit(a, sgn(e.vx), { dmg: 4.5, kb: 2, hs: 12, stop: 2, word: '탕!', sfx: 'bhit' }, e.x, e.y); return false; }
      var bl = blocksIn(e.x, e.y, 4, e.team);
      if (bl.length) { hitBlock(bl[0], 12, e.x, e.y, '#ffe98a'); return false; }
    }
    return e.t < e.life && e.y < G;
  },
  gcoin: function (e, dt) {
    e.x += e.vx * dt; e.y += e.vy * dt; e.vy += GF * dt; e.spin += 0.4 * dt;
    var p = e.heads ? { dmg: 12, kb: 6, knock: true, hs: 20, stop: 8, word: '잭팟!', sfx: 'coin', big: true } : { dmg: 3, kb: 2, hs: 10, stop: 2, word: '팅!', sfx: 'coin' };
    var a = foesIn(e.team, e.x, e.y, 14)[0];
    if (a) { projHit(a, sgn(e.vx), p, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, 12, e.team);
    if (bl.length) { bl.forEach(function (b) { hitBlock(b, e.heads ? 45 : 10, e.x, e.y, '#ffd23c'); }); return false; }
    return e.t < e.life && e.y < G;
  },
  grico: function (e, dt) {
    if (!e.shot) {
      e.y += e.vy * dt; e.vy += 0.5 * dt;
      if (e.t >= 20) {
        e.shot = true; var tg = aimAt(e.team, e.x, 1000);
        e.tx = tg.x; e.ty = tg.y; e.sx = e.owner.pts ? e.owner.pts[8] : e.x; e.sy = e.owner.pts ? e.owner.pts[9] : e.y;
        var a = foesIn(e.team, tg.x, tg.y, 30)[0];
        if (a) projHit(a, sgn(tg.x - e.x) || 1, { dmg: 9, kb: 3, hs: 22, stop: 8, word: '팅!', sfx: 'gun', unblock: true }, tg.x, tg.y);
        sfx('gun');
      }
      return true;
    }
    return e.t < 30;
  },
  gmine: function (e, dt) {
    if (e.t < 20) return true;
    var a = S.actors.filter(function (q) { return q.team !== e.team && !q.dead && !q.rag && !q.isKing && Math.abs(q.x - e.x) < 26 && Math.abs(q.y - e.y) < 24; })[0];
    if (a) { projHit(a, sgn(a.x - e.x) || 1, { dmg: 5, kb: 3, knock: true, hs: 20, stop: 6, word: '딸랑!', sfx: 'coin', unblock: true }, a.x, a.y - 30); return false; }
    return e.t < 1200;
  },
  gult: function (e, dt) {
    // 상대 왕을 향해 3발 — 줄 위의 블록을 모두 꿰뚫음
    if (e.t >= 20 + e.n * 26 && e.n < 3) {
      var f = e.owner, k = foeKing(e.team), o = foeFighter(e.team);
      var tg = e.n === 1 && o ? actorCenter(o) : actorCenter(k), sx = f.pts ? f.pts[8] : f.x, sy = f.pts ? f.pts[9] : f.y - 110;
      var dx = tg.x - sx, dy = tg.y - sy, L = Math.hypot(dx, dy) || 1, hitB = {};
      for (var s = 0; s < L + 60; s += 10) {
        var px = sx + dx / L * s, py = sy + dy / L * s;
        blocksIn(px, py, 4, -1).forEach(function (b) { if (!hitB[b.id]) { hitB[b.id] = 1; hitBlock(b, 26, px, py, '#ffd23c'); } });
      }
      foesIn(e.team, tg.x, tg.y, 30).forEach(function (a) { projHit(a, sgn(dx) || 1, { dmg: 8, kb: 5, knock: e.n === 2, hs: 24, stop: 10, word: '탕!', sfx: 'boom', big: true, unblock: true }, tg.x, tg.y); });
      e.line = { x1: sx, y1: sy, x2: tg.x, y2: tg.y, t: 0 }; sfx('gun'); shake(5);
      e.n++;
    }
    if (e.line) e.line.t += dt;
    return e.n < 3 || e.t < 20 + 3 * 26 + 10;
  },
  wjet: function (e, dt) {
    var f = e.owner; if (f.state !== 'attack' || f.mkey !== 'h') return false;
    e.x = f.x + f.facing * 46; e.y = f.y - 112; e.len = Math.min(330, e.t * 40); e.dir = f.facing;
    var cx = e.x + e.dir * e.len / 2;
    S.actors.forEach(function (a) {
      if (a.team === e.team || a.dead) return; var R = hurtRect(a);
      if (R.x1 < Math.min(e.x, e.x + e.dir * e.len) || R.x0 > Math.max(e.x, e.x + e.dir * e.len) || R.y0 > e.y + 30 || R.y1 < e.y - 30) return;
      if (!e.done[a.id]) { e.done[a.id] = 1; projHit(a, e.dir, { dmg: 6, kb: 9, knock: true, hs: 18, stop: 5, word: '촥!', sfx: 'whoosh' }, a.x, e.y); }
    });
    if (Math.floor(e.t) % 4 === 0) blocksIn(cx, e.y, e.len / 2, e.team).filter(function (b) { return Math.abs(b.position.y - e.y) < 30; }).forEach(function (b) {
      hitBlock(b, 4, b.position.x, e.y, '#6ac8ff');
      if (!b.parent.isStatic) { var v = getV(b.parent); Body.setVelocity(b.parent, { x: v.x + e.dir * 0.8, y: v.y }); }
    });
    return e.t < 22;
  },
  wdrop: function (e, dt) {
    e.x += e.vx * dt; e.y += e.vy * dt; e.vy += GF * dt;
    var a = foesIn(e.team, e.x, e.y, 14)[0];
    if (a) { projHit(a, sgn(e.vx), { dmg: 6, kb: 3, hs: 14, stop: 4, word: '촥', sfx: 'whoosh' }, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, 10, e.team);
    if (bl.length || e.y > G) { bl.forEach(function (b) { hitBlock(b, 14, e.x, e.y, '#6ac8ff'); }); for (var i = 0; i < 6; i++) S.parts.push({ k: 'spark', x: e.x, y: e.y, vx: rnd(-4, 4), vy: rnd(-5, 0), life: 12, max: 12, c: '#6ac8ff', w: 3 }); return false; }
    return e.t < e.life;
  },
  wbubble: function (e, dt) {
    e.x += e.vx * dt; e.y += Math.sin(e.t * 0.12) * 0.6;
    var a = foesIn(e.team, e.x, e.y, e.r)[0];
    if (a) {
      if (!a.isKing && !a.rag && a.invul <= 0) { freezeActor(a, 80); a.bubble = true; damageActor(a, 4); mkWord('뽀글!', a.x, a.y - 160, false); sfx('boing'); }
      else projHit(a, sgn(e.vx), { dmg: 5, kb: 2, hs: 12, stop: 3, word: '뽀글!', sfx: 'boing' }, e.x, e.y);
      return false;
    }
    var bl = blocksIn(e.x, e.y, e.r - 4, e.team);
    if (bl.length) { bl.forEach(function (b) { hitBlock(b, 18, e.x, e.y, '#6ac8ff'); }); return false; }
    return e.t < e.life;
  },
  geyser: function (e, dt) {
    if (e.t >= e.warn && !e.hit) { e.hit = true; strikeUp(e.team, e.x, 34, { dmg: 10, kb: 2, launch: -15, hs: 20, stop: 8, word: '촤악!', sfx: 'whoosh', big: true, color: '#6ac8ff' }, [36, 24, 14], 380); shake(4); }
    return e.t < e.warn + 36;
  },
  wwave: function (e, dt) {
    e.x += e.dir * 8 * dt;
    var gy = G;
    foesIn(e.team, e.x, gy - 40, 46, e.done).forEach(function (a) { e.done[a.id] = 1; projHit(a, e.dir, { dmg: 6, kb: 5, knock: true, hs: 18, stop: 5, word: '촤악!', sfx: 'whoosh' }, a.x, a.y - 30); });
    blocksIn(e.x, gy - 30, 32, e.team).forEach(function (b) { if (!e.done['b' + b.id]) { e.done['b' + b.id] = 1; hitBlock(b, 20, b.position.x, b.position.y, '#6ac8ff'); } });
    return e.t < e.life && e.x > -40 && e.x < W + 40;
  },
  tsunami: function (e, dt) {
    e.x += e.dir * 10 * dt;
    var top = G - 330;
    S.actors.forEach(function (a) {
      if (a.team === e.team || a.dead || e.done[a.id]) return; var c = actorCenter(a);
      if (Math.abs(c.x - e.x) < 60 && c.y > top) { e.done[a.id] = 1; projHit(a, e.dir, { dmg: a.isKing ? 10 : 15, kb: 10, launch: -10, hs: 30, stop: 8, word: '촤아악!', sfx: 'boom', big: true, unblock: true }, c.x, c.y); }
    });
    blocksIn(e.x, G - 165, 165, e.team).forEach(function (b) {
      if (Math.abs(b.position.x - e.x) > 50 || e.done['b' + b.id]) return; e.done['b' + b.id] = 1;
      hitBlock(b, 34, b.position.x, b.position.y, '#6ac8ff');
      if (!b.parent.isStatic && !b.gd.dead) { var v = getV(b.parent); Body.setVelocity(b.parent, { x: v.x + e.dir * 3, y: v.y - 1 }); }
    });
    if (S.frame % 3 === 0) S.parts.push({ k: 'spark', x: e.x + rnd(-30, 30), y: top + rnd(0, 60), vx: e.dir * rnd(2, 6), vy: rnd(-6, -1), life: 16, max: 16, c: '#ffffff', w: 3 });
    return e.x > -260 && e.x < W + 260 && e.t < 260;
  }
});

Object.assign(DRW2, {
  net: function (g, e) {
    var a = e.t < 12 ? e.t / 12 : Math.min(1, (e.life - e.t) / 20), h = 100;
    g.lineStyle(3, 0x6ad83a, a);
    for (var i = -3; i <= 3; i++) g.lineBetween(e.x + i * 14, e.y, e.x + i * 10, e.y - h);
    for (var j = 1; j <= 4; j++) g.lineBetween(e.x - 44, e.y - j * 24, e.x + 44, e.y - j * 24 + 6);
    g.fillStyle(0xb45aff, 0.18 * a); g.fillRect(e.x - 46, e.y - h, 92, h);
  },
  vspike: function (g, e) {
    var gy = floorY(e.x, -100);
    if (e.t < e.warn) { g.fillStyle(0x7a5a2a, 0.5); g.fillEllipse(e.x, gy, 70, 14); return; }
    var q = e.t - e.warn, h = (e.big ? 300 : 230) * Math.min(1, q / 5) * (q > 18 ? Math.max(0, 1 - (q - 18) / 8) : 1);
    g.fillStyle(0x3a8a16, 1); g.fillTriangle(e.x - 22, gy, e.x + 22, gy, e.x + 4, gy - h);
    g.fillStyle(0x7ad83a, 1); g.fillTriangle(e.x - 10, gy, e.x + 12, gy, e.x + 4, gy - h * 0.9);
    g.lineStyle(3, 0x0a3a00, 1); g.strokeTriangle(e.x - 22, gy, e.x + 22, gy, e.x + 4, gy - h);
  },
  tree: function (g, e) {
    var gy = floorY(e.x, -100);
    if (e.t < e.warn) { g.fillStyle(0x7a5a2a, 0.5); g.fillEllipse(e.x, gy, 120, 18); return; }
    var q = e.t - e.warn, s = Math.min(1, q / 6), a = q > 70 ? Math.max(0, 1 - (q - 70) / 20) : 1, h = 380 * s;
    g.fillStyle(0x6a4a22, a); g.fillRect(e.x - 22, gy - h, 44, h); g.lineStyle(4, 0x2a1a08, a); g.strokeRect(e.x - 22, gy - h, 44, h);
    g.fillStyle(0x3a9a1a, a); g.fillCircle(e.x, gy - h, 90 * s); g.fillCircle(e.x - 60 * s, gy - h + 30 * s, 60 * s); g.fillCircle(e.x + 60 * s, gy - h + 30 * s, 60 * s);
    g.lineStyle(4, 0x0a3a00, a); g.strokeCircle(e.x, gy - h, 90 * s);
  },
  wrath: function (g, e) { var a = Math.min(1, e.t / 10) * (e.n >= 7 ? Math.max(0, 1 - (e.t - 63) / 40) : 1); g.fillStyle(0x0a3a00, 0.18 * a); g.fillRect(-200, -200, W + 400, H + 400); },
  fwave: function (g, e) {
    var a = 1 - e.t / e.life, d = sgn(e.vx);
    g.lineStyle(10, 0x8ab4ff, 0.5 * a); g.beginPath(); g.arc(e.x - d * 20, e.y, 46, d > 0 ? -1.1 : Math.PI - 1.1 + 0, d > 0 ? 1.1 : Math.PI + 1.1, false); g.strokePath();
    g.lineStyle(4, 0xffffff, a); g.beginPath(); g.arc(e.x - d * 20, e.y, 46, d > 0 ? -1.1 : Math.PI - 1.1, d > 0 ? 1.1 : Math.PI + 1.1, false); g.strokePath();
  },
  flring: function (g, e) {
    var a = 1 - e.t / 36;
    for (var i = 0; i < 8; i++) {
      var an = i / 8 * Math.PI * 2 + e.t * 0.25, r = 150 - Math.min(110, e.t * 6), x = e.x + Math.cos(an) * r, y = e.y + Math.sin(an) * r;
      g.lineStyle(4, 0xffffff, a); g.lineBetween(x, y, x + Math.cos(an + 1.57) * 26, y + Math.sin(an + 1.57) * 26);
      g.lineStyle(8, 0x8ab4ff, 0.4 * a); g.lineBetween(x, y, x + Math.cos(an + 1.57) * 26, y + Math.sin(an + 1.57) * 26);
    }
  },
  flsuper: function (g, e) {
    var a = e.n < 44 ? 1 : Math.max(0, 1 - (e.t - 44 * 2.2) / 16);
    g.fillStyle(0x0e1e5a, 0.15 * a); g.fillCircle(e.x, e.y, 150);
    for (var i = Math.max(0, e.n - 5); i < e.n; i++) {
      var r = seeded(e.seed + i * 13), an = r() * Math.PI, cx = e.x + (r() - 0.5) * 200, cy = e.y + (r() - 0.5) * 160, L = 90 + r() * 70;
      g.lineStyle(6, 0x8ab4ff, 0.5 * a); g.lineBetween(cx - Math.cos(an) * L, cy - Math.sin(an) * L, cx + Math.cos(an) * L, cy + Math.sin(an) * L);
      g.lineStyle(2, 0xffffff, a); g.lineBetween(cx - Math.cos(an) * L, cy - Math.sin(an) * L, cx + Math.cos(an) * L, cy + Math.sin(an) * L);
    }
  },
  gshot: function (g, e) { g.lineStyle(3, 0xffe98a, 1); g.lineBetween(e.x, e.y, e.x - sgn(e.vx) * 26, e.y - e.vy); g.fillStyle(0xffffff, 1); g.fillCircle(e.x, e.y, 3); },
  gcoin: function (g, e) {
    var w = Math.abs(Math.cos(e.spin)) * 12 + 2;
    g.fillStyle(0xffd23c, 1); g.fillEllipse(e.x, e.y, w * 2, 24); g.lineStyle(3, 0x7a5a00, 1); g.strokeEllipse(e.x, e.y, w * 2, 24);
  },
  grico: function (g, e) {
    if (!e.shot) { var w = Math.abs(Math.cos(e.t * 0.5)) * 9 + 2; g.fillStyle(0xffd23c, 1); g.fillEllipse(e.x, e.y, w * 2, 18); g.lineStyle(2, 0x7a5a00, 1); g.strokeEllipse(e.x, e.y, w * 2, 18); return; }
    var a = 1 - (e.t - 20) / 10;
    g.lineStyle(3, 0xffe98a, a); g.lineBetween(e.sx, e.sy, e.x, e.y); g.lineBetween(e.x, e.y, e.tx, e.ty);
    g.fillStyle(0xffffff, a); g.fillCircle(e.x, e.y, 8);
  },
  gmine: function (g, e) {
    if (e.t < 0) return;
    g.fillStyle(0xffd23c, 1); g.fillEllipse(e.x, e.y - 3, 24, 9); g.lineStyle(2, 0x7a5a00, 1); g.strokeEllipse(e.x, e.y - 3, 24, 9);
    if (Math.floor(e.t / 20) % 2 === 0) { g.fillStyle(0xffffff, 0.8); g.fillCircle(e.x - 5, e.y - 5, 2); }
  },
  gult: function (g, e) {
    if (!e.line) return; var a = Math.max(0, 1 - e.line.t / 12), l = e.line;
    g.lineStyle(9, 0xffd23c, 0.4 * a); g.lineBetween(l.x1, l.y1, l.x2, l.y2); g.lineStyle(3, 0xffffff, a); g.lineBetween(l.x1, l.y1, l.x2, l.y2);
    g.lineStyle(3, 0xff3a1e, a); g.strokeCircle(l.x2, l.y2, 26); g.lineBetween(l.x2 - 36, l.y2, l.x2 + 36, l.y2); g.lineBetween(l.x2, l.y2 - 36, l.x2, l.y2 + 36);
  },
  wjet: function (g, e) {
    if (!e.len) return; var x2 = e.x + e.dir * e.len, w = 18 + Math.sin(e.t * 1.5) * 3;
    g.fillStyle(0x1e78e6, 0.55); g.fillRect(Math.min(e.x, x2), e.y - w, e.len, w * 2);
    g.fillStyle(0xbfe6ff, 0.9); g.fillRect(Math.min(e.x, x2), e.y - w * 0.4, e.len, w * 0.8);
    g.fillStyle(0xffffff, 0.8); g.fillCircle(x2, e.y, w + 4);
  },
  wdrop: function (g, e) { g.fillStyle(0x6ac8ff, 1); g.fillCircle(e.x, e.y, 10); g.fillTriangle(e.x - 8, e.y - 4, e.x + 8, e.y - 4, e.x - sgn(e.vx) * 4, e.y - 20); g.lineStyle(2, 0x0e3a7a, 1); g.strokeCircle(e.x, e.y, 10); },
  wbubble: function (g, e) {
    g.fillStyle(0xbfe6ff, 0.35); g.fillCircle(e.x, e.y, e.r); g.lineStyle(3, 0x6ac8ff, 1); g.strokeCircle(e.x, e.y, e.r);
    g.fillStyle(0xffffff, 0.8); g.fillCircle(e.x - e.r * 0.35, e.y - e.r * 0.35, e.r * 0.22);
  },
  geyser: function (g, e) {
    var gy = floorY(e.x, -100);
    if (e.t < e.warn) { g.fillStyle(0x6ac8ff, 0.5); g.fillEllipse(e.x, gy, 76, 14); return; }
    var q = e.t - e.warn, h = 380 * Math.min(1, q / 5) * (q > 26 ? Math.max(0, 1 - (q - 26) / 10) : 1), w = 34 + Math.sin(q) * 4;
    g.fillStyle(0x1e78e6, 0.6); g.fillRect(e.x - w, gy - h, w * 2, h); g.fillStyle(0xbfe6ff, 0.85); g.fillRect(e.x - w * 0.45, gy - h, w * 0.9, h);
    g.fillStyle(0xffffff, 0.85); g.fillCircle(e.x, gy - h, w + 6);
  },
  wwave: function (g, e) {
    var a = Math.min(1, (e.life - e.t) / 12), x = e.x, d = e.dir;
    g.fillStyle(0x1e78e6, 0.7 * a); g.fillPoints([{ x: x - d * 70, y: G }, { x: x - d * 30, y: G - 50 }, { x: x + d * 10, y: G - 64 }, { x: x + d * 34, y: G - 30 }, { x: x + d * 40, y: G }], true);
    g.lineStyle(4, 0xffffff, a); g.lineBetween(x - d * 30, G - 50, x + d * 10, G - 64); g.lineBetween(x + d * 10, G - 64, x + d * 34, G - 30);
  },
  tsunami: function (g, e) {
    var x = e.x, d = e.dir, top = G - 330, sw = Math.sin(e.t * 0.3) * 14;
    g.fillStyle(0x0e3a7a, 0.5); g.fillPoints([{ x: x - d * 500, y: G }, { x: x - d * 500, y: top + 120 }, { x: x - d * 140, y: top + 40 }, { x: x - d * 20, y: top + sw }, { x: x + d * 60, y: top + 50 }, { x: x + d * 50, y: G }], true);
    g.fillStyle(0x1e78e6, 0.6); g.fillPoints([{ x: x - d * 420, y: G }, { x: x - d * 400, y: top + 160 }, { x: x - d * 60, y: top + 70 }, { x: x + d * 30, y: top + 90 }, { x: x + d * 34, y: G }], true);
    g.lineStyle(6, 0xffffff, 0.9); g.lineBetween(x - d * 140, top + 40, x - d * 20, top + sw); g.lineBetween(x - d * 20, top + sw, x + d * 60, top + 50);
  }
});

// 2차 캐릭터 생김새 (drawLook 뒤에 이어서 그림)
function drawLook2(g, a, pts, k, alpha) {
  var L = a.def.look, hx = pts[4], hy = pts[5], f = a.facing, s = k;
  drawLook3(g, a, pts, k, alpha);
  if (L === 'nature') {
    g.fillStyle(0x4ec41a, alpha);
    for (var i = -2; i <= 2; i++) { var an = -Math.PI / 2 + i * 0.45, x = hx + Math.cos(an) * 30 * s, y = hy + Math.sin(an) * 30 * s; g.fillEllipse(x, y, 12 * s, 24 * s); }
    g.lineStyle(2 * s, 0x0a3a00, alpha); g.strokeCircle(hx, hy, 30 * s);
  } else if (L === 'flare') {
    // 팔꿈치에서 손목 너머로 솟은 칼날
    [[6, 8], [10, 12]].forEach(function (q) {
      var ex = pts[q[0]], ey = pts[q[0] + 1], wx = pts[q[1]], wy = pts[q[1] + 1], dx = wx - ex, dy = wy - ey, L2 = Math.hypot(dx, dy) || 1;
      dx /= L2; dy /= L2;
      var tipx = wx + dx * 50 * s, tipy = wy + dy * 50 * s, nx = -dy * 6 * s, ny = dx * 6 * s;
      g.fillStyle(0xdfe8ff, alpha); g.fillTriangle(ex + nx, ey + ny, wx + nx, wy + ny, tipx, tipy); g.fillTriangle(ex + nx, ey + ny, ex, ey, tipx, tipy);
      g.lineStyle(2, 0x0e1e5a, alpha); g.lineBetween(ex + nx, ey + ny, tipx, tipy);
    });
  } else if (L === 'gambler') {
    g.fillStyle(0x6a3a12, alpha); g.fillEllipse(hx, hy - 20 * s, 84 * s, 16 * s);
    g.fillRoundedRect(hx - 22 * s, hy - 50 * s, 44 * s, 32 * s, 8 * s);
    g.fillStyle(0xffd23c, alpha); g.fillRect(hx - 22 * s, hy - 26 * s, 44 * s, 6 * s);
    g.lineStyle(3 * s, 0x2a1a08, alpha); g.strokeEllipse(hx, hy - 20 * s, 84 * s, 16 * s);
    var mv = a.state === 'attack' ? a.move : null;
    if (mv && mv.gun && a.mf >= mv.gun[0] && a.mf < mv.gun[1] && !a.rag) {
      var ex2 = pts[6], ey2 = pts[7], wx2 = pts[8], wy2 = pts[9], ddx = wx2 - ex2, ddy = wy2 - ey2, LL = Math.hypot(ddx, ddy) || 1;
      ddx /= LL; ddy /= LL;
      g.lineStyle(9 * s, 0x2a2a30, alpha); g.lineBetween(wx2, wy2, wx2 + ddx * 46 * s, wy2 + ddy * 46 * s);
      g.lineStyle(7 * s, 0x6a3a12, alpha); g.lineBetween(wx2, wy2, wx2 - ddy * 20 * s * f, wy2 + ddx * 20 * s * f);
    }
  } else if (L === 'water') {
    g.fillStyle(0x6ac8ff, alpha); g.fillTriangle(hx - 22 * s, hy - 18 * s, hx + 22 * s, hy - 18 * s, hx - f * 6 * s, hy - 62 * s);
    g.fillCircle(hx, hy - 16 * s, 22 * s);
    g.fillStyle(0xffffff, 0.6 * alpha); g.fillCircle(hx - 8 * s, hy - 26 * s, 5 * s);
  }
  if (a.bubble && a.frozen > 0) { g.fillStyle(0xbfe6ff, 0.3 * alpha); g.fillCircle(a.x, a.y - a.bh * 0.5, a.bh * 0.62); g.lineStyle(4, 0x6ac8ff, alpha); g.strokeCircle(a.x, a.y - a.bh * 0.5, a.bh * 0.62); }
  if (a.poisonT > 0) { g.lineStyle(3, 0xb45aff, 0.5 * alpha); g.strokeCircle(hx, hy, 34 * s); }
  var mv2 = a.state === 'attack' ? a.move : null;
  if (mv2 && mv2.vine && a.mf >= mv2.vine[0] && a.mf < mv2.vine[1] && !a.rag) {
    var reach = (mv2.box[0] + mv2.box[2]) * k * Math.min(1, (a.mf - mv2.vine[0]) / 4), x1 = pts[8], y1 = pts[9], pts2 = [];
    for (var j = 0; j <= 8; j++) { var t = j / 8; pts2.push({ x: x1 + f * reach * t, y: y1 + Math.sin(t * 9 + a.mf) * 8 * t }); }
    g.lineStyle(8 * k, 0x2f7a16, alpha); g.strokePoints(pts2, false); g.lineStyle(4 * k, 0x7ad83a, alpha); g.strokePoints(pts2, false);
  }
}

// =====================================================================
//  3차: 레플리카 · 어쌔신 + 파이로·스토너·아이스 원래 특수기
// =====================================================================
Object.assign(CH, {
  replica: {
    key: 'replica', name: '레플리카', color: '#4ab8e8', hud: '#8ae6ff', bg: '#16648a', dark: '#00304a', wpn: null, walk: 4.7, jump: -13,
    win: 'ARMS_OUT', winVoice: 'wr', nameVoice: 'n_replica', wName: '맨손 · 분신술', spName: '분신 연무', look: 'replica',
    sName: ['분신 바위 던지기', '분신 발판', '분신 연타'],
    l: PUNCH_L(40, '퍽', 'punch'),
    h: { total: 28, spawn: { f: 6, fn: 'rcDash' }, startSfx: 'whoosh', anim: [[0, 'PUSH'], [5, 'PALM'], [20, 'PALM'], [28, 'IDLE']], cancel: 14, chain: ['s', 'us', 'ds', 'sp'] },
    jl: JL,
    jh: cvm({ air: true, total: 24, hit: [5, 15], box: [20, -170, 160, 110], dmg: 70, hs: 17, kb: 9, stop: 7, word: '퍽!', sfx: 'punch', finisher: true, anim: [[0, 'JUMP'], [4, 'AIRK'], [24, 'AIRK']] }, { rag: [7, -6] }),
    s: { total: 26, spawn: { f: 5, fn: 'rcThrow' }, cd: 100, anim: [[0, 'PUSH'], [5, 'PALM'], [18, 'PALM'], [26, 'IDLE']] },
    us: { total: 16, spawn: { f: 6, fn: 'rcUp' }, rises: [[8, -15]], cd: 120, anim: [[0, 'CROUCH'], [8, 'JUMP'], [16, 'JUMP']] },
    ds: { total: 16, spawn: { f: 4, fn: 'rcPunch' }, cd: 160, anim: [[0, 'PUSH'], [4, 'PALM'], [16, 'IDLE']] },
    sp: { total: 50, super: true, title: '분신 연무', spawn: { f: 12, fn: 'rcSuper' }, cd: 1600, cd0: 900, invul: [0, 30], anim: [[0, 'ARMS_OUT'], [50, 'ARMS_OUT']] }
  },
  assassin: {
    key: 'assassin', name: '어쌔신', color: '#141418', hud: '#ff4a4a', bg: '#1a1a22', dark: '#000000', wpn: null, walk: 5.2, jump: -13.4,
    win: 'GUN', winVoice: 'wa', nameVoice: 'n_assassin', wName: '칼 · 권총 · 소총 · 미니건', spName: '처형', look: 'assassin',
    sName: ['칼 던지기 → 권총', '칼 비', '강펀치 → 권총'],
    l: cvm({ total: 14, hit: [4, 7], box: [35, -295, 130, 75], dmg: 40, hs: 15, kb: 6, stop: 5, word: '슥', sfx: 'punch', knife: [0, 14],
      anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [14, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [14, 'IDLE']], cancel: 5, chain: ['l', 'h', 's', 'us', 'ds', 'sp'] }),
    h: cvm({ total: 36, box: [30, -290, 190, 70], dmg: 38, hs: 18, kb: 3, stop: 5, word: '푹', sfx: 'punch', knife: [0, 36], finisher: true,
      multi: [[6, 10], [18, 23]], parts: [null, { dmg: 52, hs: 20, kb: 11, stop: 7, word: '서걱!', sfx: 'clang', big: true, box: [10, -330, 210, 260] }],
      anim: [[0, 'PUNCH_W'], [5, 'SPEAR_JAB'], [12, 'SLASH_W'], [17, 'SLASH_M'], [20, 'SLASH_H'], [30, 'SLASH_H'], [36, 'IDLE']], cancel: 24, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' }, { rag: [8, -7] }),
    jl: JL,
    jh: cvm({ air: true, total: 24, hit: [6, 12], box: [10, -260, 170, 230], dmg: 55, hs: 16, kb: 7, stop: 6, word: '삭', sfx: 'clang', knife: [0, 24], finisher: true,
      anim: [[0, 'JUMP'], [4, 'SLASH_W'], [8, 'SLASH_H'], [24, 'SLASH_H']] }, { rag: [7, -6] }),
    s: { total: 36, spawn: { f: 7, fn: 'aKnife' }, cd: 90, knife: [0, 7], gun: [12, 34], anim: [[0, 'THROW_W'], [6, 'THROW_H'], [11, 'GUN_W'], [15, 'GUN'], [30, 'GUN'], [36, 'IDLE']] },
    us: { total: 32, spawn: { f: 10, fn: 'aRain' }, cd: 150, knife: [0, 10], anim: [[0, 'CROUCH'], [6, 'THROW_W'], [10, 'SKY'], [26, 'SKY'], [32, 'IDLE']] },
    ds: cvm({ total: 40, hit: [10, 14], box: [30, -300, 150, 95], dmg: 70, hs: 30, kb: 19, stop: 10, word: '퍽!', sfx: 'punch', big: true, spawn: { f: 18, fn: 'aPunchGun' }, gun: [18, 38],
      anim: [[0, 'PUNCH_W'], [8, 'PUNCH_W'], [10, 'PUNCH_H'], [24, 'PUNCH_H'], [30, 'GUN'], [40, 'IDLE']] }, { cd: 120 }),
    sp: cvm({ total: 130, super: true, title: '처형', cd: 1600, cd0: 900, invul: [0, 130], vx: [[8, 26, 40]], phase: true, ghost: true, knife: [0, 30], mini: [40, 128],
      box: [-20, -300, 160, 300], dmg: 30, hs: 30, kb: 1, stop: 3, word: '처형!', sfx: 'clang', multi: [[10, 14], [16, 20], [22, 26]],
      spawn: { f: 40, fn: 'aMini' }, startSfx: 'dash', anim: [[0, 'STANCE'], [8, 'DASH'], [26, 'DASH'], [34, 'GUN_W'], [40, 'GUN'], [128, 'GUN'], [130, 'IDLE']] })
  }
});
CH_KEYS.push('replica', 'assassin');

// 기존 3명: 원래 특수기 3개 + 필살기
(function () {
  var withS = function (mv) { if (mv && mv.chain) mv.chain = mv.chain.concat(['s', 'us', 'ds']); };
  ['pyro', 'stoner', 'ice'].forEach(function (k) { withS(CH[k].l); withS(CH[k].h); });
  Object.assign(CH.pyro, {
    sName: ['화염구', '화염 고리', '돌진 베기'], spName: '붉은 눈 문장',
    s: { total: 36, spawn: { f: 12, fn: 'fireball' }, cd: 80, anim: [[0, 'THROW_W'], [10, 'THROW_H'], [24, 'THROW_H'], [36, 'IDLE']] },
    us: Object.assign({}, CH.pyro.sp, { cd: 300, cd0: 0, super: false }),
    ds: cvm({ total: 42, hit: [8, 20], box: [20, -280, 170, 240], dmg: 90, hs: 22, kb: 14, knock: true, launch: -9, stop: 8, word: '슈욱', sfx: 'whoosh', big: true,
      wpn: true, trail: true, vx: [[6, 20, 24]], ghost: true, startSfx: 'dash', anim: [[0, 'CROUCH'], [6, 'LUNGE'], [22, 'LUNGE'], [42, 'IDLE']] }, { cd: 120, blockDmg: 30 }),
    sp: { total: 70, super: true, title: '붉은 눈 문장', spawn: { f: 14, fn: 'sigil' }, cd: 1500, cd0: 900, invul: [0, 40], anim: [[0, 'CAST'], [70, 'CAST']] }
  });
  Object.assign(CH.stoner, {
    sName: ['수정 파편', '결정 방패', '수정 가시'], spName: '수정 폭우',
    s: { total: 34, spawn: { f: 10, fn: 'shards' }, cd: 70, anim: [[0, 'THROW_W'], [9, 'THROW_H'], [26, 'THROW_H'], [34, 'IDLE']] },
    us: Object.assign({}, CH.stoner.sp, { cd: 420, cd0: 0, super: false }),
    ds: { total: 40, spawn: { f: 12, fn: 'cspikes' }, cd: 140, anim: [[0, 'CROUCH'], [10, 'PALM'], [30, 'PALM'], [40, 'IDLE']] },
    sp: { total: 70, super: true, title: '수정 폭우', spawn: { f: 12, fn: 'cloud' }, cd: 1500, cd0: 900, invul: [0, 40], anim: [[0, 'SKY'], [70, 'SKY']] }
  });
  Object.assign(CH.ice, {
    sName: ['얼음 창 던지기', '얼음 감옥', '눈보라 소용돌이'], spName: '빙하 낙하',
    s: { total: 34, spawn: { f: 12, fn: 'javelin' }, cd: 80, wpn: true, anim: [[0, 'JAV_W'], [11, 'JAV_W'], [13, 'THROW_H'], [26, 'THROW_H'], [34, 'IDLE']] },
    us: { total: 34, spawn: { f: 8, fn: 'cage' }, cd: 160, anim: [[0, 'IDLE'], [7, 'PUSH'], [26, 'PUSH'], [34, 'IDLE']] },
    ds: Object.assign({}, CH.ice.sp, { spawn: { f: 10, fn: 'vortex' }, cd: 240, cd0: 0, super: false }),
    sp: { total: 70, super: true, title: '빙하 낙하', spawn: { f: 12, fn: 'glacier' }, cd: 1500, cd0: 900, invul: [0, 40], wpn: true, anim: [[0, 'SKY'], [70, 'SKY']] }
  });
})();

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
Object.assign(UPD2, {
  rclone: function (e, dt) {
    if (e.t < 0) return true;
    if (e.mode === 'dash') {
      if (e.t < 18) { e.x += e.dir * 14 * dt; e.pose = 'DASH'; }
      else { e.pose = e.t < 26 ? 'PUNCH_H' : 'PUNCH_H2'; if ((Math.floor(e.t) === 20 || Math.floor(e.t) === 30) && !e['h' + Math.floor(e.t)]) { e['h' + Math.floor(e.t)] = 1; cloneHit(e, e.t > 25 ? 7 : 4, 22, e.t > 25); } }
    } else if (e.mode === 'flurry') {
      e.pose = Math.floor(e.t / 3) % 2 ? 'PUNCH_H' : 'PUNCH_H2';
      if (Math.floor(e.t) % 3 === 0 && !e['h' + Math.floor(e.t)] && e.hits < 15) { e['h' + Math.floor(e.t)] = 1; e.hits++; cloneHit(e, e.hits === 15 ? 6 : 0.8, e.hits === 15 ? 30 : 6, e.hits === 15); if (e.hits % 3 === 0) sfx('punch', 0.02); }
    } else if (e.mode === 'drop') {
      e.pose = 'DIVE'; e.vy += GF * 1.6 * dt; e.y += e.vy * dt;
      var gy = floorY(e.x, e.y - 40);
      if (e.y >= gy) {
        foesIn(e.team, e.x, gy - 60, 90).forEach(function (a) { projHit(a, sgn(a.x - e.x) || e.dir, { dmg: 8, kb: 5, knock: true, hs: 20, stop: 6, word: '쾅', sfx: 'boom_s', big: true }, a.x, a.y - 50); });
        blocksIn(e.x, gy - 20, 60, e.team).forEach(function (b) { hitBlock(b, 30, b.position.x, b.position.y, '#8ae6ff'); });
        S.parts.push({ k: 'ring', x: e.x, y: gy - 10, life: 12, max: 12, c: '#8ae6ff', sc: 0.8 }); shake(4);
        return false;
      }
    } else if (e.mode === 'ally') {
      var o = foeFighter(e.team), k = foeKing(e.team);
      var tx = o && Math.abs(o.x - e.x) < 700 ? o.x : k.x;
      e.dir = sgn(tx - e.x) || e.dir;
      var wall = blocksIn(e.x + e.dir * 34, G - 90, 22, e.team).length;
      var near = Math.abs(tx - e.x) < 60 || wall;
      e.cd -= dt;
      if (!near) { e.x += e.dir * 3.2 * dt; e.pose = ['WALK1', 'WALK2', 'WALK3', 'WALK4'][Math.floor(e.t / 6) % 4]; }
      else if (e.cd <= 0) { e.cd = 26; e.hits++; e.pose = e.hits % 2 ? 'PUNCH_H' : 'PUNCH_H2'; cloneHit(e, e.hits % 4 === 0 ? 5 : 2.5, 18, e.hits % 4 === 0); }
      else if (e.cd < 16) e.pose = 'IDLE';
    } else e.pose = e.pose || 'IDLE';
    return e.t < e.life;
  },
  rrock: function (e, dt) {
    e.x += e.vx * dt; e.y += e.vy * dt; e.vy += GF * dt; e.rot += 0.2 * dt;
    var a = foesIn(e.team, e.x, e.y, 20)[0];
    if (a) { projHit(a, sgn(e.vx), { dmg: 9, kb: 5, knock: true, hs: 20, stop: 7, word: '쾅', sfx: 'boom_s', big: true }, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, 18, e.team);
    if (bl.length || e.y > G - 10) { bl.forEach(function (b) { hitBlock(b, 40, e.x, e.y, '#9a948a'); }); for (var i = 0; i < 6; i++) S.parts.push({ k: 'chip', x: e.x, y: e.y, vx: rnd(-5, 5), vy: rnd(-7, -2), life: 24, max: 24, rot: rnd(0, 6), sp: 0.2, s: rnd(6, 10), c: '#9a948a' }); sfx('stone'); return false; }
    return e.t < e.life;
  },
  aknife: function (e, dt) {
    e.x += e.vx * dt; e.y += e.vy * dt; e.vy += GF * 0.8 * dt; e.rot += 0.5 * dt;
    var a = foesIn(e.team, e.x, e.y, 12)[0];
    if (a) { projHit(a, sgn(e.vx), { dmg: 6, kb: 2, hs: 18, stop: 4, word: '푹', sfx: 'clang' }, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, 8, e.team);
    if (bl.length || e.y > G) { bl.forEach(function (b) { hitBlock(b, 14, e.x, e.y, '#dddddd'); }); return false; }
    return e.t < e.life;
  },
  arain: function (e, dt) {
    if (e.t < 0) return true;
    e.vy += GF * 1.4 * dt; e.y += e.vy * dt;
    var a = foesIn(e.team, e.x, e.y, 14)[0];
    if (a) { projHit(a, sgn(a.x - e.x) || 1, { dmg: 6, kb: 2, hs: 20, stop: 4, word: '푹', sfx: 'clang', unblock: true }, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, 8, -1);
    if (bl.length || e.y > G) { bl.forEach(function (b) { hitBlock(b, 18, e.x, e.y, '#dddddd'); }); return false; }
    return e.t < 200;
  },
  amini: function (e, dt) {
    var f = e.owner;
    if (f.dead || f.state !== 'attack' || f.mkey !== 'sp') return false;
    if (Math.floor(e.t) % 2 === 0 && !e['b' + Math.floor(e.t)] && e.n < 44) {
      e['b' + Math.floor(e.t)] = 1; e.n++;
      var gx = f.pts ? f.pts[8] : f.x + f.facing * 40, gy = f.pts ? f.pts[9] : f.y - 110;
      E2({ type: 'mbullet', team: f.team, x: gx + f.facing * 30, y: gy + rnd(-6, 6), vx: 26 * f.facing, vy: rnd(-1.4, 1.4), t: 0, life: 60 });
      if (e.n % 2 === 0) sfx('gun', 0.02);
      S.parts.push({ k: 'flame', x: gx + f.facing * 34, y: gy, vx: 0, vy: 0, life: 4, max: 4, c: '#ffd23c', s: 12 });
    }
    return e.n < 44;
  },
  mbullet: function (e, dt) {
    for (var s = 0; s < 3; s++) {
      e.x += e.vx / 3 * dt; e.y += e.vy / 3 * dt;
      var a = foesIn(e.team, e.x, e.y, 6)[0];
      if (a) { damageActor(a, a.isKing ? 0.8 : 1.2); a.flash = 4; if (!a.isKing && !a.rag && a.state !== 'frozen') { a.state = 'hit'; a.sf = 0; a.stun = 8; a.vx = sgn(e.vx) * 1.5; a.move = null; } sfx('bhit', 0.03); return false; }
      var bl = blocksIn(e.x, e.y, 4, e.team);
      if (bl.length) { hitBlock(bl[0], 7, e.x, e.y, '#ffe98a'); return false; }
    }
    return e.t < e.life;
  },
  fireball: function (e, dt) {
    e.x += e.vx * dt;
    if (S.frame % 2 === 0) { e.trail.unshift([e.x, e.y]); if (e.trail.length > 6) e.trail.pop(); }
    var a = foesIn(e.team, e.x, e.y, e.r)[0];
    if (a) { projHit(a, sgn(e.vx), { dmg: 9, kb: 4, hs: 18, stop: 6, word: '화르륵!', sfx: 'fire' }, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, e.r, e.team);
    if (bl.length) { bl.forEach(function (b) { hitBlock(b, 26, e.x, e.y, '#ff7a1e'); if (b.gd.mat === 'wood') b.gd.burn = Math.max(b.gd.burn || 0, 240); }); S.parts.push({ k: 'ring', x: e.x, y: e.y, life: 10, max: 10, c: '#ff7a1e', sc: 0.5 }); return false; }
    return e.t < e.life;
  },
  shard: function (e, dt) {
    if (e.t < 0) return true;
    e.x += e.vx * dt;
    var a = foesIn(e.team, e.x, e.y, 12)[0];
    if (a) { projHit(a, sgn(e.vx), { dmg: 4, kb: 2, hs: 14, stop: 3, word: '콰직', sfx: 'crunch' }, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, 10, e.team);
    if (bl.length) { bl.forEach(function (b) { hitBlock(b, 16, e.x, e.y, '#ffffff'); }); return false; }
    return e.t < e.life;
  },
  cspikes: function (e, dt) {
    if (e.t >= e.n * 6 && e.n < 6) {
      var x = e.x0 + e.dir * (70 + e.n * 56);
      if (x > 20 && x < W - 20) { E2({ type: 'vspike', team: e.team, x: x, t: 0, warn: 0, crystal: true }); }
      e.n++;
    }
    return e.n < 6;
  },
  cloud: function (e, dt) {
    if (e.t >= 20 + e.n * 4 && e.n < 22) {
      E2({ type: 'arain', team: e.team, x: clamp(e.x + rnd(-240, 240), 20, W - 20), y: -40, vy: 2, t: 0, rot: 0, crystal: true });
      e.n++;
    }
    return e.n < 22 || e.t < 140;
  },
  javelin: function (e, dt) {
    e.x += e.vx * dt; e.y += e.vy * dt; e.vy += GF * 0.25 * dt;
    var a = foesIn(e.team, e.x, e.y, 12)[0];
    if (a) { projHit(a, sgn(e.vx), { dmg: 8, kb: 3, hs: 18, stop: 6, word: '푹!', sfx: 'clang', freeze: 40 }, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, 10, e.team);
    if (bl.length || e.y > G) { bl.forEach(function (b) { hitBlock(b, 26, e.x, e.y, '#bfe9ff'); freezeBlock(b, 300); }); return false; }
    return e.t < e.life;
  },
  cage: function (e, dt) {
    if (e.t >= e.warn && !e.hit) {
      e.hit = true;
      S.actors.forEach(function (a) { if (a.team === e.team || a.dead) return; var R = hurtRect(a); if (R.x1 > e.x - 60 && R.x0 < e.x + 60) { freezeActor(a, 70); damageActor(a, 4); mkWord('꽁꽁!', a.x, a.y - 160, false); } });
      blocksIn(e.x, G - 100, 70, e.team).forEach(function (b) { freezeBlock(b, 360); hitBlock(b, 10, b.position.x, b.position.y, '#bfe9ff'); });
      sfx('freeze', 0);
    }
    return e.t < e.warn + 30;
  },
  vortex: function (e, dt) {
    S.actors.forEach(function (a) {
      if (a.team === e.team || a.dead || a.isKing) return; var c = actorCenter(a), dx = e.x - c.x;
      if (Math.abs(dx) < 260 && Math.abs(c.y - e.y) < 200) {
        if (a.rag) a.rag.parts.forEach(function (p) { var v = getV(p); Body.setVelocity(p, { x: v.x + sgn(dx) * 0.4, y: v.y - 0.1 }); });
        else if (a.state !== 'frozen') Body.setVelocity(a.body, { x: getV(a.body).x + sgn(dx) * 1.6, y: getV(a.body).y });
        if (Math.floor(e.t) % 15 === 0 && Math.abs(dx) < 90) { damageActor(a, 1.6); a.flash = 4; }
      }
    });
    if (Math.floor(e.t) === 60) blocksIn(e.x, e.y, 120, -1).forEach(function (b) { freezeBlock(b, 400); });
    if (Math.floor(e.t) === e.life - 2 && !e.end) { e.end = true; foesIn(e.team, e.x, e.y, 110).forEach(function (a) { freezeActor(a, 60); }); }
    return e.t < e.life;
  },
  glacier: function (e, dt) {
    if (e.t < 40) { var k = foeKing(e.team); e.x = lerp(e.x, k.rag ? k.rag.segs[0].position.x : k.x, 0.05); return true; }
    e.vy += 0.9 * dt; e.y += e.vy * dt;
    var gy = floorY(e.x, -200);
    if (e.y + 70 >= gy) {
      blocksIn(e.x, gy - 80, 150, -1).forEach(function (b) { freezeBlock(b, 600); });
      explode(e.x, gy - 40, 230, { blockDmg: 120, actorDmg: 30, push: 18, team: e.team, ragR: 170, word: '콰직', color: '#bfe9ff' });
      foesIn(e.team, e.x, gy - 80, 200).forEach(function (a) { freezeActor(a, 80); });
      for (var i = 0; i < 24; i++) S.parts.push({ k: 'chip', x: e.x + rnd(-80, 80), y: gy - 60, vx: rnd(-9, 9), vy: rnd(-12, -3), life: 30, max: 30, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(8, 16), c: '#cfeeff' });
      return false;
    }
    return true;
  },
  sigil: function (e, dt) {
    var k = foeKing(e.team);
    if (e.t < 60) { e.x = lerp(e.x, k.rag ? k.rag.segs[0].position.x : k.x, 0.05); return true; }
    if (!e.boom) {
      e.boom = true; var gy = floorY(e.x, -200);
      explode(e.x, gy - 120, 230, { blockDmg: 110, actorDmg: 32, push: 18, team: e.team, ragR: 170, word: '콰광!', color: '#e8321e' });
      blocksIn(e.x, gy - 120, 200, -1).forEach(function (b) { if (b.gd.mat === 'wood' && !b.gd.dead) b.gd.burn = Math.max(b.gd.burn || 0, 300); });
    }
    return e.t < 76;
  }
});
// vspike를 수정 가시로도 쓰기
(function () {
  var old = UPD2.vspike;
  UPD2.vspike = function (e, dt) {
    if (e.crystal && e.t >= e.warn && !e.hit) { e.hit = true; strikeUp(e.team, e.x, 26, { dmg: 7, kb: 2, launch: -11, hs: 18, stop: 6, word: '콰직', sfx: 'spike', color: '#ffffff' }, [26, 14], 260); return true; }
    if (e.crystal) return e.t < e.warn + 20;
    return old(e, dt);
  };
  var oldD = DRW2.vspike;
  DRW2.vspike = function (g, e) {
    if (!e.crystal) return oldD(g, e);
    var gy = floorY(e.x, -100), q = e.t - e.warn, h = 170 * Math.min(1, q / 4) * (q > 12 ? Math.max(0, 1 - (q - 12) / 8) : 1);
    g.fillStyle(0xffffff, 1); g.fillTriangle(e.x - 18, gy, e.x + 18, gy, e.x, gy - h); g.lineStyle(3, 0x111111, 1); g.strokeTriangle(e.x - 18, gy, e.x + 18, gy, e.x, gy - h);
    g.lineStyle(1, 0x111111, 1); g.lineBetween(e.x, gy, e.x, gy - h * 0.9);
  };
})();
Object.assign(DRW2, {
  rclone: function (g, e) {
    if (e.t < 0) return;
    var pose = PO[e.pose || 'IDLE'] || PO.IDLE, y = e.mode === 'drop' ? e.y : G, a = e.mode === 'ally' ? Math.min(1, (e.life - e.t) / 30) : Math.min(1, (e.life - e.t) / 10);
    var pts = figPts(pose, e.x, y, K, e.dir);
    drawStick(g, pts, '#8ad8f6', Math.max(3, 7 * K), 28 * K, 0.75 * a);
  },
  rrock: function (g, e) {
    var c = Math.cos(e.rot), s = Math.sin(e.rot), pts = [[-18, -10], [-4, -20], [16, -12], [20, 6], [4, 18], [-16, 12]].map(function (p) { return { x: e.x + p[0] * c - p[1] * s, y: e.y + p[0] * s + p[1] * c }; });
    g.fillStyle(0x9a948a, 1); g.fillPoints(pts, true); g.lineStyle(3, 0x111111, 1); g.strokePoints(pts, true, true);
  },
  aknife: function (g, e) { var c = Math.cos(e.rot), s = Math.sin(e.rot); g.lineStyle(4, 0xdddddd, 1); g.lineBetween(e.x - c * 14, e.y - s * 14, e.x + c * 14, e.y + s * 14); g.lineStyle(4, 0x111111, 1); g.lineBetween(e.x - c * 14, e.y - s * 14, e.x - c * 6, e.y - s * 6); },
  arain: function (g, e) {
    if (e.t < 0) return;
    if (e.crystal) { g.fillStyle(0xffffff, 1); g.fillTriangle(e.x - 7, e.y - 26, e.x + 7, e.y - 26, e.x, e.y + 8); g.lineStyle(2, 0x111111, 1); g.strokeTriangle(e.x - 7, e.y - 26, e.x + 7, e.y - 26, e.x, e.y + 8); return; }
    g.lineStyle(4, 0xdddddd, 1); g.lineBetween(e.x, e.y - 14, e.x, e.y + 12); g.lineStyle(5, 0x111111, 1); g.lineBetween(e.x, e.y - 22, e.x, e.y - 12); g.lineBetween(e.x - 6, e.y - 12, e.x + 6, e.y - 12);
    var gy = floorY(e.x, e.y); g.lineStyle(2, 0xff3a1e, 0.5); g.strokeCircle(e.x, gy - 4, 12);
  },
  amini: function () {},
  mbullet: function (g, e) { g.lineStyle(3, 0xffe98a, 1); g.lineBetween(e.x, e.y, e.x - sgn(e.vx) * 22, e.y - e.vy * 0.8); },
  fireball: function (g, e) {
    for (var i = e.trail.length - 1; i >= 0; i--) { g.fillStyle(0xff7a1e, 0.2 * (1 - i / e.trail.length)); g.fillCircle(e.trail[i][0], e.trail[i][1], e.r * (1 - i * 0.1)); }
    g.fillStyle(0xff5a1e, 0.5); g.fillCircle(e.x, e.y, e.r + 6 + Math.sin(e.t * 0.8) * 3); g.fillStyle(0xffd23c, 1); g.fillCircle(e.x, e.y, e.r * 0.7);
  },
  shard: function (g, e) { if (e.t < 0) return; var d = sgn(e.vx); g.fillStyle(0xffffff, 1); g.fillTriangle(e.x + d * 16, e.y, e.x - d * 12, e.y - 7, e.x - d * 12, e.y + 7); g.lineStyle(2, 0x111111, 1); g.strokeTriangle(e.x + d * 16, e.y, e.x - d * 12, e.y - 7, e.x - d * 12, e.y + 7); },
  cspikes: function () {},
  cloud: function (g, e) { var a = Math.min(1, e.t / 15) * (e.t > 120 ? Math.max(0, 1 - (e.t - 120) / 20) : 1); g.fillStyle(0x4a4a5a, 0.8 * a); [[-200, 0, 90], [-80, -20, 110], [60, 0, 100], [190, -10, 90]].forEach(function (c) { g.fillCircle(e.x + c[0], 60 + c[1], c[2]); }); },
  javelin: function (g, e) {
    var a = Math.atan2(e.vy, e.vx), c = Math.cos(a), s = Math.sin(a);
    g.lineStyle(5, 0x0a2a6e, 1); g.lineBetween(e.x - c * 50, e.y - s * 50, e.x + c * 30, e.y + s * 30); g.lineStyle(3, 0x6fb4e8, 1); g.lineBetween(e.x - c * 50, e.y - s * 50, e.x + c * 30, e.y + s * 30);
    g.fillStyle(0xdff4ff, 1); g.fillTriangle(e.x + c * 46, e.y + s * 46, e.x + c * 28 - s * 7, e.y + s * 28 + c * 7, e.x + c * 28 + s * 7, e.y + s * 28 - c * 7);
  },
  cage: function (g, e) {
    var gy = floorY(e.x, -100);
    if (e.t < e.warn) { g.lineStyle(3, 0x8fd0ff, 0.6); g.strokeRect(e.x - 50, gy - 190, 100, 190); return; }
    var a = 1 - (e.t - e.warn) / 30;
    g.fillStyle(0xbfe9ff, 0.35 * a); g.fillRect(e.x - 50, gy - 190, 100, 190); g.lineStyle(4, 0x2f8fe0, a);
    for (var i = 0; i <= 4; i++) g.lineBetween(e.x - 50 + i * 25, gy - 190, e.x - 50 + i * 25, gy);
    g.strokeRect(e.x - 50, gy - 190, 100, 190);
  },
  vortex: function (g, e) {
    var a = Math.min(1, e.t / 10, (e.life - e.t) / 15);
    for (var i = 0; i < 4; i++) { g.lineStyle(4, i % 2 ? 0xffffff : 0x8fd0ff, 0.6 * a); g.strokeEllipse(e.x, e.y - i * 30 + 40, 220 - i * 40 + Math.sin(e.t * 0.4 + i) * 20, 50 - i * 6); }
  },
  glacier: function (g, e) {
    var gy = floorY(e.x, -200);
    if (e.t < 40) { g.lineStyle(4, 0x2f8fe0, 0.6); g.strokeCircle(e.x, gy - 30, 90); }
    var pts = [[-110, -60], [-40, -90], [70, -80], [120, -10], [80, 70], [-60, 80], [-120, 20]].map(function (p) { return { x: e.x + p[0], y: e.y + p[1] }; });
    g.fillStyle(0xcfeeff, 1); g.fillPoints(pts, true); g.lineStyle(5, 0x0a4a9a, 1); g.strokePoints(pts, true, true);
    g.lineStyle(2, 0xffffff, 1); g.lineBetween(e.x - 60, e.y - 40, e.x + 20, e.y + 30);
  },
  sigil: function (g, e) {
    var a = Math.min(1, e.t / 12) * (e.t > 60 ? Math.max(0, 1 - (e.t - 60) / 16) : 1), r = 150 + Math.sin(e.t * 0.3) * 6;
    g.lineStyle(8, 0xe8321e, a); g.strokeCircle(e.x, e.y, r); g.lineStyle(3, 0xe8321e, a); g.strokeCircle(e.x, e.y, r + 20);
    g.fillStyle(0xe8321e, 0.15 * a); g.fillCircle(e.x, e.y, r);
    g.fillStyle(0xffffff, a); g.fillEllipse(e.x, e.y, 120, 50); g.fillStyle(0xe8321e, a); g.fillCircle(e.x, e.y, 22); g.fillStyle(0x111111, a); g.fillCircle(e.x, e.y, 9);
    for (var i = 0; i < 6; i++) { var an = e.t * 0.05 + i * Math.PI / 3; g.lineStyle(4, 0xe8321e, a); g.lineBetween(e.x + Math.cos(an) * r, e.y + Math.sin(an) * r, e.x + Math.cos(an + 2) * r, e.y + Math.sin(an + 2) * r); }
  }
});
// 3차 생김새·무기
function drawLook3(g, a, pts, k, alpha) {
  var L = a.def.look, hx = pts[4], hy = pts[5], f = a.facing, s = k;
  if (L === 'replica') {
    g.lineStyle(7 * s, 0xe8321e, alpha); g.lineBetween(hx - 29 * s, hy - 10 * s, hx + 29 * s, hy - 10 * s);
    g.lineStyle(4 * s, 0xffd23c, alpha); g.lineBetween(hx - f * 28 * s, hy - 10 * s, hx - f * 60 * s, hy + (2 + Math.sin((S ? S.frame : 0) * 0.3) * 6) * s);
  } else if (L === 'assassin') {
    g.fillStyle(0x141418, alpha); g.fillCircle(hx, hy, 30 * s);
    g.fillStyle(0xff3a3a, alpha); g.fillRect(hx - 30 * s, hy - 6 * s, 60 * s, 10 * s);
    g.fillStyle(0xffffff, alpha); g.fillRect(hx + f * 6 * s - 4 * s, hy - 4 * s, 8 * s, 4 * s);
  }
  var mv = a.state === 'attack' ? a.move : null;
  if (!mv || a.rag) return;
  var ex = pts[6], ey = pts[7], wx = pts[8], wy = pts[9], dx = wx - ex, dy = wy - ey, LL = Math.hypot(dx, dy) || 1; dx /= LL; dy /= LL;
  if (mv.knife && a.mf >= mv.knife[0] && a.mf < mv.knife[1]) { g.lineStyle(5 * s, 0xdddddd, alpha); g.lineBetween(wx, wy, wx + dx * 44 * s, wy + dy * 44 * s); g.lineStyle(6 * s, 0x111111, alpha); g.lineBetween(wx - dx * 8 * s, wy - dy * 8 * s, wx + dx * 6 * s, wy + dy * 6 * s); }
  if (L !== 'gambler' && mv.gun && a.mf >= mv.gun[0] && a.mf < mv.gun[1]) { g.lineStyle(9 * s, 0x2a2a30, alpha); g.lineBetween(wx, wy, wx + dx * 46 * s, wy + dy * 46 * s); g.lineStyle(7 * s, 0x2a2a30, alpha); g.lineBetween(wx, wy, wx - dy * 18 * s * f, wy + dx * 18 * s * f); }
  if (mv.mini && a.mf >= mv.mini[0] && a.mf < mv.mini[1]) {
    g.lineStyle(16 * s, 0x2a2a30, alpha); g.lineBetween(wx - dx * 20 * s, wy - dy * 20 * s, wx + dx * 90 * s, wy + dy * 90 * s);
    g.lineStyle(4 * s, 0x6a6a76, alpha); g.lineBetween(wx, wy - 4 * s, wx + dx * 90 * s, wy + dy * 90 * s - 4 * s);
  }
}
