// v1 game.js 에서 옮겨 온 모듈 (Phaser 버전에 맞게 정리)
import { sfx, voice } from '../core/audio.js';
import { H, WALL_L, WALL_R } from '../core/const.js';
import { BTN, EMPTY, INP, mkInput } from '../core/controls.js';
import { rnd, sgn } from '../core/util.js';
import { MOBT } from '../data/characters.js';
import { UPD } from './entities.js';
import { applySpawn, floorOf, grounded, makeFighter, plats, thinUnder } from './fighter.js';
import { mkWord, updateFx } from './fx.js';
import { dummyF, oppOf } from './spawn.js';
let mobSeq = 0;
import { game } from './state.js';
import { physicsStep } from './physics.js';
import { postPhysics, rifleFire, scheduleItem, separate, safeEnt, safeUpdate, updateItem } from './world.js';
import { wallClamp } from './wall.js';
import { bossAI, bossDirector } from './boss.js';
import { applyPal } from './rules.js';
import { achUnlock } from './achieve.js';

export function waveBest() { try { return parseInt(localStorage.getItem('sfg_wave_best') || '0', 10) || 0; } catch (e) { return 0; } }
export function startWaveGame() {
  var two = !!game.wave2;
  game.f = [makeFighter(0, game.sel[0])];
  if (two) game.f.push(makeFighter(1, game.sel[1]));
  if (two) { game.f[0].x = plats().length ? 700 : 760; game.f[1].x = plats().length ? 1220 : 1160; game.f[1].facing = -1; }
  else game.f[0].x = plats().length ? 200 : 420;
  if (!two) applySpawn(game.f[0], 'P1');
  game.f.forEach(applyPal); game.rule = null; game.gravMul = 1; game.revCtl = false; game.turbo = false; game.bigHead = false; game.evNext = -1; game.ev = null; game.vrace = false; game.race = null;
  game.mobs = []; game.minions = []; game.wins = [0, 0]; game.round = 1; game.revived = [false, false]; game.ai = false;
  game.wave = { n: 0, two: two, phase: 'intro', t: 0, queue: [], total: 0, killed: 0, spawnT: 0, side: 1, cap: 3, best: waveBest() };
  game.ents = []; game.parts = []; game.words = []; game.lines = [];
  game.timer = 0; game.hitstop = 0; game.timeScale = 1; game.cine = null; game.buf = []; game.winner = -1;
  game.item = null; game.cracks = []; scheduleItem();
  game.mode = 'fight'; game.t = 0; game.ov = null;
  nextWave();
}
export function nextWave() {
  var w = game.wave; w.n++;
  if (w.n >= 10 && !game.aiBoth) achUnlock('wave10');
  var boss = w.n % 10 === 0, cnt = 3 + Math.floor(w.n / 5);
  w.queue = [];
  for (var i = 0; i < cnt; i++) { var r = Math.random(); w.queue.push(r < 0.5 ? 'dagger' : r < 0.85 ? 'sword' : 'mace'); }
  if (boss) w.queue.unshift('boss');
  w.total = w.queue.length; w.killed = 0; w.cap = (w.two ? 4 : 3) + Math.floor(w.n / 10);
  w.phase = 'intro'; w.t = 0; w.spawnT = 0; w.boss = boss;
  game.ov = { text: boss ? 'BOSS WAVE' : 'WAVE ' + w.n, t: 0, kind: 'round' }; sfx('select');
  game.f.forEach(function (f) {
    if (f.hp <= 0) {
      f.hp = f.lag = Math.round(f.maxHp / 3); f.state = 'idle'; f.sf = 0; f.y = floorOf(f); f.vx = f.vy = 0; f.invul = 90; f.airInvul = false; f.wallBlast = false; f.move = null; f.buried = false;
      game.words.push(mkWord('부활!', f.x, f.y - 430, true));
    }
  });
}
export function wavePlayerDown(def) {
  var w = game.wave;
  if (game.f.every(function (f) { return f.hp <= 0; })) {
    w.phase = 'over'; game.mode = 'wover'; game.t = 0; game.timeScale = 0.4; game.slowAcc = 0; game.flash = 4;
    game.ov = { text: w.bossMode ? '패배…' : 'GAME OVER', t: 0, kind: 'big' }; sfx('boom');
    if (!w.bossMode && w.n > w.best) { w.best = w.n; w.newBest = true; try { localStorage.setItem('sfg_wave_best', String(w.n)); } catch (e) {} }
  } else {
    game.words.push(mkWord('쓰러짐!', def.x, def.y - 380, false)); sfx('boom_s');
  }
}
export function spawnMob(type, side) {
  var T = MOBT[type], m = makeFighter(2 + (mobSeq++ % 1000), T.key);
  m.mob = true; m.mobType = type; m.hits = 0; m.maxHits = T.hits; m.shield = T.shield || 0; m.baseSc = m.sc = T.sc;
  m.x = side < 0 ? WALL_L + 60 * T.sc : WALL_R - 60 * T.sc; m.y = -80; m.vy = 4; m.state = 'jump'; m.facing = -side; m.inp = EMPTY;
  game.mobs.push(m);
  for (var i = 0; i < 6; i++) game.parts.push({ k: 'dust', x: m.x + rnd(-40, 40), y: rnd(0, 60), vx: rnd(-2, 2), vy: rnd(1, 3), life: 20, max: 20, s: rnd(0.6, 1.1) });
}
export function mobTarget(m) {
  var best = null, bd = 1e9;
  game.f.forEach(function (f) { if (f.hp <= 0) return; var d = Math.abs(f.x - m.x) + Math.abs(f.y - m.y) * 0.6; if (d < bd) { bd = d; best = f; } });
  return best || dummyF();
}
export function mobAI(m, t) {
  var out = mkInput(), held = {}, A = m.mai || (m.mai = { cd: Math.floor(rnd(30, 70)), prev: {}, hesit: 0 });
  var s = m.state, D = m.def;
  if (A.cd > 0) A.cd--;
  if (!t.dummy && game.wave.phase !== 'over') {
    var dir = t.x >= m.x ? 1 : -1, dist = Math.abs(t.x - m.x), fwd = dir > 0 ? 'right' : 'left', bk = dir > 0 ? 'left' : 'right';
    var reach = D.range * m.sc + 45 * (t.sc - 1);
    if (s === 'idle' || s === 'walk') {
      if (A.hesit > 0) A.hesit--;
      else if (t.y < m.y - 120 && grounded(t) && dist < 360 && grounded(m) && Math.random() < 0.05) { held.up = true; held[fwd] = true; }
      else if (t.y > m.y + 110 && thinUnder(m) && Math.random() < 0.08) held.down = true;
      else if (dist > reach || Math.abs(t.y - m.y) > 150) {
        var blocked = game.mobs.some(function (o) { return o !== m && !o.mobDead && Math.abs(o.x - t.x) < dist - 40 && sgn(o.x - m.x) === dir && Math.abs(o.x - m.x) < 110; });
        if (!blocked || Math.random() < 0.3) held[fwd] = true;
        if (Math.random() < 0.006) A.hesit = 20;
      } else if (A.cd <= 0) {
        if (D.moves.h && Math.random() < 0.35) held.h = true; else held.l = true;
        A.cd = Math.floor(rnd(D.cd[0], D.cd[1]));
      } else if (dist < reach * 0.45 && A.cd > 20) held[bk] = true;
    } else if (s === 'jump') held[fwd] = true;
  }
  BTN.forEach(function (b) { out[b] = !!held[b]; if (out[b] && !A.prev[b]) out['p' + b] = true; });
  A.prev = {}; BTN.forEach(function (b) { A.prev[b] = out[b]; });
  return out;
}
export function waveStep(control) {
  var live = control && game.mode === 'fight';
  game.f.forEach(function (f) { f.inp = live && f.hp > 0 ? INP[f.idx] : EMPTY; });
  game.mobs.forEach(function (m) { m._t = mobTarget(m); m.inp = live ? (m.isBoss ? bossAI(m) : mobAI(m, m._t)) : EMPTY; });
  game.f.forEach(function (f) { safeUpdate(f, oppOf(f.idx), f.inp); });
  game.mobs.forEach(function (m) { safeUpdate(m, m._t, m.inp); });
  var everyone = game.f.concat(game.mobs);
  physicsStep(everyone); everyone.forEach(postPhysics);
  wallClamp(everyone);
  if (game.mode === 'fight') game.f.forEach(function (f) { rifleFire(f, oppOf(f.idx)); });
  separate();
  var n = game.ents.length;
  for (var i = 0; i < n; i++) { var e = game.ents[i]; if (!e.dead) { game.curEnt = e; safeEnt(e); } }
  game.curEnt = null;
  game.ents = game.ents.filter(function (e) { return !e.dead; });
  if (live) updateItem();
  updateFx();
  game.mobs.forEach(function (m) { if (m.mobDead && m.state === 'ko' && !m.buried) m.koT = (m.koT || 0) + 1; if (m.y > H + 400) m.koT = 99; });
  game.mobs = game.mobs.filter(function (m) { return !(m.koT > 70); });
  if (game.mode === 'fight') { if (game.wave.bossMode) bossDirector(); else waveDirector(); }
}
// 보스전: 웨이브 모드 틀을 쓰되 적은 보스 하나
export function startBossGame() {
  startWaveGame();
  var w = game.wave; w.bossMode = true; w.n = 0; w.queue = []; w.total = 1; w.phase = 'intro'; w.t = 0; w.boss = true;
  game.ov = { text: '보스전', t: 0, kind: 'round' }; game.item = null; game.nextItem = 600;
}
export function waveDirector() {
  var w = game.wave; w.t++;
  if (w.phase === 'intro') {
    if (w.t === 70) { game.ov = { text: 'FIGHT!', t: 0, kind: 'fight' }; voice('fight'); sfx('boom_s'); }
    if (w.t >= 92) { w.phase = 'fight'; w.t = 0; w.spawnT = 30; }
    return;
  }
  if (w.phase === 'fight') {
    var alive = game.mobs.filter(function (m) { return !m.mobDead; }).length;
    if (w.queue.length) {
      if (--w.spawnT <= 0 && alive < w.cap) {
        var tp = w.queue.shift(), side = 1;
        if (w.two) { side = w.side; w.side = -w.side; }
        spawnMob(tp, side);
        w.spawnT = tp === 'boss' ? 120 : 55;
        if (tp === 'boss') { game.ov = { text: '보스 등장!', t: 0, kind: 'big' }; game.shake = 24; sfx('boom'); sfx('rumble'); }
      }
    } else if (alive === 0 && game.mobs.every(function (m) { return m.mobDead; })) {
      w.phase = 'clear'; w.t = 0; game.ov = { text: 'WAVE CLEAR!', t: 0, kind: 'big' }; sfx('select'); sfx('super');
      game.f.forEach(function (f) { if (f.hp > 0) { f.hp = Math.min(f.maxHp, f.hp + 100); game.words.push(mkWord('+100', f.x, f.y - 400, false)); } });
    }
  }
  if (w.phase === 'clear' && w.t >= 140) nextWave();
}
