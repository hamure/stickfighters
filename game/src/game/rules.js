// 규칙 룰렛 · 스테이지 사건 · 색 팔레트 (1인·2인 대전에서)
import { sfx, tone } from '../core/audio.js';
import { GROUND, W, WALL_L, WALL_R } from '../core/const.js';
import { clamp, rnd } from '../core/util.js';
import { cfg, RULES, EVENTS, PALETTES } from '../data/fun.js';
import { resolveHit } from './combat.js';
import { floorAtX, grounded, hurtbox, isInvul, setState } from './fighter.js';
import { burst } from './fx.js';
import { directDmg } from './replica.js';
import { UPD } from './entities.js';
import { palUnlocked } from './achieve.js';
import { game } from './state.js';

// 웨이브·보스·탈것 대전·레이스·미션·훈련장이 아닌 보통 대전인지
export function plainVS() { return !game.wave && !game.vbattle && !game.vrace && !game.training && !game.mission && !game.aiBoth; }

// ---------------------------------------------------------------- 규칙 룰렛
// 라운드 시작 전 (캐릭터를 만들기 전에 불러야 미러 매치가 됨)
export function pickRoundRule() {
  game.rule = null; game.gravMul = 1; game.itemRate = 1; game.revCtl = false; game.turbo = false; game.bigHead = false; game.roulette = null;
  game.koCause = null;
  if (!plainVS() || !cfg.rule || cfg.rule === 'off') return;
  let id = cfg.rule;
  if (id === 'random') {
    const pool = RULES.filter((r) => r.id !== game.lastRule && !(r.id === 'mirror' && game.sel[0] === game.sel[1]));
    id = pool[Math.floor(Math.random() * pool.length)].id;
    game.roulette = { t: 0, pick: id };
  }
  game.rule = id; game.lastRule = id;
}
// 라운드 시작 후 (캐릭터가 만들어진 뒤)
export function applyRule() {
  const r = game.rule; if (!r) return;
  game.f.forEach((f) => {
    if (r === 'giant') { f.baseSc = (f.baseSc || 1) * 1.5; f.sc = f.baseSc; }
    if (r === 'tiny') { f.baseSc = (f.baseSc || 1) * 0.65; f.sc = f.baseSc; }
    if (r === 'onehit') f.dmgMul = (f.dmgMul || 1) * 4;
    if (r === 'superfest') { f.kiMul = (f.kiMul || 1) * 3; f.gauge = Math.max(f.gauge, 400); f._g = f.gauge; }
  });
  if (r === 'lowgrav') game.gravMul = 0.45;
  if (r === 'items') game.itemRate = 3;
  if (r === 'reverse') game.revCtl = true;
  if (r === 'turbo') game.turbo = true;
  if (r === 'bighead') game.bigHead = true;
  if (r === 'mirror') game.f[1].mirrorTint = true;
}
// 거꾸로 조작: 왼쪽·오른쪽 바꾸기
export function revInp(i) {
  if (!i) return i;
  const o = Object.assign({}, i); o.left = i.right; o.right = i.left; o.pleft = i.pright; o.pright = i.pleft;
  return o;
}

// ---------------------------------------------------------------- 색 팔레트
const PAL = {}; PALETTES.forEach((p) => { PAL[p.id] = p; });
export function applyPal(f) {
  const id = game.pal && game.pal[f.idx];
  f.pal = id && id !== 'base' && palUnlocked(id) ? id : null;
}
function hex(h, s, l) {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return '#' + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
}
function darker(c) { const n = parseInt(c.slice(1), 16), m = (v) => Math.round(v * 0.55).toString(16).padStart(2, '0'); return '#' + m(n >> 16 & 255) + m(n >> 8 & 255) + m(n & 255); }
export function viewColor(f) {
  let c = f.def.color;
  if (f.pal && PAL[f.pal]) c = PAL[f.pal].color === 'rainbow' ? hex(((game.frame || 0) * 4) % 360, 0.85, 0.55) : PAL[f.pal].color;
  if (f.mirrorTint && /^#[0-9a-f]{6}$/i.test(c)) c = darker(c);
  return c;
}

// ---------------------------------------------------------------- 스테이지 사건
const FREQ_S = { low: [25, 35], mid: [15, 25], high: [8, 14] };
const DUR = { meteor: 420, lava: 480, wind: 360, quake: 330, supply: 100 };
function nextGap() { const f = FREQ_S[cfg.freq] || FREQ_S.mid; return Math.round(rnd(f[0], f[1]) * 60); }
export function eventsInit() {
  game.ev = null; game.lavaH = 0; game.supplyN = 0;
  game.evNext = !plainVS() || !cfg.event || cfg.event === 'off' ? -1 : Math.round(rnd(8, 12) * 60);
}
function oppOfF(f) { return game.f[1 - f.idx] || game.mobs[0] || f; }
function envHit(d, P, sx, hx, hy, att) {
  if (!d || d.hp <= 0 || isInvul(d)) return 'none';
  game.koCause = 'event';
  const r = resolveHit(att || oppOfF(d), d, Object.assign({ ev: true, noScale: true }, P), sx, hx, hy);
  return r;
}
function startEvent() {
  let id = cfg.event;
  if (id === 'random') { const pool = EVENTS.filter((e) => e.id !== game.lastEv); id = pool[Math.floor(Math.random() * pool.length)].id; }
  const E = EVENTS.find((e) => e.id === id); if (!E) { game.evNext = -1; return; }
  game.lastEv = id;
  game.ev = { id, t: 0, dur: DUR[id] || 300, dir: Math.random() < 0.5 ? -1 : 1 };
  game.evBanner = { text: '⚠ ' + E.name + '!', sub: E.desc, col: E.col, t: 0 };
  sfx('rumble'); tone('sawtooth', 400, 800, 0.4, 0.05);
  if (id === 'supply') game.supplyN = 3;
}
export function eventStep() {
  if (game.evNext < 0 || game.mode !== 'fight') return;
  const E = game.ev;
  if (!E) { if (--game.evNext <= 0) startEvent(); return; }
  E.t++;
  const t = E.t;
  if (E.id === 'meteor' && t > 30 && t < E.dur - 70 && t % 30 === 0) {
    const tgt = game.f[Math.floor(Math.random() * 2)], x = clamp(Math.random() < 0.6 && tgt ? tgt.x + rnd(-160, 160) : rnd(WALL_L + 60, WALL_R - 60), WALL_L + 40, WALL_R - 40);
    game.ents.push({ type: 'evmeteor', owner: -1, x, y: -160, gy: floorAtX(x), warn: 55, t: 0, r: 120, dmg: 55 });
  }
  if (E.id === 'lava') {
    game.lavaH = t < 60 ? t / 60 * 70 : t > E.dur - 60 ? Math.max(0, (E.dur - t) / 60 * 70) : 70;
    if (t % 4 === 0) game.parts.push({ k: 'flame', x: rnd(0, W), y: GROUND - game.lavaH * 0.6, vx: 0, vy: rnd(-3, -1), life: 18, max: 18, s: rnd(6, 12), c: Math.random() < 0.5 ? '#ff6a1e' : '#ffd23c' });
    if (t % 24 === 0 && game.lavaH > 30) game.f.forEach((f) => {
      if (f.hp <= 0 || isInvul(f) || f.y < GROUND - 4 || (f.ride && f.ride.kind && f.state === 'air')) return;
      game.koCause = 'event';
      directDmg(oppOfF(f), f, 14, '앗 뜨거!', false, f.x, f.y - 80);
      if (f.hp > 0 && !f.ride) { f.vy = -12; setState(f, 'jump'); }
    });
  }
  if (E.id === 'wind') {
    game.f.forEach((f) => { if (f.hp > 0 && f.state !== 'seized') f.x = clamp(f.x + E.dir * (f.ride ? 1.2 : 2.2), WALL_L, WALL_R); });
    game.ents.forEach((e) => { if (!e.dead && typeof e.vx === 'number' && e.type !== 'vpark' && e.type !== 'evmeteor') e.vx += E.dir * 0.12; });
    if (t % 2 === 0) game.parts.push({ k: 'spark', x: E.dir > 0 ? rnd(-80, W * 0.6) : rnd(W * 0.4, W + 80), y: rnd(150, GROUND - 20), vx: E.dir * rnd(18, 28), vy: rnd(-1, 1), life: 22, max: 22, c: 'rgba(230,245,255,0.7)', w: 2 });
  }
  if (E.id === 'quake') {
    game.shake = Math.max(game.shake, 6 + Math.sin(t * 0.5) * 3);
    if (t % 50 === 25) game.f.forEach((f) => { if (f.hp > 0 && grounded(f) && !f.ride && (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch')) { f.vy = -7; setState(f, 'jump'); burst(f.x, f.y, 6, '#c8a060'); } });
    if (t % 38 === 0 && t < E.dur - 40) { const x = rnd(WALL_L + 60, WALL_R - 60); game.ents.push({ type: 'evmeteor', owner: -1, rock: true, x, y: -120, gy: floorAtX(x), warn: 40, t: 0, r: 70, dmg: 30 }); }
  }
  if (E.id === 'supply' && t === 1) game.nextItem = 1;
  if (t >= E.dur) { game.ev = null; game.lavaH = 0; game.evNext = nextGap(); }
}
// 아이템 간격 (아이템 폭주 · 보급)
export function itemDelay(d) {
  if (game.supplyN > 0) { game.supplyN--; return 40; }
  return Math.max(30, Math.round(d / (game.itemRate || 1)));
}
const U = {
  // 운석 · 낙석: 빨간 표시 → 떨어짐 → 쾅
  evmeteor(e) {
    e.t++;
    if (e.warn > 0) { e.warn--; if (e.warn === 18) sfx('whoosh'); if (e.warn <= 18) e.y = -160 + (e.gy + 160) * (1 - e.warn / 18); return; }
    e.dead = true;
    burst(e.x, e.gy - 20, e.rock ? 12 : 26, e.rock ? '#a08060' : '#ff8a2a'); game.shake = Math.max(game.shake, e.rock ? 8 : 16); sfx(e.rock ? 'thud' : 'boom');
    game.parts.push({ k: 'ring', x: e.x, y: e.gy - 10, life: 12, max: 12, c: e.rock ? '#c8a060' : '#ff6a1e' });
    game.f.forEach((d) => {
      const hb = hurtbox(d); if (!hb) return;
      const nx = clamp(e.x, hb[0], hb[0] + hb[2]), ny = clamp(e.gy - 40, hb[1], hb[1] + hb[3]);
      if (Math.hypot(nx - e.x, ny - (e.gy - 40)) < e.r) envHit(d, { dmg: e.dmg, hs: 18, bs: 12, kb: 8, launch: e.rock ? -8 : -14, stop: 7, word: e.rock ? '쿵' : '쾅', sfx: 'boom_s', chip: 6, big: !e.rock }, e.x, nx, ny, e.boss != null ? game.mobs.find((m) => m.idx === e.boss) : null);
    });
  }
};
export function installRules() { Object.assign(UPD, U); }
