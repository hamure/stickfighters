// ---------------------------------------------------------------- effects
function hitstop(n) { S.hitstop = Math.max(S.hitstop, n); }
function shake(px) { S.cameras.main.shake(Math.min(420, 60 + px * 16), Math.min(0.02, px / 1300)); }
function slowmo(ts, frames, focus) {
  S.ts = ts; S.slowT = frames;
  if (focus) { var cam = S.cameras.main, p = focus.rag ? focus.rag.segs[0].position : { x: focus.x, y: focus.y - 50 }; cam.pan(clamp(p.x, 700, W - 700), clamp(p.y, 420, H - 420), 160, 'Sine.easeOut', true); cam.zoomTo(1.18, 160, 'Sine.easeOut', true); S.camBack = frames + 10; }
}
function mkWord(text, x, y, big) {
  if (!S || S.words.length > 14) return;
  var st = WSTYLE[text] || ['#ffffff', '#000000'];
  var w = new OText(S, clamp(x, 140, W - 140), clamp(y, 160, H - 120), big ? 74 : 54, st[0], st[1]);
  S.uiCam.ignore([w.back, w.front]); w.setDepth(20);
  S.words.push({ o: w, t: 0, max: 30, rot: rnd(-0.2, 0.2) });
}
function fxHit(x, y, word, big) {
  var n = big ? 22 : 12;
  for (var i = 0; i < n; i++) {
    var a = rnd(0, Math.PI * 2), sp = rnd(5, 15) * (big ? 1.3 : 1);
    if (Math.random() < 0.65) S.parts.push({ k: 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 3, life: 16, max: 16, c: '#ffb41e', w: rnd(2, 5) });
    else S.parts.push({ k: 'dust', x: x, y: y, vx: Math.cos(a) * sp * 0.4, vy: Math.sin(a) * sp * 0.4 - 1, life: 20, max: 20, s: rnd(0.4, 0.8) });
  }
  S.parts.push({ k: 'ring', x: x, y: y, life: 8, max: 8, sc: 0.5 });
  if (big) S.lines.push({ x: x, y: y, t: 0, max: 9, seed: Math.floor(rnd(1, 99999)) });
  if (word) { var side2 = x > W / 2 ? -1 : 1; mkWord(word, x + side2 * rnd(50, 90), y - rnd(50, 90), big); }
}
function fxBlock(x, y) {
  for (var i = 0; i < 8; i++) { var a = rnd(0, Math.PI * 2), s = rnd(4, 9); S.parts.push({ k: 'spark', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 10, max: 10, c: '#9ad8ff', w: 3 }); }
  S.parts.push({ k: 'ring', x: x, y: y, life: 6, max: 6, c: '#9ad8ff', sc: 0.4 });
  mkWord('막기!', x, y - 60, false);
}
function updateFx(dt) {
  S.parts.forEach(function (p) {
    p.life -= dt;
    if (p.k === 'spark') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.6 * dt; p.vx *= Math.pow(0.96, dt); }
    else if (p.k === 'dust') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(0.9, dt); p.vy *= Math.pow(0.9, dt); }
    else if (p.k === 'chip') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.6 * dt; p.rot += p.sp * dt; if (p.y > G - 3) { p.y = G - 3; p.vy *= -0.3; p.vx *= 0.6; } }
    else if (p.k === 'flame') { p.x += p.vx * dt; p.y += p.vy * dt; }
  });
  S.parts = S.parts.filter(function (p) { return p.life > 0; });
  if (S.parts.length > 500) S.parts.splice(0, S.parts.length - 500);
  S.lines.forEach(function (l) { l.t += dt; }); S.lines = S.lines.filter(function (l) { return l.t < l.max; });
}
function updateWords() {
  S.words.forEach(function (w) {
    w.t++;
    var sc = w.t < 4 ? 1.7 - 0.7 * (w.t / 4) : 1 + 0.004 * (w.t - 4);
    var al = w.t < w.max - 7 ? 1 : (w.max - w.t) / 7;
    w.o.setScale(sc).setAlpha(al).setRotation(w.rot);
    if (w.t >= w.max) w.o.destroy();
  });
  S.words = S.words.filter(function (w) { return w.t < w.max; });
}

