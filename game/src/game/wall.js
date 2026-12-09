// 벽 아이템: 강공격으로 설치. 위에 포탑(3초마다 상대에게 30 데미지 총알)
//  · 발사체·근접 공격을 막고, 양쪽 누구도 지나갈 수 없다
//  · 데미지와 상관없이 8번 맞으면 부서지며 주변(스틱맨 3명 폭)에 잔해 20 데미지 — 설치한 사람도 맞는다
import { sfx, tone } from '../core/audio.js';
import { WALL_L, WALL_R, W } from '../core/const.js';
import { clamp, rectHit, rnd, sgn } from '../core/util.js';
import { resolveHit } from './combat.js';
import { floorAtX, hurtbox, moveBox } from './fighter.js';
import { burst, mkWord } from './fx.js';
import { SPAWN, allF, enemyOf, oppOf } from './spawn.js';
import { UPD, netStuck, projBlockedByShield } from './entities.js';
import { game } from './state.js';

export const WALL_HW = 32, WALL_H = 170, TURRET_H = 46;   // 점프로 넘을 수 있는 높이
const P_TURRET = { dmg: 30, hs: 14, bs: 8, kb: 4, stop: 3, word: '탕!', sfx: 'bhit', chip: 4, noScale: true };
const P_DEBRIS = { dmg: 20, hs: 12, bs: 8, kb: 6, stop: 3, word: '와르르', sfx: 'crunch', chip: 3, noScale: true };
let wid = 0;

export function walls() { return game.ents.filter((e) => e.type === 'wall' && !e.dead); }
export function wallRect(w) { return [w.x - WALL_HW, w.y - WALL_H - TURRET_H, WALL_HW * 2, WALL_H + TURRET_H]; }
export function wallBetween(x1, x2) { const lo = Math.min(x1, x2), hi = Math.max(x1, x2); return walls().find((w) => w.x > lo && w.x < hi) || null; }

export function grantWall(f) {
  f.wallItem = { n: 1 };
  burst(f.x, f.y - 200, 14, '#b07a4a');
  game.words.push(mkWord('벽!', f.x, f.y - 430, true)); sfx('reload');
}
export function wallHit(w, x, y) {
  if (w.dead) return;
  w.hits++; w.flash = 6;
  burst(x == null ? w.x : x, y == null ? w.y - WALL_H / 2 : y, 6, '#c8a070');
  sfx('clang');
  if (w.hits >= w.max) breakWall(w);
}
function breakWall(w) {
  w.dead = true;
  const o = game.f[w.owner] || game.f[0], R = 135;
  game.shake = Math.max(game.shake, 16); sfx('crunch'); sfx('boom_s');
  game.words.push(mkWord('와르르!', w.x, w.y - WALL_H - 60, true));
  for (let i = 0; i < 26; i++) game.parts.push({ k: 'chip', x: w.x + rnd(-30, 30), y: w.y - rnd(20, WALL_H), vx: rnd(-14, 14), vy: rnd(-16, -2), life: 40, max: 40, rot: rnd(0, 6), sp: rnd(-0.4, 0.4), s: rnd(10, 20), c: i % 3 ? '#b07a4a' : '#7a7a86' });
  allF().forEach((d) => {
    if (!d || d.dummy || (d.mob && d.mobDead) || d.minionDead) return;
    const hb = hurtbox(d); if (!hb) return;
    if (hb[0] + hb[2] < w.x - R || hb[0] > w.x + R || hb[1] > w.y + 40 || hb[1] + hb[3] < w.y - WALL_H - 60) return;
    resolveHit(o, d, P_DEBRIS, w.x, clamp(w.x, hb[0], hb[0] + hb[2]), hb[1] + hb[3] * 0.4);
  });
}
// 발사체가 벽에 닿으면 벽이 1번 맞고 발사체는 사라짐 (netStuck 에서 호출)
export function wallStopsProj(e, rad) {
  if (e.x == null || e.y == null) return false;
  const ws = walls(); if (!ws.length) return false;
  for (const w of ws) {
    if (e.wallId === w.id) continue;
    const r = wallRect(w), nx = clamp(e.x, r[0], r[0] + r[2]), ny = clamp(e.y, r[1], r[1] + r[3]);
    if ((e.x - nx) * (e.x - nx) + (e.y - ny) * (e.y - ny) <= (rad || 8) * (rad || 8)) { wallHit(w, nx, ny); e.dead = true; return true; }
  }
  return false;
}
// 근접 공격이 벽에 막히는지: 벽이 공격 범위에 있고, 상대가 벽 너머(또는 범위 밖)이면 벽이 맞는다
export function wallBlocksMelee(f, o) {
  const ws = walls(); if (!ws.length || f.state !== 'attack' || !f.move) return false;
  const ab = moveBox(f), ohb = o ? hurtbox(o) : null;
  for (const w of ws) {
    if (!rectHit(ab, wallRect(w))) continue;
    const sameSide = o && sgn(o.x - w.x) === sgn(f.x - w.x);
    if (ohb && sameSide && rectHit(ab, ohb)) continue;                 // 상대가 벽보다 앞에 있으면 상대가 맞음
    if (f.wallHitId === f.hitId) return true;
    f.wallHitId = f.hitId; f.hitDone = true; f.hitConfirm = true;
    game.hitstop = Math.max(game.hitstop, 3);
    wallHit(w, w.x - sgn(w.x - f.x) * WALL_HW, (ab[1] + ab[1] + ab[3]) / 2);
    return true;
  }
  return false;
}
// 걸어서는 벽을 지나가지 못하게 밀어냄 (물리 다음에 호출). 점프로 벽(포탑 포함) 위를 넘으면 통과
export function wallClamp(list) {
  const ws = walls(); if (!ws.length) return;
  list.forEach((f) => {
    if (!f) return;
    if (!f._ws) f._ws = {};
    if (!f._wa) f._wa = {};
    ws.forEach((w) => {
      if (f._ws[w.id] == null) f._ws[w.id] = f.x < w.x ? -1 : 1;
      const gap = WALL_HW + 30 * (f.sc || 1), top = w.y - WALL_H - TURRET_H;
      const above = f.y <= top + 4;
      if (above) {
        // 공중에서 벽 위를 지나는 중: 넘어간 쪽을 기억
        if (f.x < w.x - gap) f._ws[w.id] = -1; else if (f.x > w.x + gap) f._ws[w.id] = 1;
        f._wa[w.id] = true;
        return;
      }
      if (f._wa[w.id]) {
        // 벽 위에서 내려오다 걸치면 가까운 쪽으로 미끄러져 내려감
        f._wa[w.id] = false;
        if (Math.abs(f.x - w.x) < gap) f._ws[w.id] = f.x < w.x ? -1 : 1;
      }
      const side = f._ws[w.id], onGround = f.y >= w.y - 2;            // 공중에서는 속도를 남겨 벽 위로 넘어갈 수 있게
      if (side < 0 && f.x > w.x - gap) { f.x = w.x - gap; if (f.vx > 0 && onGround) f.vx = 0; }
      else if (side > 0 && f.x < w.x + gap) { f.x = w.x + gap; if (f.vx < 0 && onGround) f.vx = 0; }
    });
  });
}

const SP = {
  wall(f) {
    const x = clamp(f.x + f.facing * 140 * f.sc, WALL_L + 130, WALL_R - 130);
    const w = { type: 'wall', id: ++wid, owner: f.idx, x, y: floorAtX(x), hits: 0, max: 8, t: 0, cd: 120, aim: f.facing, flash: 0 };
    // 설치 자리에 있던 사람은 가까운 쪽으로 밀려남
    allF().forEach((d) => { if (!d._ws) d._ws = {}; d._ws[w.id] = d === f ? (f.x < x ? -1 : 1) : (d.x < x ? -1 : 1); });
    game.ents.push(w);
    f.wallItem = null;
    game.shake = Math.max(game.shake, 8); sfx('land'); sfx('clang');
    for (let i = 0; i < 10; i++) game.parts.push({ k: 'dust', x: x + rnd(-40, 40), y: w.y - rnd(0, 20), vx: rnd(-4, 4), vy: rnd(-3, 0), life: 26, max: 26, s: rnd(1, 1.6) });
  }
};
const U = {
  wall(e) {
    e.t++; if (e.flash > 0) e.flash--;
    const d = oppOf(e.owner);
    if (!d || d.dummy || d.hp <= 0) return;
    const tx = d.x, ty = d.y - 170 * (d.sc || 1), mx = e.x, my = e.y - WALL_H - TURRET_H * 0.55;
    e.aim = Math.atan2(ty - my, tx - mx);
    e.cd--;
    if (e.cd === 30 || e.cd === 15) tone('square', 900, 900, 0.03, 0.05);
    if (e.cd <= 0 && game.mode === 'fight') {
      e.cd = 180;
      const sp = 24, c = Math.cos(e.aim), s = Math.sin(e.aim);
      game.ents.push({ type: 'tbullet', owner: e.owner, wallId: e.id, x: mx + c * 40, y: my + s * 40, vx: c * sp, vy: s * sp, t: 0 });
      e.muzzle = 6; sfx('gun');
    }
    if (e.muzzle > 0) e.muzzle--;
  },
  tbullet(e) {
    if (netStuck(e, 7)) return;
    e.t++; e.x += e.vx; e.y += e.vy;
    if (e.x < -60 || e.x > W + 60 || e.y < -60 || e.y > floorAtX(e.x)) { e.dead = true; return; }
    if (projBlockedByShield(e, 7)) { e.dead = true; return; }
    const d = enemyOf(e), hb = hurtbox(d);
    if (hb && e.x > hb[0] - 7 && e.x < hb[0] + hb[2] + 7 && e.y > hb[1] - 7 && e.y < hb[1] + hb[3] + 7) {
      if (resolveHit(game.f[e.owner] || game.f[0], d, P_TURRET, e.x, e.x, e.y) !== 'none') { e.dead = true; burst(e.x, e.y, 6, '#ffd23c'); }
    }
  }
};
export function installWall() { Object.assign(SPAWN, SP); Object.assign(UPD, U); }
