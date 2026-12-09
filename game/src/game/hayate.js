// 하야테: 흰 도복의 무도가
//  · 특수 = 장풍 · ↓→+약/강 = 승룡권(약/강) · ↓←+약/강 = 용권선풍각
//  · 필살 = 오류겐: 약한 승룡권 2번 + 강한 승룡권 1번
//    근처에서 맞거나 막으면 잡혀서 슬로 모션으로 기 36연타 (한 번 맞을 때마다 10도씩 돌아 360도) · 막으면 데미지 절반
import { sfx, tone, voice } from '../core/audio.js';
import { W, WALL_L, WALL_R } from '../core/const.js';
import { clamp, rnd } from '../core/util.js';
import { resolveHit } from './combat.js';
import { floorAtX, grounded, hurtbox, isInvul, setState } from './fighter.js';
import { burst, mkWord } from './fx.js';
import { SPAWN, enemyOf, oppOf } from './spawn.js';
import { UPD, netStuck, projBlockedByShield, projClash } from './entities.js';
import { directDmg } from './replica.js';
import { game } from './state.js';
import { koStart } from './world.js';

export const P_HADO = { dmg: 70, hs: 18, bs: 12, kb: 9, stop: 7, word: '파앗!', sfx: 'boom_s', chip: 10 };

// ---------------------------------------------------------------- 커맨드 입력 (↓→ / ↓←)
// 매 프레임 호출: 아래를 누른 뒤 14프레임 안에 앞/뒤를 새로 누르면 기록
export function trackCmd(f, inp) {
  const mv0 = f.def && f.def.moves; if (!mv0 || !(mv0.dpl || mv0.cmf || mv0.cmb)) return;
  const fr = game.frame;
  const fwdP = f.facing === 1 ? inp.pright : inp.pleft, backP = f.facing === 1 ? inp.pleft : inp.pright;
  if (inp.down) f.cDown = fr;
  const recentDown = fr - (f.cDown == null ? -99 : f.cDown) <= 14;
  if (fwdP && recentDown) f.cFwd = fr;
  if (backP && recentDown) f.cBack = fr;
}
// 지금 약/강을 누르면 나갈 커맨드 기술
export function cmdMove(f, inp) {
  const mv0 = f.def.moves; if (!(mv0.dpl || mv0.cmf || mv0.cmb) || !(inp.pl || inp.ph)) return null;
  const fr = game.frame, a = fr - (f.cFwd == null ? -99 : f.cFwd), b = fr - (f.cBack == null ? -99 : f.cBack);
  if (a <= 10 && (a <= b) && (mv0.cmf || mv0.dpl)) { f.cFwd = -99; return mv0.cmf ? 'cmf' : inp.ph ? 'dph' : 'dpl'; }
  if (b <= 10 && (mv0.cmb || mv0.tatsu)) { f.cBack = -99; return mv0.cmb ? 'cmb' : 'tatsu'; }
  return null;
}
// ↓←+공격은 반격기 대신 용권선풍각
export function cmdBlocksCounter(f) { return !!(f.def && f.def.moves && (f.def.moves.tatsu || f.def.moves.cmb) && game.frame - (f.cDown == null ? -99 : f.cDown) <= 14); }

// ---------------------------------------------------------------- 도우미
function handPos(f) {
  const p = f.pts; if (p) return { x: p[8], y: p[9] };
  return { x: f.x + f.facing * 90 * f.sc, y: f.y - 230 * f.sc };
}
function kiSpark(x, y, n, big) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2), s = rnd(2, big ? 16 : 7);
    game.parts.push({ k: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 16, max: 16, c: Math.random() < 0.5 ? '#9fe6ff' : '#ffffff', w: big ? 6 : 4 });
  }
}
function guardingNow(d) {
  if (!d.inp) return false;
  const o = game.f[1 - d.idx], fromRight = o ? o.x > d.x : true, holdBack = fromRight ? d.inp.left : d.inp.right;
  return holdBack && (d.state === 'idle' || d.state === 'walk' || d.state === 'crouch' || d.state === 'block');
}
function canCatch(d) { return d && !d.dummy && d.hp > 0 && !(d.mob && d.mobDead) && !isInvul(d) && d.state !== 'seized'; }
function seize(d) { setState(d, 'seized'); d.vx = d.vy = 0; d.move = null; d.mkey = null; d.wallBlast = false; d.airInvul = false; }
// 막을 수 없는 작은 데미지 (기 연타 한 방): 멈춤 없이
function tick(o, d, n, x, y) {
  if (d.mob) return;
  const m = (o.sc > 1.5 ? 1.3 : 1) * (o.revived ? 1.2 : 1) * (o.dmgMul || 1);
  d.hp = Math.max(0, d.hp - n * m); d.flash = 4;
  o.gauge = Math.min(1000, o.gauge + n * 0.3);
  d.comboTaken++; o.comboN = d.comboTaken; o.comboT = 80;
  kiSpark(x, y, 5, false);
  if (d.hp <= 0 && game.mode === 'fight') { setState(d, 'air'); d.vy = -12; d.vx = 0; koStart(o, d); }
}

// ---------------------------------------------------------------- 생성
const SP = {
  hadoken(f) {
    const h = handPos(f), r = 30 * f.sc;
    game.ents.push({ type: 'hadoken', owner: f.idx, x: h.x + f.facing * 30 * f.sc, y: h.y, vx: 15 * f.facing, r, life: 160, trail: [], t: 0, dir: f.facing });
    sfx('whoosh'); tone('sine', 220, 520, 0.25, 0.12);
  },
  // 용권선풍각의 회오리 (보이는 효과만, 판정은 발차기)
  tornado(f) { game.ents.push({ type: 'tornado', owner: f.idx, t: 0, x: f.x, y: f.y }); },
  // 내려찍기: 땅에 닿으면 충격파
  hslamLand(f) { game.ents.push({ type: 'hslamLand', owner: f.idx, t: 0 }); },
  oryu(f) {
    game.ents.push({ type: 'oryu', owner: f.idx, t: 0, i: 0, caught: false, blocked: false, ph: 'dp', hits: 0 });
  }
};

// ---------------------------------------------------------------- 움직임
const DP_LEN = [26, 26, 0];      // 약 승룡권 두 번 (마지막 강 승룡권은 따로)
const U = {
  tornado(e) {
    const o = game.f[e.owner]; e.t++;
    if (!o || o.state !== 'attack' || o.mkey !== 'tatsu' || e.t > 90) { e.fade = (e.fade || 0) + 1; if (e.fade > 12) e.dead = true; return; }
    e.x = o.x; e.y = floorAtX(o.x); e.top = o.y - 300 * o.sc;
    if (e.t % 4 === 0) game.parts.push({ k: 'dust', x: e.x + rnd(-90, 90), y: e.y - rnd(4, 30), vx: rnd(-5, 5), vy: rnd(-4, -1), life: 22, max: 22, s: rnd(0.8, 1.5) });
  },
  hslamLand(e) {
    const o = game.f[e.owner]; e.t++;
    if (!o || e.t > 70 || (o.state !== 'attack' && e.t > 2)) { e.dead = true; return; }
    if (e.t > 2 && grounded(o)) {
      e.dead = true;
      game.shake = Math.max(game.shake, 18); sfx('boom');
      for (let i = 0; i < 12; i++) game.parts.push({ k: 'dust', x: o.x + rnd(-180, 180), y: o.y - rnd(4, 30), vx: rnd(-9, 9), vy: rnd(-5, 0), life: 24, max: 24, s: rnd(1, 1.8) });
      game.parts.push({ k: 'ring', x: o.x, y: o.y - 20, life: 12, max: 12, c: '#8fd8ff' });
      const d = oppOf(o.idx);
      if (d && !d.dummy && d.hp > 0 && grounded(d) && Math.abs(d.x - o.x) < 200 * o.sc) resolveHit(o, d, { dmg: 35, hs: 18, bs: 10, kb: 7, knock: true, launch: -10, stop: 6, word: '쿵!', sfx: 'boom_s', chip: 5, low: true }, o.x, d.x, d.y - 60);
    }
  },
  hadoken(e) {
    if (netStuck(e, e.r)) return;
    e.t++;
    e.trail.unshift([e.x, e.y]); if (e.trail.length > 8) e.trail.pop();
    e.x += e.vx; e.life--;
    if (e.life <= 0 || e.x < -80 || e.x > W + 80) { e.dead = true; return; }
    if (projBlockedByShield(e, e.r) || projClash(e, e.r)) { e.dead = true; kiSpark(e.x, e.y, 14, true); return; }
    const d = enemyOf(e), hb = hurtbox(d);
    if (hb && circleRect(e.x, e.y, e.r, hb)) {
      if (resolveHit(game.f[e.owner], d, P_HADO, e.x, e.x, e.y) !== 'none') { e.dead = true; kiSpark(e.x, e.y, 18, true); burst(e.x, e.y, 14, '#6ac8ff'); }
    }
  },
  oryu(e) {
    const o = game.f[e.owner]; if (!o || o.hp <= 0) { finish(e, o); return; }
    const d = oppOf(e.owner);
    e.t++;
    const t = e.t;
    if (e.ph === 'dp') {
      // 약한 승룡권 (e.i = 0, 1)
      const L = DP_LEN[e.i];
      if (t === 1) {
        e.fl = floorAtX(o.x); voice('v_shoryu'); sfx('whoosh');
        if (!e.caught && canCatch(d) && near(o, d)) {
          e.caught = true; e.blocked = guardingNow(d); seize(d); d.oryu = true;
          game.words.push(mkWord(e.blocked ? '막아도 소용없다!' : '잡았다!', d.x, d.y - 420, true));
        }
      }
      const q = t / L, lift = Math.sin(Math.PI * Math.min(1, q)) * 170;
      o.y = e.fl - lift; o.vy = 0; o.x = clamp(o.x + o.facing * 2.5, WALL_L, WALL_R);
      o.poseOver = t < 4 ? 'UPPER_W' : q < 0.8 ? 'UPPER' : 'JUMP';
      const h = handPos(o); if (t > 3 && t < L - 6) game.parts.push({ k: 'flame', x: h.x + rnd(-8, 8), y: h.y + rnd(-8, 8), vx: rnd(-1, 1), vy: rnd(-3, -1), life: 16, max: 16, s: rnd(8, 14), c: '#7fd8ff' });
      if (e.caught && d.state === 'seized') {
        const ty = e.fl - (e.i === 0 ? 200 : 280);
        d.x = clamp(o.x + o.facing * 95, WALL_L + 40, WALL_R - 40);
        d.y = Math.min(d.y, Math.max(ty, o.y - 150));
        if (t === 5) directDmg(o, d, e.blocked ? 18 : 35, e.blocked ? '막기!' : '퍽!', false, d.x, d.y - 200);
        if (d.hp <= 0) { finish(e, o); return; }
      }
      if (t >= L) {
        o.y = e.fl;
        if (!e.caught && canCatch(d) && near(o, d)) { /* 다음 승룡권에서 잡기 */ }
        e.i++; e.t = 0;
        if (e.i >= 2) e.ph = 'big';
      }
      return;
    }
    if (e.ph === 'big') {
      // 강한 승룡권: 높이 솟구치고, 잡았으면 슬로 모션 기 연타
      if (t === 1) {
        e.fl = floorAtX(o.x); voice('v_oryu'); sfx('boom_s'); game.flash = 3;
        if (!e.caught && canCatch(d) && near(o, d)) { e.caught = true; e.blocked = guardingNow(d); seize(d); d.oryu = true; }
      }
      const rise = Math.min(1, t / 10), top = e.fl - 190;
      o.y = e.fl + (top - e.fl) * (1 - (1 - rise) * (1 - rise)); o.vy = 0;
      o.poseOver = t < 3 ? 'UPPER_W' : 'UPPER';
      const h = handPos(o);
      for (let k = 0; k < 2; k++) game.parts.push({ k: 'flame', x: h.x + rnd(-12, 12), y: h.y + rnd(-12, 12), vx: rnd(-1.5, 1.5), vy: rnd(-4, -1), life: 18, max: 18, s: rnd(10, 18), c: Math.random() < 0.5 ? '#7fd8ff' : '#ffffff' });
      if (e.caught && d.state === 'seized') {
        d.x = clamp(o.x + o.facing * 70, WALL_L + 40, WALL_R - 40);
        d.y = Math.min(d.y, o.y - 200);
        if (t === 6) {
          directDmg(o, d, e.blocked ? 20 : 40, '쾅', true, d.x, d.y - 200);
          if (d.hp <= 0) { finish(e, o); return; }
          e.ph = 'ki'; e.t = 0; e.slow = true; game.timeScale = 0.35; game.slowAcc = 0; game.slowOwner = 'oryu';
          game.words.push(mkWord('오류겐!', o.x, o.y - 520, true));
        }
        return;
      }
      if (t >= 14) { e.ph = 'fall'; e.t = 0; }
      return;
    }
    if (e.ph === 'ki') {
      // 기 36연타: 맞을 때마다 10도씩 돌아서 360도
      o.y = e.fl - 190; o.vy = 0; o.poseOver = 'UPPER';
      e.beam = true;
      { const hh = handPos(o); e.bx = hh.x; e.by = hh.y; }
      if (d.state === 'seized') { d.x = clamp(o.x + o.facing * 70, WALL_L + 40, WALL_R - 40); d.y = o.y - 210 - Math.sin(t * 0.3) * 6; }
      if (t % 2 === 0 && e.hits < 36 && d.state === 'seized') {
        e.hits++;
        d.spin = (d.spin || 0) + 10 * o.facing;
        const cy = d.y - 150; e.tx = d.x; e.ty = cy;
        tick(o, d, e.blocked ? 2 : 4, d.x + rnd(-30, 30), cy + rnd(-40, 40));
        game.shake = Math.max(game.shake, 4);
        if (e.hits % 3 === 0) tone('square', 300 + e.hits * 18, 200 + e.hits * 18, 0.05, 0.05);
        if (e.hits % 6 === 0) game.parts.push({ k: 'ring', x: d.x, y: cy, life: 10, max: 10, c: '#9fe6ff' });
        if (d.hp <= 0) { finish(e, o); return; }
      }
      if (e.hits >= 36 || d.state !== 'seized') {
        e.beam = false;
        if (d.state === 'seized') {
          d.spin = 0;
          setState(d, 'hit'); d.stun = 2; d.invul = 0; d.y = Math.min(d.y, o.y - 200);
          directDmg(o, d, e.blocked ? 25 : 50, '콰앙!', true, d.x, d.y - 150);
          if (d.hp > 0) { setState(d, 'air'); d.vy = -10; d.vx = o.facing * 12; d.airInvul = true; }
          kiSpark(d.x, d.y - 150, 30, true); game.flash = 5; game.shake = Math.max(game.shake, 26);
        }
        d.oryu = false;
        if (e.slow) { e.slow = false; if (game.mode === 'fight' && game.timeScale < 1) game.timeScale = 1; }
        e.ph = 'fall'; e.t = 0;
      }
      return;
    }
    if (e.ph === 'fall') {
      o.poseOver = 'JUMP';
      if (d && d.state === 'seized' && d.oryu) { setState(d, 'air'); d.vy = -6; d.oryu = false; d.spin = 0; }
      // 중력에 맡기고, 땅에 닿으면 끝
      if (o.y >= floorAtX(o.x) - 1 || t > 90) finish(e, o);
    }
  }
};
function near(o, d) { return Math.abs(d.x - o.x) < 250 * o.sc && (d.x - o.x) * o.facing > -60 && Math.abs(d.y - o.y) < 300; }
function finish(e, o) {
  e.dead = true; e.beam = false;
  if (e.slow && game.mode === 'fight' && game.timeScale < 1) game.timeScale = 1;
  const d = o ? oppOf(o.idx) : null;
  if (d && d.oryu) { d.oryu = false; d.spin = 0; if (d.state === 'seized') { setState(d, 'air'); d.vy = -6; d.vx = 0; } }
  if (o) {
    o.poseOver = null;
    if (o.state === 'attack' && o.move && o.move.super) o.mf = Math.max(o.mf, o.move.total - 2);
  }
}
function circleRect(cx, cy, r, b) { const nx = clamp(cx, b[0], b[0] + b[2]), ny = clamp(cy, b[1], b[1] + b[3]); return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) <= r * r; }

// ---------------------------------------------------------------- 멈춤 방지
// 기술 엔티티가 (부활 장면 등으로) 갑자기 사라져도 잡힌 상대·하야테가 그대로 굳지 않게 풀어 준다
const HOLDERS = ['oryu', 'rcSuper', 'rcUp', 'flSuper', 'hhang', 'gult', 'csuper'];
function holderAlive() { return game.ents.some((e) => !e.dead && HOLDERS.indexOf(e.type) >= 0); }
export function seizeWatch(f) {
  f.seizeT = (f.seizeT || 0) + 1;
  if (f.seizeT > 240 && !holderAlive()) { f.seizeT = 0; f.spin = 0; f.oryu = false; setState(f, 'air'); f.vy = -4; f.vx = 0; }
}
export function hayateWatch(f) {
  if (f.dpAir && grounded(f) && f.state !== 'attack') f.dpAir = false;
  if (f.state !== 'seized') f.seizeT = 0;
  if (f.spin && f.state !== 'seized') f.spin = 0;
  const live = game.ents.some((e) => !e.dead && e.type === 'oryu');
  if (!live) {
    if (f.poseOver === 'UPPER' || f.poseOver === 'UPPER_W' || (f.poseOver === 'JUMP' && f.def && f.def.moves && f.def.moves.dpl)) f.poseOver = null;
    if (f.def && f.def.moves && f.def.moves.dpl && f.state === 'attack' && f.move && f.move.super && f.mf > 60 && !game.cine) f.mf = Math.max(f.mf, f.move.total - 2);
    if (game.mode === 'fight' && game.timeScale < 1 && !game.cine && f.idx === 0 && game.slowOwner === 'oryu') { game.timeScale = 1; game.slowOwner = null; }
  }
}
export function installHayate() { Object.assign(SPAWN, SP); Object.assign(UPD, U); }
