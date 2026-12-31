// ---------------------------------------------------------------- 판 만들기·진행
function defSetup(sc, d, LX) {
  var party = d.party || 'solo';
  sc.def = { kind: d.mode, party: party, time: 0, dmg: 0, kills: 0, wave: 0, queue: [], spawnT: 0, breakT: 0, rec: loadRecords(), newRec: {} };
  sc.enemies = [];
  var keep = function (x) { return x < W / 2; };
  LX.blocks = LX.blocks.filter(function (b) { return keep(b.x); });
  return party;
}
function defMakeActors(sc, d, LX) {
  var party = sc.def.party;
  sc.kings = [makeActorBody(newActor(0, true, d.p1), LX.kings[0].x, LX.kings[0].y)];
  var chars = party === 'solo' ? [d.p1] : [d.p1, d.p2];
  sc.fighters = chars.map(function (ch, i) { var f = makeActorBody(newActor(0, false, ch), LX.spawns[0].x + i * 70, LX.spawns[0].y); f.facing = 1; return f; });
  sc.actors = sc.kings.concat(sc.fighters);
  sc.ctrl = sc.fighters.map(function (f, i) {
    if (party === 'watch') return makeAI(f);
    if (party === 'ai' && i === 1) return makeAI(f);
    return null;
  });
  sc.teamColor = [CH[d.p1].color, '#17171c'];
}
function waveList(w) {
  var n = 2 + Math.round(w * 1.6), list = [];
  for (var i = 0; i < n; i++) { var r = Math.random(); list.push(r < 0.5 ? 'e_dagger' : r < 0.85 ? 'e_sword' : 'e_mace'); }
  if (w % 10 === 0) list.push('e_boss');
  return list;
}
function defStartWave(sc, quiet) {
  var d = sc.def; d.wave++;
  d.queue = waveList(d.wave); d.spawnT = 30;
  d.mul = 1 + (d.wave - 1) * 0.04; d.spd = Math.min(1.35, 1 + (d.wave - 1) * 0.015);
  if (quiet) return;
  sc.showOv('WAVE ' + d.wave, 'round', d.wave % 10 === 0 ? '보스 웨이브! 대검 기사가 온다' : '적 ' + d.queue.length + '명');
  voice('r2');
}
function defPhase(sc) {
  var d = sc.def;
  sc.phaseT++;
  if (sc.phase === 'intro') {
    if (sc.phaseT === 2) {
      if (d.kind === 'boss') sc.showOv('BOSS', 'round', '흑기사 대왕을 막고 왕을 지켜라!');
      else sc.showOv('WAVE 1', 'round', '오른쪽에서 오는 적을 막고 왕을 지켜라!');
      voice('r1');
    }
    if (sc.phaseT === 90) { sc.showOv('FIGHT!', 'fight'); voice('fight'); sfx('boom_s', 0); }
    if (sc.phaseT >= 118) {
      sc.phase = 'fight'; sc.phaseT = 0;
      if (d.kind === 'boss') { d.boss = spawnEnemy('e_titan', 1, 1); mkWord('흑기사 대왕!', d.boss.x - 120, d.boss.y - d.boss.bh - 40, true); shake(10); sfx('boom', 0); }
      else { d.wave = 0; defStartWave(sc, true); }
    }
  } else if (sc.phase === 'fight') {
    d.time++;
    if (d.kind === 'boss') {
      // 30초마다 분노: 빨라지고 세짐
      var b = d.boss, lv = Math.floor(d.time / 1800);
      if (b && lv > (b.rage || 0)) {
        b.rage = lv; var mul = Math.pow(1.15, lv), spd = Math.min(1.8, Math.pow(1.08, lv));
        var nd = scaledDef('e_titan', mul, spd); b.def = nd;
        mkWord('분노 ' + lv + '단계!', b.x, b.y - b.bh - 40, true); shake(8); sfx('boom_s', 0);
      }
    } else {
      if (d.queue.length) {
        d.spawnT -= 1;
        if (d.spawnT <= 0) { spawnEnemy(d.queue.shift(), d.mul, d.spd); d.spawnT = Math.max(28, rnd(60, 105) - d.wave * 2); }
      } else if (!sc.enemies.some(function (e) { return !e.dead; })) {
        if (d.breakT <= 0) { d.breakT = 170; mkWord('WAVE ' + d.wave + ' 클리어!', W * 0.62, G - 380, true); sfx('select', 0); }
        else { d.breakT--; if (d.breakT <= 1) { d.breakT = 0; defStartWave(sc); } }
      }
    }
    // 쓰러진 적 치우기
    sc.enemies = sc.enemies.filter(function (e) {
      if (e.gone || (e.dead && (e.rag ? e.rag.segs[0].position.y > H + 200 : false))) { removeRag(e); if (e.body) sc.matter.world.remove(e.body); sc.actors.splice(sc.actors.indexOf(e), 1); return false; }
      return true;
    });
  }
}
function defOver(sc) {
  if (sc.phase === 'over') return;
  var d = sc.def, r = d.rec;
  sc.phase = 'over'; sc.phaseT = 0; sc.winner = -1;
  var lines;
  if (d.kind === 'boss') {
    if (d.time > r.bossTime) { r.bossTime = d.time; d.newRec.time = true; }
    if (d.dmg > r.bossDmg) { r.bossDmg = d.dmg; d.newRec.dmg = true; }
    lines = '버틴 시간 ' + fmtTime(d.time) + (d.newRec.time ? ' (신기록!)' : '') + '   ·   넣은 대미지 ' + fmtNum(d.dmg) + (d.newRec.dmg ? ' (신기록!)' : '');
  } else {
    if (d.wave > r.wave) { r.wave = d.wave; d.newRec.wave = true; }
    lines = '도달 웨이브 ' + d.wave + (d.newRec.wave ? ' (신기록!)' : '') + '   ·   처치 ' + d.kills + '   ·   버틴 시간 ' + fmtTime(d.time);
  }
  saveRecords(r);
  sc.showOv('GAME OVER', 'gover', lines + '\nEnter: 처음 화면   ·   R: 다시 하기');
  sc.cannons.forEach(function (c) { c.charging = false; });
  sfx('boom', 0);
}

