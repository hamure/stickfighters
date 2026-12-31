// ---------------------------------------------------------------- damage
function damageActor(a, dmg, o) {
  o = o || {};
  if (a.isEnemy) return enemyDamage(a, dmg, o);
  if (a.dead || S.phase === 'over') return false;
  if (a.invul > 0 && !o.force) return false;
  if (a.isKing && a.shieldT > 0) { if (dmg > 3 && S.frame - (a.shieldFx || 0) > 8) { a.shieldFx = S.frame; mkWord('보호막!', a.x, a.y - 230, false); sfx('clang', 0.05); } return false; }
  if (a.frozen > 0) dmg *= 1.3;
  a.hp = Math.max(0, a.hp - dmg); a.flash = 10;
  if (a.isKing) {
    a.flinch = 12;
    if (S.phase === 'fight' && a.hp > 0 && a.hp < 35 && !a.warned) { a.warned = true; mkWord('왕 위험!', a.x, a.y - 150, false); }
  }
  if (a.hp <= 0) { die(a, o.vx || 0, o.vy || -6, o.physicsDid); return true; }
  if (o.ragdoll) ragdollify(a, o.vx || 0, o.vy || -6, o.physicsDid);
  return true;
}
function die(a, vx, vy, physicsDid) {
  if (a.dead) return;
  if (a.isEnemy && a.hitsLeft === Infinity) return;   // 보스전 보스는 쓰러지지 않음
  a.dead = true; a.hp = 0;
  ragdollify(a, vx, vy - 3, physicsDid);
  if (a.isKing) kingDown(a);
  else if (a.isEnemy) { enemyKilled(a); sfx('thud'); }
  else { a.respawnT = 200; sfx('thud'); }
}
function teamLabel(i) { if (!S) return ''; if (S.mode === 'watch') return 'AI(' + (i + 1) + ')'; if (S.mode === 'ai' && i === 1) return 'AI'; return (i + 1) + 'P'; }
function kingDown(k) {
  if (!S || S.phase !== 'fight') return;
  S.endRound(1 - k.team, 'K.O.!');
  hitstop(10); slowmo(0.3, 90, k); shake(14);
  var p = k.rag ? k.rag.segs[0].position : { x: k.x, y: k.y - 50 };
  S.lines.push({ x: p.x, y: p.y, t: 0, max: 14, seed: Math.floor(rnd(1, 99999)) });
  sfx('boom', 0); setTimeout(function () { voice('ko'); }, 200);
}
function guarding(a) { return !a.isKing && a.state === 'guard' && a.grounded; }
function meleeHitActor(att, def, mv, hx, hy) {
  if (def.dead || def.invul > 0) return 'none';
  var dir = att.facing;
  if (def.isEnemy) {
    if (def.hitCd > 0) return 'none';
    if (def.shield > 0) { enemyShieldHit(def, dir, hx, hy); return 'block'; }
  }
  if (guarding(def)) {
    def.hp = Math.max(1, def.hp - 1); def.vx = dir * mv.kb * 0.6;
    hitstop(3); fxBlock(hx, hy); sfx('block');
    return 'block';
  }
  var finisher = mv.finisher && (def.comboTaken >= 2 || !def.grounded || def.state === 'frozen');
  var toRag = finisher || def.state === 'rag' || ((mv.launch || mv.knock) && !def.isKing);
  if (def.noRag) toRag = false;
  def.comboTaken++;
  var rv = mv.rag || [6, -7];
  damageActor(def, mv.dmg, { ragdoll: toRag, vx: dir * rv[0], vy: rv[1] });
  if (!toRag && !def.dead && !def.isKing && def.state !== 'rag' && !def.armor) {
    if (def.cannon || def.siege) leaveCannon(def);
    def.state = 'hit'; def.sf = 0; def.stun = mv.hs; def.vx = dir * mv.kb; def.move = null; def.mkey = null;
    if (def.frozen > 0) { def.frozen = 0; shatterIce(def.x, def.y - 60); }
  }
  hitstop(mv.stop); shake(mv.big ? 9 : 3);
  fxHit(hx, hy, toRag ? '날아간다!' : mv.word, !!mv.big || toRag);
  sfx(mv.sfx || 'punch');
  return 'hit';
}

