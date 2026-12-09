// 봄버: 검은 몸 · 머리에 불붙은 심지 · 폭죽과 폭탄
//  · 강 = 폭죽 로켓 (처음엔 느리다가 점점 빨라지며 상대를 따라감)
//  · 특수 = 굴러가는 폭탄 (닿거나 시간이 지나면 펑) · ↑+특수 = 점프하며 원래 자리에 폭탄 3개 뿌리기
//  · ↓+특수 = 땅속 연쇄 폭발 (스토너 ↓+특수와 비슷한 거리) · 필살 = 핵폭탄 (화면이 붉게 깜빡이고 5초 뒤 낙하)
//    핵폭탄: 화면 가운데에서 멀수록 데미지가 조금씩 줄어듦 · 쓴 사람도 원래 데미지의 1/3
import { sfx, tone } from '../core/audio.js';
import { GROUND, W, WALL_L, WALL_R } from '../core/const.js';
import { clamp, rnd } from '../core/util.js';
import { resolveHit } from './combat.js';
import { floorAtX, hurtbox, isInvul } from './fighter.js';
import { burst, fxHit, mkWord } from './fx.js';
import { SPAWN, enemyOf, oppOf } from './spawn.js';
import { UPD, projBlockedByShield, projClash } from './entities.js';
import { directDmg } from './replica.js';
import { koStart } from './world.js';
import { game } from './state.js';

export const NUKE_DMG = 360, NUKE_WAIT = 300;
const FIRE = ['#ff3a1e', '#ffd23c', '#3ad0ff', '#ff5ad2', '#7aff5a', '#ffffff'];
const P_ROCKET = { dmg: 75, hs: 18, bs: 12, kb: 9, stop: 7, word: '팡!', sfx: 'boom_s', chip: 8, big: true };
const P_CHAIN = { dmg: 80, hs: 22, bs: 14, kb: 6, launch: -17, stop: 9, word: '쾅쾅!', sfx: 'boom', big: true, chip: 10 };
function hand(f) { const p = f.pts; return p ? { x: p[8], y: p[9] } : { x: f.x + f.facing * 100 * f.sc, y: f.y - 230 * f.sc }; }
function owned(f) { return f.minion ? f.team : f.idx; }
function boomFx(x, y, big) {
  burst(x, y, big ? 30 : 16, '#ffb41e'); game.parts.push({ k: 'ring', x, y, life: 12, max: 12, c: '#ff8a2a' });
  for (let i = 0; i < (big ? 14 : 7); i++) game.parts.push({ k: 'dust', x: x + rnd(-40, 40), y: y + rnd(-30, 20), vx: rnd(-5, 5), vy: rnd(-5, -1), life: 30, max: 30, s: rnd(1.2, 2.2) });
  game.shake = Math.max(game.shake, big ? 16 : 8); sfx(big ? 'boom' : 'boom_s');
}
// 둥근 범위 안의 상대에게 판정
function blastHit(o, x, y, r, P) {
  const d = oppOf(o.minion ? o.team : o.idx); if (!d || d.hp <= 0 || isInvul(d)) return null;
  const hb = hurtbox(d); if (!hb) return null;
  const nx = clamp(x, hb[0], hb[0] + hb[2]), ny = clamp(y, hb[1], hb[1] + hb[3]);
  if ((nx - x) * (nx - x) + (ny - y) * (ny - y) > r * r) return null;
  return resolveHit(o, d, P, x, nx, ny);
}

// ---------------------------------------------------------------- 생성
const SP = {
  bRocket(f) {
    const h = hand(f), o = oppOf(f.idx);
    game.ents.push({ type: 'brocket', owner: owned(f), x: h.x + f.facing * 20, y: h.y, vx: 3 * f.facing, vy: -1.2, sp: 3, t: 0, life: 150, tgt: o ? o.idx : -1 });
    sfx('whoosh'); tone('sawtooth', 300, 900, 0.3, 0.05);
  },
  bBomb(f) {
    const h = hand(f);
    game.ents.push({ type: 'bbomb', owner: owned(f), x: h.x, y: h.y - 10, vx: 10 * f.facing, vy: -11, fuse: 150, t: 0, r: 26 * f.sc, rot: 0, dmg: 90 });
    sfx('whoosh');
  },
  bScatter(f) {
    const x0 = f.x, y0 = floorAtX(f.x) - 40 * f.sc;
    [[-8, -11], [0.6 * f.facing, -15], [8, -11]].forEach(([vx, vy], i) => game.ents.push({ type: 'bbomb2', owner: owned(f), x: x0 + vx * 4, y: y0, vx, vy, fuse: 95 + i * 8, t: 0, r: 22 * f.sc, rot: 0, dmg: 65 }));
    sfx('whoosh'); tone('triangle', 900, 500, 0.15, 0.06);
  },
  bChain(f) {
    game.ents.push({ type: 'bchain', owner: owned(f), x0: f.x, dir: f.facing, t: 0, n: 0, grp: { done: false } });
    sfx('thud');
  },
  bNuke(f) {
    game.ents.push({ type: 'bnuke', owner: f.idx, t: 0, ph: 'count', x: W / 2, y: -300 });
    game.words.push(Object.assign(mkWord('핵폭탄 경보!', W / 2, 320, true), { fill: '#ff3a1e', stroke: '#3a0000', max: 70 }));
  }
};

// ---------------------------------------------------------------- 움직임
function bombStep(e) {
  e.t++; e.fuse--;
  e.vy += 0.7; e.x += e.vx; e.y += e.vy; e.rot += e.vx / Math.max(8, e.r);
  const fl = floorAtX(clamp(e.x, WALL_L, WALL_R));
  if (e.y >= fl - e.r) { e.y = fl - e.r; if (e.vy > 3) { e.vy *= -0.45; sfx('thud'); } else e.vy = 0; e.vx *= 0.986; }
  if (e.x < WALL_L) { e.x = WALL_L; e.vx = Math.abs(e.vx) * 0.6; } else if (e.x > WALL_R) { e.x = WALL_R; e.vx = -Math.abs(e.vx) * 0.6; }
  if (e.t % 3 === 0) game.parts.push({ k: 'spark', x: e.x - 6, y: e.y - e.r - 10, vx: rnd(-2, 2), vy: rnd(-4, -1), life: 10, max: 10, c: e.t % 6 ? '#ffd23c' : '#ff6a1e', w: 3 });
  if (e.fuse < 45 && e.fuse % 10 === 0) tone('square', 1300, 1300, 0.04, 0.05);
  const o = game.f[e.owner] || game.f[0], d = enemyOf(e), hb = hurtbox(d);
  let boom = e.fuse <= 0;
  if (!boom && e.t > 6 && hb && !isInvul(d) && e.x + e.r > hb[0] && e.x - e.r < hb[0] + hb[2] && e.y + e.r > hb[1] && e.y - e.r < hb[1] + hb[3]) boom = true;
  if (!boom && projBlockedByShield(e, e.r)) boom = true;
  if (!boom) return;
  e.dead = true; boomFx(e.x, e.y, true);
  game.ents.push({ type: 'bblast', owner: -1, x: e.x, y: e.y, t: 0, r: 140 });
  blastHit(o, e.x, e.y, 140, { dmg: e.dmg, hs: 22, bs: 14, kb: 12, knock: true, launch: -13, stop: 9, word: '펑!', sfx: 'boom', big: true, chip: 10 });
}
const U = {
  brocket(e) {
    e.t++; e.life--;
    e.sp = Math.min(34, e.sp * 1.065 + 0.15);   // 점점 빨라짐
    let a = Math.atan2(e.vy, e.vx);
    const d = game.f[e.tgt];
    if (d && d.hp > 0 && e.t < 60) { const hb = hurtbox(d); if (hb) { const ta = Math.atan2(hb[1] + hb[3] * 0.45 - e.y, hb[0] + hb[2] / 2 - e.x); let da = ta - a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; a += clamp(da, -0.05, 0.05); } }
    e.vx = Math.cos(a) * e.sp; e.vy = Math.sin(a) * e.sp + Math.sin(e.t * 0.5) * 0.4; e.x += e.vx; e.y += e.vy;
    game.parts.push({ k: 'spark', x: e.x - e.vx * 0.8, y: e.y - e.vy * 0.8, vx: -e.vx * 0.1 + rnd(-2, 2), vy: -e.vy * 0.1 + rnd(-2, 2), life: 14, max: 14, c: FIRE[e.t % FIRE.length], w: 4 });
    const fl = floorAtX(clamp(e.x, WALL_L, WALL_R));
    if (e.life <= 0 || e.x < -80 || e.x > W + 80 || e.y < -200 || e.y > fl) { e.dead = true; if (e.y > fl) boomFx(e.x, fl - 10, false); return; }
    if (projBlockedByShield(e, 20) || projClash(e, 20)) { e.dead = true; return; }
    const tg = enemyOf(e), hb = hurtbox(tg);
    if (hb && e.x + 20 > hb[0] && e.x - 20 < hb[0] + hb[2] && e.y + 20 > hb[1] && e.y - 20 < hb[1] + hb[3]) {
      const r = resolveHit(game.f[e.owner] || game.f[0], tg, P_ROCKET, e.x - Math.sign(e.vx) * 20, e.x, e.y);
      if (r !== 'none') { e.dead = true; for (let i = 0; i < 24; i++) { const an = rnd(0, Math.PI * 2), s = rnd(4, 14); game.parts.push({ k: 'spark', x: e.x, y: e.y, vx: Math.cos(an) * s, vy: Math.sin(an) * s, life: 22, max: 22, c: FIRE[i % FIRE.length], w: 5 }); } }
    }
  },
  bbomb: bombStep,
  bbomb2: bombStep,
  bchain(e) {
    e.t++;
    if (e.t % 5 === 1 && e.n < 6) {
      const x = e.x0 + e.dir * (170 + e.n * 115);
      if (x < WALL_L - 20 || x > WALL_R + 20) e.n = 6;
      else { game.ents.push({ type: 'bblast', owner: e.owner, x, y: floorAtX(x) - 60, t: 0, r: 90, grp: e.grp, ground: true }); e.n++; boomFx(x, floorAtX(x) - 40, false); }
    }
    if (e.n >= 6 && e.t > 34) e.dead = true;
  },
  bblast(e) {
    e.t++;
    if (e.t > 22) { e.dead = true; return; }
    if (e.grp && !e.grp.done && e.t >= 2 && e.t <= 8) {
      const o = game.f[e.owner] || game.f[0], d = enemyOf(e), hb = hurtbox(d);
      if (hb && !isInvul(d) && e.x + 60 > hb[0] && e.x - 60 < hb[0] + hb[2] && hb[1] + hb[3] > e.y - 120) {
        const r = resolveHit(o, d, P_CHAIN, e.x, e.x, Math.max(hb[1], e.y - 40));
        if (r !== 'none') e.grp.done = true;
      }
    }
  },
  bnuke(e) {
    e.t++;
    const o = game.f[e.owner];
    if (e.ph === 'count') {
      if (e.t % 60 === 1) { tone('sawtooth', 600, 1200, 0.5, 0.08); tone('sawtooth', 1200, 600, 0.5, 0.06, 0.5); const n = 5 - Math.floor(e.t / 60); if (n > 0) game.words.push(Object.assign(mkWord(String(n), W / 2, 380, true), { fill: '#ff3a1e', stroke: '#000', size: 190, rot: 0 })); }
      if (e.t >= NUKE_WAIT - 45) { e.ph = 'fall'; e.ft = 0; sfx('whoosh'); }
      return;
    }
    if (e.ph === 'fall') {
      e.ft++; const q = Math.min(1, e.ft / 45); e.y = -300 + (GROUND - 120 + 300) * q * q;
      if (e.ft % 4 === 0) tone('sine', 1400 - e.ft * 20, 1300 - e.ft * 20, 0.06, 0.05);
      if (e.ft >= 45) nukeBoom(e, o);
      return;
    }
    if (e.ph === 'boom') {
      if (e.t % 3 === 0) for (let i = 0; i < 3; i++) game.parts.push({ k: 'dust', x: e.x + rnd(-300, 300), y: GROUND - rnd(0, 120), vx: rnd(-10, 10), vy: rnd(-6, -1), life: 40, max: 40, s: rnd(2, 3.5) });
      if (++e.bt > 90) e.dead = true;
    }
  }
};
// 핵폭발: 화면 가운데에서 멀수록 조금씩 약해짐 (끝에서는 60%)
export function nukeFactor(x) { return 1 - 0.4 * Math.min(1, Math.abs(x - W / 2) / (W / 2 - 120)); }
function nukeBoom(e, o) {
  e.ph = 'boom'; e.bt = 0; e.y = GROUND - 120;
  game.flash = 14; game.shake = 44; game.hitstop = Math.max(game.hitstop, 14); sfx('boom'); sfx('boom'); sfx('crunch');
  for (let i = 0; i < 60; i++) { const an = rnd(0, Math.PI * 2), s = rnd(8, 30); game.parts.push({ k: 'spark', x: e.x, y: e.y, vx: Math.cos(an) * s, vy: Math.sin(an) * s - 6, life: 34, max: 34, c: i % 3 ? '#ffb41e' : '#ff3a1e', w: 8 }); }
  if (game.mode !== 'fight' || !o) return;
  const d = oppOf(o.idx);
  if (d && d.hp > 0) {
    const n = Math.round(NUKE_DMG * nukeFactor(d.x));
    game.koCause = 'nuke';
    directDmg(o, d, n, '핵폭발!', true, d.x, d.y - 200 * d.sc);
    if (d.hp > 0) { d.vy = -16; d.vx = (d.x >= W / 2 ? 1 : -1) * 14; }
  }
  (game.minions || []).forEach((m) => { if (m.team !== o.idx && !m.minionDead) directDmg(o, m, 99, '', false, m.x, m.y - 150); });
  // 쓴 사람도 원래 데미지의 1/3 (상대가 이미 쓰러졌으면 1은 남김)
  const self = Math.round(NUKE_DMG / 3 * nukeFactor(o.x) * (o.tkMul || 1));
  const dead = !d || d.hp <= 0 || game.mode !== 'fight';
  o.hp = Math.max(dead ? 1 : 0, o.hp - self); o.flash = 10; o.hurtT = game.frame;
  fxHit(o.x, o.y - 220 * o.sc, '앗 뜨거!', false, '#ff8a2a');
  if (o.hp <= 0 && game.mode === 'fight') koStart(d || o, o);
}
export function nukeActive() { return game.ents.find((e) => e.type === 'bnuke' && !e.dead) || null; }
export function installBomber() { Object.assign(SPAWN, SP); Object.assign(UPD, U); }
