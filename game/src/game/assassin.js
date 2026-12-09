// 어쌔신: 검은 몸 · 귀에 작은 무전기 · 칼과 총
//  · 강 = 칼로 찌른 뒤 베기 (2연타)
//  · 특수 = 칼을 던지고(포물선으로 점점 떨어짐) 바로 권총으로 바꿔 한 발
//  · ↑+특수 = 공중으로 칼 3개 → 상대 주위에 무작위로 떨어짐 (떨어질 자리에 표시)
//  · ↓+특수 = 강한 펀치 · 맞으면 물러난 상대에게 권총 사격 (빗나가면 그대로 끝)
//  · 필살 = 처형: 돌진해 붙잡으면 칼로 5번 베고 공중으로 띄움 → 소총 한 발 → 뒤로 물러남
//           → 상대가 느리게 일어나는 동안 화면이 상대 쪽으로 천천히 확대 → 한 번에 풀리며 미니건 50발
//           (붙잡힌 뒤로 끝날 때까지 두 사람 모두 조작 불가 · 웨이브·보스 모드에선 근처 적에게 큰 피해)
import { sfx, tone } from '../core/audio.js';
import { W, WALL_L, WALL_R } from '../core/const.js';
import { clamp, rnd } from '../core/util.js';
import { resolveHit } from './combat.js';
import { floorAtX, hurtbox, isInvul, setState, startMove, grounded } from './fighter.js';
import { mkWord } from './fx.js';
import { SPAWN, enemyOf, oppOf } from './spawn.js';
import { UPD, projBlockedByShield, projClash } from './entities.js';
import { directDmg } from './replica.js';
import { hpFloor } from './charx.js';
import { koStart } from './world.js';
import { game } from './state.js';

const P_KNIFE = { dmg: 45, hs: 16, bs: 10, kb: 6, stop: 5, word: '푹!', sfx: 'punch', chip: 6 };
const P_BULLET = { dmg: 35, hs: 14, bs: 8, kb: 5, stop: 4, word: '탕!', sfx: 'bhit', chip: 4 };
const P_FALL = { dmg: 45, hs: 18, bs: 10, kb: 3, stop: 6, word: '푹!', sfx: 'punch', chip: 6 };
export const MINI_N = 50;
// 필살 순서 (붙잡힌 뒤 프레임)
const SLASH_AT = [6, 14, 22, 30, 38], LAUNCH_AT = 46, RIFLE_AIM = 52, RIFLE_AT = 64, BACK_AT = 74;
const DMG = { slash: 16, launch: 28, rifle: 55, mini: 3 };

function hand(f) { const p = f.pts; return p ? { x: p[8], y: p[9] } : { x: f.x + f.facing * 100 * f.sc, y: f.y - 230 * f.sc }; }
function muzzle(f, len) { const h = hand(f); return { x: h.x + f.facing * (len || 50) * f.sc, y: h.y - 4 * f.sc }; }
function owned(f) { return f.minion ? f.team : f.idx; }
function flashAt(x, y, dir, big) {
  for (let i = 0; i < (big ? 10 : 5); i++) game.parts.push({ k: 'spark', x, y, vx: dir * rnd(4, big ? 16 : 10) , vy: rnd(-4, 4), life: 8, max: 8, c: i % 2 ? '#ffd23c' : '#ffffff', w: big ? 6 : 4 });
  game.parts.push({ k: 'flame', x: x + dir * 8, y, vx: dir * 2, vy: 0, life: 5, max: 5, s: big ? 22 : 14, c: '#ffe27a' });
}
function shell(f) { const h = hand(f); game.parts.push({ k: 'chip', x: h.x, y: h.y - 10, vx: -f.facing * rnd(3, 6), vy: rnd(-9, -5), life: 40, max: 40, rot: 0, sp: 0.5, s: 8 }); }
function boxHit(e, x0, y0, x1, y1, P, srcX) {
  const d = enemyOf(e), hb = hurtbox(d);
  if (!hb || !d || d.hp <= 0 || isInvul(d)) return null;
  const lx = Math.min(x0, x1), rx = Math.max(x0, x1), ty = Math.min(y0, y1), by = Math.max(y0, y1);
  if (rx < hb[0] || lx > hb[0] + hb[2] || by < hb[1] || ty > hb[1] + hb[3]) return null;
  const o = game.f[e.owner] || game.f[0];
  const r = resolveHit(o, d, P, srcX, clamp((lx + rx) / 2, hb[0], hb[0] + hb[2]), clamp((ty + by) / 2, hb[1], hb[1] + hb[3]));
  return r === 'none' ? null : { r, d };
}
function fireBullet(f, P, sp) {
  const m = muzzle(f, 56);
  game.ents.push({ type: 'abullet', owner: owned(f), x: m.x, y: m.y, vx: (sp || 36) * f.facing, life: 50, P: P || P_BULLET });
  flashAt(m.x, m.y, f.facing, false); shell(f); sfx('gun');
}

// ---------------------------------------------------------------- 생성
const SP = {
  // 특수: 칼 던지기 → 곧바로 권총
  aKnife(f) {
    const h = hand(f);
    game.ents.push({ type: 'aknife', owner: owned(f), x: h.x, y: h.y - 10, vx: 15 * f.facing, vy: -9, rot: 0, t: 0 });
    game.ents.push({ type: 'adelay', owner: owned(f), f: f.idx, mk: f.mkey, at: 11, t: 0 });
    sfx('whoosh');
  },
  // ↑+특수: 칼 3개를 하늘로
  aRain(f) {
    const h = hand(f), o = oppOf(f.idx);
    for (let i = 0; i < 3; i++) {
      const tx = clamp((o ? o.x : f.x + f.facing * 400) + rnd(-240, 240), WALL_L + 40, WALL_R - 40);
      game.ents.push({ type: 'akfall', owner: owned(f), x: h.x + (i - 1) * 16, y: h.y, vx: (i - 1) * 3, vy: -46, ph: 'up', t: 0, wait: 18 + i * 12, tx, rot: 0, done: false });
    }
    sfx('whoosh'); tone('triangle', 900, 1400, 0.12, 0.05);
  },
  // ↓+특수: 펀치가 맞았는지 보고 권총으로 이어감
  aPunchCheck(f) {
    const o = oppOf(f.idx);
    if (f.hitConfirm && o && o.state === 'hit' && f.def.moves.xdsgun) startMove(f, 'xdsgun');
  },
  aShot(f) { fireBullet(f, { dmg: 40, hs: 16, bs: 8, kb: 7, stop: 5, word: '탕!', sfx: 'bhit', chip: 4 }); },
  // 필살: 돌진 (붙잡으면 처형 시작)
  aDash(f) {
    game.ents.push({ type: 'adash', owner: f.idx, t: 0 });
    for (let i = 0; i < 6; i++) game.parts.push({ k: 'dust', x: f.x - f.facing * 40, y: f.y - rnd(5, 40), vx: -f.facing * rnd(3, 8), vy: rnd(-2, 0), life: 18, max: 18, s: rnd(0.7, 1.3) });
    sfx('dash');
  }
};

// ---------------------------------------------------------------- 움직임
const U = {
  aknife(e) {
    e.t++; e.vy += 0.62; e.x += e.vx; e.y += e.vy; e.rot += 0.45 * Math.sign(e.vx);
    const fl = floorAtX(clamp(e.x, WALL_L, WALL_R));
    if (e.y >= fl - 6) { e.dead = true; stick(e.x, fl, Math.sign(e.vx)); return; }
    if (e.x < WALL_L - 60 || e.x > WALL_R + 60) { e.dead = true; return; }
    if (projBlockedByShield(e, 18) || projClash(e, 18)) { e.dead = true; sfx('clang'); return; }
    if (boxHit(e, e.x - 18, e.y - 18, e.x + 18, e.y + 18, P_KNIFE, e.x - e.vx)) e.dead = true;
  },
  akstuck(e) { e.t++; if (e.t > 90) e.dead = true; },
  adelay(e) {
    e.t++;
    const f = game.f[e.f];
    if (!f || f.state !== 'attack' || f.mkey !== e.mk) { e.dead = true; return; }
    if (e.t >= e.at) { e.dead = true; fireBullet(f); }
  },
  abullet(e) {
    e.life--; e.x += e.vx;
    if (e.life <= 0 || e.x < WALL_L - 80 || e.x > WALL_R + 80) { e.dead = true; return; }
    if (projBlockedByShield(e, 10) || projClash(e, 10)) { e.dead = true; sfx('clang'); return; }
    if (boxHit(e, e.x - Math.abs(e.vx) * 0.6, e.y - 8, e.x + Math.abs(e.vx) * 0.6, e.y + 8, e.P, e.x - e.vx)) {
      e.dead = true;
      for (let i = 0; i < 6; i++) game.parts.push({ k: 'spark', x: e.x, y: e.y, vx: -Math.sign(e.vx) * rnd(2, 8), vy: rnd(-5, 3), life: 10, max: 10, c: '#ffd23c', w: 3 });
    }
  },
  akfall(e) {
    e.t++;
    if (e.ph === 'up') {
      e.x += e.vx; e.y += e.vy; e.vy *= 0.97; e.rot += 0.6;
      if (e.y < -120) { e.ph = 'wait'; e.t = 0; }
      return;
    }
    if (e.ph === 'wait') { if (e.t >= e.wait) { e.ph = 'fall'; e.x = e.tx; e.y = -140; e.vy = 30; tone('sine', 1600, 500, 0.25, 0.04); } return; }
    e.vy += 1.4; e.y += e.vy;
    const fl = floorAtX(clamp(e.x, WALL_L, WALL_R));
    if (e.y >= fl - 6) { e.dead = true; stick(e.x, fl, 0); return; }
    if (!e.done && boxHit(e, e.x - 20, e.y - 70, e.x + 20, e.y + 10, P_FALL, e.x)) { e.done = true; e.dead = true; }
  },
  // 필살 돌진: 붙잡을 수 있는 거리면 처형 시작 · 기술이 끝나면 헛방
  adash(e) {
    e.t++;
    const o = game.f[e.owner];
    if (!o || o.state !== 'attack' || o.mkey !== 'sp') { e.dead = true; return; }
    if (o.mf % 2 === 0) game.parts.push({ k: 'dust', x: o.x - o.facing * 50, y: o.y - rnd(5, 30), vx: -o.facing * 5, vy: rnd(-2, 0), life: 14, max: 14, s: rnd(0.6, 1.1) });
    if (game.wave) {
      // 웨이브·보스: 지나가며 근처 적에게 큰 피해
      game.mobs.forEach((m) => { if (!m.mobDead && m.hp > 0 && !m.__asx && Math.abs(m.x - o.x) < 200) { m.__asx = true; if (!m.isBoss) { m.hits = Math.max(m.hits || 0, (m.maxHits || 1) - 1); m.shield = 0; } directDmg(o, m, m.isBoss ? 240 : 200, '처형!', true, m.x, m.y - 200 * m.sc); slashFx(m.x, m.y - 180 * m.sc, 0); } });
      return;
    }
    const v = oppOf(o.idx);
    if (!v || v.hp <= 0 || isInvul(v) || v.state === 'ko') return;
    if (Math.abs(v.x - o.x) < 175 * Math.max(o.sc, v.sc) && Math.abs((v.y - 150 * v.sc) - (o.y - 150 * o.sc)) < 220) { e.dead = true; asxStart(o, v); }
  },
  aslashfx(e) { e.t++; if (e.t > 12) e.dead = true; },
  atracer(e) { e.t++; if (e.t > e.max) e.dead = true; }
};
function stick(x, fl, dir) {
  game.ents.push({ type: 'akstuck', owner: -1, x, y: fl, dir, t: 0 });
  for (let i = 0; i < 5; i++) game.parts.push({ k: 'dust', x: x + rnd(-14, 14), y: fl - 6, vx: rnd(-2, 2), vy: rnd(-2, 0), life: 14, max: 14, s: rnd(0.4, 0.8) });
  tone('square', 900, 700, 0.04, 0.04);
}
function slashFx(x, y, i) { game.ents.push({ type: 'aslashfx', owner: -1, x, y, t: 0, a: [-0.6, 0.7, -1.4, 0.2, 1.2][i % 5], r: 150 + (i % 3) * 20 }); }
function tracer(x0, y0, x1, y1, big) { game.ents.push({ type: 'atracer', owner: -1, x0, y0, x1, y1, t: 0, max: big ? 10 : 4, big }); }

// ---------------------------------------------------------------- 필살 '처형' 진행
function asxStart(o, v) {
  const dir = v.x >= o.x ? 1 : -1;
  if (v.ride) v.ride = null;
  o.facing = dir; o.x = clamp(v.x - dir * 135 * o.sc, WALL_L + 40, WALL_R - 40);
  game.asx = { o: o.idx, v: v.idx, t: 0, dir, landT: -1, shots: 0, miniAt: -1, endAt: -1, zoomStart: -1 };
  setState(v, 'hit'); v.sf = 0; v.stun = 400; v.vx = 0; v.vy = 0; v.move = null; v.mkey = null;
  startMove(o, 'xslash');
  game.ents.forEach((en) => { if (en.owner !== -1 && en.type !== 'adash') en.dead = true; });   // 날아다니던 기술은 사라짐
  game.lines.push({ x: v.x, y: v.y - 200, t: 0, max: 12, seed: Math.floor(rnd(1, 99999)) });
  game.hitstop = Math.max(game.hitstop, 8); game.flash = 4; sfx('clang');
  game.words.push(Object.assign(mkWord('처형', W / 2, 300, true), { fill: '#ff3a3a', stroke: '#1a0000', max: 60 }));
}
export function asxActive() { return !!game.asx; }
// 처형 중 피해: 마지막 한 발 전에는 체력 1이 남음
function hurt(o, v, n, word, big, final, x, y) {
  const m = (o.dmgMul || 1) * (v.tkMul || 1) * (o.revived ? 1.2 : 1);
  v.hp = Math.max(final ? hpFloor(v) : Math.max(1, hpFloor(v)), v.hp - Math.round(n * m)); v.flash = 6; v.hurtT = game.frame;
  o.gauge = Math.min(1000, o.gauge + n * 0.3);
  if (word) game.words.push(mkWord(word, x != null ? x : v.x, y != null ? y : v.y - 260 * v.sc, big));
  v.comboTaken++; if (v.comboTaken >= 2) { o.comboN = v.comboTaken; o.comboT = 80; }
  if (final && v.hp <= 0 && game.mode === 'fight') { game.asx = null; game.camZoom = null; koStart(o, v); return true; }
  return false;
}
function vCenter(v) { const hb = hurtbox(v); return hb ? { x: hb[0] + hb[2] / 2, y: hb[1] + hb[3] * 0.45 } : { x: v.x, y: v.y - 180 * v.sc }; }
export function asxStep() {
  const A = game.asx; if (!A) return;
  const o = game.f[A.o], v = game.f[A.v];
  if (!o || !v || game.mode !== 'fight') { game.asx = null; game.camZoom = null; return; }
  A.t++; const t = A.t, dir = A.dir;
  o.invul = Math.max(o.invul || 0, 2);
  // 1) 칼로 5번 베기
  const si = SLASH_AT.indexOf(t);
  if (si >= 0) {
    const c = vCenter(v);
    if (v.state !== 'hit') setState(v, 'hit');
    v.sf = 0; v.stun = 400; v.vx = dir * 1.5;
    slashFx(c.x, c.y, si); sfx('clang'); tone('sawtooth', 1400, 300, 0.08, 0.04);
    game.shake = Math.max(game.shake, 6); game.hitstop = Math.max(game.hitstop, 3);
    for (let i = 0; i < 8; i++) game.parts.push({ k: 'spark', x: c.x, y: c.y, vx: rnd(-9, 9), vy: rnd(-9, 5), life: 12, max: 12, c: i % 2 ? '#ffffff' : '#ff3a3a', w: 4 });
    hurt(o, v, DMG.slash, ['슥', '삭', '슥', '삭', '서걱!'][si], si === 4, false, c.x, c.y - 120);
    if (si < 4) startMove(o, 'xslash' + (si % 2 ? '' : '2'));
  }
  // 2) 공중으로 띄움
  if (t === LAUNCH_AT) {
    const c = vCenter(v);
    setState(v, 'air'); v.vy = -34; v.vx = dir * 2.5; v.y -= 2; v.airInvul = false;
    hurt(o, v, DMG.launch, '휙!', true, false, c.x, c.y - 140);
    slashFx(c.x, c.y, 4); sfx('whoosh'); sfx('boom_s'); game.shake = Math.max(game.shake, 10);
    startMove(o, 'xup');
  }
  // 3) 소총 한 발
  if (t === RIFLE_AIM) { o.facing = v.x >= o.x ? 1 : -1; startMove(o, 'xrifle'); tone('square', 300, 300, 0.05, 0.04); sfx('reload'); }
  if (t === RIFLE_AT) {
    const m = muzzle(o, 120), c = vCenter(v);
    tracer(m.x, m.y, c.x, c.y, true); flashAt(m.x, m.y, o.facing, true); shell(o);
    hurt(o, v, DMG.rifle, '탕!!', true, false, c.x, c.y - 80);
    v.vy = Math.min(v.vy, -9); v.vx = dir * 4;
    game.flash = 5; game.shake = Math.max(game.shake, 16); game.hitstop = Math.max(game.hitstop, 7); sfx('gun'); sfx('boom_s');
    for (let i = 0; i < 12; i++) game.parts.push({ k: 'spark', x: c.x, y: c.y, vx: dir * rnd(2, 12), vy: rnd(-8, 4), life: 14, max: 14, c: '#ffd23c', w: 4 });
  }
  // 4) 뒤로 물러남
  if (t === BACK_AT) { o.facing = v.x >= o.x ? 1 : -1; startMove(o, 'xback'); }
  // 5) 착지 → 느리게 일어남 (그동안 화면이 상대 쪽으로 천천히 확대)
  if (t > LAUNCH_AT + 4 && A.landT < 0 && (v.state === 'down' || (grounded(v) && v.state !== 'air'))) { A.landT = t; if (v.state !== 'down') setState(v, 'down'); A.zoomStart = t + 14; }
  if (A.landT >= 0 && A.miniAt < 0) {
    const k = t - A.landT;
    if (k < 46) { if (v.state !== 'down') setState(v, 'down'); v.sf = Math.min(v.sf, 30); v.vx *= 0.8; }
    else if (k === 46) setState(v, 'getup');
    else if (v.state === 'getup') v.sf -= 0.66;                         // 보통보다 약 3배 느리게
    else if (v.state === 'idle' || v.state === 'crouch') v.vx = 0;
    if (t >= A.zoomStart) {
      const q = clamp((t - A.zoomStart) / 110, 0, 1), c = vCenter(v), z = 1 + 0.75 * q * q * (3 - 2 * q);
      game.camZoom = { z, x: c.x, y: c.y - 40 };
      if ((t - A.zoomStart) % 30 === 0) tone('sine', 110 + q * 60, 100 + q * 60, 0.3, 0.05);
    }
    if (A.zoomStart >= 0 && t >= A.zoomStart + 118) {
      // 확대가 한 번에 풀리며 미니건
      game.camZoom = null; game.flash = 6; game.shake = Math.max(game.shake, 12);
      if (v.state === 'getup' || v.state === 'down') { setState(v, 'idle'); }
      o.facing = v.x >= o.x ? 1 : -1; startMove(o, 'xmini'); A.miniAt = t + 14;
      sfx('reload'); tone('sawtooth', 80, 400, 0.4, 0.06);
      game.words.push(Object.assign(mkWord('미니건!', o.x, o.y - 420 * o.sc, true), { fill: '#ffd23c', stroke: '#1a1a1a' }));
    }
  }
  // 6) 미니건 50발
  if (A.miniAt >= 0 && t >= A.miniAt && A.shots < MINI_N && (t - A.miniAt) % 2 === 0) {
    A.shots++;
    const m = muzzle(o, 150), c = vCenter(v), last = A.shots === MINI_N;
    o.facing = v.x >= o.x ? 1 : -1;
    tracer(m.x, m.y + rnd(-6, 6), c.x + rnd(-30, 30), c.y + rnd(-90, 70), false);
    flashAt(m.x, m.y, o.facing, false); if (A.shots % 2) shell(o);
    tone('square', 220 + rnd(-30, 30), 120, 0.035, 0.05); if (A.shots % 3 === 0) sfx('bhit');
    game.shake = Math.max(game.shake, 4);
    for (let i = 0; i < 3; i++) game.parts.push({ k: 'spark', x: c.x + rnd(-25, 25), y: c.y + rnd(-70, 60), vx: o.facing * rnd(1, 7), vy: rnd(-6, 3), life: 9, max: 9, c: i ? '#ffd23c' : '#ffffff', w: 3 });
    if (!last) {
      if (v.state !== 'hit') setState(v, 'hit');
      v.sf = 0; v.stun = 14; v.vx = o.facing * 1.3;
      if (hurt(o, v, DMG.mini, A.shots % 10 === 0 ? String(A.shots) : '', false, false, c.x, c.y - 160)) return;
    } else {
      setState(v, 'air'); v.vy = -14; v.vx = o.facing * 11; v.y -= 2;
      game.hitstop = Math.max(game.hitstop, 10); game.flash = 4; sfx('boom');
      if (hurt(o, v, DMG.mini, '50연발!', true, true, c.x, c.y - 180)) return;
      A.endAt = t + 40;
    }
  }
  v.x = clamp(v.x, WALL_L + 30, WALL_R - 30);
  if (A.endAt >= 0 && t >= A.endAt) { game.asx = null; game.camZoom = null; }
  if (t > 700) { game.asx = null; game.camZoom = null; }   // 혹시 모를 멈춤 방지
}

export function installAssassin() { Object.assign(SPAWN, SP); Object.assign(UPD, U); }
