// 탈것 레이스: 오른쪽으로 화면을 4바퀴 먼저 도는 사람이 우승
//  · 화면 끝에서 반대편으로 나오면 한 바퀴 · 무기로 방해 가능 · 쓰러지지 않음 (탈것이 부서지면 잠시 뒤 다시 탐)
//  · 길 위: 나무 상자(부딪히면 느려짐 · 점프로 넘기) · 부스터 판 · 기름 · 공중 고리(비행 탈것 부스터)
import { sfx, tone } from '../core/audio.js';
import { GROUND, W, WALL_L, WALL_R } from '../core/const.js';
import { BTN, mkInput } from '../core/controls.js';
import { rnd } from '../core/util.js';
import { VEH, mount } from './vehicle.js';
import { floorAtX, grounded } from './fighter.js';
import { burst, mkWord } from './fx.js';
import { UPD } from './entities.js';
import { achAdd, achUnlock, human } from './achieve.js';
import { game } from './state.js';

export const RACE_LAPS = 4;
const SPAN = () => WALL_R - WALL_L;
export function raceStart() {
  const pick = game.vpick || ['car', 'moto'];
  game.f.forEach((f, i) => {
    f.baseSc = f.sc = 0.55; f.x = WALL_L + 120 + i * 160; f.y = floorAtX(f.x); f.facing = 1;
    const k = VEH[pick[i]] ? pick[i] : 'car';
    mount(f, k); if (f.ride) { f.ride.dir = 1; if (VEH[k].fly) { f.y = GROUND - 260; } }
  });
  game.race = { d: [0, 0], px: game.f.map((f) => f.x), lap: [0, 0], obT: 90, respawn: [0, 0], done: false, len: RACE_LAPS * SPAN(), kinds: pick.slice(), place: null };
  game.timer = 0;
}
// 매 프레임 (대전 중)
export function raceStep() {
  const R = game.race; if (!R || R.done) return;
  game.f.forEach((f, i) => {
    let dx = f.x - R.px[i];
    if (dx < -W / 2) dx += SPAN(); else if (dx > W / 2) dx -= SPAN();
    R.px[i] = f.x;
    if (game.mode === 'fight') R.d[i] = Math.max(0, R.d[i] + dx);
    const lap = Math.floor(R.d[i] / SPAN());
    if (lap > R.lap[i]) { R.lap[i] = lap; if (lap < RACE_LAPS) { game.words.push(mkWord(lap + 1 === RACE_LAPS ? '마지막 바퀴!' : lap + 1 + '바퀴째', f.x, f.y - 300, lap + 1 === RACE_LAPS)); sfx('select'); } }
    // 탈것이 부서지면 75프레임 뒤 다시 태움
    if (!f.ride && f.hp > 0) { if (++R.respawn[i] > 75) { R.respawn[i] = 0; mount(f, VEH[R.kinds[i]] ? R.kinds[i] : 'car'); if (f.ride) { f.ride.dir = 1; f.invul = 60; burst(f.x, f.y - 60, 12, '#ffffff'); } } }
    if (f.hp < 1) f.hp = 1;
    if (f.ride && f.ride.slip > 0) f.ride.slip--;
  });
  if (game.mode !== 'fight') return;
  if (--R.obT <= 0) { spawnObstacle(); R.obT = Math.round(rnd(100, 170)); }
  const w = R.d[0] >= R.len ? 0 : R.d[1] >= R.len ? 1 : -1;
  if (w >= 0) raceFinish(w);
}
function spawnObstacle() {
  if (game.ents.filter((e) => e.race).length >= 7) return;
  let x = 0, ok = false;
  for (let k = 0; k < 8 && !ok; k++) { x = rnd(WALL_L + 120, WALL_R - 120); ok = game.f.every((f) => Math.abs(f.x - x) > 360); }
  if (!ok) return;
  const r = Math.random(), anyFly = game.f.some((f) => f.ride && VEH[f.ride.kind] && VEH[f.ride.kind].fly);
  const type = anyFly && r < 0.25 ? 'rring' : r < 0.55 ? 'rcrate' : r < 0.8 ? 'rboost' : 'roil';
  game.ents.push({ type, race: true, owner: -1, x, y: type === 'rring' ? rnd(GROUND - 520, GROUND - 260) : floorAtX(x), t: 0, life: 900 });
}
function raceFinish(w) {
  const R = game.race; R.done = true; R.place = w;
  game.winner = w; game.wins[w] = 2; game.mode = 'ko'; game.t = 120; game.timeScale = 0.5; game.slowAcc = 0; game.flash = 4;
  game.ov = { text: (w === 0 ? 'P1' : game.ai ? 'AI' : 'P2') + ' 우승!', t: 0, kind: 'big' };
  sfx('super'); sfx('select');
  for (let i = 0; i < 40; i++) game.parts.push({ k: 'spark', x: game.f[w].x + rnd(-80, 80), y: game.f[w].y - rnd(60, 300), vx: rnd(-10, 10), vy: rnd(-14, -2), life: 40, max: 40, c: ['#ffd23c', '#ff5ad2', '#3ad0ff', '#7aff5a'][i % 4], w: 6 });
  if (human(game.f[w])) { achUnlock('race_win'); achAdd('race_5'); }
}
// ---------------------------------------------------------------- 길 위의 물건
function riders(fn) { game.f.forEach((f) => { if (f.ride && f.hp > 0) fn(f, f.ride, VEH[f.ride.kind] || {}); }); }
const U = {
  rcrate(e) {
    if (--e.life <= 0) { e.dead = true; return; }
    riders((f, R, S) => {
      if (S.fly || !grounded(f) || e.dead) return;
      if (Math.abs(f.x - e.x) < (S.half || 80) * f.sc + 30) { e.dead = true; R.v *= 0.3; burst(e.x, e.y - 30, 14, '#a07a4a'); sfx('crunch'); game.shake = Math.max(game.shake, 8); game.words.push(mkWord('쿵!', e.x, e.y - 120, false)); }
    });
  },
  rboost(e) {
    if (--e.life <= 0) { e.dead = true; return; }
    riders((f, R, S) => {
      if (S.fly || !grounded(f) || (e.used && e.used[f.idx] > game.frame)) return;
      if (Math.abs(f.x - e.x) < 70) { (e.used || (e.used = {}))[f.idx] = game.frame + 60; R.v = Math.max(R.v * R.dir, S.max * 1.6) * R.dir; R.boost = Math.max(R.boost || 0, 50); sfx('dash'); tone('sine', 600, 1400, 0.2, 0.06); game.words.push(mkWord('부스트!', f.x, f.y - 200, false)); }
    });
  },
  roil(e) {
    if (--e.life <= 0) { e.dead = true; return; }
    riders((f, R, S) => {
      if (S.fly || !grounded(f) || (e.used && e.used[f.idx] > game.frame)) return;
      if (Math.abs(f.x - e.x) < 90) { (e.used || (e.used = {}))[f.idx] = game.frame + 90; R.slip = 50; R.v *= 0.7; sfx('whoosh'); game.words.push(mkWord('미끌!', f.x, f.y - 200, false)); }
    });
  },
  rring(e) {
    e.t++; if (--e.life <= 0) { e.dead = true; return; }
    riders((f, R, S) => {
      if (!S.fly || e.dead) return;
      if (Math.abs(f.x - e.x) < 70 && Math.abs(f.y - 60 - e.y) < 110) { e.dead = true; R.v = Math.max(Math.abs(R.v), S.max * 1.5) * R.dir; R.boost = 50; sfx('select'); burst(e.x, e.y, 16, '#ffd23c'); game.words.push(mkWord('통과!', e.x, e.y - 120, false)); }
    });
  }
};
// ---------------------------------------------------------------- AI (레이스)
export function raceAI(f) {
  const out = mkInput(), R = f.ride, held = {}, A = f.rai || (f.rai = { prev: {}, tap: 0, fire: 60 });
  if (!R) return out;
  const S = VEH[R.kind] || {}, o = game.f[1 - f.idx];
  held.right = true;
  if (A.tap > 0) { A.tap--; if (A.tap === 3) held.right = false; }
  else if (Math.random() < 0.012 && !(R.boost > 0)) A.tap = 6;
  if (!S.fly && grounded(f)) {
    const crate = game.ents.find((e) => e.type === 'rcrate' && !e.dead && e.x > f.x && e.x - f.x < 230 + Math.abs(R.v) * 6);
    if (crate) held.up = true;
  }
  if (S.fly) { const ty = GROUND - 340; if (f.y > ty + 40) held.up = true; else if (f.y < ty - 40) held.down = true; }
  if (A.fire > 0) A.fire--;
  else if (o && o.hp > 0) {
    let ahead = o.x - f.x; if (ahead < -W / 2) ahead += SPAN();
    if (ahead > 100 && ahead < 900 && Math.random() < 0.08) { held.h = true; A.fire = 70; }
    else if (ahead < -60 && ahead > -500 && Math.random() < 0.05) { held.s = true; A.fire = 90; }
  }
  BTN.forEach((b) => { out[b] = !!held[b]; if (out[b] && !A.prev[b]) out['p' + b] = true; });
  A.prev = {}; BTN.forEach((b) => { A.prev[b] = out[b]; });
  return out;
}
export function installRace() { Object.assign(UPD, U); }
