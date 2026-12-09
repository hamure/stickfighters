// 래플리커: 분신 기술과 필살기로 남는 분신(AI)
//  · 분신 기술은 엔티티(rc*)로 움직이고, 판정은 본체(owner)가 때린 것으로 계산한다
//  · 필살기로 남는 분신은 'rclone' 파이터: 데미지와 상관없이 3번 맞으면 사라지고 일반 공격·방어·패리·앉기·점프만 한다
import { sfx, tone } from '../core/audio.js';
import { hpFloor } from './charx.js';
import { GROUND, W, WALL_L, WALL_R } from '../core/const.js';
import { BTN, EMPTY, mkInput } from '../core/controls.js';
import { clamp, ease, lerp, rectHit, rnd, sgn } from '../core/util.js';
import { mobHit, resolveHit } from './combat.js';
import { floorAtX, hurtbox, isInvul, makeFighter, setState } from './fighter.js';
import { burst, fxHit, mkWord } from './fx.js';
import { SPAWN, oppOf } from './spawn.js';
import { UPD, netStuck, projBlockedByShield, projClash } from './entities.js';
import { enemyOf } from './spawn.js';
import { game } from './state.js';
import { koStart, updateFighter } from './world.js';
import { wallBetween } from './wall.js';

const P_RC_PUNCH = { dmg: 40, hs: 16, bs: 10, kb: 6, stop: 5, word: '퍽', sfx: 'punch', chip: 5 };
const P_RC_PUNCH2 = { dmg: 45, hs: 20, bs: 12, kb: 13, stop: 7, word: '퍽!', sfx: 'punch', chip: 6, big: true };
const P_RC_JAB = { dmg: 5, hs: 9, bs: 6, kb: 0, stop: 1, word: '', sfx: 'punch', chip: 1, noScale: true };
const P_RC_JAB_LAST = { dmg: 26, hs: 26, bs: 12, kb: 18, launch: -14, stop: 10, word: '퍽!!', sfx: 'punch', chip: 4, big: true, noScale: true };
const P_ROCK = { dmg: 70, hs: 20, bs: 12, kb: 10, stop: 7, word: '쿵', sfx: 'boom_s', chip: 9, big: true };
const MAX_MINIONS = 2;
let seq = 0;

// ---------------------------------------------------------------- 도우미
function dust(x, y, n, dir) {
  for (let i = 0; i < n; i++) game.parts.push({ k: 'dust', x: x + rnd(-30, 30), y: y - rnd(2, 24), vx: (dir || 0) * -rnd(2, 6) + rnd(-2, 2), vy: rnd(-3, 0), life: 22, max: 22, s: rnd(0.7, 1.3) });
}
function poof(x, y) { burst(x, y - 160, 12, '#9af0ff'); dust(x, y, 6); }
// 이 주인의 적(1:1은 상대 + 상대 분신, 웨이브는 몹)
function foesOf(owner) {
  if (game.wave) return game.mobs.filter((m) => !m.mobDead);
  const team = owner;
  return [game.f[1 - team]].concat((game.minions || []).filter((m) => m.team !== team && !m.minionDead)).filter(Boolean);
}
// 분신 주먹 판정: rel = [앞으로, 위, 폭, 높이]
function cloneHit(e, c, rel, P, list) {
  const o = game.f[e.owner]; if (!o) return false;
  const k = c.sc || 1, box = c.dir === 1 ? [c.x + rel[0] * k, c.y + rel[1] * k, rel[2] * k, rel[3] * k] : [c.x - (rel[0] + rel[2]) * k, c.y + rel[1] * k, rel[2] * k, rel[3] * k];
  let any = false;
  foesOf(e.owner).forEach((d) => {
    if (list && list.indexOf(d) >= 0) return;
    if (wallBetween(c.x, d.x)) return;                                    // 벽 너머는 못 때림
    const hb = hurtbox(d); if (!hb || !rectHit(box, hb)) return;
    const hx = (Math.max(box[0], hb[0]) + Math.min(box[0] + box[2], hb[0] + hb[2])) / 2, hy = (Math.max(box[1], hb[1]) + Math.min(box[1] + box[3], hb[1] + hb[3])) / 2;
    const r = resolveHit(o, d, P, c.x, hx, hy);
    if (r !== 'none') { any = true; if (list) list.push(d); }
  });
  return any;
}
// 막을 수 없는 직접 데미지 (잡기·필살기)
export function directDmg(o, d, n, word, big, x, y) {
  if (!d || d.dummy) return;
  if (d.mob) { mobHit(o, d, { dmg: n, hs: 24, bs: 12, kb: 3, stop: big ? 8 : 4, word, big, sfx: big ? 'boom' : 'punch', noScale: true }, x, x, y); return; }
  if (d.minion) { minionHurt(d); fxHit(x, y, word, big); sfx(big ? 'boom' : 'punch'); return; }
  const m = (o.sc > 1.5 ? 1.3 : 1) * (o.revived ? 1.2 : 1) * (o.dmgMul || 1) * (d.awake ? 0.8 : 1) * (d.tkMul || 1) * (o.buffT > 0 ? 1.3 : 1);
  d.hp = Math.max(hpFloor(d), d.hp - Math.round(n * m)); d.flash = 8; d.hurtT = game.frame;
  if (game.training && d === game.f[1]) { const tr = game.training; tr.combo = (game.frame - tr.lastT < 60 ? tr.combo : 0) + Math.round(n * m); tr.lastT = game.frame; tr.last = Math.round(n * m); tr.max = Math.max(tr.max || 0, tr.combo); }
  o.gauge = Math.min(1000, o.gauge + n * 0.5); d.gauge = Math.min(1000, d.gauge + n * 0.4);
  game.hitstop = Math.max(game.hitstop, big ? 8 : 3); game.shake = Math.max(game.shake, big ? 18 : 6);
  fxHit(x, y, word, big); sfx(big ? 'boom' : 'punch');
  d.comboTaken++; if (d.comboTaken >= 2) { o.comboN = d.comboTaken; o.comboT = 80; }
  if (d.hp <= 0 && game.mode === 'fight') { if (d.state === 'seized') { setState(d, 'air'); d.vy = -12; d.vx = 0; } koStart(o, d); }
}
function canGrab(d) { return d && !d.dummy && d.hp > 0 && !(d.mob && d.mobDead) && !isInvul(d) && d.state !== 'seized'; }
function seize(d) { setState(d, 'seized'); d.vx = d.vy = 0; d.move = null; d.mkey = null; d.wallBlast = false; d.airInvul = false; }
function release(d, st) { if (d.state === 'seized') { setState(d, st || 'down'); d.sf = 0; d.vx = d.vy = 0; } }
const clone = (x, y, dir, pose, al, sc) => ({ x, y, dir, pose, al: al == null ? 1 : al, sc: sc || 1 });

// ---------------------------------------------------------------- 분신 기술 (엔티티)
const SP = {
  // 강: 분신이 짧게 달려가 2연타
  rcDash(f) {
    game.ents.push({ type: 'rcDash', owner: f.idx, t: 0, x: clamp(f.x + f.facing * 60 * f.sc, WALL_L, WALL_R), y: f.y, dir: f.facing, sc: f.sc, hit1: [], hit2: [], cl: [] });
    sfx('dash');
  },
  // 특수: 분신이 바위를 던짐
  rcThrow(f) {
    game.ents.push({ type: 'rcThrow', owner: f.idx, t: 0, x: clamp(f.x + f.facing * 95 * f.sc, WALL_L, WALL_R), y: f.y, dir: f.facing, sc: f.sc, cl: [] });
    sfx('whoosh');
  },
  // ↓+특수: 제자리 분신 8연타 (본체는 걷기만)
  rcPunch(f) {
    const x = clamp(f.x + f.facing * 100 * f.sc, WALL_L, WALL_R);
    game.ents.push({ type: 'rcPunch', owner: f.idx, t: 0, x, y: floorAtX(x), dir: f.facing, sc: f.sc, cl: [] });
    sfx('whoosh');
  },
  // ↑+특수: 분신이 받쳐 올리고, 공중에서 분신을 차서 내려보냄
  rcUp(f) {
    game.ents.push({ type: 'rcUp', owner: f.idx, t: 0, ph: 'boost', x: f.x - f.facing * 18 * f.sc, y: f.y, dir: f.facing, sc: f.sc, cl: [] });
  },
  // 필살: 두 가지 중 하나
  rcSuper(f) {
    game.ents.push({ type: 'rcSuper', owner: f.idx, t: 0, v: Math.random() < 0.5 ? 'A' : 'B', ph: 'start', cl: [] });
  }
};

const U = {
  rcDash(e) {
    e.t++;
    const o = game.f[e.owner], t = e.t, k = e.sc;
    let pose = 'DASH', al = Math.min(1, t / 4);
    if (t <= 14) { e.x = clamp(e.x + e.dir * 20 * k, WALL_L, WALL_R); e.y = floorAtX(e.x); if (t % 3 === 0) dust(e.x, e.y, 2, e.dir); }
    else if (t <= 24) { pose = t < 18 ? 'PUNCH_W' : 'PUNCH_H'; if (t >= 18 && t <= 20) cloneHit(e, e, [30, -305, 155, 90], P_RC_PUNCH, e.hit1); }
    else if (t <= 36) { pose = t < 28 ? 'PUNCH_W' : 'PUNCH_H2'; if (t >= 28 && t <= 30) cloneHit(e, e, [30, -305, 165, 95], P_RC_PUNCH2, e.hit2); }
    else { pose = 'IDLE'; al = Math.max(0, 1 - (t - 36) / 10); }
    if (!o || t > 46) { e.dead = true; if (o) poof(e.x, e.y); return; }
    e.cl = [clone(e.x, e.y, e.dir, pose, al, k)];
  },
  rcThrow(e) {
    e.t++;
    const t = e.t, k = e.sc;
    let pose = t < 9 ? 'THROW_W' : 'THROW_H', al = Math.min(1, t / 4);
    if (t === 9) {
      const r = 34 * k;
      e.rock = { type: 'rrock', owner: e.owner, x: e.x + e.dir * 70 * k, y: e.y - 270 * k, vx: e.dir * 15, vy: -6, r, rot: 0, trail: [], dir: e.dir };
      game.ents.push(e.rock); sfx('whoosh');
    }
    if (t > 22) { al = Math.max(0, 1 - (t - 22) / 10); pose = 'IDLE'; }
    if (t === 32) poof(e.x, e.y);
    e.cl = t <= 32 ? [clone(e.x, e.y, e.dir, pose, al, k)] : [];
    // 바위가 남아 있는 동안 같은 기술은 다시 못 씀
    if (t > 32 && (!e.rock || e.rock.dead)) e.dead = true;
    if (t > 400) e.dead = true;
  },
  rcPunch(e) {
    e.t++;
    const t = e.t, k = e.sc;
    let pose = 'PUNCH_W', al = Math.min(1, t / 3);
    // 3프레임마다 1타, 15연타 (마지막 타격은 크게)
    if (t >= 4 && t < 49) {
      const n = Math.floor((t - 4) / 3), ph = (t - 4) % 3, last = n === 14;
      pose = ph === 0 && !last ? 'PUNCH_W' : last ? 'PUNCH_H' : n % 2 ? 'PUNCH_H2' : 'PUNCH_H';
      if (ph === 1) { cloneHit(e, e, last ? [25, -330, 215, 170] : [25, -320, 175, 150], last ? P_RC_JAB_LAST : P_RC_JAB, null); tone('square', 220 + n * 20, 160, 0.03, 0.05); if (last) game.shake = Math.max(game.shake, 8); }
      e.guard = true;
    } else e.guard = false;
    if (t >= 49 && t < 56) pose = 'PUNCH_H';
    if (t >= 56) { pose = 'IDLE'; al = Math.max(0, 1 - (t - 56) / 10); }
    if (t > 66) { e.dead = true; poof(e.x, e.y); return; }
    e.cl = [clone(e.x, e.y, e.dir, pose, al, k)];
  },
  rcUp(e) {
    e.t++;
    const o = game.f[e.owner]; if (!o) { e.dead = true; return; }
    const t = e.t, k = e.sc;
    if (e.ph === 'boost') {
      // 두 손으로 받쳐 올림
      const al = t < 12 ? Math.min(1, t / 3) : Math.max(0, 1 - (t - 12) / 8);
      e.cl = [clone(e.x, e.y, e.dir, t < 6 ? 'CROUCH' : 'SKY', al, k)];
      if (t === 8) { sfx('boing'); dust(e.x, e.y, 6); }
      if (t >= 20) { e.ph = 'air'; e.t = 0; e.cl = []; }
      return;
    }
    if (e.ph === 'air') {
      if (o.state !== 'jump') { e.dead = true; return; }               // 맞았거나 착지했으면 끝
      if (o.vy > -6 || t > 30) {
        e.ph = 'kick'; e.t = 0; o.poseOver = 'AIRK'; o.vy = Math.min(o.vy, -7);
        e.kx = o.x + o.facing * 10; e.ky = o.y + 60; e.dir = o.facing; e.kvx = o.facing * 13; e.kvy = 22;
        sfx('whoosh'); sfx('punch');
        game.words.push(mkWord('뻥!', o.x + o.facing * 40, o.y - 40, false));
      }
      return;
    }
    if (e.ph === 'kick') {
      if (t >= 14 && o.poseOver === 'AIRK') o.poseOver = null;
      if (o.state !== 'jump' && o.poseOver === 'AIRK') o.poseOver = null;
      e.kx = clamp(e.kx + e.kvx, WALL_L, WALL_R); e.ky += e.kvy;
      const fl = floorAtX(e.kx);
      e.cl = [clone(e.kx, e.ky, e.dir, 'AIRHIT', 1, k)];
      if (e.ky >= fl) {
        e.ky = fl; dust(e.kx, fl, 8); game.shake = Math.max(game.shake, 6); sfx('boom_s');
        const d = oppOf(e.owner);
        if (canGrab(d) && Math.abs(d.x - e.kx) < 260 * k && Math.abs(d.y - fl) < 220) {
          e.ph = 'grab'; e.t = 0; e.d = d; e.dir = d.x >= e.kx ? 1 : -1; e.fl = fl;
          seize(d); d.x = clamp(e.kx + e.dir * 85 * k, WALL_L, WALL_R);
          game.words.push(mkWord('잡았다!', d.x, d.y - 380, false)); sfx('clang');
        } else { e.dead = true; poof(e.kx, fl); if (o.poseOver === 'AIRK') o.poseOver = null; }
      }
      return;
    }
    if (e.ph === 'grab') {
      if (o.poseOver === 'AIRK' && (t > 6 || o.state !== 'jump')) o.poseOver = null;
      const d = e.d;
      let pose = 'PUSH';
      if (t <= 10) { if (d.state === 'seized') { d.y = e.fl - 50 * ease(t / 10); d.x = clamp(e.kx + e.dir * 85 * k, WALL_L, WALL_R); } }
      if (t === 11) {
        if (d.state === 'seized') { d.y = floorAtX(d.x); release(d, 'down'); }
        directDmg(o, d, 45, '쾅!', true, d.x, d.y - 40);
        game.shake = Math.max(game.shake, 16); dust(d.x, d.y, 10);
      }
      if (t > 11) pose = 'CROUCH';
      if (t >= 20 && t < 26) pose = 'PUNCH_H';
      if (t === 22 && !(d.mob && d.mobDead)) directDmg(o, d, 30, '퍽!', false, d.x, d.y - 40);
      const al = t < 30 ? 1 : Math.max(0, 1 - (t - 30) / 8);
      e.cl = [clone(e.kx, e.fl, e.dir, pose, al, k)];
      if (t > 38) { e.dead = true; poof(e.kx, e.fl); }
    }
  },
  rcSuper(e) {
    e.t++;
    const o = game.f[e.owner]; if (!o) { e.dead = true; return; }
    const t = e.t;
    if (e.ph === 'start') {
      const d = oppOf(e.owner);
      e.d = d; e.ph = e.v; e.t = 0;
      if (!canGrab(d)) { e.ph = 'fail'; e.fx = d && !d.dummy ? d.x : o.x + o.facing * 300; }
      return;
    }
    const d = e.d;
    if (e.ph === 'fail') {
      e.cl = [clone(clamp(e.fx - 100, WALL_L, WALL_R), GROUND, 1, 'PUSH', Math.max(0, 1 - t / 20)), clone(clamp(e.fx + 100, WALL_L, WALL_R), GROUND, -1, 'PUSH', Math.max(0, 1 - t / 20))];
      if (t === 1) game.words.push(mkWord('놓쳤다!', e.fx, GROUND - 400, false));
      if (t > 20) { e.dead = true; endSuper(o); }
      return;
    }
    if (e.ph === 'A') {
      // 양쪽에서 잡아 하늘로 던지고, 위에서 나타난 분신이 내려찍음
      if (t === 1) {
        e.fl = floorAtX(d.x); seize(d); d.y = e.fl; e.sx = clamp(d.x, WALL_L + 120, WALL_R - 120); d.x = e.sx;
        directDmg(o, d, 30, '꽉!', false, d.x, d.y - 200);
        game.words.push(mkWord('잡았다!', d.x, d.y - 420, true)); sfx('clang');
      }
      if (t <= 30) {
        const al = t < 16 ? Math.min(1, t / 4) : Math.max(0, 1 - (t - 16) / 10), pose = t < 14 ? 'PUSH' : 'SKY';
        e.cl = [clone(e.sx - 105, e.fl, 1, pose, al), clone(e.sx + 105, e.fl, -1, pose, al)];
      } else e.cl = [];
      if (t === 14) { sfx('whoosh'); game.words.push(mkWord('으랏차!', e.sx, e.fl - 420, false)); }
      if (t >= 14 && t <= 30 && d.state === 'seized') { d.y = lerp(e.fl, 380, ease((t - 14) / 16)); d.x = e.sx; }
      if (t >= 30 && t < 40) { const al = Math.min(1, (t - 30) / 5); e.top = { x: e.sx, y: (d.state === 'seized' ? d.y : 380) - 150, pose: 'SKY', al }; if (d.state === 'seized') d.y = 380; }
      if (t === 40) { directDmg(o, d, 90, '콰앙!', true, d.x, d.y - 180); sfx('whoosh'); e.dropY = d.state === 'seized' ? d.y : 380; }
      if (t >= 40 && t <= 50) {
        const q = (t - 40) / 10, y = lerp(e.dropY || 380, e.fl, q * q);
        if (d.state === 'seized') { d.y = y; d.x = e.sx; }
        e.top = { x: e.sx, y: y - 150, pose: 'CROUCH', al: 1 };
      }
      if (t === 50) {
        if (d.state === 'seized') { d.y = e.fl; release(d, 'down'); }
        directDmg(o, d, 80, '쿵!', true, d.x, e.fl - 40);
        game.shake = Math.max(game.shake, 28); game.flash = 4; dust(e.sx, e.fl, 16);
        for (let i = 0; i < 14; i++) game.parts.push({ k: 'chip', x: e.sx + rnd(-60, 60), y: e.fl - 6, vx: rnd(-10, 10), vy: rnd(-16, -4), life: 34, max: 34, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(8, 16) });
      }
      if (t > 50 && t < 60) e.top = { x: e.sx + (d.x >= e.sx ? -90 : 90), y: e.fl, pose: 'CROUCH', al: 1 };
      if (t === 60) { e.top = null; spawnMinion(e.owner, e.sx + (d.x >= e.sx ? -90 : 90), d.x >= e.sx ? 1 : -1); e.dead = true; endSuper(o); }
      if (e.top) e.cl = e.cl.concat([clone(e.top.x, e.top.y, d.x >= o.x ? -1 : 1, e.top.pose, e.top.al)]);
      return;
    }
    if (e.ph === 'B') {
      // 뒤에서 잡고, 본체가 달려와 드롭킥
      if (t === 1) {
        const side = sgn(d.x - o.x) || 1;
        e.fl = floorAtX(d.x); seize(d); d.y = e.fl;
        d.x = clamp(d.x, WALL_L + 140, WALL_R - 140); e.hx = d.x; e.bx = clamp(d.x + side * 80, WALL_L, WALL_R); e.side = side;
        directDmg(o, d, 20, '꽉!', false, d.x, d.y - 220);
        game.words.push(mkWord('잡았다!', d.x, d.y - 420, true)); sfx('clang');
      }
      if (e.kick == null) {
        if (d.state === 'seized') { d.x = e.hx; d.y = e.fl; }
        if (t > 8) {
          o.poseOver = 'DASH'; o.facing = e.side;
          o.x = clamp(o.x + e.side * 30, WALL_L, WALL_R);
          if (t % 2 === 0) dust(o.x, o.y, 2, e.side);
          if (Math.abs(o.x - d.x) <= 175 || t > 70) { e.kick = 0; o.poseOver = 'AIRK'; o.vy = -9; sfx('whoosh'); }
        }
      } else {
        e.kick++;
        if (d.state === 'seized' && e.kick < 4) { d.x = e.hx; d.y = e.fl; }
        if (e.kick === 4) {
          release(d, 'hit'); d.stun = 4; d.invul = 0;
          resolveHit(o, d, { dmg: 120, hs: 30, bs: 16, kb: 14, stop: 12, word: '콰앙!', sfx: 'boom', big: true, superHit: true, noScale: true, wallBlast: true }, o.x, d.x, d.y - 200);
          game.flash = 4; game.shake = Math.max(game.shake, 24);
          spawnMinion(e.owner, e.bx, -e.side);
          e.minioned = true;
        }
        if (e.kick >= 16) { o.poseOver = null; e.dead = true; endSuper(o); }
      }
      e.cl = !e.minioned ? [clone(e.bx, e.fl, -e.side, 'PUSH', Math.min(1, t / 4))] : [];
    }
  },
  rrock(e) {
    if (netStuck(e, e.r)) return;
    e.trail.unshift([e.x, e.y]); if (e.trail.length > 5) e.trail.pop();
    e.x += e.vx; e.vy += 0.32; e.y += e.vy; e.rot += 0.12 * sgn(e.vx);
    if (e.x < -80 || e.x > W + 80) { e.dead = true; return; }
    if (e.y >= floorAtX(e.x) - e.r * 0.6) { rockBreak(e); return; }
    if (projBlockedByShield(e, e.r) || projClash(e, e.r)) { rockBreak(e); return; }
    const d = enemyOf(e), hb = hurtbox(d);
    if (hb && circleHit(e.x, e.y, e.r, hb)) {
      const r = resolveHit(game.f[e.owner] || game.f[0], d, P_ROCK, e.x, e.x, e.y);
      if (r !== 'none') rockBreak(e);
    }
  }
};
function circleHit(cx, cy, r, b) { const nx = clamp(cx, b[0], b[0] + b[2]), ny = clamp(cy, b[1], b[1] + b[3]); return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) <= r * r; }
function rockBreak(e) {
  e.dead = true; sfx('crunch');
  for (let i = 0; i < 10; i++) game.parts.push({ k: 'chip', x: e.x + rnd(-20, 20), y: e.y + rnd(-20, 20), vx: rnd(-8, 8), vy: rnd(-12, -2), life: 30, max: 30, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(8, 14), c: '#c8a070' });
}
function endSuper(o) {
  if (o.poseOver) o.poseOver = null;
  if (o.state === 'attack' && o.move && o.move.super) o.mf = Math.max(o.mf, o.move.total - 2);
}

// ↓+특수 분신이 연타 중일 때 날아오는 발사체를 2배 속도·반 데미지로 튕겨냄 (netStuck 에서 호출)
export function cloneReflect(e, rad) {
  for (let i = 0; i < game.ents.length; i++) {
    const c = game.ents[i];
    if (c.type !== 'rcPunch' || c.dead || !c.guard || c.owner === e.owner) continue;
    const fx = c.x + c.dir * 70 * c.sc;
    if (Math.abs(e.x - fx) < 75 * c.sc + rad && e.y > c.y - 340 * c.sc - rad && e.y < c.y + 10) {
      const vx = e.vx || 0;
      if (vx && sgn(vx) === c.dir) continue;                          // 이미 같은 쪽으로 날아가는 것
      e.vx = c.dir * Math.max(8, Math.abs(vx) * 2);
      if (e.vy) e.vy = -Math.abs(e.vy) * 0.5;
      e.owner = c.owner; e.halfDmg = true; e._tgt = null; if (e.dir != null) e.dir = c.dir; if (e.trail) e.trail = [];
      e.x = fx + c.dir * (75 * c.sc + rad + 4);
      game.words.push(mkWord('튕겨내기!', fx, e.y - 100, false));
      sfx('clang'); game.hitstop = Math.max(game.hitstop, 3);
      return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------- 필살기로 남는 분신 (AI)
export function spawnMinion(owner, x, dir) {
  if (game.wave) { poof(x, GROUND); return null; }                   // 웨이브 모드에서는 남지 않음
  if (!game.minions) game.minions = [];
  const mine = game.minions.filter((m) => m.team === owner && !m.minionDead);
  if (mine.length >= MAX_MINIONS) minionKill(mine[0]);
  const o = game.f[owner];
  const m = makeFighter(10 + (seq++ % 1000), 'rclone');
  m.minion = true; m.team = owner; m.hits = 0; m.maxHits = 3; m.hp = m.maxHp = m.lag = 99999;
  m.x = clamp(x, WALL_L, WALL_R); m.y = floorAtX(m.x); m.facing = dir; m.invul = 30; m.dmgMul = (o && o.dmgMul) || 1;
  game.minions.push(m);
  game.words.push(mkWord('분신!', m.x, m.y - 400, false));
  burst(m.x, m.y - 160, 10, '#9af0ff');
  return m;
}
export function minionHurt(m) {
  if (m.minionDead) return;
  m.hits++;
  if (m.hits >= m.maxHits) minionKill(m);
}
function minionKill(m) {
  if (m.minionDead) return;
  m.minionDead = true; m.invul = 9999;
  game.words.push(mkWord('펑!', m.x, m.y - 380, false));
  poof(m.x, m.y);
}
function incoming(m, foeIdx) {
  let best = null;
  game.ents.forEach((e) => {
    if (e.dead || e.owner !== foeIdx || !e.vx || e.x == null || e.y == null) return;
    const d = Math.abs(m.x - e.x);
    if (d > 380 || sgn(m.x - e.x) !== sgn(e.vx) || e.y < m.y - 380 || e.y > m.y + 20) return;
    if (!best || d < best.d) best = { e, d, high: e.y < m.y - 200 };
  });
  return best;
}
export function minionAI(m, t) {
  const out = mkInput(), held = {}, A = m.mai || (m.mai = { cd: 30, prev: {}, hold: 0, keys: [], jcd: 0, ja: 0 });
  if (A.cd > 0) A.cd--; if (A.jcd > 0) A.jcd--;
  const s = m.state;
  if (t && t.hp > 0 && !t.dummy) {
    const dir = t.x >= m.x ? 1 : -1, dist = Math.abs(t.x - m.x), fwd = dir > 0 ? 'right' : 'left', bk = dir > 0 ? 'left' : 'right';
    if (A.hold > 0) { A.hold--; A.keys.forEach((k) => { held[k] = true; }); }
    else if (s === 'idle' || s === 'walk' || s === 'crouch' || s === 'block') {
      const thr = t.state === 'attack' && t.move && t.move.hit && !t.hitDone && t.mf < t.move.hit[0];
      const reach = thr && t.move.box ? (t.move.box[0] + t.move.box[2]) * t.sc + 70 : 0;
      const pr = incoming(m, t.idx);
      if (thr && dist < reach) {
        const until = t.move.hit[0] - t.mf;
        if (A.seen !== t.hitId) { A.seen = t.hitId; const r = Math.random(); A.plan = r < 0.3 ? 'parry' : r < 0.85 ? 'block' : 'none'; }
        if (A.plan === 'parry') { if (until <= 3) held[bk] = true; }
        else if (A.plan === 'block') { held[bk] = true; if (t.move.low || t.move.crouch) held.down = true; }
      } else if (pr) {
        if (A.pseen !== pr.e) { A.pseen = pr.e; const r = Math.random(); A.pp = r < 0.35 ? 'jump' : r < 0.6 && pr.high ? 'crouch' : 'block'; }
        if (A.pp === 'jump' && pr.d < 240 && A.jcd <= 0) { held.up = true; held[fwd] = true; A.jcd = 45; }
        else if (A.pp === 'crouch') { held.down = true; held[bk] = true; }
        else held[bk] = true;
      } else if (dist > (A.gap || (A.gap = rnd(140, 190)))) { held[fwd] = true; if (Math.random() < 0.01) A.gap = 0; }
      else if (A.cd <= 0) {
        const r = Math.random();
        if (r < 0.4) held.l = true; else if (r < 0.62) held.h = true;
        else if (r < 0.76) { held.down = true; held.l = true; } else if (r < 0.88) { held.down = true; held.h = true; }
        else if (A.jcd <= 0) { held.up = true; held[fwd] = true; A.ja = 10; A.jcd = 50; }
        A.cd = Math.floor(rnd(22, 50));
      } else if (Math.random() < 0.012) { A.hold = 18; A.keys = ['down']; }
      else if (dist < 90 && Math.random() < 0.05) held[bk] = true;
    } else if (s === 'jump') { held[fwd] = true; if (A.ja > 0 && --A.ja === 0) held[Math.random() < 0.5 ? 'l' : 'h'] = true; }
    else if (s === 'attack' && m.hitConfirm && m.mkey === 'l' && Math.random() < 0.5) held.l = !A.prev.l;
  }
  BTN.forEach((b) => { out[b] = !!held[b]; if (out[b] && !A.prev[b]) out['p' + b] = true; });
  A.prev = {}; BTN.forEach((b) => { A.prev[b] = out[b]; });
  return out;
}
// 1:1 전투 한 프레임: 분신 입력·이동 (물리는 simStep 에서 함께)
export function minionStep(control) {
  if (!game.minions || !game.minions.length) return;
  game.minions.forEach((m) => {
    const t = game.f[1 - m.team];
    m.inp = control && game.mode === 'fight' && !m.minionDead && m.state !== 'seized' ? minionAI(m, t) : EMPTY;
    updateFighter(m, t, m.inp);
  });
}
export function minionCleanup() {
  if (!game.minions || !game.minions.length) return;
  // 상대와 겹치지 않게 살짝 밀어냄
  game.minions.forEach((m) => {
    if (m.minionDead || m.state === 'seized') return;
    game.f.forEach((f) => {
      if (!f || f.state === 'seized' || f.state === 'down' || f.state === 'ko' || Math.abs(f.y - m.y) > 120) return;
      const dx = m.x - f.x, ov = 70 * ((m.sc + f.sc) / 2) - Math.abs(dx);
      if (ov > 0) m.x = clamp(m.x + (dx >= 0 ? 1 : -1) * Math.min(ov, 8), WALL_L, WALL_R);
    });
  });
  game.minions.forEach((m) => { if (m.minionDead) m.koT = (m.koT || 0) + 2; });
  game.minions = game.minions.filter((m) => !(m.koT > 60) && m.y < 3000);
}
// 분신은 주인이 입력을 막았을 때(↓+특수 연타 중) 걷기만 허용
export function lockInput(inp) {
  const o = Object.assign({}, inp);
  ['l', 'h', 's', 'sp', 'up', 'down'].forEach((b) => { o[b] = false; o['p' + b] = false; });
  return o;
}

export function installReplica() {
  Object.assign(SPAWN, SP);
  Object.assign(UPD, U);
}
