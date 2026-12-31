// ---------------------------------------------------------------- AI: 특수기 고르기
function aiSpecial(ai, f, o, oAlive) {
  var out = ai.out, k = foeKing(f.team), key = f.def.key;
  if (!f.def.sName || !f.grounded || (f.state !== 'idle' && f.state !== 'walk' && f.state !== 'guard') || ai.spCd > 0) return false;
  var dxo = oAlive ? o.x - f.x : 1e9, adxo = Math.abs(dxo), dyo = oAlive ? Math.abs(o.y - f.y) : 1e9;
  var dxk = k.x - f.x, front = function (dx) { return sgn(dx) === f.facing; };
  var ready = function (sk) { return !(f.cdK[sk] > 0); };
  var pick = null, R = Math.random();
  var tgtFront = (oAlive && front(dxo) && adxo < 850 && dyo < 120) || (front(dxk) && Math.abs(dxk) < 900);
  if (f.cdSp <= 0 && R < 0.02) pick = 'sp';
  else if (key === 'volt') {
    if (ready('ds') && oAlive && front(dxo) && adxo > 60 && adxo < 260 && dyo < 80 && R < 0.08) pick = 'ds';
    else if (ready('us') && oAlive && adxo > 220 && adxo < 1000 && R < 0.03) pick = 'us';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  } else if (key === 'mecha') {
    var drones = S.ents.filter(function (e) { return e.type === 'drone' && e.team === f.team; }).length;
    if (ready('us') && oAlive && adxo < 130 && dyo < 100 && R < 0.12) pick = 'us';
    else if (ready('ds') && oAlive && front(dxo) && adxo > 120 && adxo < 320 && R < 0.04) pick = 'ds';
    else if (ready('s') && !drones && R < 0.04) pick = 's';
  } else if (key === 'hayate') {
    if (ready('us') && oAlive && adxo < 115 && dyo < 140 && R < 0.12) pick = 'us';
    else if (ready('ds') && oAlive && front(dxo) && adxo < 300 && dyo < 90 && R < 0.05) pick = 'ds';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  } else if (key === 'bomber') {
    var nearCastle = S.blocks.some(function (b) { return !b.gd.dead && !mySide(f.team, b.position.x) && front(b.position.x - f.x) && Math.abs(b.position.x - f.x) < 360; });
    if (ready('us') && oAlive && adxo < 150 && R < 0.08) pick = 'us';
    else if (ready('ds') && ((oAlive && front(dxo) && adxo < 380 && dyo < 80) || nearCastle) && R < 0.05) pick = 'ds';
    else if (ready('s') && (tgtFront || nearCastle) && R < 0.05) pick = 's';
  } else if (key === 'nature') {
    if (ready('us') && oAlive && adxo < 700 && adxo > 120 && R < 0.04) pick = 'us';
    else if (ready('ds') && oAlive && adxo < 560 && R < 0.03) pick = 'ds';
    else if (ready('s') && oAlive && front(dxo) && adxo < 300 && R < 0.04) pick = 's';
    else if (ready('ds') && !oAlive && R < 0.02) pick = 'ds';
  } else if (key === 'flare') {
    if (ready('s') && oAlive && front(dxo) && adxo < 240 && dyo < 80 && R < 0.08) pick = 's';
    else if (ready('ds') && oAlive && adxo < 150 && R < 0.08) pick = 'ds';
  } else if (key === 'gambler') {
    if (ready('ds') && oAlive && front(dxo) && adxo > 150 && adxo < 420 && R < 0.03) pick = 'ds';
    else if (ready('us') && R < 0.025) pick = 'us';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  } else if (key === 'water') {
    if (ready('us') && oAlive && adxo > 120 && adxo < 720 && R < 0.04) pick = 'us';
    else if (ready('s') && oAlive && front(dxo) && adxo < 600 && dyo < 100 && R < 0.04) pick = 's';
    else if (ready('ds') && ((oAlive && front(dxo) && adxo < 500) || front(dxk)) && R < 0.03) pick = 'ds';
  } else if (key === 'replica') {
    if (ready('ds') && oAlive && front(dxo) && adxo < 130 && dyo < 80 && R < 0.08) pick = 'ds';
    else if (ready('us') && oAlive && adxo < 160 && R < 0.04) pick = 'us';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  } else if (key === 'assassin') {
    if (ready('ds') && oAlive && front(dxo) && adxo < 110 && dyo < 80 && R < 0.08) pick = 'ds';
    else if (ready('us') && R < 0.03) pick = 'us';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  } else if (key === 'pyro') {
    if (ready('us') && oAlive && adxo < 170 && dyo < 120 && R < 0.08) pick = 'us';
    else if (ready('ds') && oAlive && front(dxo) && adxo < 300 && dyo < 80 && R < 0.05) pick = 'ds';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  } else if (key === 'stoner') {
    if (ready('us') && oAlive && adxo > 180 && adxo < 500 && R < 0.01) pick = 'us';
    else if (ready('ds') && ((oAlive && front(dxo) && adxo < 380 && dyo < 80) || (front(dxk) && Math.abs(dxk) < 420)) && R < 0.04) pick = 'ds';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  } else if (key === 'ice') {
    if (ready('ds') && oAlive && adxo < 300 && R < 0.04) pick = 'ds';
    else if (ready('us') && oAlive && adxo > 150 && adxo < 760 && R < 0.03) pick = 'us';
    else if (ready('s') && tgtFront && R < 0.05) pick = 's';
  }
  if (!pick) return false;
  if (pick !== 'sp' && pick !== 'us' && pick !== 'ds' && !front(oAlive && adxo < 900 ? dxo : dxk)) { out[f.facing > 0 ? 'left' : 'right'] = true; return true; }
  out.left = out.right = false;
  if (pick === 'sp') out.sp = true;
  else { out.s = true; out.up = pick === 'us'; out.down = pick === 'ds'; }
  ai.spCd = 20; ai.atkCd = 30;
  return true;
}

