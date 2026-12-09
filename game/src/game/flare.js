// 플레어: 손목에서 어깨까지 솟은 일본도 칼날을 가진 진한 파란색 검사
//  · 강 = 짧은 검기 · 특수 = 돌진 참격 · ↓+특수 = 원형 참격 · ↑+특수 = 순간 도약(2단 점프) → 다시 특수 = 순간 하강 참격
//  · 필살 = 돌진해서 띄운 뒤 공중 대시 44연격 (매 타 7% 치명타 ×1.5) → 마지막 타격으로 먼 벽까지 · 5초 동안 출혈 5회
import { sfx, tone } from '../core/audio.js';
import { W, WALL_L, WALL_R } from '../core/const.js';
import { clamp, rectHit, rnd } from '../core/util.js';
import { resolveHit } from './combat.js';
import { floorAtX, grounded, hurtbox, isInvul, setState } from './fighter.js';
import { burst, mkWord } from './fx.js';
import { SPAWN, enemyOf, oppOf } from './spawn.js';
import { UPD, netStuck, projBlockedByShield, projClash } from './entities.js';
import { directDmg } from './replica.js';
import { game } from './state.js';
import { koStart } from './world.js';
import { wallBetween } from './wall.js';

export const P_FWAVE = { dmg: 75, hs: 18, bs: 12, kb: 9, stop: 6, word: '슥!', sfx: 'whoosh', chip: 9 };
const P_CUT = { dmg: 7, hs: 12, bs: 8, kb: 0, stop: 1, word: '', sfx: 'punch', chip: 1, noScale: true };
const P_CUT_LAST = { dmg: 26, hs: 22, bs: 12, kb: 11, knock: true, launch: -10, stop: 8, word: '참격!', sfx: 'clang', chip: 4, big: true, noScale: true };
const BLADE = '#7fb4ff';

// ---------------------------------------------------------------- 도우미
function line(x1, y1, x2, y2, w, max, c) { game.ents.push({ type: 'flLine', owner: -1, x1, y1, x2, y2, w: w || 60, t: 0, max: max || 14, c: c || BLADE }); }
function slashFx(x, y, big, red) {
  const a = rnd(0, Math.PI), L = big ? 150 : rnd(70, 120);
  game.ents.push({ type: 'flCut', owner: -1, x, y, a, L, t: 0, max: big ? 10 : 7, red: !!red, w: big ? 9 : 5 });
}
// 여러 번 베는 참격 묶음 (매 타 resolveHit · 마지막 타격은 넘어뜨림)
function cuts(o, d, n) {
  game.ents.push({ type: 'flCuts', owner: o.idx, d, n, i: 0, t: 0, ok: true });
}
function inCircle(d, x, y, r) {
  const hb = hurtbox(d); if (!hb) return false;
  const nx = clamp(x, hb[0], hb[0] + hb[2]), ny = clamp(y, hb[1], hb[1] + hb[3]);
  return (nx - x) * (nx - x) + (ny - y) * (ny - y) <= r * r;
}
function foe(o) { const d = oppOf(o.idx); return d && !d.dummy ? d : null; }
function canCatch(d) { return d && !d.dummy && d.hp > 0 && !(d.mob && d.mobDead) && !isInvul(d) && d.state !== 'seized'; }
function seize(d) { setState(d, 'seized'); d.vx = d.vy = 0; d.move = null; d.mkey = null; d.wallBlast = false; d.airInvul = false; }

// ---------------------------------------------------------------- 입력
// 공중에서 ↑+특수 뒤에 특수를 다시 누르면 순간 하강
export function flareReq(f, inp, air) {
  if (!f.def.moves.dive) return null;
  if (air && inp.ps && f.flareAir) return 'dive';   // 도약 뒤에는 위를 누른 채여도 하강
  if (inp.ps && inp.up && f.flareUsed) return 'none';     // 2단 점프는 한 번만
  return null;
}
export function flareWatch(f) {
  if (!f.def || !f.def.moves || !f.def.moves.dive) return;
  if (grounded(f) && f.state !== 'attack') { f.flareUsed = false; f.flareAir = false; }
  if (f.bleedN > 0) bleedTick(f);
  // 필살 엔티티가 사라졌는데 자세가 남아 있으면 풀기 (멈춤 방지)
  if (!game.ents.some((e) => !e.dead && e.type === 'flSuper' && e.owner === f.idx)) {
    if (f.poseOver && f.flPoseSet) { f.poseOver = null; f.flPoseSet = false; }
    if (f.state === 'attack' && f.move && f.move.super && f.mf > 60 && !game.cine) f.mf = Math.max(f.mf, f.move.total - 2);
  }
}
// 출혈: 1초마다 한 번, 5회
export function bleedTick(f) {
  f.bleedT = (f.bleedT || 0) + 1;
  if (game.frame % 4 === 0) game.parts.push({ k: 'flame', x: f.x + rnd(-30, 30) * f.sc, y: f.y - rnd(60, 260) * f.sc, vx: rnd(-0.5, 0.5), vy: rnd(1, 3), life: 20, max: 20, s: rnd(4, 8), c: '#c8141e' });
  if (f.bleedT >= 60) {
    f.bleedT = 0; f.bleedN--;
    if (game.mode === 'fight' && f.hp > 0) {
      f.hp = Math.max(1, f.hp - 12); f.flash = 6;
      const w = mkWord('출혈', f.x, f.y - 360 * f.sc, false); w.fill = '#ff4a4a'; w.stroke = '#3a0000'; w.size = 80; game.words.push(w);
      for (let i = 0; i < 10; i++) game.parts.push({ k: 'spark', x: f.x, y: f.y - 180 * f.sc, vx: rnd(-6, 6), vy: rnd(-8, 2), life: 16, max: 16, c: '#d01818', w: 4 });
      tone('sawtooth', 220, 120, 0.12, 0.08);
    }
  }
}
// 다른 캐릭터에게도 출혈이 돌도록 (world.js 에서 모든 파이터에 호출)
export function bleedAll(f) { if (f.bleedN > 0 && !(f.def && f.def.moves && f.def.moves.dive)) bleedTick(f); }

// ---------------------------------------------------------------- 생성
const SP = {
  // 강: 짧은 거리 검기
  fwave(f) {
    const k = f.sc, x = f.x + f.facing * 110 * k, y = f.y - 220 * k;
    game.ents.push({ type: 'fwave', owner: f.idx, x, y, vx: 22 * f.facing, dir: f.facing, life: 18, max: 18, r: 46 * k, sc: k });
    sfx('whoosh'); tone('triangle', 900, 500, 0.12, 0.06);
  },
  // 특수: 돌진 → 지나간 범위에 있으면 수많은 참격
  flDash(f) {
    const d = foe(f), k = f.sc, x0 = f.x, maxD = 560 * k;
    let tx = clamp(f.x + f.facing * maxD, WALL_L + 40, WALL_R - 40), hit = false;
    if (d && (d.x - f.x) * f.facing > 0 && Math.abs(d.x - f.x) <= maxD + 60 && !wallBetween(f.x, d.x)) {
      const hb = hurtbox(d);
      if (hb && hb[1] < f.y && hb[1] + hb[3] > f.y - 300 * k) { tx = clamp(d.x - f.facing * 110 * k, WALL_L + 40, WALL_R - 40); hit = true; }
    }
    f.x = tx; f.vx = 0;
    line(x0, f.y - 170 * k, tx, f.y - 170 * k, 120 * k, 16);
    sfx('dash'); sfx('whoosh');
    if (hit && d) cuts(f, d, 12);
  },
  // ↓+특수: 둘레에서 사방으로 참격이 날아와 원 안을 벤다
  flRing(f) {
    const k = f.sc, cx = f.x, cy = f.y - 160 * k, R = 300 * k;
    game.ents.push({ type: 'flRing', owner: f.idx, x: cx, y: cy, R, t: 0, done: false });
    sfx('whoosh'); tone('triangle', 600, 1200, 0.25, 0.06);
  },
  // ↑+특수: 순간 도약 (2단 점프)
  flBlink(f) {
    const k = f.sc, y0 = f.y, ny = Math.max(440, f.y - 300 * k);
    f.y = ny; f.vy = -16; f.vx = f.facing * 3; f.flareUsed = true; f.flareAir = true;
    line(f.x, y0 - 150 * k, f.x, ny - 150 * k, 90 * k, 14);
    sfx('whoosh'); tone('sine', 500, 1400, 0.12, 0.06);
  },
  // 다시 특수: 순간 하강 참격
  flDive(f) {
    // 앞쪽 아래로 대각선 순간 하강
    const k = f.sc, x0 = f.x, y0 = f.y, tx = clamp(f.x + f.facing * 180 * k, WALL_L + 30, WALL_R - 30), fl = floorAtX(tx);
    f.x = tx; f.y = fl; f.vy = 0; f.vx = 0; f.flareAir = false;
    line(x0, y0 - 150 * k, tx, fl - 150 * k, 90 * k, 14);
    game.shake = Math.max(game.shake, 12); sfx('boom_s');
    for (let i = 0; i < 12; i++) game.parts.push({ k: 'dust', x: f.x + rnd(-120, 120), y: fl - rnd(4, 26), vx: rnd(-8, 8), vy: rnd(-4, 0), life: 22, max: 22, s: rnd(0.8, 1.5) });
    game.ents.push({ type: 'flDiveHit', owner: f.idx, t: 0 });
  },
  flSuper(f) {
    f.flPoseSet = true;
    game.ents.push({ type: 'flSuper', owner: f.idx, t: 0, ph: 'dash', lines: [], crit: 0, n: 0 });
  }
};

// ---------------------------------------------------------------- 움직임
const U = {
  fwave(e) {
    if (netStuck(e, e.r)) return;
    e.x += e.vx; e.life--;
    if (e.life <= 0 || e.x < -80 || e.x > W + 80) { e.dead = true; return; }
    if (projBlockedByShield(e, e.r * 0.6) || projClash(e, e.r * 0.6)) { e.dead = true; return; }
    const d = enemyOf(e), hb = hurtbox(d);
    if (hb && Math.abs(e.x - (hb[0] + hb[2] / 2)) < e.r * 0.6 + hb[2] / 2 && e.y + e.r > hb[1] && e.y - e.r < hb[1] + hb[3]) {
      if (resolveHit(game.f[e.owner], d, P_FWAVE, e.x, e.x, e.y) !== 'none') { e.dead = true; slashFx(e.x, e.y, true); }
    }
  },
  flLine(e) { e.t++; if (e.t >= e.max) e.dead = true; },
  flCut(e) { e.t++; if (e.t >= e.max) e.dead = true; },
  flCuts(e) {
    const o = game.f[e.owner], d = e.d;
    if (!o || !d || d.hp <= 0 || game.mode !== 'fight') { e.dead = true; return; }
    e.t++;
    if (e.t % 2 !== 0) return;
    e.i++;
    // 공중에 뜬 상대에게는 첫 타 포함 2번까지만 (2번째가 마무리)
    if (e.i >= 2 && !grounded(d)) e.n = e.i;
    const last = e.i >= e.n, hb = hurtbox(d);
    const cx = hb ? hb[0] + hb[2] / 2 : d.x, cy = hb ? hb[1] + hb[3] / 2 : d.y - 150;
    if (d.state === 'seized') { e.dead = true; return; }
    if (e.hit1) { d.airInvul = false; d.juggle = 0; }
    const r = resolveHit(o, d, last ? P_CUT_LAST : P_CUT, o.x, cx + rnd(-30, 30), cy + rnd(-60, 60));
    slashFx(cx + rnd(-50, 50), cy + rnd(-80, 80), last);
    if (r === 'parry' || r === 'none') { e.dead = true; return; }
    e.hit1 = true;
    if (r === 'hit' && !last && d.state === 'hit') { d.vx = 0; d.stun = Math.max(d.stun, 10); }
    if (e.i % 3 === 0) tone('triangle', 1200 + rnd(-200, 200), 700, 0.04, 0.05);
    if (last) e.dead = true;
  },
  // 순간 하강 뒤: 플레어 몸과 상대 몸이 닿았을 때만 참격 (원 표시 없음)
  flDiveHit(e) {
    const o = game.f[e.owner]; e.t++;
    if (!o || e.t > 10) { e.dead = true; return; }
    const d = foe(o), a = hurtbox(o), b = d && hurtbox(d);
    if (!a || !b || d.hp <= 0) return;
    const pad = 24 * (o.sc || 1);
    if (rectHit([a[0] - pad, a[1], a[2] + pad * 2, a[3]], b)) { e.dead = true; cuts(o, d, 10); sfx('clang'); }
  },
  flRing(e) {
    e.t++;
    if (!e.done && e.t >= 10) {
      e.done = true;
      const o = game.f[e.owner], d = o && foe(o);
      if (o && d && d.hp > 0 && inCircle(d, e.x, e.y, e.R)) cuts(o, d, e.small ? 10 : 14);
      for (let i = 0; i < 6; i++) slashFx(e.x + rnd(-e.R, e.R) * 0.6, e.y + rnd(-e.R, e.R) * 0.5, false);
      sfx('clang');
    }
    if (e.t >= 22) e.dead = true;
  },
  flSuper(e) {
    const o = game.f[e.owner]; if (!o || o.hp <= 0) { endSuper(e, o); return; }
    const d = oppOf(e.owner);
    e.t++;
    const t = e.t, k = o.sc;
    e.lines.forEach((l) => l.t++); e.lines = e.lines.filter((l) => l.t < 10);
    if (e.ph === 'dash') {
      // 빠르게 상대에게 돌진
      if (t === 1) {
        e.x0 = o.x;
        if (!canCatch(d) || wallBetween(o.x, d.x)) { e.ph = 'miss'; e.t = 0; return; }
        const side = d.x >= o.x ? 1 : -1;
        o.facing = side; o.x = clamp(d.x - side * 120 * k, WALL_L + 40, WALL_R - 40);
        line(e.x0, o.y - 170 * k, o.x, o.y - 170 * k, 120 * k, 16); sfx('dash');
      }
      o.poseOver = 'LUNGE';
      if (t === 3) {
        // 올려 베기로 띄움
        seize(d); e.fl = floorAtX(d.x);
        e.cx = clamp(d.x, WALL_L + 260, WALL_R - 260); e.cy = Math.max(420, e.fl - 380);
        e.dy0 = d.y;
        directDmg(o, d, 30, '참격!', true, d.x, d.y - 200);
        sfx('whoosh'); slashFx(d.x, d.y - 180, true);
        if (d.hp <= 0) { endSuper(e, o); return; }
      }
      if (t > 3 && t <= 12 && d.state === 'seized') {
        const q = (t - 3) / 9; d.x = d.x + (e.cx - d.x) * 0.35; d.y = e.dy0 + (e.cy - e.dy0) * (1 - (1 - q) * (1 - q));
      }
      if (t >= 12) { e.ph = 'air'; e.t = 0; e.px = o.x; e.py = o.y; }
      return;
    }
    if (e.ph === 'miss') {
      o.poseOver = 'LUNGE';
      if (t === 1) { const tx = clamp(o.x + o.facing * 500 * k, WALL_L + 40, WALL_R - 40); line(o.x, o.y - 170 * k, tx, o.y - 170 * k, 120 * k, 16); o.x = tx; sfx('dash'); game.words.push(mkWord('놓쳤다!', o.x, o.y - 420, false)); }
      if (t > 14) endSuper(e, o);
      return;
    }
    if (e.ph === 'air') {
      // 공기를 박차며 44번 대시 공격 (약 2.5초)
      if (d.state !== 'seized') { e.ph = 'fall'; e.t = 0; return; }
      d.x = e.cx; d.y = e.cy + Math.sin(t * 0.5) * 4;
      const tc = d.y - 150;
      const step = 150 / 44;
      if (e.n < 43 && t >= (e.n + 1) * step) {
        e.n++;
        // 상대를 꿰뚫고 반대편으로: 무작위 각도
        e.ang = (e.ang == null ? rnd(0, 6.28) : e.ang + Math.PI + rnd(-0.8, 0.8)); const a = e.ang, R = rnd(180, 260) * k;
        const nx = clamp(e.cx + Math.cos(a) * R, WALL_L + 30, WALL_R - 30), ny = clamp(tc + Math.sin(a) * R * 0.8 + 150 * k, 300, e.fl);
        e.lines.push({ x1: e.px, y1: e.py - 150 * k, x2: nx, y2: ny - 150 * k, t: 0 });
        e.px = nx; e.py = ny;
        o.x = nx; o.y = ny; o.vy = 0; o.vx = 0; o.facing = e.cx >= nx ? 1 : -1;
        const crit = Math.random() < 0.07;
        if (crit) e.crit++;
        hitOnce(o, d, crit ? 9 : 6, crit);
        slashFx(e.cx + rnd(-40, 40), tc + rnd(-60, 60), crit, crit);
        if (e.n % 2 === 0) tone('triangle', 1400 + rnd(-300, 300), 600, 0.035, 0.05);
        if (d.hp <= 0) { e.ph = 'fall'; e.t = 0; return; }
      }
      o.poseOver = (e.n % 2) ? 'LUNGE' : 'DASH'; o.y = e.py; o.x = e.px; o.vy = 0;
      if (e.n >= 43 && t >= 150) {
        // 마지막 44번째: 가장 먼 벽까지 날림
        const far = (e.cx - WALL_L) > (WALL_R - e.cx) ? -1 : 1;
        const sx = clamp(e.cx - far * 200 * k, WALL_L + 30, WALL_R - 30);
        e.lines.push({ x1: e.px, y1: e.py - 150 * k, x2: sx, y2: tc, t: 0 });
        o.x = sx; o.y = tc + 150 * k; o.facing = far;
        e.n = 44;
        const crit = Math.random() < 0.07; if (crit) e.crit++;
        d.invul = 0; setState(d, 'hit'); d.stun = 2; d.y = Math.min(d.y, e.fl - 1);
        resolveHit(o, d, { dmg: crit ? 60 : 40, hs: 30, bs: 16, kb: 14, stop: 14, word: crit ? '치명타!' : '참격!', sfx: 'boom', big: true, superHit: true, noScale: true, wallBlast: true }, sx, d.x, tc);
        d.wallBlast = true; d.airInvul = true; d.vx = far * 44; d.vy = -8;
        if (d.hp > 0) { d.bleedN = 5; d.bleedT = 0; }
        slashFx(d.x, tc, true, crit); game.flash = 5; game.shake = Math.max(game.shake, 26);
        if (e.crit > 0) {
          const w = mkWord('치명타 ' + e.crit + '회!', W / 2, 330, true);
          w.fill = '#ff2a2a'; w.stroke = '#3a0000'; w.size = 190; w.max = 80; w.rot = 0; game.words.push(w);
          tone('sawtooth', 300, 900, 0.3, 0.12);
        }
        e.ph = 'fall'; e.t = 0;
      }
      return;
    }
    if (e.ph === 'fall') {
      o.poseOver = 'JUMP';
      if (d && d.state === 'seized') { setState(d, 'air'); d.vy = -6; d.vx = 0; }
      if (o.y >= floorAtX(o.x) - 1 || t > 90) endSuper(e, o);
    }
  }
};
// 공중 연격 한 방 (막을 수 없음 · 멈춤 없이 빠르게)
function hitOnce(o, d, n, crit) {
  if (d.mob) { directDmg(o, d, n, '', false, d.x, d.y - 150); return; }
  const m = (o.sc > 1.5 ? 1.3 : 1) * (o.revived ? 1.2 : 1) * (o.dmgMul || 1);
  d.hp = Math.max(0, d.hp - Math.round(n * m)); d.flash = 4;
  o.gauge = Math.min(1000, o.gauge + n * 0.3);
  d.comboTaken++; o.comboN = d.comboTaken; o.comboT = 80;
  game.shake = Math.max(game.shake, crit ? 10 : 4);
  if (crit) { game.hitstop = Math.max(game.hitstop, 2); for (let i = 0; i < 8; i++) game.parts.push({ k: 'spark', x: d.x, y: d.y - 150, vx: rnd(-10, 10), vy: rnd(-10, 6), life: 14, max: 14, c: '#ff3a3a', w: 5 }); }
  if (d.hp <= 0 && game.mode === 'fight') { setState(d, 'air'); d.vy = -12; d.vx = 0; koStart(o, d); }
}
function endSuper(e, o) {
  e.dead = true;
  const d = o ? oppOf(o.idx) : null;
  if (d && d.state === 'seized' && e.ph !== 'fall') { setState(d, 'air'); d.vy = -6; d.vx = 0; }
  if (o) {
    o.poseOver = null; o.flPoseSet = false;
    if (o.state === 'attack' && o.move && o.move.super) o.mf = Math.max(o.mf, o.move.total - 2);
  }
}

export function installFlare() { Object.assign(SPAWN, SP); Object.assign(UPD, U); }
