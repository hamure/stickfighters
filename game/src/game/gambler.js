// 겜블러: 갈색 몸 · 팔다리에 금팔찌 · 권총과 동전
//  · 패시브: 데미지 절반 · 체력 2/3 · 때릴 때마다 3.5% 확률로 각성
//  · 각성: 황금 오라 · 데미지 3배 · 받는 데미지 4/5 · 그동안 받은 데미지의 절반 회복 · 2초마다 체력 1 회복 · 이동·점프 1.2배
//  · 강 = 권총 사격 · 특수 = 동전 튕기기(앞면/뒷면) · ↑+특수 = 리코셰 · ↓+특수 = 동전 덫
//  · 필살 = 코인 저격: 동전을 띄워 쏘면 상대에게 꽂힘 (막기·끊기 불가, 반드시 맞음) · 맞힌 직후 20% 각성
import { sfx, tone } from '../core/audio.js';
import { W, WALL_L, WALL_R } from '../core/const.js';
import { clamp, rnd } from '../core/util.js';
import { resolveHit } from './combat.js';
import { floorAtX, grounded, hurtbox, setState } from './fighter.js';
import { burst, mkWord } from './fx.js';
import { SPAWN, enemyOf, oppOf } from './spawn.js';
import { UPD, netStuck, projBlockedByShield, projClash } from './entities.js';
import { directDmg } from './replica.js';
import { game } from './state.js';
import { achUnlock, human } from './achieve.js';

const GOLD = ['#ffd23c', '#ffe98a', '#e8a01e'];
const P_SHOT = { dmg: 70, hs: 14, bs: 10, kb: 6, stop: 5, word: '탕!', sfx: 'bhit', chip: 6 };
const P_HEADS = { dmg: 100, hs: 22, bs: 12, kb: 12, knock: true, launch: -12, stop: 9, word: '앞면!', sfx: 'clang', chip: 8, big: true };
const P_TAILS = { dmg: 30, hs: 12, bs: 8, kb: 4, stop: 4, word: '뒷면…', sfx: 'clang', chip: 3 };
const P_MINE = { dmg: 30, hs: 14, bs: 8, kb: 4, knock: true, launch: -8, stop: 5, word: '딸랑!', sfx: 'clang', chip: 3, low: true };

export function isGambler(f) { return !!(f && f.def && f.def.gambler); }
// 라운드 시작: 체력 2/3 · 데미지 절반
export function gamblerSetup(f) {
  if (!isGambler(f)) return;
  f.maxHp = f.hp = f.lag = Math.round(f.maxHp * 2 / 3);
  f.dmgMul = (f.dmgMul || 1) * 0.5;
  f.awake = false; f.regT = 0;
}
// 때릴 때마다 각성 기회
export function gamblerOnHit(att) {
  if (!isGambler(att) || att.awake || att.hp <= 0) return;
  if (Math.random() < 0.035) awaken(att);   // 때릴 때마다 3.5%
}
export function awaken(f) {
  if (human(f)) achUnlock('jackpot');
  if (f.awake) return;
  f.awake = true; f.dmgMul = (f.dmgMul || 0.5) * 3;
  const heal = Math.round((f.maxHp - f.hp) / 2);
  f.hp = Math.min(f.maxHp, f.hp + heal); f.lag = Math.max(f.lag, f.hp);
  const w = mkWord('각성!', f.x, f.y - 460 * f.sc, true); w.fill = '#ffd23c'; w.stroke = '#5a3a00'; w.size = 170; game.words.push(w);
  if (heal > 0) game.words.push(mkWord('+' + heal, f.x, f.y - 320 * f.sc, false));
  game.flash = 4; game.shake = Math.max(game.shake, 14); sfx('select'); tone('triangle', 400, 1600, 0.6, 0.1);
  for (let i = 0; i < 30; i++) game.parts.push({ k: 'spark', x: f.x, y: f.y - 150 * f.sc, vx: rnd(-12, 12), vy: rnd(-14, 4), life: 26, max: 26, c: GOLD[i % 3], w: 6 });
}
// 받는 데미지 배율
export function takenMul(d) { return (d && d.awake ? 0.8 : 1) * ((d && d.tkMul) || 1); }
// 매 프레임: 각성 중 회복 · 반짝임
export function gamblerWatch(f) {
  if (!f.awake || f.hp <= 0) return;
  f.regT = (f.regT || 0) + 1;
  if (f.regT >= 120) { f.regT = 0; if (f.hp < f.maxHp) { f.hp = Math.min(f.maxHp, f.hp + 1); f.lag = Math.max(f.lag, f.hp); } }
  if (game.frame % 5 === 0) game.parts.push({ k: 'spark', x: f.x + rnd(-50, 50) * f.sc, y: f.y - rnd(20, 300) * f.sc, vx: rnd(-1, 1), vy: rnd(-3, -1), life: 18, max: 18, c: GOLD[game.frame % 3], w: 4 });
}
export function speedMul(f) { return (f.awake ? 1.2 : 1) * (f.spMul || 1) * (f.slowT > 0 ? 0.6 : 1) * (f.buffT > 0 ? 1.2 : 1); }

function hand(f) { const p = f.pts; return p ? { x: p[8], y: p[9] } : { x: f.x + f.facing * 100 * f.sc, y: f.y - 220 * f.sc }; }
function owned(f) { return f.minion ? f.team : f.idx; }
function hitFoe(e, r, P) {
  const d = enemyOf(e), hb = hurtbox(d);
  if (hb && e.x + r > hb[0] && e.x - r < hb[0] + hb[2] && e.y + r > hb[1] && e.y - r < hb[1] + hb[3]) return resolveHit(game.f[e.owner], d, P, e.x - Math.sign(e.vx || 1) * 20, e.x, e.y);
  return null;
}
// ---------------------------------------------------------------- 생성
const SP = {
  gShot(f) {
    const h = hand(f);
    game.ents.push({ type: 'gshot', owner: owned(f), x: h.x + f.facing * 20 * f.sc, y: h.y, vx: 34 * f.facing, vy: 0, life: 40, P: P_SHOT });
    for (let i = 0; i < 6; i++) game.parts.push({ k: 'spark', x: h.x + f.facing * 24, y: h.y, vx: f.facing * rnd(3, 9), vy: rnd(-3, 3), life: 8, max: 8, c: '#ffd23c', w: 4 });
    sfx('bhit'); tone('square', 900, 200, 0.08, 0.08);
  },
  gCoin(f) {
    const h = hand(f);
    game.ents.push({ type: 'gcoin', owner: owned(f), x: h.x, y: h.y - 10, vx: 11 * f.facing, vy: -8, life: 110, bounce: 0, spin: 0, r: 22 * f.sc });
    sfx('whoosh'); tone('triangle', 1600, 2200, 0.1, 0.05);
  },
  gRico(f) {
    const h = hand(f);
    game.ents.push({ type: 'grico', owner: owned(f), x: h.x + f.facing * 30 * f.sc, y: h.y - 20, vx: 2 * f.facing, vy: -17, t: 0, shot: false, spin: 0, r: 22 * f.sc });
    tone('triangle', 1600, 2200, 0.1, 0.05);
  },
  gMines(f) {
    const mine = game.ents.filter((e) => e.type === 'gmine' && !e.dead && e.owner === owned(f));
    while (mine.length > 0 && mine.length + 3 > 3) mine.shift().dead = true;   // 덫은 3개까지
    [90, 170, 250].forEach((dx, i) => {
      const x = clamp(f.x + f.facing * dx * f.sc, WALL_L + 20, WALL_R - 20);
      game.ents.push({ type: 'gmine', owner: owned(f), x: f.x, y: f.y - 120 * f.sc, tx: x, vx: (x - f.x) / 14, vy: -9 - i, life: 360, land: false, r: 20 * f.sc });
    });
    sfx('whoosh'); tone('triangle', 1400, 1900, 0.12, 0.05);
  },
  gUlt(f) { game.ents.push({ type: 'gult', owner: f.idx, t: 0, ph: 'up', spin: 0, trail: [] }); }
};
// ---------------------------------------------------------------- 움직임
const U = {
  gshot(e) {
    if (netStuck(e, 10)) return;
    e.x += e.vx; e.y += e.vy; e.life--;
    if (e.life <= 0 || e.x < -40 || e.x > W + 40 || e.y > floorAtX(clamp(e.x, WALL_L, WALL_R))) { e.dead = true; return; }
    if (projBlockedByShield(e, 10) || projClash(e, 10)) { e.dead = true; return; }
    const r = hitFoe(e, 12, e.P);
    if (r && r !== 'none') { e.dead = true; burst(e.x, e.y, 8, '#ffd23c'); }
  },
  gcoin(e) {
    if (netStuck(e, e.r)) return;
    e.vy += 0.7; e.x += e.vx; e.y += e.vy; e.spin += 0.5; e.life--;
    const fl = floorAtX(clamp(e.x, WALL_L, WALL_R));
    if (e.y >= fl - e.r * 0.5) { e.y = fl - e.r * 0.5; e.bounce++; e.vy *= -0.55; e.vx *= 0.8; sfx('clang'); if (e.bounce > 2) { e.dead = true; return; } }
    if (e.life <= 0 || e.x < -40 || e.x > W + 40) { e.dead = true; return; }
    if (projBlockedByShield(e, e.r) || projClash(e, e.r)) { e.dead = true; return; }
    const heads = Math.random() < 0.5;
    const r = hitFoe(e, e.r, heads ? P_HEADS : P_TAILS);
    if (r && r !== 'none') { e.dead = true; burst(e.x, e.y, heads ? 18 : 8, '#ffd23c'); if (heads) { game.shake = Math.max(game.shake, 10); tone('triangle', 800, 1800, 0.3, 0.08); } }
  },
  grico(e) {
    e.t++; e.spin += 0.6;
    if (!e.shot) {
      e.vy += 0.9; e.x += e.vx; e.y += e.vy;
      if (e.vy >= 0 || e.t > 30) {
        // 꼭대기에서 총으로 동전을 맞힘 → 튕긴 총알이 상대에게
        e.shot = true; e.t = 0;
        const o = game.f[e.owner], d = enemyOf(e), hb = hurtbox(d);
        if (o) { const h = hand(o); game.ents.push({ type: 'flLine', owner: -1, x1: h.x, y1: h.y, x2: e.x, y2: e.y, w: 18, t: 0, max: 8, c: '#ffd23c' }); if (o.state === 'attack') o.poseOver = null; }
        const tx = hb ? hb[0] + hb[2] / 2 : e.x + 300, ty = hb ? hb[1] + hb[3] / 2 : e.y + 300, L = Math.hypot(tx - e.x, ty - e.y) || 1;
        game.ents.push({ type: 'gshot', owner: e.owner, x: e.x, y: e.y, vx: (tx - e.x) / L * 34, vy: (ty - e.y) / L * 34, life: 50, P: Object.assign({}, P_SHOT, { word: '팅!' }) });
        sfx('bhit'); tone('square', 2000, 600, 0.1, 0.08); burst(e.x, e.y, 10, '#ffd23c');
      }
    } else { e.vy += 0.8; e.y += e.vy; e.x += e.vx * 3; if (e.t > 30) e.dead = true; }
  },
  gmine(e) {
    e.life--;
    if (!e.land) {
      e.vy += 0.8; e.x += e.vx; e.y += e.vy;
      const fl = floorAtX(clamp(e.x, WALL_L, WALL_R));
      if (e.y >= fl - 6) { e.y = fl - 6; e.land = true; e.x = clamp(e.x, WALL_L, WALL_R); sfx('clang'); }
      return;
    }
    if (e.life <= 0) { e.dead = true; return; }
    const d = enemyOf(e), hb = hurtbox(d);
    if (hb && grounded(d) && e.x > hb[0] - 10 && e.x < hb[0] + hb[2] + 10 && hb[1] + hb[3] > e.y - 30) {
      const r = resolveHit(game.f[e.owner], d, P_MINE, e.x, e.x, e.y - 20);
      if (r !== 'none') { e.dead = true; burst(e.x, e.y - 10, 10, '#ffd23c'); }
    }
  },
  // 필살: 코인 저격
  gult(e) {
    const o = game.f[e.owner], d = oppOf(e.owner);
    if (!o || !d || d.hp <= 0) { endUlt(e, o); return; }
    e.t++; e.spin += 0.5;
    e.trail.unshift([e.x, e.y]); if (e.trail.length > 10) e.trail.pop();
    if (e.ph === 'up') {
      // 동전을 높이 띄움
      if (e.t === 1) { const h = hand(o); e.x0 = h.x; e.y0 = h.y; e.tx = clamp(d.x - o.facing * 40, WALL_L + 40, WALL_R - 40); tone('triangle', 1400, 2400, 0.2, 0.06); o.poseOver = 'SKY'; }
      const q = Math.min(1, e.t / 28), ease = 1 - (1 - q) * (1 - q);
      e.x = e.x0 + ((o.x + e.tx) / 2 - e.x0) * q; e.y = e.y0 + (110 - e.y0) * ease;
      if (e.t >= 30) { e.ph = 'aim'; e.t = 0; o.poseOver = 'GUN_UP'; }
      return;
    }
    if (e.ph === 'aim') {
      if (e.t === 10) {
        // 탕! 동전을 맞힘
        const h = hand(o); game.ents.push({ type: 'flLine', owner: -1, x1: h.x, y1: h.y, x2: e.x, y2: e.y, w: 30, t: 0, max: 12, c: '#ffd23c' });
        sfx('bhit'); sfx('clang'); tone('square', 2200, 500, 0.15, 0.1); game.flash = 2; burst(e.x, e.y, 16, '#ffd23c');
        e.ph = 'fall'; e.t = 0; o.poseOver = null;
      }
      return;
    }
    if (e.ph === 'fall') {
      // 상대를 향해 빠르게 꽂힘 (반드시 맞음)
      const hb = hurtbox(d), tx = hb ? hb[0] + hb[2] / 2 : d.x, ty = hb ? hb[1] + hb[3] * 0.4 : d.y - 200;
      const dx = tx - e.x, dy = ty - e.y, L = Math.hypot(dx, dy) || 1, sp = 46;
      if (L <= sp || e.t > 24) {
        e.x = tx; e.y = ty;
        directDmg(o, d, 360, '잭팟!', true, tx, ty);
        if (d.hp > 0) { setState(d, 'air'); d.vy = -14; d.vx = (d.x >= o.x ? 1 : -1) * 10; d.airInvul = true; }
        game.shake = Math.max(game.shake, 26); game.flash = 5;
        for (let i = 0; i < 36; i++) game.parts.push({ k: 'spark', x: tx, y: ty, vx: rnd(-14, 14), vy: rnd(-16, 6), life: 28, max: 28, c: GOLD[i % 3], w: 6 });
        if (!o.awake && Math.random() < 0.2) awaken(o);
        endUlt(e, o); return;
      }
      e.x += dx / L * sp; e.y += dy / L * sp;
    }
  }
};
function endUlt(e, o) {
  e.dead = true;
  if (o) { if (o.poseOver === 'SKY' || o.poseOver === 'GUN_UP') o.poseOver = null; if (o.state === 'attack' && o.move && o.move.super) o.mf = Math.max(o.mf, o.move.total - 2); }
}
export function installGambler() { Object.assign(SPAWN, SP); Object.assign(UPD, U); }
