// ---------------------------------------------------------------- pose / view
function fighterPose(f) {
  var s = f.state;
  if (s === 'idle') return lerpPose(PO.IDLE, PO.IDLE2, (Math.sin(game.frame / 9) + 1) / 2);
  if (s === 'walk') {
    var seq = f.walkDir === 1 ? ['WALK1', 'WALK2', 'WALK3', 'WALK4'] : ['WALK4', 'WALK3', 'WALK2', 'WALK1'];
    var ph = (f.sf / 7) % 4, i = Math.floor(ph);
    return lerpPose(PO[seq[i]], PO[seq[(i + 1) % 4]], ph - i);
  }
  if (s === 'crouch') return PO.CROUCH;
  if (s === 'jump') return f.vy < -10 ? lerpPose(PO.IDLE, PO.JUMP, clamp(f.sf / 6, 0, 1)) : PO.JUMP;
  if (s === 'dash') return f.dashDir === 1 ? PO.DASH : PO.BDASH;
  if (s === 'attack' && f.move) return poseAt(f.altAnim ? f.move.anim2 : f.move.anim, f.mf);
  if (s === 'hit') return lerpPose(PO.HIT, PO.IDLE, ease(clamp((f.sf - 4) / Math.max(1, f.stun - 4), 0, 1)));
  if (s === 'block') return f.crouchBlock ? PO.CBLOCK : PO.BLOCK;
  if (s === 'air') return PO.AIRHIT;
  if (s === 'counter') return PO.BLOCK;
  if (s === 'cdash') return PO.DASH;
  if (s === 'dizzy') return lerpPose(PO.HIT, PO.IDLE2, 0.5 + 0.35 * Math.sin(f.sf / 7));
  if (s === 'down' || s === 'ko') return PO.DOWN;
  if (s === 'getup') return f.sf < 9 ? lerpPose(PO.DOWN, PO.CROUCH, ease(f.sf / 9)) : lerpPose(PO.CROUCH, PO.IDLE, ease((f.sf - 9) / 9));
  if (s === 'win') return lerpPose(PO.IDLE, PO[f.def.win], ease(clamp(f.sf / 14, 0, 1)));
  return PO.IDLE;
}
function worldPts(f) {
  var pose = fighterPose(f), k = f.sc, hx = f.x, hy = f.y - pose.hy * k, pts = [hx, hy];
  var wig = (game.hitstop > 0 && f.flash > 0) ? rnd(-5, 5) : 0;
  for (var i = 0; i < 20; i += 2) pts.push(hx + pose.p[i] * f.facing * k + wig, hy + pose.p[i + 1] * k);
  return pts;
}
function weaponOf(f) {
  if (f.state === 'attack' && f.move && f.move.wpn && (f.move.wpnUntil == null || f.mf < f.move.wpnUntil)) return f.move.wpn;
  if (f.state === 'win' && f.def.winWpn) return f.def.winWpn;
  return null;
}
function updateViews() {
  game.f.forEach(function (f) {
    var pts = worldPts(f);
    f.pts = pts;
    var fast = (f.state === 'attack' && f.move && (f.move.ghost || f.move.wpn)) || f.state === 'dash' || f.state === 'cdash' || f.state === 'air';
    if (fast && (f.state === 'cdash' || game.frame % 2 === 0) && game.hitstop === 0) { f.ghosts.unshift(pts.slice()); if (f.ghosts.length > (f.state === 'cdash' ? 6 : 4)) f.ghosts.pop(); }
    else if (!fast && game.frame % 2 === 0 && f.ghosts.length) f.ghosts.pop();
    var w = weaponOf(f);
    if (w && f.move && f.move.trail && f.mf >= f.move.hit[0] - 4 && f.mf <= f.move.hit[1] + 2) {
      var tip = weaponTip(pts, w, f.sc);
      f.trail.unshift(tip); if (f.trail.length > 7) f.trail.pop();
    } else if (f.trail.length && game.hitstop === 0) f.trail.pop();
    // lag bar
    if (f.hp < f.lag) { if (f.lagHold < 24) f.lagHold++; else f.lag = Math.max(f.hp, f.lag - 9); } else { f.lag = f.hp; f.lagHold = 0; }
    if (f.comboT > 0 && game.hitstop === 0) f.comboT--;
    if (f.revived && game.frame % 3 === 0 && f.state !== 'ko') {
      game.parts.push({ k: 'flame', x: f.x + rnd(-50, 50) * f.sc, y: f.y - rnd(20, 300) * f.sc, vx: rnd(-0.6, 0.6), vy: rnd(-3.5, -1.5), life: 26, max: 26, s: rnd(6, 13) * f.sc, c: CINFO[f.key].flame });
    }
  });
}
function weaponTip(p, w, k) {
  k = k || 1;
  var ex = p[6], ey = p[7], hx = p[8], hy = p[9], dx = hx - ex, dy = hy - ey, L = Math.hypot(dx, dy) || 1;
  dx /= L; dy /= L; var len = (w === 'sword' || w === 'spear' ? 205 : 190) * k;
  return [hx + dx * len, hy + dy * len, hx + dx * 55 * k, hy + dy * 55 * k];
}
function buildScene() {
  return {
    fs: game.f.map(function (f) {
      var aura = null;
      if (f.state === 'attack' && f.move && f.move.aura && f.mf >= f.move.aura[0] && f.mf < f.move.aura[1]) aura = { t: f.mf - f.move.aura[0] };
      return { key: f.key, fx: f.x, fy: f.y, frozen: !!(f.frozen && f.state === 'dizzy'), rifle: f.rifle ? f.rifle.dir || (game.f[1 - f.idx].x > f.x ? 1 : -1) : 0, revived: !!f.revived, counter: f.state === 'counter' && f.sf <= 13, dizzy: f.state === 'dizzy' ? f.sf : -1, sc: f.sc, giant: f.giantT, pts: f.pts, ghosts: f.ghosts, color: f.def.color, wpn: weaponOf(f), trail: f.trail, flash: f.flash, aura: aura, idx: f.idx };
    }),
    item: game.item, cracks: game.cracks, ents: game.ents, parts: game.parts, words: game.words, lines: game.lines,
    cine: game.cine ? { owner: game.cine.owner, t: game.cine.t, len: game.cine.len, title: game.cine.title } : null
  };
}

