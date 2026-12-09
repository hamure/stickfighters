// v1 game.js 에서 옮겨 온 모듈 (Phaser 버전에 맞게 정리)
import { GROUND, H, W } from '../core/const.js';
import { clamp, rnd } from '../core/util.js';
import { WSTYLE } from '../data/characters.js';
import { game } from './state.js';

export function mkWord(text, x, y, big) {
  var st = WSTYLE[text] || ['#fff', '#000'];
  return { text: text, x: clamp(x, 200, W - 200), y: clamp(y, 230, H - 150), t: 0, max: 26, size: big ? 150 : 108, fill: st[0], stroke: st[1], rot: rnd(-0.22, 0.22) };
}
export function burst(x, y, n, col) {
  for (var i = 0; i < n; i++) {
    var a = rnd(0, Math.PI * 2), s = rnd(6, 20);
    game.parts.push({ k: 'spark', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4, life: 16, max: 16, c: col, w: rnd(3, 6) });
  }
}
export function shatter(x, y, n) {
  for (var i = 0; i < n; i++)
    game.parts.push({ k: 'chip', x: x, y: y, vx: rnd(-9, 9), vy: rnd(-14, -3), life: 30, max: 30, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(8, 16) });
}
export function fxHit(x, y, word, big, col) {
  var n = big ? 30 : 18;
  for (var i = 0; i < n; i++) {
    var a = rnd(0, Math.PI * 2), sp = rnd(10, 30) * (big ? 1.3 : 1);
    if (Math.random() < 0.65) game.parts.push({ k: 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 5, life: 18, max: 18, c: '#ffb41e', w: rnd(3, 7) });
    else game.parts.push({ k: 'dust', x: x, y: y, vx: Math.cos(a) * sp * 0.4, vy: Math.sin(a) * sp * 0.4 - 2, life: 22, max: 22, s: rnd(0.7, 1.3) });
  }
  game.parts.push({ k: 'ring', x: x, y: y, life: 8, max: 8 });
  if (big) game.lines.push({ x: x, y: y, t: 0, max: 10, seed: Math.floor(rnd(1, 99999)) });
  if (word) {
    var side = x > W / 2 ? -1 : 1;
    var wd = mkWord(word, x + side * rnd(120, 200), y - rnd(120, 190), big); if (col) wd.fill = col;
    game.words.push(wd);
  }
}
export function fxBlock(x, y) {
  for (var i = 0; i < 10; i++) { var a = rnd(0, Math.PI * 2), s = rnd(6, 16); game.parts.push({ k: 'spark', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 10, max: 10, c: '#9ad8ff', w: 4 }); }
  game.parts.push({ k: 'ring', x: x, y: y, life: 6, max: 6, c: '#9ad8ff' });
  var w = mkWord('막기!', x, y - 120, false); w.size = 64; w.max = 18; game.words.push(w);
}
export function updateFx() {
  game.parts.forEach(function (p) {
    p.life--;
    if (p.k === 'spark') { p.x += p.vx; p.y += p.vy; p.vy += 0.9; p.vx *= 0.96; }
    else if (p.k === 'flame') { p.x += p.vx; p.y += p.vy; }
    else if (p.k === 'dust') { p.x += p.vx; p.y += p.vy; p.vx *= 0.9; p.vy *= 0.9; }
    else if (p.k === 'drop') { p.x += p.vx; p.y += p.vy; p.vy += 0.8; p.vx *= 0.985; if (p.y > (p.fl || GROUND) - 3) p.life = 0; }   // 물방울: 바닥에 닿으면 사라짐
    else if (p.k === 'bub') { p.x += p.vx + Math.sin((p.max - p.life) * 0.3 + p.ph) * 0.8; p.y += p.vy; p.vy *= 0.98; }        // 떠오르는 작은 거품
    else if (p.k === 'smoke') { p.x += p.vx; p.y += p.vy; p.vx *= 0.95; }
    else if (p.k === 'mist') { p.x += p.vx; p.y += p.vy; p.vx *= 0.94; p.vy *= 0.94; }
    else if (p.k === 'chip') { p.x += p.vx; p.y += p.vy; p.vy += 0.9; p.rot += p.sp; if (p.y > GROUND - 4) { p.y = GROUND - 4; p.vy *= -0.3; p.vx *= 0.6; } }
  });
  game.parts = game.parts.filter(function (p) { return p.life > 0; });
  if (game.parts.length > 400) game.parts.splice(0, game.parts.length - 400);
  game.words.forEach(function (w) { w.t++; }); game.words = game.words.filter(function (w) { return w.t < w.max; });
  game.lines.forEach(function (l) { l.t++; }); game.lines = game.lines.filter(function (l) { return l.t < l.max; });
  if (game.cracks) { game.cracks.forEach(function (c) { c.t++; }); game.cracks = game.cracks.filter(function (c) { return c.t < 150; }); }
}

// ---------------------------------------------------------------- fighter update
