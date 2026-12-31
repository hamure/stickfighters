function inBuild() { return emode !== 'layout'; }
function rangeX() { if (inBuild()) return bteam === 0 ? [0, W / 2] : [W / 2, W]; return mirror ? [0, W / 2] : [0, W]; }
function isOwn(o) { if (!inBuild()) return true; if (o.kind === 'block') { var a = absOf(o); return (a.cx < W / 2 ? 0 : 1) === bteam; } return o.team === bteam; }
function maxHp(o) { return API.MAT[o.mat].hp; }
function objCost(o) { var a = absOf(o); if (o.kind === 'block') return API.blockCost(o.width * a.sx, o.height * a.sy, o.mat); if (SIEGE[o.kind]) return API.SIEGE_COST[o.kind]; return 0; }
function repairCost(o) { if (o.kind !== 'block' || o.hp === undefined) return 0; var mx = maxHp(o); return Math.ceil(objCost(o) * Math.max(0, mx - o.hp) / mx); }
function spent() {
  var t = 0;
  cv.getObjects().forEach(function (o) {
    if (!o.kind || o === ghost || !isOwn(o)) return;
    if (emode === 'build') t += objCost(o);
    else if (emode === 'repair') {
      if (o.isNew) t += objCost(o);
      else if (o.kind === 'block' && o.hp !== undefined && o.h0 !== undefined) t += Math.ceil(objCost(o) * Math.max(0, o.hp - o.h0) / maxHp(o));
    }
  });
  return t;
}
function remaining() { return budget - spent(); }
function absOf(o) { var d = fabric.util.qrDecompose(o.calcTransformMatrix()); return { cx: d.translateX, cy: d.translateY, angle: d.angle, sx: d.scaleX, sy: d.scaleY }; }
function drawFront(o) {
  var ctx = o.ctx, v = cv.viewportTransform;
  // 손상된 블록 (폐허 보수)
  ctx.save(); ctx.transform(v[0], v[1], v[2], v[3], v[4], v[5]);
  cv.getObjects().forEach(function (ob) {
    if (ob.kind !== 'block' || ob.hp === undefined) return;
    var fr = 1 - ob.hp / maxHp(ob); if (fr <= 0.01) return;
    var a = absOf(ob), w = ob.width * a.sx, h = ob.height * a.sy;
    ctx.save(); ctx.translate(a.cx, a.cy); ctx.rotate(a.angle * Math.PI / 180);
    ctx.fillStyle = 'rgba(200,20,10,' + (0.15 + 0.45 * fr) + ')'; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-w * 0.3, -h / 2); ctx.lineTo(0, 0); ctx.lineTo(w * 0.2, h / 2); if (fr > 0.5) { ctx.moveTo(w * 0.35, -h / 2); ctx.lineTo(w * 0.05, h * 0.1); } ctx.stroke();
    ctx.restore();
  });
  ctx.restore();
  if (!mirror) return;
  ctx.save(); ctx.transform(v[0], v[1], v[2], v[3], v[4], v[5]); ctx.globalAlpha = 0.45;
  cv.getObjects().forEach(function (ob) {
    if (ob === ghost || !ob.kind) return;
    var a = absOf(ob), mx = W - a.cx;
    if (ob.kind === 'block') {
      var w = ob.width * a.sx, h = ob.height * a.sy;
      ctx.save(); ctx.translate(mx, a.cy); ctx.rotate(-a.angle * Math.PI / 180);
      ctx.fillStyle = MATS[ob.mat].fill; ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.strokeStyle = MATS[ob.mat].stroke; ctx.lineWidth = 3; ctx.strokeRect(-w / 2, -h / 2, w, h); ctx.restore();
    } else {
      var feet = a.cy + ob.height * a.sy / 2;
      ctx.fillStyle = TEAMC[1];
      if (ob.kind === 'king') { ctx.fillRect(mx - 3, feet - 70, 6, 70); ctx.beginPath(); ctx.arc(mx, feet - 76, 10, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd23c'; ctx.fillRect(mx - 11, feet - 98, 22, 10); }
      else if (ob.kind === 'cannon') { ctx.fillStyle = '#2a2a2a'; ctx.fillRect(mx - 29, feet - 30, 58, 30); }
      else if (ob.kind === 'catapult') { ctx.fillStyle = '#7a4a22'; ctx.fillRect(mx - 42, feet - 30, 84, 26); ctx.fillRect(mx - 4, feet - 100, 8, 70); }
      else if (ob.kind === 'ram') { ctx.fillStyle = '#7a4a22'; ctx.fillRect(mx - 55, feet - 36, 110, 30); ctx.fillStyle = '#9a6232'; ctx.fillRect(mx - 115, feet - 52, 140, 16); }
      else { ctx.fillRect(mx - 2, feet - 60, 4, 60); ctx.beginPath(); ctx.moveTo(mx, feet - 60); ctx.lineTo(mx - 26, feet - 50); ctx.lineTo(mx, feet - 40); ctx.fill(); }
    }
  });
  ctx.restore();
}

