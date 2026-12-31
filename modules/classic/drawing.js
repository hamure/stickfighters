// ---------------------------------------------------------------- drawing: world
function drawStick(p, col, lw, k) {
  k = k || 1;
  ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(p[2], p[3]); ctx.lineTo(p[10], p[11]); ctx.lineTo(p[12], p[13]);
  ctx.moveTo(p[0], p[1]); ctx.lineTo(p[18], p[19]); ctx.lineTo(p[20], p[21]);
  ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]);
  ctx.moveTo(p[0], p[1]); ctx.lineTo(p[14], p[15]); ctx.lineTo(p[16], p[17]);
  ctx.moveTo(p[2], p[3]); ctx.lineTo(p[6], p[7]); ctx.lineTo(p[8], p[9]);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(p[4], p[5], 28 * k, 0, Math.PI * 2);
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
}
function drawWeapon(p, w, k) {
  k = k || 1;
  if (k !== 1) { ctx.save(); ctx.translate(p[8], p[9]); ctx.scale(k, k); ctx.translate(-p[8], -p[9]); }
  var ex = p[6], ey = p[7], hx = p[8], hy = p[9], dx = hx - ex, dy = hy - ey, L = Math.hypot(dx, dy) || 1;
  dx /= L; dy /= L; var nx = -dy, ny = dx;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (w === 'sword') {
    ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(hx - dx * 26, hy - dy * 26); ctx.lineTo(hx + dx * 8, hy + dy * 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + dx * 10 + nx * 24, hy + dy * 10 + ny * 24); ctx.lineTo(hx + dx * 10 - nx * 24, hy + dy * 10 - ny * 24); ctx.stroke();
    var b0 = 14, wd = 12, len = 205;
    ctx.beginPath();
    ctx.moveTo(hx + dx * b0 + nx * wd, hy + dy * b0 + ny * wd);
    ctx.lineTo(hx + dx * (len - 32) + nx * wd, hy + dy * (len - 32) + ny * wd);
    ctx.lineTo(hx + dx * len, hy + dy * len);
    ctx.lineTo(hx + dx * (len - 32) - nx * wd, hy + dy * (len - 32) - ny * wd);
    ctx.lineTo(hx + dx * b0 - nx * wd, hy + dy * b0 - ny * wd); ctx.closePath();
    ctx.fillStyle = '#5c0e12'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#111'; ctx.stroke();
    ctx.fillStyle = '#e3262b';
    for (var s = 42; s < len - 34; s += 34) {
      var cx = hx + dx * s, cy = hy + dy * s;
      ctx.beginPath(); ctx.moveTo(cx + dx * 11, cy + dy * 11); ctx.lineTo(cx + nx * 6, cy + ny * 6);
      ctx.lineTo(cx - dx * 11, cy - dy * 11); ctx.lineTo(cx - nx * 6, cy - ny * 6); ctx.closePath(); ctx.fill();
    }
  } else if (w === 'spear') {
    ctx.strokeStyle = '#1f9fb6'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(hx - dx * 100, hy - dy * 100); ctx.lineTo(hx + dx * 165, hy + dy * 165); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + dx * 160, hy + dy * 160); ctx.lineTo(hx + dx * 180 + nx * 13, hy + dy * 180 + ny * 13);
    ctx.lineTo(hx + dx * 210, hy + dy * 210); ctx.lineTo(hx + dx * 180 - nx * 13, hy + dy * 180 - ny * 13); ctx.closePath();
    ctx.fillStyle = '#c8f6ff'; ctx.fill(); ctx.strokeStyle = '#1a7f95'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#8ae8f8'; ctx.beginPath(); ctx.moveTo(hx - dx * 96, hy - dy * 96); ctx.lineTo(hx - dx * 108 + nx * 6, hy - dy * 108 + ny * 6); ctx.lineTo(hx - dx * 120, hy - dy * 120); ctx.lineTo(hx - dx * 108 - nx * 6, hy - dy * 108 - ny * 6); ctx.closePath(); ctx.fill();
  } else if (w === 'crystal') {
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + dx * 70 + nx * 18, hy + dy * 70 + ny * 18);
    ctx.lineTo(hx + dx * 190, hy + dy * 190);
    ctx.lineTo(hx + dx * 70 - nx * 18, hy + dy * 70 - ny * 18); ctx.closePath();
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 4; ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx + dx * 20, hy + dy * 20); ctx.lineTo(hx + dx * 170, hy + dy * 170); ctx.stroke();
  }
  if (k !== 1) ctx.restore();
}
function drawFighterView(v) {
  var k = v.sc || 1;
  if (v.revived) {
    var ac = CINFO[v.key].aura, pul = 0.5 + 0.5 * Math.sin(game.frame / 6);
    ctx.globalAlpha = 0.16 + 0.1 * pul; drawStick(v.pts, ac, 46 * k, k * 1.5);
    ctx.globalAlpha = 0.28 + 0.12 * pul; drawStick(v.pts, ac, 24 * k, k * 1.25);
    ctx.globalAlpha = 1;
  }
  if (v.giant > 0) { ctx.globalAlpha = 0.18 + 0.1 * Math.sin(game.frame / 4); drawStick(v.pts, '#ffd23c', 22 * k, k); ctx.globalAlpha = 1; }
  for (var g = v.ghosts.length - 1; g >= 0; g--) { ctx.globalAlpha = 0.28 - g * 0.06; drawStick(v.ghosts[g], v.color, 7 * k, k); }
  ctx.globalAlpha = 1;
  if (v.trail && v.trail.length > 1) {
    ctx.beginPath(); ctx.moveTo(v.trail[0][0], v.trail[0][1]);
    for (var i = 1; i < v.trail.length; i++) ctx.lineTo(v.trail[i][0], v.trail[i][1]);
    for (var j = v.trail.length - 1; j >= 0; j--) ctx.lineTo(v.trail[j][2], v.trail[j][3]);
    ctx.closePath(); ctx.fillStyle = 'rgba(140,140,155,0.32)'; ctx.fill();
    ctx.strokeStyle = 'rgba(90,90,100,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(v.trail[0][0], v.trail[0][1]); for (var tk = 1; tk < v.trail.length; tk++) ctx.lineTo(v.trail[tk][0], v.trail[tk][1]); ctx.stroke();
  }
  if (v.aura) {
    var cx = v.pts[0], cy = v.pts[1] - 40 * k, r = (120 + Math.min(v.aura.t, 6) * 10) * k;
    ctx.strokeStyle = '#e8321e'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.18; ctx.fillStyle = '#ff6a2a'; ctx.fill(); ctx.globalAlpha = 1;
    ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r + 18, 0, Math.PI * 2); ctx.stroke();
  }
  var col = v.flash > 0 && v.flash % 4 < 2 ? '#ff2a2a' : v.color;
  if (v.giant > 0 && v.giant < 120 && Math.floor(v.giant / 6) % 2 === 0) col = '#ffd23c';
  if (v.counter) { ctx.globalAlpha = 0.5; drawStick(v.pts, '#7fe6ff', 20 * k, k); ctx.globalAlpha = 1; }
  drawStick(v.pts, col, 7 * k, k);
  if (v.wpn) drawWeapon(v.pts, v.wpn, k);
  if (v.rifle && !v.wpn) {
    var rx = v.pts[8], ry = v.pts[9], rd = v.rifle;
    ctx.save(); ctx.translate(rx, ry); ctx.scale(rd * k, k);
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(-30, -9, 70, 16); ctx.fillRect(40, -6, 60, 8);
    ctx.fillStyle = '#7a5230'; ctx.beginPath(); ctx.moveTo(-30, -9); ctx.lineTo(-62, -2); ctx.lineTo(-62, 16); ctx.lineTo(-30, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(0, 7, 10, 18);
    ctx.restore();
  }
  if (v.frozen) {
    var fk = v.sc || 1;
    ctx.fillStyle = 'rgba(190,240,255,0.5)'; ctx.strokeStyle = '#4ac6dc'; ctx.lineWidth = 4;
    ctx.fillRect(v.fx - 75 * fk, v.fy - 345 * fk, 150 * fk, 345 * fk); ctx.strokeRect(v.fx - 75 * fk, v.fy - 345 * fk, 150 * fk, 345 * fk);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.moveTo(v.fx - 50 * fk, v.fy - 320 * fk); ctx.lineTo(v.fx - 50 * fk, v.fy - 60 * fk); ctx.stroke();
  }
  if (v.dizzy >= 0 && !v.frozen) {
    var hx2 = v.pts[4], hy2 = v.pts[5] - 50 * k;
    for (var st = 0; st < 3; st++) {
      var an = v.dizzy * 0.12 + st * Math.PI * 2 / 3, sx = hx2 + Math.cos(an) * 46 * k, sy = hy2 + Math.sin(an) * 14 * k;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(v.dizzy * 0.1); ctx.beginPath();
      for (var q = 0; q < 10; q++) { var rr = q % 2 ? 7 * k : 16 * k, aa = q * Math.PI / 5; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
      ctx.closePath(); ctx.fillStyle = '#ffd23c'; ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    }
  }
}
function drawSigil(x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = '#e8501e'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, -170); ctx.quadraticCurveTo(130, 0, 0, 170); ctx.quadraticCurveTo(-130, 0, 0, -170); ctx.stroke();
  if (t > 8) { ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.stroke(); }
  if (t > 16) { ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(36, 26); ctx.lineTo(-36, 26); ctx.closePath(); ctx.stroke(); }
  if (t > 24) {
    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 90, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.rotate(t * 0.04);
    for (var i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.strokeRect(70, -8, 16, 16); }
    ctx.restore();
  }
  if (t > 32) { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(0, -95); ctx.moveTo(0, 95); ctx.lineTo(0, 150); ctx.stroke(); }
  ctx.restore();
}
function drawEnt(e) {
  switch (e.type) {
    case 'bullet':
      ctx.globalAlpha = 0.35; ctx.strokeStyle = '#555'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - sgn(e.vx) * 70, e.y); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.ellipse(e.x, e.y, 11, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 'javelin':
      ctx.save(); ctx.translate(e.x, e.y); ctx.scale(sgn(e.vx), 1);
      ctx.strokeStyle = '#1f9fb6'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-110, 0); ctx.lineTo(50, 0); ctx.stroke();
      ctx.fillStyle = '#c8f6ff'; ctx.strokeStyle = '#1a7f95'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(46, 0); ctx.lineTo(64, -12); ctx.lineTo(96, 0); ctx.lineTo(64, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 0.3; ctx.strokeStyle = '#7fd8ea'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-120, -8); ctx.lineTo(-190, -8); ctx.moveTo(-120, 8); ctx.lineTo(-170, 8); ctx.stroke();
      ctx.restore(); ctx.globalAlpha = 1;
      break;
    case 'cage':
      var cx = e.x, cyb = GROUND, ch2 = 380, cw = 220;
      if (e.t < 18) {
        ctx.setLineDash([14, 10]); ctx.strokeStyle = 'rgba(30,160,190,' + (0.4 + 0.4 * Math.sin(e.t)) + ')'; ctx.lineWidth = 4;
        ctx.strokeRect(cx - cw / 2, cyb - ch2, cw, ch2); ctx.setLineDash([]);
      } else {
        var close = Math.min(1, (e.t - 18) / 4), fade = e.t > 76 ? Math.max(0, 1 - (e.t - 76) / 10) : 1;
        ctx.globalAlpha = fade;
        ctx.fillStyle = 'rgba(200,245,255,0.55)'; ctx.strokeStyle = '#4ac6dc'; ctx.lineWidth = 4;
        var off = (1 - close) * 120;
        ctx.fillRect(cx - cw / 2 - off - 18, cyb - ch2, 22, ch2); ctx.strokeRect(cx - cw / 2 - off - 18, cyb - ch2, 22, ch2);
        ctx.fillRect(cx + cw / 2 + off - 4, cyb - ch2, 22, ch2); ctx.strokeRect(cx + cw / 2 + off - 4, cyb - ch2, 22, ch2);
        ctx.fillRect(cx - cw / 2 - 18, cyb - ch2 - 22 - off, cw + 40, 22); ctx.strokeRect(cx - cw / 2 - 18, cyb - ch2 - 22 - off, cw + 40, 22);
        ctx.globalAlpha = 1;
      }
      break;
    case 'vortex':
      ctx.save(); ctx.translate(e.x, e.y);
      var vs = Math.min(1, e.t / 8) * (e.t > 100 ? Math.max(0, 1 - (e.t - 100) / 10) : 1); ctx.scale(vs, vs);
      ctx.strokeStyle = '#111'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 95, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 3;
      for (var vi = 0; vi < 5; vi++) {
        var va = e.t * 0.25 + vi * 1.25;
        ctx.beginPath(); ctx.arc(0, 0, 20 + vi * 13, va, va + 2.2); ctx.stroke();
      }
      ctx.restore();
      break;
    case 'glacier':
      if (e.t < 48 || (e.t - 48) < 40) {
        ctx.globalAlpha = 0.35 + 0.2 * Math.sin(e.t / 3); ctx.fillStyle = '#4ac6dc';
        ctx.beginPath(); ctx.ellipse(e.x, GROUND - 4, 90, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      }
      if (e.px != null && e.t - 48 >= 38) {
        var gf = e.t - 48 > 96 ? Math.max(0, 1 - (e.t - 48 - 96) / 14) : 1;
        ctx.globalAlpha = gf;
        ctx.fillStyle = 'rgba(200,245,255,0.75)'; ctx.strokeStyle = '#4ac6dc'; ctx.lineWidth = 5;
        ctx.fillRect(e.px - 70, e.py - 600, 140, 600); ctx.strokeRect(e.px - 70, e.py - 600, 140, 600);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(e.px - 40, e.py - 580); ctx.lineTo(e.px - 40, e.py - 40); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      break;
    case 'icespear':
      ctx.save(); ctx.translate(e.x, e.y);
      ctx.strokeStyle = '#1f9fb6'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(0, -20); ctx.stroke();
      ctx.fillStyle = '#c8f6ff'; ctx.strokeStyle = '#1a7f95'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(10, -8); ctx.lineTo(0, 18); ctx.lineTo(-10, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      break;
    case 'fireball':
      for (var i = e.trail.length - 1; i >= 0; i--) {
        ctx.globalAlpha = 0.35 * (1 - i / e.trail.length); ctx.fillStyle = '#ff8a2a';
        ctx.beginPath(); ctx.arc(e.trail[i][0], e.trail[i][1], e.r * (1 - i * 0.1), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.fillStyle = '#e8321e'; ctx.strokeStyle = '#7a1208'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffb48a'; ctx.beginPath(); ctx.arc(e.x - 7, e.y - 7, 7, 0, Math.PI * 2); ctx.fill();
      break;
    case 'shard':
      if (e.delay > 0) break;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.rect(-e.size / 2, -e.size / 2, e.size, e.size); ctx.fill(); ctx.stroke(); ctx.restore();
      ctx.globalAlpha = 0.25; ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(e.x - sgn(e.vx) * 20, e.y); ctx.lineTo(e.x - sgn(e.vx) * 70, e.y); ctx.stroke(); ctx.globalAlpha = 1;
      break;
    case 'spike':
      var h = (e.h || 0) * 190;
      if (h <= 1) break;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 5; ctx.lineJoin = 'miter';
      ctx.beginPath(); ctx.moveTo(e.x - 34, GROUND); ctx.lineTo(e.x + e.lean * h, GROUND - h); ctx.lineTo(e.x + 34, GROUND); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x + 4, GROUND); ctx.lineTo(e.x + e.lean * h, GROUND - h); ctx.stroke();
      break;
    case 'shield':
      var a = Math.min(1, e.life / 20, e.t / 6);
      ctx.globalAlpha = a; ctx.save(); ctx.translate(e.x + (e.hitT ? rnd(-4, 4) : 0), GROUND);
      ctx.fillStyle = '#cfcfcf'; ctx.strokeStyle = '#111'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
      [-30, 30].forEach(function (ox) {
        ctx.beginPath(); ctx.moveTo(ox - 14, 0); ctx.lineTo(ox - 10, -330); ctx.lineTo(ox + 12, -318); ctx.lineTo(ox + 14, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      ctx.fillStyle = '#fff'; ctx.lineWidth = 4;
      [-70, -140, -210, -280].forEach(function (yy) {
        ctx.beginPath(); ctx.moveTo(-18, yy); ctx.lineTo(0, yy - 12); ctx.lineTo(18, yy); ctx.lineTo(0, yy + 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      if (e.hp < 3) { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-34, -200); ctx.lineTo(-22, -170); ctx.lineTo(-36, -140); ctx.stroke(); }
      if (e.hp < 2) { ctx.beginPath(); ctx.moveTo(28, -120); ctx.lineTo(40, -90); ctx.lineTo(24, -60); ctx.stroke(); }
      ctx.restore(); ctx.globalAlpha = 1;
      break;
    case 'sigil':
      var sc = Math.min(1, e.t / 14);
      if (e.bt > 70) ctx.globalAlpha = Math.max(0, 1 - (e.bt - 70) / 8);
      drawSigil(e.x, e.y, sc, e.t);
      if (e.t >= 48) {
        var beams = laserBeams(e), flick = 1 + Math.sin(e.t * 1.7) * 0.2, wd = Math.min(1, e.bt / 5) * 24 * flick;
        beams.forEach(function (b) {
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#e8441e'; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[2], b[3]); ctx.stroke();
          ctx.strokeStyle = '#ffd9b0'; ctx.lineWidth = wd * 0.3; ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[2], b[3]); ctx.stroke();
          ctx.strokeStyle = '#e8441e'; ctx.lineWidth = 4;
          for (var q = 0; q < 3; q++) {
            var tt = ((e.t * 0.07 + q / 3) % 1), sx = lerp(b[0], b[2], tt), sy = lerp(b[1], b[3], tt);
            ctx.beginPath(); ctx.moveTo(sx, sy - 34); ctx.lineTo(sx + (b[2] - b[0]) * 0.03, sy - 34 + (b[3] - b[1]) * 0.03); ctx.stroke();
          }
        });
      }
      ctx.globalAlpha = 1;
      break;
    case 'cloud':
      var cs = Math.min(1, e.t / 20), fade = e.t > 140 ? Math.max(0, 1 - (e.t - 140) / 18) : 1;
      ctx.globalAlpha = fade; ctx.save(); ctx.translate(e.x, e.y); ctx.scale(cs * 1.6, cs * 1.3);
      ctx.fillStyle = '#9a9a9a'; ctx.strokeStyle = '#4a4a4a'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-110, 30); ctx.bezierCurveTo(-150, 30, -150, -20, -105, -20); ctx.bezierCurveTo(-100, -70, -40, -75, -20, -40);
      ctx.bezierCurveTo(0, -90, 80, -85, 80, -30); ctx.bezierCurveTo(130, -40, 150, 30, 110, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore(); ctx.globalAlpha = 1;
      break;
    case 'crystal':
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot); ctx.scale(e.s, e.s);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 24); ctx.lineTo(-16, -20); ctx.lineTo(0, -64); ctx.lineTo(14, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.globalAlpha = 0.2; ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x, e.y - 80); ctx.lineTo(e.x, e.y - 150); ctx.stroke(); ctx.globalAlpha = 1;
      break;
  }
}
function drawParts(parts) {
  parts.forEach(function (p) {
    var a = p.life / p.max;
    if (p.k === 'spark') {
      ctx.globalAlpha = a; ctx.strokeStyle = p.c; ctx.lineWidth = p.w; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.5, p.y - p.vy * 1.5); ctx.stroke();
    } else if (p.k === 'dust') {
      ctx.globalAlpha = a * 0.55; ctx.fillStyle = '#9a948a';
      var r = (10 + (p.max - p.life) * 2.2) * p.s; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    } else if (p.k === 'flame') {
      ctx.globalAlpha = a * 0.6; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * a + 1, 0, Math.PI * 2); ctx.fill();
    } else if (p.k === 'ring') {
      ctx.globalAlpha = a; ctx.strokeStyle = p.c || '#ffd060'; ctx.lineWidth = 10;
      var rr = 40 + (p.max - p.life) * 26; ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.stroke();
    } else if (p.k === 'chip') {
      ctx.globalAlpha = Math.min(1, a * 2); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-p.s / 2, -p.s / 3); ctx.lineTo(p.s / 2, -p.s / 2); ctx.lineTo(p.s / 3, p.s / 2); ctx.lineTo(-p.s / 2, p.s / 3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  });
  ctx.globalAlpha = 1;
}
function drawLines(lines) {
  lines.forEach(function (l) {
    var r = seeded(l.seed), a = 1 - l.t / l.max;
    ctx.fillStyle = 'rgba(0,0,0,' + (0.9 * a) + ')';
    for (var i = 0; i < 90; i++) {
      var ang = r() * Math.PI * 2, r0 = 320 + r() * 240, wd = 0.004 + r() * 0.01;
      ctx.beginPath();
      ctx.moveTo(l.x + Math.cos(ang) * r0, l.y + Math.sin(ang) * r0);
      ctx.lineTo(l.x + Math.cos(ang - wd) * 1600, l.y + Math.sin(ang - wd) * 1600);
      ctx.lineTo(l.x + Math.cos(ang + wd) * 1600, l.y + Math.sin(ang + wd) * 1600);
      ctx.closePath(); ctx.fill();
    }
  });
}
function outlinedText(text, x, y, size, fill, stroke, align, rot, scale, alpha) {
  ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha; ctx.translate(x, y); if (rot) ctx.rotate(rot); if (scale) ctx.scale(scale, scale);
  ctx.font = '900 ' + size + 'px ' + FONT; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = size / 4.5; ctx.strokeStyle = '#000'; ctx.strokeText(text, 0, 0);
  ctx.lineWidth = size / 9; ctx.strokeStyle = stroke; ctx.strokeText(text, 0, 0);
  ctx.fillStyle = fill; ctx.fillText(text, 0, 0);
  ctx.restore();
}
function drawWords(words) {
  words.forEach(function (w) {
    var sc = w.t < 4 ? 1.7 - 0.7 * (w.t / 4) : 1 + 0.004 * (w.t - 4);
    var al = w.t < w.max - 7 ? 1 : (w.max - w.t) / 7;
    outlinedText(w.text, w.x, w.y, w.size, w.fill, w.stroke, 'center', w.rot, sc, al);
  });
}
function drawWorld(sc, dark) {
  ctx.fillStyle = '#fdfdfb'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(W, GROUND); ctx.stroke();
  if (!sc) return;
  if (sc.cine) { ctx.fillStyle = 'rgba(20,10,5,' + Math.min(0.55, sc.cine.t / 12) + ')'; ctx.fillRect(0, 0, W, H); }
  if (sc.cracks) sc.cracks.forEach(drawCrack);
  if (sc.item) drawItem(sc.item);
  sc.ents.forEach(function (e) { if (e.type === 'shield' || e.type === 'cloud' || e.type === 'glacier') drawEnt(e); });
  var order = sc.fs.slice();
  if (sc.cine) order.sort(function (a, b) { return a.idx === sc.cine.owner ? 1 : -1; });
  order.forEach(drawFighterView);
  sc.ents.forEach(function (e) { if (e.type !== 'shield' && e.type !== 'cloud' && e.type !== 'glacier') drawEnt(e); });
  drawParts(sc.parts);
  drawLines(sc.lines);
  drawWords(sc.words);
  if (sc.cine) drawCutIn(sc.cine);
}
function drawCrack(c) {
  var r = seeded(c.seed), x0 = c.side < 0 ? 0 : W, dir = -c.side;
  ctx.strokeStyle = '#222'; ctx.lineWidth = 5; ctx.lineJoin = 'miter';
  for (var i = 0; i < 6; i++) {
    var a = (r() - 0.5) * 2.4, x = x0, y = c.y; ctx.beginPath(); ctx.moveTo(x, y);
    for (var j = 0; j < 4; j++) { x += dir * (20 + r() * 35) * Math.cos(a); y += (20 + r() * 35) * Math.sin(a) + (r() - 0.5) * 30; ctx.lineTo(x, y); }
    ctx.stroke();
  }
}
function drawItem(it) {
  var x = it.x, y = it.y + (it.st === 'ground' ? Math.sin(it.t / 8) * 6 : 0);
  if (it.st === 'ground' && it.life < 120 && Math.floor(it.life / 6) % 2 === 0) return;
  if (it.st === 'fall') {
    ctx.strokeStyle = '#555'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 36, y - 34); ctx.lineTo(x - 80, y - 130); ctx.moveTo(x + 36, y - 34); ctx.lineTo(x + 80, y - 130); ctx.moveTo(x, y - 36); ctx.lineTo(x, y - 150); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 90, y - 125); ctx.quadraticCurveTo(x, y - 230, x + 90, y - 125);
    ctx.quadraticCurveTo(x + 60, y - 140, x + 30, y - 128); ctx.quadraticCurveTo(x, y - 145, x - 30, y - 128); ctx.quadraticCurveTo(x - 60, y - 140, x - 90, y - 125); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    var g = 0.35 + 0.25 * Math.sin(it.t / 5);
    ctx.fillStyle = it.kind === 'giant' ? 'rgba(255,90,40,' + g + ')' : 'rgba(150,170,90,' + g + ')'; ctx.beginPath(); ctx.arc(x, y, 70, 0, Math.PI * 2); ctx.fill();
  }
  if (it.kind === 'giant') {
    ctx.fillStyle = '#e8321e'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
    ctx.fillRect(x - 38, y - 38, 76, 76); ctx.strokeRect(x - 38, y - 38, 76, 76);
    ctx.fillStyle = '#ffd23c'; ctx.fillRect(x - 8, y - 38, 16, 76); ctx.fillRect(x - 38, y - 8, 76, 16);
    ctx.beginPath(); ctx.moveTo(x, y - 38); ctx.quadraticCurveTo(x - 30, y - 70, x - 26, y - 44); ctx.moveTo(x, y - 38); ctx.quadraticCurveTo(x + 30, y - 70, x + 26, y - 44); ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 7; ctx.stroke();
    outlinedText('2×', x, y + 2, 40, '#fff', '#c01e00', 'center');
    return;
  }
  ctx.fillStyle = '#5f6b3a'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
  ctx.fillRect(x - 42, y - 38, 84, 76); ctx.strokeRect(x - 42, y - 38, 84, 76);
  ctx.strokeStyle = '#3d4626'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 42, y - 38); ctx.lineTo(x + 42, y + 38); ctx.moveTo(x + 42, y - 38); ctx.lineTo(x - 42, y + 38); ctx.stroke();
  ctx.fillStyle = '#e8e2c8'; ctx.fillRect(x - 34, y - 14, 68, 26);
  ctx.fillStyle = '#222'; ctx.fillRect(x - 16, y - 7, 30, 8); ctx.fillRect(x + 14, y - 5, 16, 4); ctx.fillRect(x - 6, y + 1, 5, 8);
  ctx.fillStyle = '#7a5230'; ctx.beginPath(); ctx.moveTo(x - 16, y - 7); ctx.lineTo(x - 30, y - 3); ctx.lineTo(x - 30, y + 6); ctx.lineTo(x - 16, y + 1); ctx.closePath(); ctx.fill();
}
function drawCutIn(c) {
  var t = c.t, x = t < 10 ? lerp(-W, 0, ease(t / 10)) : t > c.len - 8 ? lerp(0, W, ease((t - (c.len - 8)) / 8)) : 0;
  var col = CINFO[game.f[c.owner].key].bg;
  ctx.save(); ctx.translate(x, 0);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 300); ctx.lineTo(W, 250); ctx.lineTo(W, 430); ctx.lineTo(0, 480); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  for (var i = 0; i < 12; i++) ctx.fillRect(((t * 40 + i * 180) % (W + 200)) - 200, 340 - i * 4, 120, 6);
  outlinedText('필살기!', 360, 365, 70, '#fff', '#a01000', 'center', -0.05);
  outlinedText(c.title, 1100, 358, 120, '#ffe23c', '#c01e00', 'center', -0.03);
  ctx.restore();
}

