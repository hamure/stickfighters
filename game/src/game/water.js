// 워터: 파란 몸 · 이마에 노란 보석 · 물 기술
//  · 강 = 물대포 (손에서 뻗는 물줄기 · 멀리 밀어냄)   · 점프 강 = 물방울 탄 (비스듬히 아래로)
//  · 특수 = 거품 감옥 (천천히 떠가는 거품 · 맞으면 1초 남짓 갇힘)
//  · ↑+특수 = 물기둥 (상대 발밑에 물웅덩이 → 솟구쳐 띄움)
//  · ↓+특수 = 파도 (바닥을 타고 밀려가 넘어뜨림)
//  · 필살 = 쓰나미: 맵 전체를 휩쓰는 해일 · 무조건 잡힘
//      잡히면 화면이 물에 잠기듯 바뀌어 '쓰나미 위에서 휩쓸리는 상대'만 보이고,
//      화면에 나온 방향(← → ↑ ↓) 12개를 순서대로 눌러야 탈출 · 틀릴 때마다 문제가 하나 늘어남
//      (웨이브·보스 모드에서는 적 전체를 휩쓰는 큰 피해)
// 물 효과: 물방울(drop) · 떠오르는 거품(bub) · 물결 고리(wring) · 물안개(mist) · 바닥 물웅덩이(wpuddle)
import { sfx, tone } from '../core/audio.js';
import { GROUND, W, WALL_L, WALL_R } from '../core/const.js';
import { INP } from '../core/controls.js';
import { clamp, rnd } from '../core/util.js';
import { resolveHit } from './combat.js';
import { floorAtX, hurtbox, isInvul, setState } from './fighter.js';
import { mkWord } from './fx.js';
import { SPAWN, enemyOf, oppOf } from './spawn.js';
import { UPD, projBlockedByShield, projClash } from './entities.js';
import { directDmg } from './replica.js';
import { game } from './state.js';
import { dismount } from './vehicle.js';
import { hpFloor } from './charx.js';
import { koStart } from './world.js';

const P_JET = { dmg: 70, hs: 18, bs: 12, kb: 22, stop: 6, word: '촤아!', sfx: 'whoosh', chip: 8 };
const P_DROP = { dmg: 55, hs: 15, bs: 10, kb: 7, stop: 5, word: '퐁!', sfx: 'punch', chip: 6 };
const P_BUBBLE = { dmg: 35, hs: 14, bs: 10, kb: 2, stop: 5, word: '뽀글!', sfx: 'punch', chip: 4 };
const P_GEYSER = { dmg: 85, hs: 22, bs: 14, kb: 4, knock: true, launch: -26, stop: 9, word: '콸콸!', sfx: 'boom_s', big: true, chip: 10 };
const P_WAVE = { dmg: 70, hs: 20, bs: 12, kb: 10, knock: true, launch: -9, stop: 7, word: '철썩!', sfx: 'boom_s', chip: 8 };
export const BUBBLE_T = 70;                 // 거품에 갇히는 시간 (프레임)
export const TS_START = 12, TS_MAX = 20;    // 쓰나미 탈출 문제 처음 개수 · 최대 개수
const TS_HIT = 70, TS_TICK = 5, TS_TICK_EVERY = 14, TS_DROWN_MAX = 200, TS_LIMIT = 900;   // 잡힐 때 · 휩쓸리는 동안(최대 200) · 최대 15초
export const TS_WIPE_IN = 16, TS_OUT_SHOW = 22, TS_OUT_END = 40;   // 화면 전환: 물이 차오름 → 문제 → 탈출! → 물이 빠짐
export const TS_DIRS = ['left', 'right', 'up', 'down'];
const BLUE = ['#5ab4ff', '#7ec8ff', '#3a9cff', '#bfe8ff'];

function hand(f) { const p = f.pts; return p ? { x: p[8], y: p[9] } : { x: f.x + f.facing * 100 * f.sc, y: f.y - 230 * f.sc }; }
function owned(f) { return f.minion ? f.team : f.idx; }
// ---------------------------------------------------------------- 물 효과
function drops(x, y, n, o) {
  o = o || {};
  const sp = o.sp || 9, up = o.up == null ? 1 : o.up, s = o.s || 6, fl = floorAtX(clamp(x, WALL_L, WALL_R));
  for (let i = 0; i < n; i++) {
    const a = o.dir != null ? o.dir + rnd(-(o.spread || 0.6), o.spread || 0.6) : rnd(-Math.PI, 0) * up + (up < 1 ? rnd(-Math.PI, Math.PI) * (1 - up) : 0), v = rnd(0.35, 1) * sp;
    game.parts.push({ k: 'drop', x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 34, max: 34, s: rnd(0.6, 1.2) * s, c: BLUE[i % 4], fl });
  }
}
function bubs(x, y, n, r) { for (let i = 0; i < n; i++) game.parts.push({ k: 'bub', x: x + rnd(-(r || 20), r || 20), y: y + rnd(-(r || 20), r || 20), vx: rnd(-0.6, 0.6), vy: rnd(-3, -1), life: 30, max: 30, s: rnd(3, 8), ph: rnd(0, 6) }); }
function ripple(x, y, r0, g) { game.parts.push({ k: 'wring', x, y, r0: r0 || 20, g: g || 5, life: 22, max: 22 }); }
function mist(x, y, n, s) { for (let i = 0; i < n; i++) game.parts.push({ k: 'mist', x: x + rnd(-30, 30), y: y + rnd(-20, 20), vx: rnd(-3, 3), vy: rnd(-2.5, -0.5), life: 30, max: 30, s: s || 1 }); }
// 왕관 모양 물보라 (떨어지는 곳)
function crown(x, y, big) {
  const n = big ? 22 : 12;
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.2, v = rnd(5, big ? 14 : 9); game.parts.push({ k: 'drop', x: x + Math.cos(a) * 14, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 34, max: 34, s: rnd(4, big ? 9 : 6), c: BLUE[i % 4], fl: y + 4 }); }
  ripple(x, y, big ? 30 : 16, big ? 8 : 5); if (big) { ripple(x, y, 10, 5); mist(x, y - 20, 6, 1.4); }
}
function puddle(x, w) {
  if (x < WALL_L - 40 || x > WALL_R + 40) return;
  const ps = game.ents.filter((e) => e.type === 'wpuddle');
  const near = ps.find((p) => Math.abs(p.x - x) < 80);
  if (near) { near.life = Math.max(near.life, 240); near.w = Math.min(260, Math.max(near.w, w) + 10); return; }
  if (ps.length >= 8) ps[0].dead = true;
  game.ents.push({ type: 'wpuddle', owner: -1, x, y: floorAtX(clamp(x, WALL_L, WALL_R)), w, t: 0, life: 240, max: 240 });
}
function splashSnd(big) { tone('sine', big ? 340 : 520, big ? 120 : 220, big ? 0.3 : 0.15, big ? 0.07 : 0.05); tone('triangle', 900, 300, 0.1, 0.03); }
function boxHit(e, x0, y0, x1, y1, P, srcX) {
  const d = enemyOf(e), hb = hurtbox(d);
  if (!hb || !d || d.hp <= 0 || isInvul(d)) return null;
  const lx = Math.min(x0, x1), rx = Math.max(x0, x1), ty = Math.min(y0, y1), by = Math.max(y0, y1);
  if (rx < hb[0] || lx > hb[0] + hb[2] || by < hb[1] || ty > hb[1] + hb[3]) return null;
  const o = game.f[e.owner] || game.f[0];
  const r = resolveHit(o, d, P, srcX, clamp((lx + rx) / 2, hb[0], hb[0] + hb[2]), clamp((ty + by) / 2, hb[1], hb[1] + hb[3]));
  return r === 'none' ? null : { r, d, x: clamp((lx + rx) / 2, hb[0], hb[0] + hb[2]), y: clamp((ty + by) / 2, hb[1], hb[1] + hb[3]) };
}

// ---------------------------------------------------------------- 생성
const SP = {
  wJet(f) {
    const h = hand(f);
    game.ents.push({ type: 'wjet', owner: owned(f), f: f.idx, dir: f.facing, x: h.x, y: h.y, t: 0, life: 22, len: 0, max: 540 * f.sc, w: 48 * f.sc, done: false, sc: f.sc });
    ripple(h.x, h.y, 10, 4); drops(h.x, h.y, 8, { dir: f.facing > 0 ? -0.4 : Math.PI + 0.4, sp: 10 });
    sfx('whoosh'); tone('sine', 300, 140, 0.35, 0.06); tone('sawtooth', 120, 80, 0.3, 0.02);
  },
  wDrop(f) {
    const h = hand(f);
    game.ents.push({ type: 'wdrop', owner: owned(f), x: h.x, y: h.y, vx: 13 * f.facing, vy: 9, r: 24 * f.sc, t: 0 });
    drops(h.x, h.y, 5, { sp: 6 }); sfx('whoosh');
  },
  wBubble(f) {
    const h = hand(f);
    game.ents.push({ type: 'wbubble', owner: owned(f), x: h.x + f.facing * 30, y: h.y - 10, vx: 7.5 * f.facing, y0: h.y - 10, r: 36 * f.sc, t: 0, life: 150 });
    bubs(h.x, h.y, 6, 14);
    tone('sine', 500, 900, 0.18, 0.06); tone('sine', 700, 1200, 0.12, 0.05, 0.08);
  },
  wGeyser(f) {
    const o = oppOf(f.idx), x = clamp(o ? o.x : f.x + f.facing * 400, WALL_L + 60, WALL_R - 60);
    game.ents.push({ type: 'wgeyser', owner: owned(f), x, y: floorAtX(x), t: 0, warn: 26, done: false, sc: f.sc });
    const h = hand(f); drops(h.x, h.y, 6, { sp: 7 });
    tone('sine', 200, 120, 0.3, 0.06);
  },
  wWave(f) {
    const x = f.x + f.facing * 90 * f.sc;
    game.ents.push({ type: 'wwave', owner: owned(f), x, dir: f.facing, t: 0, life: 70, h: 40, sc: f.sc, done: false });
    crown(x, floorAtX(clamp(x, WALL_L, WALL_R)), false);
    sfx('whoosh'); tone('sawtooth', 160, 90, 0.4, 0.04);
  },
  wTsunami(f) {
    // 쓴 사람 뒤쪽 벽에서 반대쪽 벽까지 휩쓸고 지나감
    const dir = f.facing, x0 = dir > 0 ? WALL_L - 500 : WALL_R + 500;
    game.ents.push({ type: 'wtsunami', owner: f.idx, dir, x: x0, x0, t: 0, caught: false, hitMobs: [], lastP: x0 });
    game.words.push(Object.assign(mkWord('쓰나미!', W / 2, 300, true), { fill: '#6ac8ff', stroke: '#06224a', max: 70 }));
  }
};

// ---------------------------------------------------------------- 움직임
const U = {
  wpuddle(e) { e.t++; if (--e.life <= 0) e.dead = true; },
  wjet(e) {
    e.t++; e.life--;
    const f = game.f[e.f];
    if (!f || e.life <= 0 || f.state === 'hit' || f.state === 'ko') {
      e.dead = true;
      if (e.len > 60) { const tip = e.x + e.dir * e.len; drops(tip, e.y, 10, { sp: 5, up: 0.3 }); puddle(clamp(tip, WALL_L, WALL_R), 120); }
      return;
    }
    const h = hand(f); e.x = h.x; e.y = h.y; e.dir = f.facing;
    e.len = Math.min(e.max, e.len + e.max / 6);
    const tip = e.x + e.dir * e.len;
    // 물줄기에서 떨어지는 물방울 · 끝에서 튀는 물보라
    if (e.t % 2 === 0) { const q = rnd(0.2, 1); game.parts.push({ k: 'drop', x: e.x + e.dir * e.len * q, y: e.y + rnd(-e.w * 0.3, e.w * 0.3), vx: e.dir * rnd(1, 4), vy: rnd(-1, 2), life: 30, max: 30, s: rnd(3, 6), c: BLUE[e.t % 4], fl: floorAtX(clamp(e.x + e.dir * e.len * q, WALL_L, WALL_R)) }); }
    drops(tip, e.y, 2, { dir: e.dir > 0 ? -0.3 : Math.PI + 0.3, spread: 0.9, sp: 10, s: 5 });
    if (e.t % 3 === 0) mist(tip, e.y, 1, 0.8);
    if (!e.done && e.len > 60) {
      const res = boxHit(e, e.x, e.y - e.w / 2, tip, e.y + e.w / 2, P_JET, e.x);
      if (res) { e.done = true; drops(res.x, e.y, 18, { dir: e.dir > 0 ? Math.PI + 0.5 : -0.5, spread: 1.2, sp: 12 }); ripple(res.x, e.y, 20, 6); splashSnd(true); }
    }
  },
  wdrop(e) {
    e.t++; e.vy += 0.5; e.x += e.vx; e.y += e.vy;
    if (e.t % 2 === 0) game.parts.push({ k: 'drop', x: e.x - e.vx * 0.6, y: e.y - e.vy * 0.6, vx: e.vx * 0.1, vy: e.vy * 0.1, life: 14, max: 14, s: e.r * 0.3, c: BLUE[e.t % 4], fl: GROUND + 100 });
    const fl = floorAtX(clamp(e.x, WALL_L, WALL_R));
    if (e.y > fl - 6 || e.x < WALL_L - 60 || e.x > WALL_R + 60) { e.dead = true; crown(e.x, fl, false); puddle(e.x, 90); splashSnd(false); return; }
    if (projBlockedByShield(e, e.r) || projClash(e, e.r)) { e.dead = true; drops(e.x, e.y, 12, { up: 0.2 }); return; }
    const res = boxHit(e, e.x - e.r, e.y - e.r, e.x + e.r, e.y + e.r, P_DROP, e.x - e.vx);
    if (res) { e.dead = true; drops(e.x, e.y, 16, { up: 0.3, sp: 10 }); splashSnd(false); }
  },
  wbubble(e) {
    e.t++; e.life--;
    e.x += e.vx; e.vx *= 0.995; e.y = e.y0 + Math.sin(e.t * 0.12) * 18 - e.t * 0.25;
    if (e.t % 5 === 0) game.parts.push({ k: 'bub', x: e.x - e.vx * 4 + rnd(-10, 10), y: e.y + rnd(-e.r * 0.5, e.r * 0.5), vx: -e.vx * 0.05, vy: rnd(-2, -0.5), life: 26, max: 26, s: rnd(3, 7), ph: rnd(0, 6) });
    if (e.life <= 0 || e.x < WALL_L - 60 || e.x > WALL_R + 60) { e.dead = true; pop(e.x, e.y, e.r); return; }
    if (projBlockedByShield(e, e.r) || projClash(e, e.r)) { e.dead = true; pop(e.x, e.y, e.r); return; }
    const res = boxHit(e, e.x - e.r, e.y - e.r, e.x + e.r, e.y + e.r, P_BUBBLE, e.x - e.vx);
    if (!res) return;
    e.dead = true;
    const d = res.d;
    if (res.r === 'hit' && d.hp > 0 && !d.mob && !d.isBoss && game.f.indexOf(d) >= 0) {
      // 거품 감옥: 잠깐 갇혀 둥둥 (어지러움 상태 + 거품 그림) · 풀릴 때 펑
      setState(d, 'dizzy'); d.sf = 0; d.stun = BUBBLE_T; d.vx = 0; d.frozen = false; d.bubbleUntil = game.frame + BUBBLE_T;
      game.ents.push({ type: 'wtrap', owner: -1, vi: game.f.indexOf(d), t: 0 });
      game.words.push(mkWord('갇혔다!', d.x, d.y - 380 * d.sc, false));
      bubs(d.x, d.y - 170 * d.sc, 10, 80 * d.sc);
      tone('sine', 400, 1000, 0.25, 0.06);
    } else pop(e.x, e.y, e.r);
  },
  wtrap(e) {
    e.t++;
    const d = game.f[e.vi]; if (!d) { e.dead = true; return; }
    const cy = d.y - 175 * (d.sc || 1);
    if (e.t % 4 === 0) bubs(d.x, cy + 60 * d.sc, 1, 90 * d.sc);
    if (!(d.bubbleUntil > game.frame && d.state === 'dizzy') || d.hp <= 0) { e.dead = true; pop(d.x, cy, 175 * (d.sc || 1)); d.bubbleUntil = 0; }
  },
  wgeyser(e) {
    e.t++;
    if (e.t <= e.warn) {
      // 경고: 바닥 물웅덩이가 부글부글 · 땅이 웅웅
      if (e.t % 6 === 1) ripple(e.x, e.y - 4, 12, 4);
      if (e.t % 2 === 0) bubs(e.x, e.y - 8, 1, 50);
      if (e.t % 8 === 0) { game.shake = Math.max(game.shake, 3); tone('sine', 90, 70, 0.12, 0.05); }
      if (e.t === e.warn) { sfx('boom_s'); splashSnd(true); game.shake = Math.max(game.shake, 10); crown(e.x, e.y - 4, true); }
      return;
    }
    const k = e.t - e.warn;
    if (k > 34) { e.dead = true; puddle(e.x, 170); return; }
    const top = e.y - Math.min(560, k * 70) * e.sc;
    // 꼭대기에서 흩어져 떨어지는 물 · 물안개
    drops(e.x, top, k < 26 ? 3 : 1, { sp: 11, up: 1, s: 7 });
    if (k % 3 === 0) mist(e.x, top, 1, 1.4);
    if (k % 4 === 0) ripple(e.x, e.y - 4, 50, 6);
    if (!e.done && k <= 14) { if (boxHit(e, e.x - 70 * e.sc, top, e.x + 70 * e.sc, e.y, P_GEYSER, e.x)) e.done = true; }
  },
  wwave(e) {
    e.t++; e.life--;
    e.x += e.dir * 13; e.h = Math.min(150, e.h + 9);
    if (e.life < 14) e.h *= 0.88;
    const fl = floorAtX(clamp(e.x, WALL_L, WALL_R));
    if (e.life <= 0 || e.x < WALL_L - 80 || e.x > WALL_R + 80) { e.dead = true; crown(clamp(e.x, WALL_L, WALL_R), fl, true); puddle(clamp(e.x, WALL_L, WALL_R), 150); splashSnd(true); return; }
    // 물마루 물보라 · 지나간 자리 물방울
    drops(e.x + e.dir * 40, fl - e.h * e.sc, 2, { dir: e.dir > 0 ? -0.6 : Math.PI + 0.6, spread: 0.7, sp: 8, s: 5 });
    if (e.t % 3 === 0) game.parts.push({ k: 'drop', x: e.x - e.dir * 120, y: fl - 20, vx: -e.dir * rnd(0, 2), vy: rnd(-6, -2), life: 24, max: 24, s: rnd(3, 6), c: BLUE[e.t % 4], fl });
    if (e.t % 8 === 0) puddle(e.x - e.dir * 100, 70);
    if (projBlockedByShield(e, 40)) { e.dead = true; crown(e.x, fl, true); return; }
    if (!e.done) { const res = boxHit(e, e.x - 60, fl - e.h * e.sc, e.x + 60, fl, P_WAVE, e.x - e.dir * 40); if (res) { e.done = true; crown(res.x, fl, true); splashSnd(true); } }
  },
  wtsunami(e) {
    e.t++;
    const sp = 30, target = e.dir > 0 ? WALL_R + 700 : WALL_L - 700;
    e.x += e.dir * sp;
    if (e.t % 2 === 0) { game.shake = Math.max(game.shake, 10); }
    if (e.t % 6 === 0) tone('sawtooth', 90 + rnd(0, 30), 60, 0.3, 0.05);
    // 앞쪽 물보라 · 물안개 · 지나간 자리에 물웅덩이
    if (e.x > WALL_L - 200 && e.x < WALL_R + 200) {
      drops(e.x + e.dir * 60, GROUND - rnd(100, 700), 3, { dir: e.dir > 0 ? -0.3 : Math.PI + 0.3, spread: 0.8, sp: 16, s: 8 });
      if (e.t % 2 === 0) mist(e.x + e.dir * 80, GROUND - rnd(50, 500), 1, 2);
      if (Math.abs(e.x - e.lastP) > 260) { e.lastP = e.x; puddle(e.x - e.dir * 200, 200); }
    }
    const o = game.f[e.owner];
    // 웨이브·보스 모드: 지나가는 적 모두 큰 피해 (일반 적은 쓰러짐)
    if (game.wave) {
      game.mobs.forEach((m) => { if (!m.mobDead && m.hp > 0 && e.hitMobs.indexOf(m) < 0 && (e.dir > 0 ? m.x < e.x : m.x > e.x)) { e.hitMobs.push(m); if (!m.isBoss) { m.hits = Math.max(m.hits || 0, (m.maxHits || 1) - 1); m.shield = 0; } directDmg(o, m, m.isBoss ? 260 : 200, '휩쓸림!', true, m.x, m.y - 200 * m.sc); } });
    } else if (!e.caught && o) {
      const d = oppOf(e.owner);
      if (d && d.hp > 0 && (e.dir > 0 ? d.x < e.x - 60 : d.x > e.x + 60)) { e.caught = true; tsunamiCatch(o, d); return; }
    }
    if ((e.dir > 0 && e.x > target) || (e.dir < 0 && e.x < target)) e.dead = true;
  }
};
function pop(x, y, r) {
  game.parts.push({ k: 'ring', x, y, life: 8, max: 8, c: 'rgba(220,245,255,0.9)' });
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, v = rnd(4, 9); game.parts.push({ k: 'drop', x: x + Math.cos(a) * r * 0.8, y: y + Math.sin(a) * r * 0.8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: 26, max: 26, s: rnd(3, 6), c: BLUE[i % 4], fl: floorAtX(clamp(x, WALL_L, WALL_R)) }); }
  bubs(x, y, 5, r * 0.6);
  tone('sine', 900, 1500, 0.07, 0.06); tone('triangle', 1400, 600, 0.08, 0.03, 0.03);
}

// ---------------------------------------------------------------- 쓰나미 탈출 (방향 문제)
function rndDir(prev) { let d; do d = TS_DIRS[Math.floor(Math.random() * 4)]; while (d === prev && Math.random() < 0.7); return d; }
function tsunamiCatch(o, d) {
  if (d.ride) dismount(d, 'vanish');
  setState(d, 'seized'); d.vx = d.vy = 0; d.move = null; d.mkey = null;
  const seq = []; for (let i = 0; i < TS_START; i++) seq.push(rndDir(seq[i - 1]));
  game.tsunami = { o: o.idx, v: d.idx, seq, t: 0, ok: 0, miss: 0, fb: null, fbT: 0, aiT: 0, done: false, outT: 0, drown: 0, pops: [], addT: 0, kick: 0, x: d.x };
  game.flash = 6; sfx('boom'); game.shake = 30;
  directDmg(o, d, TS_HIT, '휩쓸림!', true, d.x, d.y - 200 * d.sc);
  o.comboT = 0; game.hitstop = 0;
  game.ents.forEach((en) => { if (en.type !== 'wtsunami' && en.type !== 'wpuddle') en.dead = true; });   // 날아다니던 기술은 쓸려감
  tone('sine', 300, 80, 0.6, 0.07);
}
export function tsunamiActive() { return !!game.tsunami; }
// 사람: 그 플레이어의 방향 입력 · AI/훈련 인형: 난이도만큼 빠르고 정확하게
export function tsHuman(T) { return T.v === 0 ? !game.aiBoth : (!game.ai && !game.training); }
function tsInput(T, v) {
  if (tsHuman(T)) { const I = INP[v.idx]; for (const k of TS_DIRS) if (I['p' + k]) return k; return null; }
  const lv = game.training ? 1 : game.aiLv || 0, every = [20, 14, 10, 7][lv] || 14, acc = [0.78, 0.85, 0.9, 0.95][lv] || 0.85;
  if (++T.aiT < every) return null;
  T.aiT = 0;
  return Math.random() < acc ? T.seq[0] : TS_DIRS.filter((k) => k !== T.seq[0])[Math.floor(Math.random() * 3)];
}
export function tsunamiStep() {
  const T = game.tsunami, o = game.f[T.o], v = game.f[T.v];
  T.t++; if (T.fbT > 0) T.fbT--; if (T.addT > 0) T.addT--; if (T.kick > 0) T.kick--;
  T.pops = T.pops.filter((p) => ++p.t < 18);
  if (T.done) {   // 탈출! 잠깐 보여 주고 → 물이 빠지며 원래 화면으로
    T.outT++;
    if (T.outT === TS_OUT_SHOW) tsunamiPlace(T);
    if (T.outT >= TS_OUT_END) game.tsunami = null;
    return;
  }
  if (!v || v.hp <= 0) { game.tsunami = null; return; }
  if (T.t > TS_WIPE_IN + 6) {
    const k = tsInput(T, v);
    if (k) {
      if (k === T.seq[0]) {
        T.pops.push({ dir: T.seq.shift(), t: 0 }); T.ok++; T.fb = 'ok'; T.fbT = 10; T.kick = 10;
        tone('triangle', 600 + T.ok * 30, 900 + T.ok * 30, 0.08, 0.06); tone('sine', 1200, 1600, 0.05, 0.03);
        if (!T.seq.length) { T.done = true; T.fb = 'out'; T.fbT = 40; sfx('select'); tone('sine', 600, 1400, 0.35, 0.07); }
      } else {
        T.miss++; T.fb = 'miss'; T.fbT = 14; T.addT = 12; sfx('crunch'); tone('square', 180, 120, 0.15, 0.05);
        if (T.seq.length < TS_MAX) T.seq.push(rndDir(T.seq[T.seq.length - 1]));
      }
    }
  }
  // 휩쓸리는 동안 조금씩 피해 (최대 200 · 쓰러지면 KO)
  if (!T.done && T.t % TS_TICK_EVERY === 0 && T.drown < TS_DROWN_MAX) {
    const n = Math.min(TS_DROWN_MAX - T.drown, Math.round(TS_TICK * (v.tkMul || 1)));
    T.drown += n; v.hp = Math.max(hpFloor(v), v.hp - n); v.flash = 4; v.hurtT = game.frame;
    game.shake = Math.max(game.shake, 4); tone('sine', 220, 160, 0.06, 0.04);
    if (v.hp <= 0 && game.mode === 'fight') { game.tsunami = null; setState(v, 'air'); v.y = GROUND - 300; v.vy = -6; koStart(o, v); return; }
  }
  if (!T.done && T.t >= TS_LIMIT) { T.done = true; T.fb = 'out'; T.fbT = 40; T.timeout = true; }
}
// 해일이 지나간 쪽 바닥으로 떨어짐 (물이 빠지는 화면 밑에서 보임)
function tsunamiPlace(T) {
  const v = game.f[T.v], o = game.f[T.o];
  if (!v || v.hp <= 0) return;
  const dir = o && o.x < v.x ? 1 : -1;
  v.x = clamp(v.x + dir * 120, WALL_L + 80, WALL_R - 80); v.y = GROUND - 420;
  setState(v, 'air'); v.vy = T.timeout ? -4 : -8; v.vx = dir * 6; v.airInvul = true;
  drops(v.x, v.y, 24, { sp: 12 }); puddle(v.x, 220); sfx('whoosh');
  game.words.push(mkWord(T.timeout ? '겨우 빠져나왔다…' : '탈출!', v.x, v.y - 120, true));
}

export function installWater() { Object.assign(SPAWN, SP); Object.assign(UPD, U); }
