// v1 game.js 에서 옮겨 온 모듈 (Phaser 버전에 맞게 정리)
import { noise, sfx, tone } from '../core/audio.js';
import { GROUND, WALL_L, WALL_R } from '../core/const.js';
import { clamp, rnd, sgn } from '../core/util.js';
import { P_TREE, P_VSPIKE } from '../data/characters.js';
import { PROJ_T } from './ai.js';
import { skillSfx } from '../chars/roster.js';
import { floorAtX, makeFighter } from './fighter.js';
import { game } from './state.js';

export function countEnts(type, owner) { var n = 0; game.ents.forEach(function (e) { if (e.type === type && e.owner === owner && !e.dead) n++; }); return n; }
// 새 기술 종류(설치·순간이동·반사막·분신·자기 강화)는 charx.js 가 채운다
export var CSKILL_EXT = {};
export function countSkill(owner, slot) { var n = 0; game.ents.forEach(function (e) { if (e.type === 'cskill' && e.owner === owner && e.slot === slot && !e.dead) n++; }); return n; }
export var SPAWN = {
  grenade: function (f) {
    var p = Math.min(1, (f.chargeT || 0) / 60), dir = f.facing, k = f.sc;
    f.grenade = null;
    game.ents.push({ type: 'grenade', owner: f.idx, x: f.x + dir * 60 * k, y: f.y - 290 * k, vx: dir * (6 + 16 * p), vy: -(9 + 8 * p), t: 0, fuse: 180, rot: 0 });
    sfx('whoosh');
  },
  // 캐릭터 편집기로 만든 기술
  cskill: function (f, o) {
    var mv = f.move, sk = mv && mv.cs; if (!sk) return;
    if (CSKILL_EXT[sk.kind]) { sfx(skillSfx(sk)[0]); CSKILL_EXT[sk.kind](f, sk, mv); return; }
    o = oppOf(f.idx); sfx(skillSfx(sk)[0]);
    var n = sk.count, r = sk.size * f.sc, base = { type: 'cskill', owner: f.idx, slot: mv.slot, sk: sk, kind: sk.kind, r: r, t: 0, hit: false, dir: f.facing };
    for (var i = 0; i < n; i++) {
      var e = Object.assign({}, base);
      if (sk.kind === 'shot') {
        var y = f.y - 255 * f.sc + (sk.path === 'straight' && n > 1 ? (i - (n - 1) / 2) * r * 1.6 : 0);
        Object.assign(e, { x: f.x + f.facing * 120 * f.sc, y: y, y0: y, vx: sk.speed * f.facing, vy: sk.path === 'arc' ? -11 - i * 2.5 : 0, delay: sk.path === 'straight' ? i * 5 : i * 8, life: 170, trail: [] });
      } else if (sk.kind === 'drop' || sk.kind === 'rise') {
        var tx = clamp(o.x + (i - (n - 1) / 2) * Math.max(120, r * 3.2), WALL_L + 30, WALL_R - 30);
        Object.assign(e, { x: tx, y: sk.kind === 'drop' ? -120 : floorAtX(tx), y0: floorAtX(tx), vy: 0, t: -i * 9 });
      } else {
        if (i > 0) break;
        Object.assign(e, { x: f.x, y: f.y - 170 * f.sc, rr: 0 });
      }
      game.ents.push(e);
    }
  },
  fireball: function (f) {
    game.ents.push({ type: 'fireball', owner: f.idx, x: f.x + f.facing * 125 * f.sc, y: f.y - 255 * f.sc, vx: 16 * f.facing, r: 24 * f.sc, life: 150, trail: [] });
    sfx('fire');
  },
  shards: function (f) {
    for (var i = 0; i < 2; i++)
      game.ents.push({ type: 'shard', owner: f.idx, x: f.x + f.facing * 110 * f.sc, y: f.y - (262 + (i === 1 ? 24 : -4)) * f.sc, vx: 21 * f.facing, delay: i * 6, rot: i, size: 28 * f.sc });
  },
  spikes: function (f) {
    game.ents.push({ type: 'spikewave', owner: f.idx, x0: f.x, dir: f.facing, t: 0, n: 0, grp: { done: false } });
  },
  shield: function (f) {
    game.ents.forEach(function (e) { if (e.type === 'shield' && e.owner === f.idx) e.life = 0; });
    game.ents.push({ type: 'shield', owner: f.idx, x: clamp(f.x + f.facing * 135, WALL_L + 30, WALL_R - 30), dir: f.facing, life: 200, hp: 3, t: 0 });
    sfx('shield');
  },
  drone: function (f) {
    game.ents.push({ type: 'drone', owner: f.idx, x: f.x + f.facing * 90 * f.sc, y: f.y - 260 * f.sc, t: 0, shots: 0, dir: f.facing });
    tone('square', 500, 900, 0.15, 0.08);
  },
  mine: function (f) {
    var mx = clamp(f.x + f.facing * 170 * f.sc, WALL_L + 30, WALL_R - 30);
    game.ents.push({ type: 'mine', owner: f.idx, x: f.x + f.facing * 50, sx: f.x + f.facing * 50, tx: mx, y: f.y - 40, sy: f.y - 40, ty: floorAtX(mx), t: 0 });
    tone('square', 300, 200, 0.1, 0.08);
  },
  orbital: function (f) {
    game.ents.push({ type: 'orbital', owner: f.idx, cine: true, t: 0, x: oppOf(f.idx).x, n: 0 });
    tone('sine', 900, 1500, 0.6, 0.1);
  },
  ballbolt: function (f) {
    game.ents.push({ type: 'ballbolt', owner: f.idx, x: f.x + f.facing * 110 * f.sc, y: f.y - 250 * f.sc, y0: f.y - 250 * f.sc, vx: 18 * f.facing, t: 0, r: 20 * f.sc });
    sfx('zap');
  },
  thunder: function (f) {
    var o = oppOf(f.idx);
    game.ents.push({ type: 'thunder', owner: f.idx, x: clamp(o.x, WALL_L + 30, WALL_R - 30), t: 0, hit: false });
    tone('sine', 120, 90, 0.5, 0.15);
  },
  storm: function (f) {
    game.ents.push({ type: 'storm', owner: f.idx, cine: true, t: 0, x: oppOf(f.idx).x, n: 0 });
    sfx('rumble');
  },
  net: function (f) {
    var ct = f.chargeT || 0, tx = clamp(f.x + f.facing * (220 + ct / 60 * 680) * f.sc, WALL_L + 50, WALL_R - 50);
    game.ents.push({ type: 'net', owner: f.idx, x: tx, x0: f.x + f.facing * 60, y0: f.y - 260 * f.sc, t: 0, life: 22 + 120, bulge: 0, inside: false });
    f.chargeT = null; sfx('whoosh');
  },
  vspike: function (f) {
    var o = oppOf(f.idx);
    game.ents.push({ type: 'vspike', owner: f.idx, x: clamp(o.x, WALL_L + 30, WALL_R - 30), t: 0, h: 230, p: P_VSPIKE, hit: false, delay: 14 });
  },
  tree: function (f) {
    var o = oppOf(f.idx), dx = o.x - f.x, tx = Math.abs(dx) <= 620 ? o.x : f.x + sgn(dx) * 620;
    game.ents.push({ type: 'tree', owner: f.idx, x: clamp(tx, WALL_L + 40, WALL_R - 40), t: 0, h: 270, p: P_TREE, hit: false });
  },
  wrath: function (f) {
    var o = oppOf(f.idx);
    game.ents.push({ type: 'wrath', owner: f.idx, cine: true, t: 0, x0: o.x, ph: 'wait', pt: 0 });
    for (var i = 0; i < 24; i++) game.parts.push({ k: 'flame', x: f.x + rnd(-200, 200), y: f.y - rnd(0, 400), vx: rnd(-1, 1), vy: rnd(-3, -1), life: 40, max: 40, s: rnd(6, 12), c: '#7ed84a' });
  },
  forest: function (f) {
    game.ents.push({ type: 'forest', owner: f.idx, cine: true, t: 0, n: 0, x0: f.x, dir: f.facing });
    for (var i = 0; i < 24; i++) game.parts.push({ k: 'flame', x: f.x + rnd(-200, 200), y: f.y - rnd(0, 400), vx: rnd(-1, 1), vy: rnd(-3, -1), life: 40, max: 40, s: rnd(6, 12), c: '#7ed84a' });
  },
  javelin: function (f) {
    game.ents.push({ type: 'javelin', owner: f.idx, x: f.x + f.facing * 90 * f.sc, y: f.y - 270 * f.sc, vx: 26 * f.facing });
    sfx('whoosh');
  },
  cage: function (f) {
    var o = oppOf(f.idx);
    game.ents.push({ type: 'cage', owner: f.idx, x: clamp(o.x, WALL_L + 40, WALL_R - 40), t: 0 });
    tone('sine', 1200, 1800, 0.25, 0.15);
  },
  vortex: function (f) {
    game.ents.push({ type: 'vortex', owner: f.idx, x: f.x + f.facing * 170, y: GROUND - 170, vx: 5 * f.facing, t: 0, hits: 0 });
    noise(1.4, 0.35, 'bandpass', 300, 900, 2, 0, 0.2);
  },
  glacier: function (f) {
    var o = oppOf(f.idx);
    game.ents.push({ type: 'glacier', owner: f.idx, cine: true, t: 0, x: o.x, py: -900, pvy: 0, phit: false, landed: false });
    tone('sine', 1500, 2400, 0.8, 0.12);
  },
  sigil: function (f) { game.ents.push({ type: 'sigil', owner: f.idx, t: 0, cine: true, x: f.x, y: f.y - 300, dir: f.facing, hits: 0 }); },
  cloud: function (f) {
    var o = oppOf(f.idx);
    game.ents.push({ type: 'cloud', owner: f.idx, t: 0, cine: true, x: o.x, y: 170 });
    sfx('rumble');
  }
};
let DUMMY = null;
export function dummyF() { if (!DUMMY) { DUMMY = makeFighter(9, 'orange'); DUMMY.dummy = true; } DUMMY.x = -9000; DUMMY.y = GROUND; DUMMY.state = 'idle'; return DUMMY; }
export function allF() { return game.wave ? game.f.concat(game.mobs) : game.minions && game.minions.length ? game.f.concat(game.minions) : game.f; }
export function nearestMob(x, y) {
  var best = null, bd = 1e9;
  game.mobs.forEach(function (m) { if (m.mobDead) return; var d = Math.abs(m.x - x) + Math.abs((m.y - 150 * m.sc) - y) * 0.5; if (d < bd) { bd = d; best = m; } });
  return best;
}
export function oppOf(i) {
  if (!game.wave) return game.f[1 - i];
  var f = game.f[i]; if (!f) return dummyF();
  return nearestMob(f.x, f.y - 150) || dummyF();
}
export function enemyOf(e) {
  if (!game.wave) {
    var opp = game.f[1 - e.owner];
    // 래플리커 분신(AI)이 있으면 발사체는 더 가까운 쪽을 맞힌다
    if (game.minions && game.minions.length && e.x != null && PROJ_T.indexOf(e.type) >= 0) {
      var best = opp, bd = opp ? Math.abs(opp.x - e.x) : 1e9;
      game.minions.forEach(function (m) { if (m.team === e.owner || m.minionDead) return; var d = Math.abs(m.x - e.x); if (d < bd) { bd = d; best = m; } });
      return best;
    }
    return opp;
  }
  if (PROJ_T.indexOf(e.type) >= 0) return nearestMob(e.x, e.y != null ? e.y : GROUND - 200) || dummyF();
  if (e._tgt && game.mobs.indexOf(e._tgt) >= 0) return e._tgt;
  var o = game.f[e.owner], t = nearestMob(e.x != null ? e.x : o.x, o ? o.y - 150 : GROUND - 150);
  if (t) { e._tgt = t; return t; }
  return dummyF();
}
