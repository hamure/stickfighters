// v1 game.js 에서 옮겨 온 모듈 (Phaser 버전에 맞게 정리)
import { sfx, tone } from '../core/audio.js';
import { GROUND, H, W, WALL_L, WALL_R } from '../core/const.js';
import { circleRect, clamp, ease, lerp, rectHit, rnd, sgn } from '../core/util.js';
import { P_MBEAM2, P_FRAG, P_GREN, NET_H, NET_HALF, POISON_T, P_BALL, P_BULLET, P_BULLET6, P_BULLET_KB, P_CAGE, P_CRYSTAL, P_CRYSTAL_F, P_FIREBALL, P_FSPIKE, P_FTREE, P_ICESPEAR, P_JAV, P_LASER, P_LASER_F, P_MBEAM, P_MINE, P_ORB, P_ORB_F, P_PILLAR, P_SHARD, P_SPIKE, P_STORM, P_STORM_F, P_THUNDER, P_VORTEX } from '../data/characters.js';
import { mobKill, mobShieldHit, resolveHit } from './combat.js';
import { floorAtX, floorOf, grounded, hurtbox, isInvul, setState } from './fighter.js';
import { burst, fxHit, mkWord, shatter } from './fx.js';
import { allF, enemyOf } from './spawn.js';
import { game } from './state.js';
import { skillHit, skillSfx } from '../chars/roster.js';
import { koStart } from './world.js';
import { cloneReflect } from './replica.js';
import { WALL_HW, wallHit, wallRect, wallStopsProj, walls } from './wall.js';

export function projBlockedByShield(e, rad) {
  for (var i = 0; i < game.ents.length; i++) {
    var s = game.ents[i];
    if (s.type === 'shield' && !s.dead && s.owner !== e.owner && Math.abs(e.x - s.x) < 40 + rad && e.y > GROUND - 340) {
      s.hp--; s.hitT = 8; burst(e.x, e.y, 10, '#888'); sfx('block'); return true;
    }
  }
  return false;
}
export function projClash(e, rad) {
  for (var i = 0; i < game.ents.length; i++) {
    var p = game.ents[i];
    if (p === e || p.dead || p.owner === e.owner || (p.type !== 'rrock' && p.type !== 'hadoken' && p.type !== 'fwave' && p.type !== 'gshot' && p.type !== 'gcoin' && p.type !== 'fireball' && p.type !== 'shard' && p.type !== 'javelin' && p.type !== 'ballbolt' && p.type !== 'mbeam' && !(p.type === 'cskill' && p.kind === 'shot')) || p.delay > 0) continue;
    var pr = p.type === 'fireball' || p.type === 'hadoken' || p.type === 'cskill' ? p.r : 18;
    if (Math.abs(p.x - e.x) < pr + rad && Math.abs(p.y - e.y) < pr + rad) {
      p.dead = true; burst((p.x + e.x) / 2, (p.y + e.y) / 2, 14, '#ffb020'); sfx('crunch'); return true;
    }
  }
  return false;
}
export function boltFx(x1, y1, x2, y2, w) { game.ents.push({ type: 'boltfx', owner: -1, x1: x1, y1: y1, x2: x2, y2: y2, t: 0, max: 10, w: w || 7, seed: Math.floor(rnd(1, 99999)) }); }
export function beamFx(x, w, max) { game.ents.push({ type: 'beamfx', owner: -1, x: x, y2: floorAtX(x), w: w, t: 0, max: max || 12 }); }
export function netStuck(e, rad) {
  if (e.stuck > 0) {
    e.stuck--; e.x += sgn(e.vx0) * 3;
    if (e.stuck === 0) { e.x -= sgn(e.vx0) * 30; e.vx = -e.vx0 * 2 / 3; e.owner = e.netOwner; if (e.trail) e.trail = []; sfx('boing'); }
    return true;
  }
  if (wallStopsProj(e, rad)) return true;
  if (cloneReflect(e, rad)) return false;
  if (e.reflected) return false;
  for (var i = 0; i < game.ents.length; i++) {
    var n = game.ents[i];
    if (n.type !== 'net' || n.dead || n.t < 22 || n.owner === e.owner) continue;
    if (Math.abs(e.x - n.x) < NET_HALF + rad && e.y > GROUND - NET_H - 60 - rad && e.y < GROUND) {
      e.reflected = true; e.stuck = 10; e.vx0 = e.vx; e.netOwner = n.owner; e.x = n.x - sgn(e.vx) * (NET_HALF + rad);
      n.bulge = 14; n.bulgeDir = sgn(e.vx); n.bulgeY = e.y;
      game.words.push(mkWord('띠용!', n.x, e.y - 120, false));
      return true;
    }
  }
  return false;
}
export function poison(f) {
  f.poisonT = POISON_T;
  game.words.push(mkWord('독!', f.x, f.y - 380 * f.sc, false)); tone('sawtooth', 300, 140, 0.25, 0.12);
}
function skillTry(e, hitTest, hx, hy) {
  var d = enemyOf(e), hb = hurtbox(d);
  if (!hb || !hitTest(hb)) return false;
  if (!e.P) e.P = skillHit(e.sk);
  var r = resolveHit(game.f[e.owner], d, e.P, e.kind === 'burst' ? e.x : hx, hx, hy);
  if (r === 'none') return false;
  return true;
}
// 수류탄: 손에서 떨어진 뒤 3초 후 폭발. 폭발(스틱맨 3명 폭) + 양옆 1명 폭은 파편(1/3 데미지). 던진 사람과 그 편도 맞는다
var GREN_CORE = 135, GREN_FRAG = 90;
function grenadeBoom(e) {
  e.dead = true;
  var o = game.f[e.owner] || game.f[0], gx = e.x, gy = e.y;
  game.ents.push({ type: 'gboom', x: gx, y: gy, t: 0 });
  game.shake = Math.max(game.shake, 26); game.flash = 3; game.hitstop = Math.max(game.hitstop, 6);
  sfx('boom'); sfx('crunch');
  burst(gx, gy - 40, 30, '#ffb41e');
  for (var i = 0; i < 18; i++) game.parts.push({ k: 'chip', x: gx + rnd(-30, 30), y: gy - rnd(10, 60), vx: rnd(-16, 16), vy: rnd(-18, -4), life: 34, max: 34, rot: rnd(0, 6), sp: rnd(-0.4, 0.4), s: rnd(6, 12), c: '#3a3a2a' });
  for (var j = 0; j < 14; j++) game.parts.push({ k: 'dust', x: gx + rnd(-GREN_CORE, GREN_CORE), y: gy - rnd(0, 40), vx: rnd(-4, 4), vy: rnd(-4, 0), life: 30, max: 30, s: rnd(1.2, 2) });
  walls().forEach(function (w) { if (Math.abs(w.x - gx) < GREN_CORE + GREN_FRAG + WALL_HW) wallHit(w, w.x, gy - 60); });
  var targets = allF().filter(function (d) { return d && !d.dummy && !(d.mob && d.mobDead) && !d.minionDead; });
  targets.forEach(function (d) {
    var hb = hurtbox(d); if (!hb) return;
    if (hb[1] > gy + 60 || hb[1] + hb[3] < gy - 300) return;
    var l = hb[0], r = hb[0] + hb[2], hy = hb[1] + hb[3] * 0.45;
    var core = r > gx - GREN_CORE && l < gx + GREN_CORE, frag = r > gx - GREN_CORE - GREN_FRAG && l < gx + GREN_CORE + GREN_FRAG;
    if (core) resolveHit(o, d, P_GREN, gx, clamp(gx, l, r), hy);
    else if (frag) resolveHit(o, d, P_FRAG, gx, clamp(gx, l, r), hy);
  });
}
export var UPD = {
  grenade: function (e) {
    e.t++;
    e.vy += 0.55; e.x += e.vx; e.y += e.vy; e.rot += e.vx * 0.03;
    if (e.x < WALL_L - 40) { e.x = WALL_L - 40; e.vx = Math.abs(e.vx) * 0.6; }
    if (e.x > WALL_R + 40) { e.x = WALL_R + 40; e.vx = -Math.abs(e.vx) * 0.6; }
    walls().forEach(function (w) { var r = wallRect(w); if (e.x > r[0] - 12 && e.x < r[0] + r[2] + 12 && e.y > r[1] - 12) { e.x = e.vx > 0 ? r[0] - 13 : r[0] + r[2] + 13; e.vx = -e.vx * 0.5; sfx('clang'); } });
    var fl = floorAtX(e.x);
    if (e.y >= fl - 10 && e.vy > 0) {
      e.y = fl - 10;
      if (e.vy > 3) sfx('land');
      e.vy = -e.vy * 0.38; e.vx *= 0.65; if (Math.abs(e.vy) < 2) e.vy = 0; if (Math.abs(e.vx) < 0.3) e.vx = 0;
    }
    if (e.t === 120 || e.t === 150) tone('square', 1200, 1200, 0.05, 0.08);
    if (e.t > 150 && e.t % 6 === 0) tone('square', 1500, 1500, 0.03, 0.06);
    if (e.t >= e.fuse) grenadeBoom(e);
  },
  gboom: function (e) { if (++e.t > 26) e.dead = true; },
  cskill: function (e) {
    var sk = e.sk, own = game.f[e.owner];
    if (e.kind === 'shot') {
      if (e.delay > 0) { e.delay--; if (own && e.delay === 0) { e.x = own.x + own.facing * 120 * own.sc; } return; }
      if (netStuck(e, e.r)) return;
      e.trail.unshift([e.x, e.y]); if (e.trail.length > 6) e.trail.pop();
      e.t++; e.x += e.vx; e.life--;
      if (sk.path === 'arc') { e.vy += 0.55; e.y += e.vy; if (e.vy > 0 && e.y >= floorAtX(e.x) - e.r * 0.5) { burst(e.x, e.y, 14, sk.color); sfx('boom_s'); e.dead = true; return; } }
      else if (sk.path === 'wave') e.y = e.y0 + Math.sin(e.t * 0.17) * 48;
      if (e.life <= 0 || e.x < -80 || e.x > W + 80) { e.dead = true; return; }
      if (projBlockedByShield(e, e.r) || projClash(e, e.r)) { e.dead = true; return; }
      if (skillTry(e, function (hb) { return circleRect(e.x, e.y, e.r, hb); }, e.x, e.y)) { e.dead = true; burst(e.x, e.y, 16, sk.color); }
    } else if (e.kind === 'drop') {
      e.t++; if (e.t <= 0) return;
      if (e.t === 1) e.y0 = floorAtX(e.x);
      if (e.t < 26) return;
      e.vy = Math.min(46, e.vy + 4); e.y += e.vy;
      if (!e.hit && skillTry(e, function (hb) { return circleRect(e.x, e.y, e.r * 1.1, hb); }, e.x, e.y)) e.hit = true;
      if (e.y >= e.y0 - e.r * 0.3) { burst(e.x, e.y0 - 10, 20, sk.color); game.shake = Math.max(game.shake, 8); sfx('boom_s'); e.dead = true; }
    } else if (e.kind === 'rise') {
      e.t++; if (e.t <= 0) return;
      if (e.t === 1) e.y0 = floorAtX(e.x);
      var H0 = Math.max(150, e.r * 6.5), g = e.t < 24 ? 0 : e.t < 31 ? (e.t - 24) / 7 : e.t < 50 ? 1 : Math.max(0, 1 - (e.t - 50) / 8);
      if (e.t === 24) { sfx(skillSfx(sk)[1]); game.shake = Math.max(game.shake, 7); }
      e.g = g; e.h = H0 * g; e.y = e.y0 - e.h;
      if (g > 0.35 && !e.hit && e.t < 50) {
        var hw = Math.max(34, e.r * 1.1);
        if (skillTry(e, function (hb) { return rectHit([e.x - hw, e.y0 - e.h, hw * 2, e.h], hb); }, e.x, e.y0 - e.h * 0.6)) e.hit = true;
      }
      if (e.t > 58) e.dead = true;
    } else {
      e.t++;
      if (own) { e.x = own.x; e.y = own.y - 170 * own.sc; }
      e.rr = e.r * 4.2 * Math.min(1, e.t / 9);
      if (e.t === 2) game.shake = Math.max(game.shake, 8);
      if (!e.hit && e.t < 16 && skillTry(e, function (hb) { return circleRect(e.x, e.y, e.rr, hb); }, e.x, e.y)) e.hit = true;
      if (e.t > 24) e.dead = true;
    }
  },
  beamfx: function (e) { e.t++; if (e.t >= e.max) e.dead = true; },
  drone: function (e) {
    var f = game.f[e.owner], d = enemyOf(e); e.t++;
    if (e.t > 92) { e.y -= 14; e.x += e.dir * 6; if (e.y < -80) e.dead = true; return; }
    e.dir = d.x >= f.x ? 1 : -1;
    var tx = f.x - e.dir * 50 * f.sc, ty = f.y - 440 * f.sc + Math.sin(e.t * 0.15) * 12;
    e.x = lerp(e.x, tx, 0.14); e.y = lerp(e.y, ty, 0.14);
    if (e.t === 36 || e.t === 64) {
      var hx = d.x, hy = d.y - 190 * d.sc, dx = hx - e.x, dy = hy - e.y, L = Math.hypot(dx, dy) || 1;
      game.ents.push({ type: 'mbeam', owner: e.owner, x: e.x + dx / L * 30, y: e.y + dy / L * 30, vx: dx / L * 26, vy: dy / L * 26, t: 0, r: 13 });
      tone('square', 1500, 500, 0.1, 0.07); e.shots++;
    }
  },
  mbeam: function (e) {
    if (netStuck(e, e.r)) return;
    e.t++; e.x += e.vx; e.y += e.vy;
    if (e.x < -60 || e.x > W + 60 || e.y > GROUND - 4 || e.y < -60) { if (e.y > GROUND - 4) burst(e.x, GROUND - 6, 6, '#6af0ff'); e.dead = true; return; }
    if (projBlockedByShield(e, e.r) || projClash(e, e.r)) { e.dead = true; return; }
    var d = enemyOf(e), hb = hurtbox(d);
    if (hb && circleRect(e.x, e.y, e.r, hb)) { if (resolveHit(game.f[e.owner], d, P_MBEAM2, e.x, e.x, e.y) !== 'none') { e.dead = true; burst(e.x, e.y, 10, '#6af0ff'); } }
  },
  mine: function (e) {
    e.t++;
    if (e.t <= 12) { var q = e.t / 12; e.x = lerp(e.sx, e.tx, q); e.y = lerp(e.sy, e.ty, q) - Math.sin(q * Math.PI) * 70; if (e.t === 12) sfx('land'); return; }
    if (e.t > 12 + 240) { burst(e.x, e.y - 8, 8, '#8a90a0'); e.dead = true; return; }
    if (e.t < 12 + 20) return;
    var d = enemyOf(e);
    if (Math.abs(d.x - e.x) < 60 && Math.abs(d.y - e.y) < 12 && !isInvul(d) && d.state !== 'down' && d.state !== 'getup' && d.state !== 'ko') {
      for (var b = 0; b < 4; b++) boltFx(e.x, e.y - 6, d.x + rnd(-40, 40), d.y - rnd(80, 280), 5);
      game.shake = Math.max(game.shake, 8);
      resolveHit(game.f[e.owner], d, P_MINE, e.x, d.x, d.y - 150);
      burst(e.x, e.y - 8, 14, '#6af0ff'); e.dead = true;
    }
  },
  orbital: function (e) {
    var d = enemyOf(e); e.t++;
    if (e.t < 48) { e.x = lerp(e.x, d.x, 0.1); return; }
    var bt = e.t - 48;
    e.x = lerp(e.x, d.x, 0.07);
    if (bt % 7 === 0 && bt < 70) tone('sine', 1200, 1200, 0.04, 0.05);
    if (bt === 22 || bt === 38 || bt === 54) {
      var bx = e.x + rnd(-40, 40); e.n++;
      beamFx(bx, 46, 12); sfx('zap'); sfx('boom_s'); game.shake = Math.max(game.shake, 8); game.flash = 2;
      if (Math.abs(d.x - bx) < 80) resolveHit(game.f[e.owner], d, P_ORB, bx, d.x, d.y - 180);
    }
    if (bt === 82) {
      beamFx(e.x, 150, 22); game.flash = 6; game.shake = Math.max(game.shake, 24); sfx('boom'); sfx('zap');
      if (Math.abs(d.x - e.x) < 120) resolveHit(game.f[e.owner], d, P_ORB_F, e.x, d.x, d.y - 180);
      for (var i = 0; i < 14; i++) game.parts.push({ k: 'dust', x: e.x + rnd(-120, 120), y: floorAtX(e.x) - 10, vx: rnd(-6, 6), vy: rnd(-5, 0), life: 26, max: 26, s: rnd(1, 1.8) });
    }
    if (bt > 104) e.dead = true;
  },
  boltfx: function (e) { e.t++; if (e.t >= e.max) e.dead = true; },
  ballbolt: function (e) {
    if (netStuck(e, e.r)) return;
    e.t++; e.x += e.vx; e.y = e.y0 + Math.sin(e.t * 0.4) * 14;
    if (e.x < -60 || e.x > W + 60) { e.dead = true; return; }
    if (projBlockedByShield(e, e.r) || projClash(e, e.r)) { e.dead = true; return; }
    var d = enemyOf(e), hb = hurtbox(d);
    if (hb && circleRect(e.x, e.y, e.r, hb)) { if (resolveHit(game.f[e.owner], d, P_BALL, e.x, e.x, e.y) !== 'none') { e.dead = true; burst(e.x, e.y, 14, '#ffe23c'); } }
  },
  thunder: function (e) {
    e.t++;
    if (e.t === 18) {
      boltFx(e.x + rnd(-30, 30), -20, e.x, GROUND, 9); game.flash = 2; game.shake = Math.max(game.shake, 10); sfx('zap'); sfx('boom_s');
      var d = enemyOf(e);
      if (Math.abs(d.x - e.x) < 75 && !e.hit) { e.hit = true; resolveHit(game.f[e.owner], d, P_THUNDER, e.x, d.x, d.y - 180); }
      burst(e.x, GROUND - 8, 12, '#ffe23c');
    }
    if (e.t > 30) e.dead = true;
  },
  storm: function (e) {
    var d = enemyOf(e); e.t++;
    if (e.t < 48) { e.x = lerp(e.x, d.x, 0.1); return; }
    var bt = e.t - 48;
    e.x = lerp(e.x, d.x, 0.08);
    if (bt % 8 === 0 && e.n < 6) {
      var bx = e.x + rnd(-60, 60); e.n++;
      boltFx(bx + rnd(-40, 40), -20, bx, GROUND, 6); sfx('zap'); game.shake = Math.max(game.shake, 6);
      if (Math.abs(d.x - bx) < 85) resolveHit(game.f[e.owner], d, P_STORM, bx, d.x, d.y - 180);
    }
    if (bt === 54) {
      boltFx(e.x, -20, e.x, GROUND, 16); boltFx(e.x - 40, -20, e.x, GROUND, 8); game.flash = 5; game.shake = Math.max(game.shake, 22); sfx('boom');
      if (Math.abs(d.x - e.x) < 110) resolveHit(game.f[e.owner], d, P_STORM_F, e.x, d.x, d.y - 180);
    }
    if (bt > 72) e.dead = true;
  },
  net: function (e) {
    e.t++; e.life--; if (e.bulge > 0) e.bulge--;
    if (e.t === 16) { sfx('sprout'); burst(e.x, GROUND - 6, 8, '#7ed84a'); }
    if (e.life <= 0) { e.dead = true; return; }
    if (e.t < 22) return;
    var d = enemyOf(e), hb = hurtbox(d), over = false;
    if (hb && d.y > GROUND - NET_H + 40 && !(grounded(d) && floorOf(d) < GROUND - 1) && hb[0] < e.x + NET_HALF && hb[0] + hb[2] > e.x - NET_HALF) over = true;
    if (over && !e.inside && game.mode === 'fight' && d.hp > 0) poison(d);
    e.inside = over;
  },
  vspike: function (e) {
    e.t++;
    if (e.t === e.delay) { sfx('sprout'); sfx('spike'); game.shake = Math.max(game.shake, 6); }
    var g = e.t < e.delay ? 0 : e.t < e.delay + 6 ? (e.t - e.delay) / 6 : e.t < e.delay + 22 ? 1 : Math.max(0, 1 - (e.t - e.delay - 22) / 8);
    e.g = g;
    if (g > 0.4 && !e.hit) {
      var d = enemyOf(e), hb = hurtbox(d);
      if (hb && rectHit([e.x - 34, GROUND - e.h * g, 68, e.h * g], hb)) { if (resolveHit(game.f[e.owner], d, e.p, e.x, e.x, GROUND - e.h * g * 0.6) !== 'none') e.hit = true; }
    }
    if (e.t > e.delay + 32) e.dead = true;
  },
  tree: function (e) {
    e.t++;
    if (e.t === 14) { sfx('sprout'); sfx('boom_s'); game.shake = Math.max(game.shake, 10); }
    var g = e.t < 14 ? 0 : e.t < 22 ? (e.t - 14) / 8 : 1;
    e.g = g;
    if (g > 0.3 && g <= 1 && e.t < 30 && !e.hit) {
      var d = enemyOf(e), hb = hurtbox(d), th = e.h * g;
      if (hb && (rectHit([e.x - 36, GROUND - th, 72, th], hb) || circleRect(e.x, GROUND - th - 40, 110 * g, hb))) {
        if (resolveHit(game.f[e.owner], d, e.p, e.x, e.x, GROUND - th) !== 'none') e.hit = true;
      }
    }
    if (e.t > 72) e.dead = true;
  },
  wrath: function (e) {
    var o = game.f[e.owner], d = enemyOf(e);
    e.t++;
    if (e.t < 48) { e.x0 = d.x; return; }
    e.pt++;
    var TOPY = 430, HOLDY = H / 3 + 165;
    function wdmg(n, word, big, x, y) {
      if (d.mob) {
        if (!d.mobDead) { if (d.shield > 0) mobShieldHit(d, x, y); else { d.hits++; if (d.hits >= d.maxHits) mobKill(d); } }
        d.flash = 8; o.gauge = Math.min(1000, o.gauge + 15);
        game.hitstop = Math.max(game.hitstop, big ? 8 : 3); game.shake = Math.max(game.shake, big ? 18 : 6);
        fxHit(x, y, word, big); sfx(big ? 'boom' : 'punch');
        return;
      }
      var m = (o.sc > 1.5 ? 1.3 : 1) * (o.revived ? 1.2 : 1) * (o.dmgMul || 1);
      d.hp = Math.max(e.final ? 0 : 1, d.hp - Math.round(n * m)); d.flash = 8;
      o.gauge = Math.min(1000, o.gauge + n * 0.5);
      game.hitstop = Math.max(game.hitstop, big ? 8 : 3); game.shake = Math.max(game.shake, big ? 18 : 6);
      fxHit(x, y, word, big); sfx(big ? 'boom' : 'punch');
      d.comboTaken++; if (d.comboTaken >= 2) { o.comboN = d.comboTaken; o.comboT = 80; }
    }
    if (e.ph === 'wait') {
      // eruption under the enemy
      if (e.pt === 1) { sfx('sprout'); }
      if (e.pt === 10) {
        e.vx = clamp(d.x, WALL_L + 40, WALL_R - 40);
        var r = resolveHit(o, d, { dmg: 30, hs: 30, bs: 16, kb: 0, launch: -20, stop: 6, word: '쑥!', sfx: 'spike', big: true, chip: 10, superHit: true }, e.vx, d.x, d.y - 160);
        if (r !== 'hit') { e.ph = 'fail'; e.pt = 0; return; }
        setState(d, 'seized'); d.vx = d.vy = 0; d.move = null; d.wallBlast = false; d.airInvul = false;
        e.ph = 'rise'; e.pt = 0; e.sy = d.y; e.sx = d.x;
      }
      return;
    }
    if (e.ph === 'fail') { if (e.pt > 24) e.dead = true; return; }
    if (d.state !== 'seized' && e.ph !== 'done') { d.buried = false; e.dead = true; return; }
    if (e.ph === 'rise') {                       // launched to the ceiling
      var q = ease(Math.min(1, e.pt / 18)); d.y = lerp(e.sy, TOPY, q); d.x = e.sx;
      if (e.pt >= 24) { e.side = d.x > W / 2 ? 1 : -1; e.ph = 'v1'; e.pt = 0; e.vy = d.y - 200; }
    } else if (e.ph === 'v1' || e.ph === 'v2') {  // vine from a wall hits the enemy across
      var wallX = e.side > 0 ? W : 0, targetX = e.side > 0 ? WALL_L + 90 : WALL_R - 90;
      if (e.pt <= 8) { e.vlen = Math.abs(d.x - wallX) * (e.pt / 8); if (e.pt === 1) sfx('whoosh'); }
      if (e.pt === 8) { wdmg(45, e.ph === 'v1' ? '퍽' : '쾅', true, d.x, d.y - 180); e.fx0 = d.x; }
      if (e.pt > 8 && e.pt <= 24) { var q2 = ease((e.pt - 8) / 16); d.x = lerp(e.fx0, targetX, q2); e.vlen = Math.max(0, e.vlen - 70); }
      if (e.pt === 24) {
        var wx = e.side > 0 ? 8 : W - 8;
        game.shake = Math.max(game.shake, 20); sfx('boom'); sfx('crunch'); burst(wx, d.y - 180, 18, '#ffb41e');
        game.cracks.push({ side: -e.side, y: d.y - 180, t: 0, seed: Math.floor(rnd(1, 99999)) });
      }
      if (e.pt >= 32) { e.side = -e.side; e.ph = e.ph === 'v1' ? 'v2' : 'grab'; e.pt = 0; e.gx = clamp(d.x + e.side * -0, WALL_L + 60, WALL_R - 60); }
    } else if (e.ph === 'grab') {               // giant vine rises from where the enemy landed and grabs it
      e.gx = clamp(d.x, WALL_L + 70, WALL_R - 70);
      if (e.pt === 1) { sfx('sprout'); sfx('boom_s'); }
      var q3 = ease(Math.min(1, e.pt / 16));
      e.gtop = lerp(GROUND, d.y - 160, q3);
      if (e.pt === 16) { wdmg(20, '꽉!', false, d.x, d.y - 160); }
      if (e.pt > 16) { var q4 = ease(Math.min(1, (e.pt - 16) / 14)); d.y = lerp(e.hold0 == null ? (e.hold0 = d.y) : e.hold0, HOLDY, q4); e.gtop = d.y - 160; }
      if (e.pt > 30 && e.pt % 20 === 0) wdmg(10, '', false, d.x, d.y - 160);
      if (e.pt >= 16 + 14 + 60) { e.ph = 'slam'; e.pt = 0; e.sy = d.y; sfx('whoosh'); }
    } else if (e.ph === 'slam') {               // fast vertical drop, vine shortening
      var q5 = Math.min(1, e.pt / 10); e.floor = e.floor || floorAtX(d.x); d.y = lerp(e.sy, e.floor, q5 * q5); e.gtop = d.y - 160;
      if (e.pt >= 10) {
        d.y = e.floor; d.buried = true; e.final = true;
        wdmg(90, '쾅', true, d.x, GROUND - 40);
        game.shake = Math.max(game.shake, 28); game.flash = 4;
        for (var i = 0; i < 20; i++) game.parts.push({ k: 'chip', x: d.x + rnd(-60, 60), y: GROUND - 6, vx: rnd(-10, 10), vy: rnd(-16, -4), life: 34, max: 34, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(8, 16) });
        for (var j = 0; j < 12; j++) game.parts.push({ k: 'dust', x: d.x + rnd(-90, 90), y: GROUND - 10, vx: rnd(-5, 5), vy: rnd(-4, 0), life: 30, max: 30, s: rnd(1, 1.8) });
        e.ph = 'buried'; e.pt = 0;
        if (d.hp <= 0 && game.mode === 'fight') koStart(o, d);
      }
    } else if (e.ph === 'buried') {
      if (e.pt >= 60) {
        d.buried = false; d.y = e.floor || GROUND; d.vx = 0; d.vy = 0;
        if (d.hp <= 0) setState(d, 'ko'); else { setState(d, 'down'); d.sf = 20; }
        e.ph = 'done'; e.pt = 0; e.dead = true;
      }
    }
  },
  forest: function (e) {
    e.t++;
    var o = game.f[e.owner], d = enemyOf(e);
    if (e.t < 48) { e.x0 = o.x; e.dir = o.facing; return; }
    var bt = e.t - 48;
    if (bt % 4 === 0 && e.n < 10) {
      var x = e.x0 + e.dir * (130 + e.n * 115);
      if ((d.x - x) * e.dir > 40 && x > WALL_L && x < WALL_R) game.ents.push({ type: 'vspike', owner: e.owner, x: x, t: 0, h: 130, p: P_FSPIKE, hit: false, delay: 0 });
      e.n++;
    }
    if (bt === 34) game.ents.push({ type: 'tree', owner: e.owner, x: clamp(d.x, WALL_L + 40, WALL_R - 40), t: 8, h: 340, p: P_FTREE, hit: false, big: true });
    if (bt > 60) e.dead = true;
  },
  javelin: function (e) {
    if (netStuck(e, 20)) return;
    e.x += e.vx;
    if (e.x < -80 || e.x > W + 80) { e.dead = true; return; }
    if (projBlockedByShield(e, 14) || projClash(e, 16)) { e.dead = true; return; }
    var d = enemyOf(e), hb = hurtbox(d);
    if (hb && circleRect(e.x + sgn(e.vx) * 60, e.y, 14, hb)) {
      if (resolveHit(game.f[e.owner], d, P_JAV, e.x, e.x + sgn(e.vx) * 60, e.y) !== 'none') { e.dead = true; shatter(e.x, e.y, 4); }
    }
  },
  cage: function (e) {
    e.t++;
    if (e.t === 18) {
      sfx('shield'); sfx('crunch'); game.shake = Math.max(game.shake, 8);
      var d = enemyOf(e);
      if (Math.abs(d.x - e.x) < 95 && d.y > GROUND - 160) resolveHit(game.f[e.owner], d, P_CAGE, e.x, d.x, d.y - 200);
    }
    if (e.t > 86) { e.dead = true; shatter(e.x, GROUND - 150, 10); }
  },
  vortex: function (e) {
    e.t++; e.x += e.vx;
    if (e.t > 110 || e.x < WALL_L - 60 || e.x > WALL_R + 60 || e.hits >= 4) { e.dead = true; return; }
    var d = enemyOf(e);
    if (!isInvul(d) && Math.abs(d.x - e.x) < 240 && Math.abs(d.x - e.x) > 12 && d.state !== 'attack') d.x += sgn(e.x - d.x) * 3.2;
    if (e.t % 12 === 0 && Math.abs(d.x - e.x) < 105 && d.y > GROUND - 340) {
      var pp = Object.assign({}, P_VORTEX, { word: e.hits === 0 ? '휘잉!' : '' });
      if (resolveHit(game.f[e.owner], d, pp, e.x, d.x, e.y) !== 'none') e.hits++;
    }
  },
  glacier: function (e) {
    var o = enemyOf(e); e.t++;
    if (e.t < 48) { e.x = lerp(e.x, o.x, 0.1); return; }
    var bt = e.t - 48;
    if (bt < 40) e.x = lerp(e.x, o.x, 0.04);
    if (bt < 30 && bt % 5 === 0) game.ents.push({ type: 'icespear', owner: e.owner, x: clamp(e.x + rnd(-130, 130), WALL_L, WALL_R), y: -40, vy: rnd(30, 36) });
    if (bt === 38) { e.px = e.x; e.pvy = 30; tone('sine', 300, 80, 0.6, 0.3); }
    if (bt >= 38 && !e.landed) {
      e.pvy += 4; e.py += e.pvy;
      var d = enemyOf(e), hb = hurtbox(d);
      if (!e.phit && hb && rectHit([e.px - 70, e.py - 600, 140, 600], hb)) { e.phit = true; resolveHit(game.f[e.owner], d, P_PILLAR, e.px, d.x, d.y - 200); }
      if (e.py >= GROUND) { e.py = GROUND; e.landed = true; game.shake = Math.max(game.shake, 20); sfx('boom'); burst(e.px, GROUND - 10, 20, '#bff4ff'); }
    }
    if (bt > 110) e.dead = true;
  },
  icespear: function (e) {
    e.vy += 0.6; e.y += e.vy;
    var d = enemyOf(e), hb = hurtbox(d);
    if (hb && rectHit([e.x - 12, e.y - 80, 24, 90], hb)) {
      if (resolveHit(game.f[e.owner], d, P_ICESPEAR, e.x, e.x, e.y) !== 'none') { e.dead = true; shatter(e.x, e.y, 4); return; }
    }
    if (e.y >= GROUND) { e.dead = true; shatter(e.x, GROUND - 6, 4); sfx('tick'); }
  },
  bullet: function (e) {
    if (netStuck(e, 8)) return;
    e.x += e.vx;
    if (e.x < -60 || e.x > W + 60) { e.dead = true; return; }
    if (projBlockedByShield(e, 6)) { e.dead = true; return; }
    var d = enemyOf(e), hb = hurtbox(d);
    if (hb && circleRect(e.x, e.y, 8, hb)) {
      var hn = e.grp.hits;
      var r = resolveHit(game.f[e.owner], d, hn >= 14 ? P_BULLET_KB : hn >= 10 ? P_BULLET6 : P_BULLET, e.x, e.x, e.y);
      if (r === 'none') return;
      e.dead = true;
      if (r === 'hit') e.grp.hits++;
    }
  },
  fireball: function (e) {
    if (netStuck(e, e.r)) return;
    e.trail.unshift([e.x, e.y]); if (e.trail.length > 7) e.trail.pop();
    e.x += e.vx; e.life--;
    if (e.life <= 0 || e.x < -60 || e.x > W + 60) { e.dead = true; return; }
    if (projBlockedByShield(e, e.r) || projClash(e, e.r)) { e.dead = true; return; }
    var d = enemyOf(e), hb = hurtbox(d);
    if (hb && circleRect(e.x, e.y, e.r, hb)) {
      if (resolveHit(game.f[e.owner], d, P_FIREBALL, e.x, e.x, e.y) !== 'none') { e.dead = true; burst(e.x, e.y, 16, '#ff5020'); }
    }
  },
  shard: function (e) {
    if (e.delay > 0) { e.delay--; if (e.delay === 0) sfx('shard'); return; }
    if (netStuck(e, 16)) return;
    e.x += e.vx; e.rot += 0.35;
    if (e.x < -60 || e.x > W + 60) { e.dead = true; return; }
    if (projBlockedByShield(e, 14) || projClash(e, 14)) { e.dead = true; return; }
    var d = enemyOf(e), hb = hurtbox(d);
    if (hb && circleRect(e.x, e.y, e.size * 0.65, hb)) {
      if (resolveHit(game.f[e.owner], d, P_SHARD, e.x, e.x, e.y) !== 'none') { e.dead = true; shatter(e.x, e.y, 5); }
    }
  },
  spikewave: function (e) {
    e.t++;
    if (e.t % 4 === 1 && e.n < 6) {
      var x = e.x0 + e.dir * (170 + e.n * 115);
      if (x < WALL_L - 20 || x > WALL_R + 20) e.n = 6;
      else { game.ents.push({ type: 'spike', owner: e.owner, x: x, t: 0, grp: e.grp, lean: rnd(-0.15, 0.15) }); e.n++; sfx('spike'); burst(x, GROUND - 4, 4, '#999'); }
    }
    if (e.n >= 6 && e.t > 30) e.dead = true;
  },
  spike: function (e) {
    e.t++;
    var h = e.t < 6 ? e.t / 6 : e.t < 18 ? 1 : Math.max(0, 1 - (e.t - 18) / 7);
    e.h = h;
    if (e.t > 26) { e.dead = true; return; }
    if (h > 0.5 && !e.grp.done) {
      var d = enemyOf(e), hb = hurtbox(d), r = [e.x - 40, GROUND - 190 * h, 80, 190 * h];
      if (hb && rectHit(r, hb)) {
        if (resolveHit(game.f[e.owner], d, P_SPIKE, e.x, e.x, GROUND - 140) !== 'none') e.grp.done = true;
      }
    }
  },
  shield: function (e) {
    e.t++; e.life--; if (e.hitT) e.hitT--;
    if (e.life <= 0 || e.hp <= 0) { e.dead = true; shatter(e.x, GROUND - 160, 14); sfx('crunch'); }
  },
  sigil: function (e) {
    var o = game.f[e.owner];
    e.dir = o.facing; e.x = o.x + o.facing * 150 * o.sc; e.y = o.y - 300 * o.sc; e.t++;
    if (e.t === 48) { sfx('laser'); game.shake = Math.max(game.shake, 10); }
    if (e.t >= 48) {
      e.bt = e.t - 48;
      e.prog = Math.min(1, e.bt / 8);
      // destroy shields in path
      game.ents.forEach(function (s) { if (s.type === 'shield' && s.owner !== e.owner && (s.x - e.x) * e.dir > 0) s.hp = 0; });
      if (e.bt % 6 === 0 && e.bt <= 66) laserHit(e, e.bt >= 66);
      if (e.bt > 78) e.dead = true;
    }
  },
  cloud: function (e) {
    var o = enemyOf(e); e.t++;
    e.x = lerp(e.x, o.x, e.t < 48 ? 0.08 : 0.035);
    if (e.t >= 48) {
      var bt = e.t - 48;
      if (bt % 4 === 0 && bt < 88) {
        game.ents.push({ type: 'crystal', owner: e.owner, x: clamp(e.x + rnd(-230, 230), WALL_L, WALL_R), y: e.y + 30, vy: rnd(24, 32), rot: rnd(-0.5, 0.5), spin: rnd(-0.08, 0.08), s: rnd(0.8, 1.25) });
        if (bt === 0) { game.words.push(mkWord('콰콰콰!', W / 2, 300, true)); }
      }
      if (bt === 92) game.ents.push({ type: 'crystal', owner: e.owner, x: o.x, y: e.y + 30, vy: 30, rot: 0, spin: 0, s: 2.6, big: true });
      if (bt > 110) e.dead = true;
    }
  },
  crystal: function (e) {
    e.vy += 0.6; e.y += e.vy; e.rot += e.spin;
    var d = enemyOf(e), hb = hurtbox(d), r = [e.x - 20 * e.s, e.y - 60 * e.s, 40 * e.s, 80 * e.s];
    if (hb && rectHit(r, hb)) {
      var res = resolveHit(game.f[e.owner], d, e.big ? P_CRYSTAL_F : P_CRYSTAL, e.x, e.x, e.y);
      if (res !== 'none') { e.dead = true; shatter(e.x, e.y, 6); return; }
    }
    if (e.y >= GROUND) { e.dead = true; shatter(e.x, GROUND - 6, e.big ? 16 : 5); sfx(e.big ? 'crunch' : 'tick'); }
  }
};
export function laserBeams(e) {
  var ex = e.dir > 0 ? W + 60 : -60, p = e.prog || 0;
  var b1 = [e.x, e.y - 40, lerp(e.x, ex, p), lerp(e.y - 40, GROUND - 255, p)];
  var b2 = [e.x, e.y + 40, lerp(e.x, ex, p), lerp(e.y + 40, GROUND - 40, p)];
  return [b1, b2];
}
export function laserHit(e, final) {
  var d = enemyOf(e), hb = hurtbox(d); if (!hb) return;
  var beams = laserBeams(e), hit = false, hx = 0, hy = 0, ow = game.f[e.owner];
  beams = beams.map(function (b) { return [ow.x, b[1], b[2], b[3]]; });
  beams.forEach(function (b) {
    var L = Math.hypot(b[2] - b[0], b[3] - b[1]), n = Math.ceil(L / 14);
    for (var i = 0; i <= n && !hit; i++) {
      var x = lerp(b[0], b[2], i / n), y = lerp(b[1], b[3], i / n);
      if (x > hb[0] - 14 && x < hb[0] + hb[2] + 14 && y > hb[1] - 14 && y < hb[1] + hb[3] + 14) { hit = true; hx = x; hy = y; }
    }
  });
  if (!hit) return;
  e.hits++;
  var p = final ? P_LASER_F : P_LASER;
  if (!final && e.hits % 3 !== 1) p = Object.assign({}, P_LASER, { word: '' });
  resolveHit(game.f[e.owner], d, p, e.x, hx, hy);
}

// ---------------------------------------------------------------- effects
