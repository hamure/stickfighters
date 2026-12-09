(function () {
'use strict';
// =====================================================================
//  배경 편집기 (Fabric.js) — 성 블록·왕·대포·부활 지점 배치
// =====================================================================
var API = window.SFCB;
var W = API.W, H = API.H, G = API.G, U = API.U, SN = 9, MAX_BLOCKS = 220;
var MATS = {
  wood: { name: '나무', fill: '#d9a066', stroke: '#4a2a0a', key: '1' },
  stone: { name: '돌', fill: '#cfccc2', stroke: '#1a1a1a', key: '2' },
  iron: { name: '쇠', fill: '#7d8794', stroke: '#111111', key: '3' }
};
var SHAPES = [['1×1', 1, 1], ['2×1', 2, 1], ['3×1', 3, 1], ['1×2', 1, 2], ['½×1', 0.5, 1], ['기둥 ½×3', 0.5, 3], ['판자 3×½', 3, 0.5], ['긴 판자 6×½', 6, 0.5], ['작은 ¾', 0.75, 0.75]];
var TEAMC = ['#ef7a1a', '#2f8fe0'];
var MARK_NAME = { king: '왕', cannon: '대포', spawn: '부활 지점', catapult: '투석기', ram: '공성 망치' };
var SIEGE = { catapult: true, ram: true };

function $(id) { return document.getElementById(id); }
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function r1(v) { return Math.round(v * 10) / 10; }
function deep(o) { return JSON.parse(JSON.stringify(o)); }

var root = $('ed'), mgr = $('edMgr'), main = $('edMain');
var cv = null, cur = null, mirror = true, curMat = 'stone', placing = null, ghost = null;
var emode = 'layout', bteam = 0, bopts = null, budget = 0, timerId = null, endAt = 0;
var dirty = false, undoS = [], redoS = [], restoring = false, cb = {}, spaceDown = false, panning = null, toastT = null;

// ---------------------------------------------------------------- 열기·닫기
window.SFED = {
  openBuild: function (o) { openBuild(o); },
  openManager: function (opts) {
    cb = opts || {}; emode = 'layout'; main.classList.remove('bmode');
    root.classList.remove('hide'); window.__SF_UI_OPEN = true;
    if (!API.storageOK()) toast('이 화면에서는 브라우저 저장소를 쓸 수 없어요. 저장한 배경은 창을 닫으면 사라지니, JSON 복사로 보관하세요.', 6000);
    if (opts && opts.editId) editLayout(opts.editId); else showManager();
  }
};
function closeAll() {
  stopPlacing();
  root.classList.add('hide'); window.__SF_UI_OPEN = false;
  if (cb.onClose) cb.onClose();
}
function toast(msg, ms) {
  var t = $('edToast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, ms || 2200);
}

// ---------------------------------------------------------------- 공용 대화상자 (confirm/prompt 대신)
var modalOpen = false;
function modal(o) {
  return new Promise(function (resolve) {
    var m = $('edModal');
    var html = '<div class="mbox"><h3>' + esc(o.title || '') + '</h3>';
    if (o.text) html += '<p>' + esc(o.text).replace(/\n/g, '<br>') + '</p>';
    if (o.input !== undefined) html += '<input id="mIn" maxlength="30" value="' + esc(o.input) + '">';
    if (o.textarea !== undefined) html += '<textarea id="mIn" spellcheck="false" ' + (o.readonly ? 'readonly' : '') + '>' + esc(o.textarea) + '</textarea>';
    html += '<div class="mbtns">' + o.choices.map(function (c, i) { return '<button data-i="' + i + '" class="' + (c.cls || '') + '">' + esc(c.label) + '</button>'; }).join('') + '</div></div>';
    m.innerHTML = html; m.classList.remove('hide'); modalOpen = true;
    var inp = $('mIn'); if (inp) { inp.focus(); if (inp.select && !o.readonly) inp.select(); }
    function done(i) {
      var c = o.choices[i]; var val = inp ? inp.value : null;
      if (c && c.keep && c.keep(val) === false) return;
      m.classList.add('hide'); m.innerHTML = ''; modalOpen = false;
      m.onclick = null; document.removeEventListener('keydown', onKey, true);
      resolve({ value: c ? c.value : null, input: val });
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.stopPropagation(); done(o.choices.length - 1); }
      else if (e.key === 'Enter' && o.textarea === undefined) { e.stopPropagation(); e.preventDefault(); done(0); }
    }
    m.onclick = function (e) { var b = e.target.closest('button[data-i]'); if (b) done(+b.dataset.i); };
    document.addEventListener('keydown', onKey, true);
  });
}

// ---------------------------------------------------------------- 목록 화면
function uniqueName(base) {
  var names = API.allLayouts().map(function (l) { return l.name; });
  if (names.indexOf(base) < 0) return base;
  for (var i = 2; i < 999; i++) if (names.indexOf(base + ' ' + i) < 0) return base + ' ' + i;
  return base;
}
function emptyLayout(name) {
  var d = API.defaultLayout();
  return { id: API.newId(), name: name, mirror: true, blocks: [], kings: d.kings, cannons: [{ x: d.cannons[0].x, y: G }], spawns: d.spawns, catapults: [], rams: [] };
}
function showManager() {
  stopPlacing();
  main.classList.add('hide'); mgr.classList.remove('hide');
  var list = API.allLayouts(), sel = API.getSel();
  $('mgrList').innerHTML = list.map(function (L) {
    var n = L.blocks.length * (L.mirror ? 2 : 1);
    return '<div class="card' + (L.id === sel ? ' sel' : '') + '" data-id="' + esc(L.id) + '">' +
      '<canvas class="thumb" width="384" height="150"></canvas>' +
      '<div class="cname">' + esc(L.name) + (L.builtIn ? ' <span class="tag">기본' + (L.edited ? ' · 수정됨' : '') + '</span>' : '') + (L.id === sel ? ' <span class="tag on">사용 중</span>' : '') + '</div>' +
      '<div class="cmeta">블록 ' + n + '개 · ' + (L.mirror ? '좌우 대칭' : '양쪽 따로') + '</div>' +
      '<div class="cbtn">' +
      (L.id === sel ? '' : '<button data-act="use" class="pri">이 배경으로 플레이</button>') +
      '<button data-act="edit">수정</button>' + (L.builtIn && L.edited ? '<button data-act="reset">처음 상태로</button>' : '') +
      '<button data-act="dup">복제</button>' +
      (L.builtIn ? '' : '<button data-act="ren">이름 바꾸기</button><button data-act="del" class="danger">삭제</button>') +
      '<button data-act="json">JSON 복사</button>' +
      '</div></div>';
  }).join('');
  var cards = $('mgrList').querySelectorAll('.card');
  cards.forEach(function (c, i) { drawThumb(c.querySelector('canvas'), list[i]); });
}
function drawThumb(c, L) {
  var x = c.getContext('2d'), sc = c.width / W, y0 = H - c.height / sc + 20;
  x.fillStyle = '#fdfdfb'; x.fillRect(0, 0, c.width, c.height);
  x.save(); x.scale(sc, sc); x.translate(0, -y0);
  var E = API.expandLayout(L);
  x.fillStyle = '#efeee9'; x.fillRect(0, G, W, H - G);
  x.strokeStyle = '#222'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, G); x.lineTo(W, G); x.stroke();
  E.blocks.forEach(function (b) {
    x.save(); x.translate(b.x, b.y); x.rotate((b.a || 0) * Math.PI / 180);
    x.fillStyle = MATS[b.mat].fill; x.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    x.strokeStyle = MATS[b.mat].stroke; x.lineWidth = 3; x.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
    x.restore();
  });
  E.cannons.forEach(function (p) { x.fillStyle = '#2a2a2a'; x.fillRect(p.x - 29, p.y - 30, 58, 30); });
  (E.catapults || []).forEach(function (p) { x.fillStyle = '#7a4a22'; x.fillRect(p.x - 42, p.y - 30, 84, 30); x.fillRect(p.x - 6, p.y - 110, 12, 80); });
  (E.rams || []).forEach(function (p) { x.fillStyle = '#7a4a22'; x.fillRect(p.x - 55, p.y - 36, 110, 36); x.fillStyle = '#9a6232'; x.fillRect(p.x - 70 + (p.team === 1 ? -45 : 45), p.y - 52, 140, 16); });
  E.kings.forEach(function (p, i) { x.fillStyle = TEAMC[i]; x.fillRect(p.x - 10, p.y - 90, 20, 90); x.fillStyle = '#ffd23c'; x.fillRect(p.x - 14, p.y - 110, 28, 16); });
  x.restore();
}
$('mgrList').addEventListener('click', function (e) {
  var b = e.target.closest('button[data-act]'); if (!b) return;
  var id = b.closest('.card').dataset.id, L = API.getLayout(id), act = b.dataset.act;
  if (act === 'use') { API.setSel(id); showManager(); toast('「' + L.name + '」 배경으로 플레이합니다'); }
  else if (act === 'edit') {
    editLayout(id);
  } else if (act === 'reset') {
    modal({ title: '기본 배경 되돌리기', text: '고친 기본 배경을 처음 상태로 되돌립니다.', choices: [{ label: '되돌리기', value: 1, cls: 'danger' }, { label: '취소', value: 0 }] }).then(function (r) {
      if (r.value) { API.resetDefaultLayout(); showManager(); toast('기본 배경을 처음 상태로 되돌렸어요'); }
    });
  } else if (act === 'dup') {
    var d = deep(L); d.id = API.newId(); d.name = uniqueName(L.name + ' 복사본'); delete d.builtIn;
    API.saveUserLayout(d); showManager();
  } else if (act === 'ren') {
    modal({ title: '이름 바꾸기', input: L.name, choices: [{ label: '바꾸기', value: 1, cls: 'pri' }, { label: '취소', value: 0 }] }).then(function (r) {
      if (r.value && r.input.trim()) { L.name = r.input.trim(); API.saveUserLayout(L); showManager(); }
    });
  } else if (act === 'del') {
    modal({ title: '배경 삭제', text: '「' + L.name + '」을(를) 지울까요? 되돌릴 수 없어요.', choices: [{ label: '삭제', value: 1, cls: 'danger' }, { label: '취소', value: 0 }] }).then(function (r) {
      if (r.value) { API.deleteLayout(id); showManager(); }
    });
  } else if (act === 'json') {
    var txt = JSON.stringify(stripLayout(L));
    copyText(txt);
    modal({ title: 'JSON 복사', text: '아래 내용을 복사해 두면 다른 PC나 브라우저에서 「JSON 가져오기」로 불러올 수 있어요.', textarea: txt, readonly: true, choices: [{ label: '다시 복사', value: 1, cls: 'pri', keep: function () { copyText(txt); return false; } }, { label: '닫기', value: 0 }] });
  }
});
function stripLayout(L) { var c = deep(L); delete c.builtIn; c.app = 'stickfighters-castle'; return c; }
function copyText(t) {
  try { navigator.clipboard.writeText(t).then(function () { toast('클립보드에 복사했어요'); }, function () { toast('자동 복사가 막혀 있어요. 상자 안 글을 직접 복사하세요'); }); }
  catch (e) { toast('자동 복사가 막혀 있어요. 상자 안 글을 직접 복사하세요'); }
}
$('mgrNew').onclick = function () {
  modal({ title: '새 배경 만들기', text: '어디서 시작할까요?', input: uniqueName('새 배경'), choices: [{ label: '기본 배치에서 시작', value: 'copy', cls: 'pri' }, { label: '빈 땅에서 시작', value: 'empty' }, { label: '취소', value: 0 }] }).then(function (r) {
    if (!r.value) return;
    var name = (r.input || '').trim() || uniqueName('새 배경'), L;
    if (r.value === 'copy') { L = deep(API.defaultLayout()); delete L.builtIn; L.id = API.newId(); L.name = name; }
    else L = emptyLayout(name);
    API.saveUserLayout(L); editLayout(L.id);
  });
};
$('mgrImport').onclick = function () {
  modal({ title: 'JSON 가져오기', text: '「JSON 복사」로 받아 둔 내용을 붙여 넣으세요.', textarea: '', choices: [{ label: '가져오기', value: 1, cls: 'pri' }, { label: '취소', value: 0 }] }).then(function (r) {
    if (!r.value) return;
    try {
      var L = JSON.parse(r.input);
      if (!API.validLayout(L)) throw new Error('bad');
      L.id = API.newId(); L.name = uniqueName(String(L.name || '가져온 배경')); delete L.builtIn;
      API.saveUserLayout(L); showManager(); toast('「' + L.name + '」을(를) 가져왔어요');
    } catch (e) { toast('배경 JSON이 아니에요. 내용을 다시 확인해 주세요', 3500); }
  });
};
$('mgrClose').onclick = closeAll;

// ---------------------------------------------------------------- 편집 화면: 캔버스 준비
function ensureCanvas() {
  if (cv) return;
  cv = new fabric.Canvas('fc', { preserveObjectStacking: true, fireRightClick: true, fireMiddleClick: true, stopContextMenu: true, selectionColor: 'rgba(255,226,60,0.15)', selectionBorderColor: '#c01e00', selectionLineWidth: 2 });
  fabric.Object.prototype.transparentCorners = false;
  fabric.Object.prototype.cornerColor = '#ffe23c';
  fabric.Object.prototype.cornerStrokeColor = '#111';
  fabric.Object.prototype.borderColor = '#c01e00';
  fabric.Object.prototype.cornerSize = 11;
  cv.on('before:render', drawBack);
  cv.on('after:render', drawFront);
  cv.on('object:moving', function (e) { snapTarget(e.target); });
  cv.on('object:scaling', function (e) {
    var o = e.target; if (o.kind !== 'block') return;
    var w = Math.max(SN, Math.round(o.width * o.scaleX / SN) * SN), h = Math.max(SN, Math.round(o.height * o.scaleY / SN) * SN);
    o.set({ scaleX: w / o.width, scaleY: h / o.height });
  });
  cv.on('object:modified', function (e) {
    var o = e.target;
    if (o.kind === 'block' && (o.scaleX !== 1 || o.scaleY !== 1)) { o.set({ width: r1(o.width * o.scaleX), height: r1(o.height * o.scaleY), scaleX: 1, scaleY: 1 }); }
    if (o.type !== 'activeSelection') snapTarget(o);
    changed();
  });
  cv.on('selection:created', updateProps); cv.on('selection:updated', updateProps); cv.on('selection:cleared', updateProps);
  cv.on('mouse:wheel', function (opt) {
    var z = clamp(cv.getZoom() * Math.pow(0.999, opt.e.deltaY), 0.25, 3);
    cv.zoomToPoint({ x: opt.e.offsetX, y: opt.e.offsetY }, z);
    opt.e.preventDefault(); opt.e.stopPropagation();
  });
  cv.on('mouse:down', function (opt) {
    var ev = opt.e;
    if (spaceDown || ev.button === 1) { panning = { x: ev.clientX, y: ev.clientY }; cv.selection = false; return; }
    if (placing) {
      if (ev.button === 2) { stopPlacing(); return; }
      placeBlock();
    }
  });
  cv.on('mouse:move', function (opt) {
    var ev = opt.e;
    if (panning) {
      var v = cv.viewportTransform; v[4] += ev.clientX - panning.x; v[5] += ev.clientY - panning.y;
      panning = { x: ev.clientX, y: ev.clientY }; cv.setViewportTransform(v); return;
    }
    if (placing && ghost) { var p = cv.getPointer(ev); positionGhost(p.x, p.y); cv.requestRenderAll(); }
  });
  cv.on('mouse:up', function () { if (panning) { panning = null; cv.selection = !placing; } });
  window.addEventListener('resize', function () { if (!main.classList.contains('hide')) { sizeCanvas(); fitView(); } });
}
function sizeCanvas() {
  var wrap = $('stageWrap');
  cv.setDimensions({ width: Math.max(200, wrap.clientWidth), height: Math.max(200, wrap.clientHeight) });
}
function fitView() {
  var x0 = 0, x1 = mirror ? 1010 : W, y0 = 360, y1 = 1050;
  if (inBuild()) { x0 = bteam === 0 ? 0 : 910; x1 = bteam === 0 ? 1010 : W; }
  var cw = cv.getWidth(), ch = cv.getHeight();
  var z = Math.min(cw / (x1 - x0), ch / (y1 - y0));
  cv.setViewportTransform([z, 0, 0, z, (cw - (x1 - x0) * z) / 2 - x0 * z, (ch - (y1 - y0) * z) / 2 - y0 * z]);
}
function drawBack(o) {
  var ctx = o.ctx, v = cv.viewportTransform;
  ctx.save();
  ctx.fillStyle = '#2a2a33'; ctx.fillRect(0, 0, cv.getWidth(), cv.getHeight());
  ctx.transform(v[0], v[1], v[2], v[3], v[4], v[5]);
  ctx.fillStyle = '#fdfdfb'; ctx.fillRect(0, 0, W, H);
  var z = v[0];
  if (z > 0.7) { ctx.strokeStyle = 'rgba(0,0,0,0.05)'; ctx.lineWidth = 1 / z; ctx.beginPath(); for (var gx = 0; gx <= W; gx += SN) { ctx.moveTo(gx, 0); ctx.lineTo(gx, G); } for (var gy = G; gy >= 0; gy -= SN) { ctx.moveTo(0, gy); ctx.lineTo(W, gy); } ctx.stroke(); }
  ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1.2 / z; ctx.beginPath();
  for (var gx2 = 0; gx2 <= W; gx2 += U) { ctx.moveTo(gx2, 0); ctx.lineTo(gx2, G); }
  for (var gy2 = G; gy2 >= 0; gy2 -= U) { ctx.moveTo(0, gy2); ctx.lineTo(W, gy2); }
  ctx.stroke();
  ctx.fillStyle = '#efeee9'; ctx.fillRect(0, G, W, H - G);
  ctx.strokeStyle = 'rgba(0,0,0,0.14)'; ctx.lineWidth = 2; ctx.beginPath();
  for (var hx = -40; hx < W + 40; hx += 26) { ctx.moveTo(hx, G + 8); ctx.lineTo(hx - 30, H); } ctx.stroke();
  ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, G); ctx.lineTo(W, G); ctx.stroke();
  if (inBuild()) { ctx.fillStyle = 'rgba(30,30,50,0.16)'; ctx.fillRect(bteam === 0 ? W / 2 : 0, 0, W / 2, G); }
  else if (mirror) { ctx.fillStyle = 'rgba(40,40,60,0.07)'; ctx.fillRect(W / 2, 0, W / 2, G); }
  ctx.setLineDash([14, 10]); ctx.strokeStyle = mirror ? '#c01e00' : 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2.5 / z;
  ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, G); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = mirror ? '#c01e00' : 'rgba(0,0,0,0.4)'; ctx.font = '700 ' + Math.round(18 / Math.min(1, z)) + 'px ' + API.FONT;
  if (inBuild()) { ctx.textAlign = bteam === 0 ? 'left' : 'right'; ctx.fillText('상대 진영', bteam === 0 ? W / 2 + 12 : W / 2 - 12, 400); }
  else { ctx.textAlign = 'right'; ctx.fillText(mirror ? '왼쪽만 편집 · 가운데 선 너머는 자동 좌우 대칭 ▶' : '가운데 선 ▶', W / 2 - 12, 400); }
  ctx.textAlign = 'left';
  ctx.restore();
}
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

// ---------------------------------------------------------------- 오브젝트
function makeBlockObj(b) {
  var m = MATS[b.mat];
  var r = new fabric.Rect({
    left: b.x, top: b.y, originX: 'center', originY: 'center', width: b.w, height: b.h, angle: b.a || 0,
    fill: m.fill, stroke: m.stroke, strokeWidth: 3, strokeUniform: true, objectCaching: false, lockScalingFlip: true, snapAngle: 15, snapThreshold: 6
  });
  r.kind = 'block'; r.mat = b.mat;
  if (b.hp !== undefined) r.hp = b.hp;
  r.h0 = b.h0 !== undefined ? b.h0 : b.hp; r.isNew = !!b.n;
  return r;
}
function L_(x1, y1, x2, y2, col, w) { return new fabric.Line([x1, y1, x2, y2], { stroke: col, strokeWidth: w || 4, strokeLineCap: 'round' }); }
function makeMarker(kind, team, x, y) {
  var col = TEAMC[team], items = [];
  if (kind === 'king') {
    items = [
      new fabric.Rect({ left: -16, top: -112, width: 32, height: 112, fill: 'rgba(255,210,60,0.12)', stroke: 'rgba(0,0,0,0.25)', strokeDashArray: [4, 3], strokeWidth: 1 }),
      L_(0, -58, 0, -30, col), L_(0, -30, -9, 0, col), L_(0, -30, 9, 0, col), L_(0, -52, -11, -38, col), L_(0, -52, 11, -38, col),
      new fabric.Circle({ left: -9, top: -77, radius: 9, fill: '#fff', stroke: col, strokeWidth: 4 }),
      new fabric.Polygon([{ x: -11, y: -82 }, { x: -12, y: -95 }, { x: -5, y: -89 }, { x: 0, y: -99 }, { x: 5, y: -89 }, { x: 12, y: -95 }, { x: 11, y: -82 }], { fill: '#ffd23c', stroke: '#111', strokeWidth: 2 })
    ];
  } else if (kind === 'cannon') {
    items = [
      new fabric.Rect({ left: -29, top: -32, width: 58, height: 26, fill: '#6a4020', stroke: '#111', strokeWidth: 3 }),
      new fabric.Rect({ left: -12, top: -44, width: 52, height: 18, fill: '#2a2a2a', stroke: '#111', strokeWidth: 3, angle: team === 0 ? -28 : 28, originX: team === 0 ? 'left' : 'right', originY: 'center' }),
      new fabric.Circle({ left: -25, top: -19, radius: 10, fill: '#3a2a1a', stroke: '#111', strokeWidth: 3 }),
      new fabric.Circle({ left: 5, top: -19, radius: 10, fill: '#3a2a1a', stroke: '#111', strokeWidth: 3 })
    ];
    if (team === 1) { items[1].set({ left: 12 }); }
  } else if (kind === 'catapult') {
    var dd = team === 0 ? 1 : -1;
    items = [
      new fabric.Rect({ left: -42, top: -30, width: 84, height: 24, fill: '#7a4a22', stroke: '#111', strokeWidth: 3 }),
      L_(-26, -28, -6 * dd, -52, '#5a3416', 6), L_(26, -28, -6 * dd, -52, '#5a3416', 6),
      L_(-6 * dd + 22 * dd, -40, -6 * dd - 78 * dd, -86, '#b07a40', 7),
      new fabric.Circle({ left: -6 * dd - 78 * dd - 12, top: -98, radius: 12, fill: '#8a8a86', stroke: '#111', strokeWidth: 3 }),
      new fabric.Circle({ left: -37, top: -14, radius: 9, fill: '#3a2a1a', stroke: '#111', strokeWidth: 3 }),
      new fabric.Circle({ left: 19, top: -14, radius: 9, fill: '#3a2a1a', stroke: '#111', strokeWidth: 3 }),
      new fabric.Polygon([{ x: -40 * dd, y: -30 }, { x: -40 * dd, y: -62 }, { x: -60 * dd, y: -54 }], { fill: col, stroke: '#111', strokeWidth: 2 })
    ];
  } else if (kind === 'ram') {
    var d2 = team === 0 ? 1 : -1;
    items = [
      new fabric.Rect({ left: -55, top: -36, width: 110, height: 28, fill: '#7a4a22', stroke: '#111', strokeWidth: 3 }),
      new fabric.Rect({ left: 45 * d2 - 70, top: -52, width: 140, height: 16, fill: '#9a6232', stroke: '#111', strokeWidth: 3 }),
      new fabric.Rect({ left: d2 > 0 ? 99 : -115, top: -54, width: 16, height: 20, fill: '#6c7480', stroke: '#111', strokeWidth: 3 }),
      new fabric.Rect({ left: -50, top: -26, width: 100, height: 6, fill: col }),
      new fabric.Circle({ left: -46, top: -18, radius: 9, fill: '#3a2a1a', stroke: '#111', strokeWidth: 3 }),
      new fabric.Circle({ left: -10, top: -18, radius: 9, fill: '#3a2a1a', stroke: '#111', strokeWidth: 3 }),
      new fabric.Circle({ left: 26, top: -18, radius: 9, fill: '#3a2a1a', stroke: '#111', strokeWidth: 3 })
    ];
  } else {
    items = [
      L_(0, 0, 0, -64, '#333', 4),
      new fabric.Polygon([{ x: 0, y: -64 }, { x: team === 0 ? 30 : -30, y: -54 }, { x: 0, y: -44 }], { fill: col, stroke: '#111', strokeWidth: 2 }),
      new fabric.Ellipse({ left: -16, top: -5, rx: 16, ry: 5, fill: 'rgba(0,0,0,0.18)' })
    ];
  }
  var label = new fabric.Text(MARK_NAME[kind] + (mirror ? '' : (team === 0 ? ' 1P' : ' 2P')), { fontFamily: API.FONT, fontSize: 15, fontWeight: 700, fill: '#111', originX: 'center', left: 0, top: kind === 'king' ? -134 : kind === 'cannon' ? -88 : kind === 'catapult' ? -124 : kind === 'ram' ? -78 : -86 });
  items.push(label);
  var g = new fabric.Group(items, { hasControls: false, lockScalingX: true, lockScalingY: true, lockRotation: true, objectCaching: false, subTargetCheck: false });
  g.set({ originX: 'center', originY: 'bottom' });
  g.set({ left: x, top: y }); g.setCoords();
  g.kind = kind; g.team = team;
  return g;
}
function loadIntoCanvas(L) {
  restoring = true;
  cv.discardActiveObject(); cv.clear();
  mirror = !!L.mirror;
  L.blocks.forEach(function (b) { cv.add(makeBlockObj(b)); });
  var n = mirror ? 1 : 2;
  ['kings', 'cannons', 'spawns'].forEach(function (k) { for (var t = 0; t < n; t++) cv.add(makeMarker(k.slice(0, -1), t, L[k][t].x, L[k][t].y)); });
  ['catapults', 'rams'].forEach(function (k) {
    (L[k] || []).forEach(function (q) { var m = makeMarker(k.slice(0, -1), mirror ? 0 : (q.team === undefined ? (q.x < W / 2 ? 0 : 1) : q.team), q.x, q.y); m.isNew = !!q.n; cv.add(m); });
  });
  if (inBuild()) {
    cv.getObjects().forEach(function (o) {
      if (!o.kind) return;
      if (!isOwn(o)) { o.set({ selectable: false, evented: false, opacity: 0.45 }); return; }
      if (emode === 'repair' && o.kind === 'block' && !o.isNew) o.set({ lockScalingX: true, lockScalingY: true, lockRotation: true, hasControls: false });
    });
  }
  restoring = false;
  checkOverlaps();
  cv.requestRenderAll();
}
function serialize() {
  var L = { id: cur.id, name: inBuild() ? cur.name : (($('edName').value || '').trim() || '이름 없는 배경'), mirror: mirror, blocks: [], kings: [], cannons: [], spawns: [], catapults: [], rams: [] };
  cv.getObjects().forEach(function (o) {
    if (o === ghost || !o.kind) return;
    var a = absOf(o);
    if (o.kind === 'block') {
      var b = { x: r1(a.cx), y: r1(a.cy), w: r1(o.width * a.sx), h: r1(o.height * a.sy), mat: o.mat, a: r1(a.angle) };
      if (o.hp !== undefined && o.hp < maxHp(o)) b.hp = Math.round(o.hp);
      if (emode === 'repair') { if (o.h0 !== undefined) b.h0 = o.h0; if (o.isNew) b.n = 1; }
      L.blocks.push(b);
    } else if (SIEGE[o.kind]) {
      var q = { x: r1(a.cx), y: r1(a.cy + o.height * a.sy / 2) };
      if (!mirror) q.team = inBuild() ? o.team : (q.x < W / 2 ? 0 : 1);
      if (emode === 'repair' && o.isNew) q.n = 1;
      L[o.kind + 's'].push(q);
    }
    else L[o.kind + 's'][o.team] = { x: r1(a.cx), y: r1(a.cy + o.height * a.sy / 2) };
  });
  return L;
}
function blocks() { return cv.getObjects().filter(function (o) { return o.kind === 'block'; }); }
function snapTarget(o) {
  var rxr = rangeX(), minX = rxr[0], maxX = rxr[1];
  if (o.type === 'activeSelection') { o.set({ left: Math.round(o.left / SN) * SN, top: Math.round(o.top / SN) * SN }); o.setCoords(); return; }
  if (o.kind === 'block') {
    var ang = ((o.angle % 360) + 360) % 360, m90 = ang % 90, axis = m90 < 0.5 || m90 > 89.5;
    var w = o.width * o.scaleX, h = o.height * o.scaleY;
    if (axis && Math.round(ang / 90) % 2 === 1) { var t = w; w = h; h = t; }
    if (axis) {
      var lx = Math.round((o.left - w / 2) / SN) * SN, by = Math.min(Math.round((o.top + h / 2) / SN) * SN, G);
      o.left = clamp(lx + w / 2, minX + w / 2, maxX - w / 2); o.top = Math.max(by - h / 2, 60);
    } else {
      o.left = clamp(Math.round(o.left / SN) * SN, minX + 10, maxX - 10); o.top = clamp(Math.round(o.top / SN) * SN, 60, G - 10);
    }
  } else if (o.kind) {
    o.left = clamp(Math.round(o.left / SN) * SN, minX + 30, maxX - 30); o.top = clamp(Math.round(o.top / SN) * SN, 160, G);
  }
  o.setCoords();
}
function checkOverlaps() {
  var bs = blocks(), boxes = bs.map(function (o) {
    var a = absOf(o), ang = ((a.angle % 180) + 180) % 180, w = o.width * a.sx, h = o.height * a.sy;
    if (Math.abs(ang - 90) < 0.5) { var t = w; w = h; h = t; } else if (!(ang < 0.5 || ang > 179.5)) return null;
    return { x0: a.cx - w / 2, x1: a.cx + w / 2, y0: a.cy - h / 2, y1: a.cy + h / 2 };
  });
  var ov = bs.map(function () { return false; }), n = 0;
  for (var i = 0; i < bs.length; i++) for (var j = i + 1; j < bs.length; j++) {
    var A = boxes[i], B = boxes[j]; if (!A || !B) continue;
    if (Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0) > 1.5 && Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0) > 1.5) { ov[i] = ov[j] = true; }
  }
  bs.forEach(function (o, i) { if (ov[i]) n++; o.set({ stroke: ov[i] ? '#ff1e1e' : MATS[o.mat].stroke, strokeDashArray: ov[i] ? [6, 4] : null }); });
  return n;
}

// ---------------------------------------------------------------- 실행 취소·저장
function snapshot() { return JSON.stringify(serialize()); }
function changed() {
  if (restoring) return;
  var s = snapshot();
  if (s !== undoS[undoS.length - 1]) { undoS.push(s); if (undoS.length > 80) undoS.shift(); redoS = []; dirty = true; }
  if (inBuild() && remaining() < 0 && undoS.length > 1) { undoS.pop(); restore(undoS[undoS.length - 1]); toast('예산이 모자라요'); return; }
  updateStatus(); updateProps();
}
function restore(json) {
  var L = JSON.parse(json), vpt = cv.viewportTransform.slice(), wasMirror = mirror;
  loadIntoCanvas(L); if (!inBuild()) $('edName').value = L.name; syncMirrorUI();
  if (wasMirror === mirror) cv.setViewportTransform(vpt); else fitView();
  dirty = true; updateStatus(); updateProps();
}
function undo() { if (undoS.length < 2) return; redoS.push(undoS.pop()); restore(undoS[undoS.length - 1]); }
function redo() { if (!redoS.length) return; var s = redoS.pop(); undoS.push(s); restore(s); }
function save(silent) {
  var L = serialize(), total = L.blocks.length * (L.mirror ? 2 : 1);
  if (total > MAX_BLOCKS) { toast('블록이 너무 많아요 (' + total + '개 / 최대 ' + MAX_BLOCKS + '개). 몇 개 지워 주세요', 3500); return false; }
  var isDef = cur && cur.builtIn;
  if (isDef) { L.id = 'default'; L.name = '기본'; L.builtIn = true; }
  var ok = isDef ? API.saveDefaultLayout(L) : API.saveUserLayout(L); cur = L; dirty = false; updateStatus();
  if (!silent) toast(ok ? '저장했어요' : '저장은 됐지만 이 화면에서는 창을 닫으면 사라져요. JSON 복사로 보관하세요', ok ? 1800 : 5000);
  return true;
}

// ---------------------------------------------------------------- 편집 화면 열기
function editLayout(id) {
  emode = 'layout'; main.classList.remove('bmode');
  var L = deep(API.getLayout(id));
  cur = L;
  mgr.classList.add('hide'); main.classList.remove('hide');
  ensureCanvas(); sizeCanvas();
  $('edName').value = L.name; $('edName').disabled = !!L.builtIn;
  loadIntoCanvas(L); syncMirrorUI(); fitView();
  undoS = [snapshot()]; redoS = []; dirty = false;
  buildPalette(); updateStatus(); updateProps();
}
function buildPalette() {
  $('palMat').innerHTML = Object.keys(MATS).map(function (k) {
    var m = MATS[k];
    return '<button data-mat="' + k + '" class="' + (k === curMat ? 'on' : '') + '"><i style="background:' + m.fill + ';border-color:' + m.stroke + '"></i>' + m.name + '<kbd>' + m.key + '</kbd></button>';
  }).join('');
  var m = MATS[curMat];
  $('palShape').innerHTML = SHAPES.map(function (s, i) {
    var sc = 16, w = s[1] * sc, h = s[2] * sc;
    var cost = inBuild() ? ' <small>' + API.blockCost(s[1] * U, s[2] * U, curMat) + '</small>' : '';
    return '<button data-shape="' + i + '" class="' + (placing && placing.i === i ? 'on' : '') + '"><span class="sw"><i style="width:' + w + 'px;height:' + h + 'px;background:' + m.fill + ';border-color:' + m.stroke + '"></i></span>' + s[0] + cost + '</button>';
  }).join('');
  $('palSiege').innerHTML = ['catapult', 'ram'].map(function (k) {
    return '<button data-siege="' + k + '">' + MARK_NAME[k] + (inBuild() ? ' <small>' + API.SIEGE_COST[k] + '</small>' : '') + '</button>';
  }).join('');
}
$('palSiege').addEventListener('click', function (e) { var b = e.target.closest('button[data-siege]'); if (b) addSiege(b.dataset.siege); });
function addSiege(kind) {
  stopPlacing();
  var team = inBuild() ? bteam : 0;
  var n = cv.getObjects().filter(function (o) { return o.kind === kind && o.team === team; }).length;
  if (n >= 2) { toast(MARK_NAME[kind] + '는 한 진영에 2개까지예요'); return; }
  if (inBuild() && remaining() < API.SIEGE_COST[kind]) { toast('예산이 모자라요'); return; }
  var base = kind === 'catapult' ? 690 : 820, x = team === 0 ? base + n * 70 : W - base - n * 70;
  var m = makeMarker(kind, team, x, G); m.isNew = true;
  cv.add(m); snapTarget(m); cv.setActiveObject(m); cv.requestRenderAll(); changed();
}
$('palMat').addEventListener('click', function (e) { var b = e.target.closest('button[data-mat]'); if (b) setMat(b.dataset.mat); });
$('palShape').addEventListener('click', function (e) { var b = e.target.closest('button[data-shape]'); if (!b) return; var i = +b.dataset.shape; if (placing && placing.i === i) stopPlacing(); else startPlacing(i); });
function setMat(k) {
  curMat = k;
  var act = cv.getActiveObjects().filter(function (o) { return o.kind === 'block'; });
  if (emode === 'repair') { var fixed = act.filter(function (o) { return !o.isNew; }); if (fixed.length) toast('폐허 블록은 재질을 바꿀 수 없어요. 새로 놓은 블록만 바뀝니다'); act = act.filter(function (o) { return o.isNew; }); }
  if (act.length) { act.forEach(function (o) { o.mat = k; o.set({ fill: MATS[k].fill }); }); checkOverlaps(); cv.requestRenderAll(); changed(); }
  if (ghost) ghost.set({ fill: MATS[k].fill, stroke: MATS[k].stroke });
  buildPalette();
}
function startPlacing(i) {
  stopPlacing();
  var s = SHAPES[i];
  placing = { i: i, w: s[1] * U, h: s[2] * U };
  cv.discardActiveObject();
  ghost = new fabric.Rect({ originX: 'center', originY: 'center', width: placing.w, height: placing.h, fill: MATS[curMat].fill, stroke: MATS[curMat].stroke, strokeWidth: 3, strokeUniform: true, opacity: 0.55, selectable: false, evented: false, left: -999, top: -999 });
  cv.add(ghost);
  cv.selection = false; cv.skipTargetFind = true; cv.defaultCursor = 'crosshair';
  $('edHint').textContent = '클릭해서 놓기 · 계속 놓을 수 있어요 · 오른쪽 클릭이나 Esc로 끝내기';
  buildPalette(); cv.requestRenderAll();
}
function stopPlacing() {
  if (!cv) return;
  if (ghost) { cv.remove(ghost); ghost = null; }
  placing = null; cv.selection = true; cv.skipTargetFind = false; cv.defaultCursor = 'default';
  $('edHint').textContent = '휠: 확대·축소 · Space+드래그: 화면 이동 · 화살표: 한 칸 미세 이동(Shift 더 크게) · Del 삭제 · Ctrl+Z 되돌리기 · Ctrl+D 복제 · R 90° 회전';
  buildPalette(); cv.requestRenderAll();
}
function positionGhost(px, py) {
  var w = placing.w, h = placing.h, rxr = rangeX();
  var lx = Math.round((px - w / 2) / SN) * SN, by = Math.min(Math.round((py + h / 2) / SN) * SN, G);
  ghost.set({ left: clamp(lx + w / 2, rxr[0] + w / 2, rxr[1] - w / 2), top: Math.max(by - h / 2, 60) });
  ghost.setCoords();
}
function placeBlock() {
  if (!ghost || ghost.left < 0) return;
  var total = (blocks().length + 1) * (mirror ? 2 : 1);
  if (total > MAX_BLOCKS) { toast('블록은 최대 ' + MAX_BLOCKS + '개까지예요 (대칭이면 양쪽 합)'); return; }
  if (inBuild() && remaining() < API.blockCost(placing.w, placing.h, curMat)) { toast('예산이 모자라요 (남은 예산 ' + remaining() + ')'); return; }
  var o = makeBlockObj({ x: ghost.left, y: ghost.top, w: placing.w, h: placing.h, mat: curMat, a: 0, n: emode === 'repair' });
  cv.remove(ghost); cv.add(o); cv.add(ghost);
  checkOverlaps(); changed();
}
function syncMirrorUI() { $('edMirror').checked = mirror; }
$('edMirror').addEventListener('change', function () {
  var want = $('edMirror').checked;
  if (want === mirror) return;
  stopPlacing(); cv.discardActiveObject();
  if (!want) {
    var L = serialize(), Mx = deep(L);
    Mx.mirror = false;
    Mx.blocks = L.blocks.concat(L.blocks.map(function (b) { return { x: W - b.x, y: b.y, w: b.w, h: b.h, mat: b.mat, a: -b.a }; }));
    ['kings', 'cannons', 'spawns'].forEach(function (k) { Mx[k] = [L[k][0], { x: W - L[k][0].x, y: L[k][0].y }]; });
    loadIntoCanvas(Mx); fitView(); changed();
    toast('대칭을 껐어요. 이제 오른쪽 성도 따로 고칠 수 있어요');
  } else {
    $('edMirror').checked = false;
    modal({ title: '좌우 대칭 켜기', text: '가운데 선 오른쪽에 있는 블록과 2P 표식은 지워지고,\n왼쪽 배치를 좌우 반전해서 오른쪽에 씁니다.', choices: [{ label: '대칭 켜기', value: 1, cls: 'pri' }, { label: '취소', value: 0 }] }).then(function (r) {
      if (!r.value) return;
      var L = serialize();
      L.mirror = true;
      L.blocks = L.blocks.filter(function (b) { return b.x <= W / 2; });
      ['kings', 'cannons', 'spawns'].forEach(function (k) { L[k] = [L[k][0]]; });
      restoring = true; loadIntoCanvas(L); restoring = false;
      syncMirrorUI(); fitView(); changed();
    });
  }
});

// ---------------------------------------------------------------- 선택 속성 패널
function updateProps() {
  if (!cv) return;
  var act = cv.getActiveObjects(), bl = act.filter(function (o) { return o.kind === 'block'; }), box = $('props');
  if (!act.length) {
    box.innerHTML = '<h4>선택 없음</h4><p class="dim">블록을 클릭하거나 드래그해서 여러 개를 고르세요. 왼쪽에서 모양을 고르면 놓기 모드가 됩니다.</p>' +
      '<p class="dim">왕·대포·부활 지점은 끌어서 옮길 수만 있어요(지울 수 없음).</p>';
    return;
  }
  if (!bl.length) {
    var mk = act[0];
    var desc = { king: '이 스틱맨이 쓰러지면 집니다. 블록으로 잘 감싸 두세요.', cannon: '전사가 옆에서 아래 키를 눌러 탑니다. 받침 위에 올려 두세요.', spawn: '전사가 처음 서는 곳이자, 쓰러진 뒤 다시 살아나는 곳입니다.',
      catapult: '옆에서 아래 키로 잡고, 강 키를 꾹 눌렀다 떼면 돌을 높이 던집니다.', ram: '뒤에서 아래 키로 잡고 적 쪽으로 밀면 성벽을 들이받습니다. 빠를수록 세게 부숩니다.' };
    box.innerHTML = '<h4>' + MARK_NAME[mk.kind] + (mirror ? '' : (mk.team === 0 ? ' (1P)' : ' (2P)')) + '</h4><p class="dim">' + desc[mk.kind] + '</p>' +
      (SIEGE[mk.kind] ? (inBuild() ? '<p class="dim">비용 ' + API.SIEGE_COST[mk.kind] + '</p>' : '') + '<button id="pDel" class="danger wide">삭제 <kbd>Del</kbd></button>' : '<p class="dim">게임이 시작되면 아래로 떨어져 바닥이나 블록 위에 섭니다. 지울 수는 없어요.</p>');
    if (SIEGE[mk.kind]) $('pDel').onclick = delSel;
    return;
  }
  var one = bl.length === 1 ? bl[0] : null;
  var h = '<h4>블록 ' + bl.length + '개 선택</h4><div class="row">' + Object.keys(MATS).map(function (k) {
    var on = bl.every(function (o) { return o.mat === k; });
    return '<button data-pm="' + k + '" class="' + (on ? 'on' : '') + '"><i style="background:' + MATS[k].fill + ';border-color:' + MATS[k].stroke + '"></i>' + MATS[k].name + '</button>';
  }).join('') + '</div>';
  if (inBuild()) {
    var ruins = bl.filter(function (o) { return !o.isNew && o.hp !== undefined && o.hp < maxHp(o); });
    if (one && one.hp !== undefined) h += '<p>체력 ' + Math.round(one.hp) + ' / ' + maxHp(one) + '</p>';
    if (emode === 'build') h += '<p class="dim">비용 ' + bl.reduce(function (t, o) { return t + objCost(o); }, 0) + '</p>';
    if (emode === 'repair' && ruins.length) h += '<button id="pFix" class="pri wide">수리 (비용 ' + ruins.reduce(function (t, o) { return t + repairCost(o); }, 0) + ')</button>';
  }
  if (one && !(emode === 'repair' && !one.isNew)) {
    h += '<label>너비 <input type="number" id="pw" min="0.25" max="20" step="0.25" value="' + r1(one.width * one.scaleX / U * 100) / 100 + '"> 칸</label>' +
      '<label>높이 <input type="number" id="ph" min="0.25" max="20" step="0.25" value="' + r1(one.height * one.scaleY / U * 100) / 100 + '"> 칸</label>' +
      '<label>기울기 <input type="number" id="pa" min="-180" max="180" step="15" value="' + Math.round(one.angle) + '"> °</label>';
  }
  h += '<div class="row"><button id="pRot">90° 회전 <kbd>R</kbd></button><button id="pDup">복제 <kbd>Ctrl+D</kbd></button></div>' +
    '<button id="pDel" class="danger wide">삭제 <kbd>Del</kbd></button>' +
    '<p class="dim">한 칸 = ' + U + 'px. 모서리를 끌면 크기, 위쪽 손잡이를 끌면 회전(15° 단위).</p>';
  box.innerHTML = h;
  box.querySelectorAll('button[data-pm]').forEach(function (b) { b.onclick = function () { setMat(b.dataset.pm); }; });
  if (one) {
    ['pw', 'ph', 'pa'].forEach(function (id) {
      $(id).onchange = function () {
        var v = parseFloat($(id).value); if (!isFinite(v)) return;
        if (id === 'pw') one.set({ width: Math.max(SN, Math.round(v * U / SN) * SN), scaleX: 1 });
        else if (id === 'ph') one.set({ height: Math.max(SN, Math.round(v * U / SN) * SN), scaleY: 1 });
        else one.rotate(clamp(v, -180, 180));
        one.setCoords(); snapTarget(one); checkOverlaps(); cv.requestRenderAll(); changed();
      };
    });
  }
  $('pRot').onclick = rotateSel; $('pDup').onclick = dupSel; $('pDel').onclick = delSel;
  if ($('pFix')) $('pFix').onclick = function () { repairObjs(bl); };
}
function repairObjs(list) {
  var own = cv.getObjects().filter(function (o) { return o.kind === 'king' && o.team === bteam; })[0], kp = own ? absOf(own) : { cx: 0, cy: 0 };
  var dmg = list.filter(function (o) { return o.kind === 'block' && !o.isNew && o.hp !== undefined && o.hp < maxHp(o); })
    .sort(function (a, b) { var A = absOf(a), B = absOf(b); return Math.hypot(A.cx - kp.cx, A.cy - kp.cy) - Math.hypot(B.cx - kp.cx, B.cy - kp.cy); });
  var n = 0;
  dmg.forEach(function (o) { var c = repairCost(o); if (c <= remaining()) { o.hp = maxHp(o); n++; } });
  if (!n && dmg.length) { toast('예산이 모자라요'); return; }
  if (n < dmg.length) toast(n + '개 수리 · 예산이 모자라 ' + (dmg.length - n) + '개는 못 고쳤어요'); else if (n) toast(n + '개 수리했어요');
  cv.requestRenderAll(); changed();
}
function rotateSel() {
  var bl = cv.getActiveObjects().filter(function (o) { return o.kind === 'block'; }); if (!bl.length) return;
  var act = cv.getActiveObject();
  if (act.type === 'activeSelection') { act.rotate((act.angle + 90) % 360); act.setCoords(); }
  else { act.rotate((act.angle + 90) % 360); snapTarget(act); }
  checkOverlaps(); cv.requestRenderAll(); changed();
}
function dupSel() {
  var bl = cv.getActiveObjects().filter(function (o) { return o.kind === 'block'; }); if (!bl.length) return;
  if ((blocks().length + bl.length) * (mirror ? 2 : 1) > MAX_BLOCKS) { toast('블록은 최대 ' + MAX_BLOCKS + '개까지예요'); return; }
  var copies = bl.map(function (o) { var a = absOf(o); return makeBlockObj({ x: a.cx + U, y: a.cy - U, w: o.width * a.sx, h: o.height * a.sy, mat: o.mat, a: a.angle }); });
  cv.discardActiveObject();
  copies.forEach(function (c) { cv.add(c); snapTarget(c); });
  if (copies.length === 1) cv.setActiveObject(copies[0]); else cv.setActiveObject(new fabric.ActiveSelection(copies, { canvas: cv }));
  checkOverlaps(); cv.requestRenderAll(); changed();
}
function delSel() {
  var act = cv.getActiveObjects(), bl = act.filter(function (o) { return o.kind === 'block' || SIEGE[o.kind]; });
  if (!bl.length) { if (act.length) toast('왕·대포·부활 지점은 지울 수 없어요. 옮기기만 할 수 있어요'); return; }
  cv.discardActiveObject();
  bl.forEach(function (o) { cv.remove(o); });
  checkOverlaps(); cv.requestRenderAll(); changed();
}
function nudge(dx, dy) {
  var act = cv.getActiveObject(); if (!act) return;
  act.set({ left: act.left + dx, top: act.top + dy }); act.setCoords();
  if (act.type !== 'activeSelection') snapTarget(act);
  checkOverlaps(); cv.requestRenderAll(); changed();
}
function updateStatus() {
  if (!cv) return;
  var bs = blocks(), cnt = { wood: 0, stone: 0, iron: 0 };
  bs.forEach(function (o) { cnt[o.mat]++; });
  var ov = checkOverlaps(), total = bs.length * (mirror ? 2 : 1);
  $('edStat').innerHTML = '블록 ' + bs.length + '개 (나무 ' + cnt.wood + ' · 돌 ' + cnt.stone + ' · 쇠 ' + cnt.iron + ')' + (mirror ? ' → 대칭 포함 ' + total + '개' : '') +
    (total > MAX_BLOCKS ? ' <b class="warn">최대 ' + MAX_BLOCKS + '개 초과</b>' : '') +
    (ov ? ' · <b class="warn">겹친 블록 ' + ov + '개 (빨간 점선) — 시작할 때 튕겨 나갈 수 있어요</b>' : '');
  if (inBuild()) {
    var rem = remaining();
    $('bMoney').textContent = rem; $('bMoney').className = rem < 10 ? 'warn' : '';
    $('edStat').innerHTML = '남은 예산 <b>' + rem + '</b> / ' + budget + '  ·  나무 칸당 ' + API.MATCOST.wood + ' · 돌 ' + API.MATCOST.stone + ' · 쇠 ' + API.MATCOST.iron + (emode === 'repair' ? '  ·  폐허 블록은 옮기기·수리·치우기만 가능' : '') + (ov ? ' · <b class="warn">겹친 블록 ' + ov + '개</b>' : '');
  }
  $('edSave').textContent = dirty ? '저장 *' : '저장';
  $('edUndo').disabled = undoS.length < 2; $('edRedo').disabled = !redoS.length;
  cv.requestRenderAll();
}

// ---------------------------------------------------------------- 상단 버튼
$('edBack').onclick = function () {
  if (!dirty) { showManager(); return; }
  modal({ title: '저장하지 않은 변경', text: '고친 내용을 저장할까요?', choices: [{ label: '저장하고 목록으로', value: 'save', cls: 'pri' }, { label: '저장 안 함', value: 'drop' }, { label: '취소', value: 0 }] }).then(function (r) {
    if (r.value === 'save') { if (save(true)) showManager(); }
    else if (r.value === 'drop') { dirty = false; showManager(); }
  });
};
$('edSave').onclick = function () { save(false); };
$('edUndo').onclick = undo; $('edRedo').onclick = redo;
$('edFit').onclick = fitView;
$('edName').addEventListener('input', function () { dirty = true; updateStatus(); });
$('edName').addEventListener('change', changed);
$('edTest').onclick = function () {
  if (!save(true)) return;
  stopPlacing();
  root.classList.add('hide'); window.__SF_UI_OPEN = false;
  if (cb.onTest) cb.onTest(cur.id);
};
$('edClear').onclick = function () {
  modal({ title: '블록 모두 지우기', text: '블록을 전부 지웁니다. 왕·대포·부활 지점은 남아요. (Ctrl+Z로 되돌릴 수 있어요)', choices: [{ label: '모두 지우기', value: 1, cls: 'danger' }, { label: '취소', value: 0 }] }).then(function (r) {
    if (!r.value) return; cv.discardActiveObject(); blocks().forEach(function (o) { cv.remove(o); }); changed();
  });
};
$('edReset').onclick = function () {
  modal({ title: '기본 배치 불러오기', text: '지금 배치를 기본 배치로 바꿉니다. 이름은 그대로예요. (Ctrl+Z로 되돌릴 수 있어요)', choices: [{ label: '불러오기', value: 1, cls: 'pri' }, { label: '취소', value: 0 }] }).then(function (r) {
    if (!r.value) return;
    var d = cur.builtIn ? API.factoryLayout() : API.defaultLayout(); d.id = cur.id; d.name = $('edName').value; delete d.builtIn;
    loadIntoCanvas(d); syncMirrorUI(); fitView(); changed();
  });
};

// ---------------------------------------------------------------- 건설 단계 · 폐허 보수
function openBuild(o) {
  bopts = o; emode = o.mode; bteam = o.team; budget = o.budget;
  root.classList.remove('hide'); window.__SF_UI_OPEN = true;
  mgr.classList.add('hide'); main.classList.remove('hide'); main.classList.add('bmode');
  var L = deep(o.base); L.mirror = false; L.id = '__build'; L.name = o.title;
  if (emode === 'repair') L.blocks.forEach(function (b) { if (b.h0 === undefined) b.h0 = b.hp; });
  cur = L;
  ensureCanvas(); sizeCanvas();
  loadIntoCanvas(L); syncMirrorUI(); fitView();
  undoS = [snapshot()]; redoS = []; dirty = false;
  $('bTitle').textContent = o.title; $('bTitle').style.color = TEAMC[bteam];
  $('bLoadDef').classList.toggle('hide', emode !== 'build');
  $('bRepairAll').classList.toggle('hide', emode !== 'repair');
  buildPalette(); updateStatus(); updateProps();
  endAt = performance.now() + o.seconds * 1000;
  clearInterval(timerId); timerId = setInterval(tickTimer, 200); tickTimer();
  toast(o.title + ' — ' + o.seconds + '초 · 예산 ' + budget + (emode === 'repair' ? ' · 부서진 블록을 고치거나 새로 놓으세요' : ' · 내 진영에 성을 지으세요'), 3500);
}
function tickTimer() {
  var left = Math.max(0, (endAt - performance.now()) / 1000);
  $('bTime').textContent = Math.ceil(left); $('bTime').className = left <= 10 ? 'warn' : '';
  if (left <= 0) finishBuild();
}
function finishBuild() {
  if (!inBuild()) return;
  clearInterval(timerId); timerId = null;
  stopPlacing(); cv.discardActiveObject();
  var L = serialize();
  L.blocks.forEach(function (b) { delete b.h0; delete b.n; });
  ['catapults', 'rams'].forEach(function (k) { L[k].forEach(function (q) { delete q.n; }); });
  L.mirror = false;
  main.classList.remove('bmode'); root.classList.add('hide');
  emode = 'layout';
  var done = bopts.onDone; bopts = null;
  if (done) done(L);
}
$('bDone').onclick = finishBuild;
$('bRepairAll').onclick = function () { repairObjs(cv.getObjects().filter(function (o) { return isOwn(o); })); };
$('bClearMine').onclick = function () {
  cv.discardActiveObject();
  cv.getObjects().filter(function (o) { return o.kind === 'block' && isOwn(o); }).forEach(function (o) { cv.remove(o); });
  cv.requestRenderAll(); changed(); toast('내 블록을 모두 치웠어요 (Ctrl+Z로 되돌리기)');
};
$('bLoadDef').onclick = function () {
  var d = API.defaultLayout(), E = API.expandLayout(d), t = bteam;
  cv.discardActiveObject();
  cv.getObjects().filter(function (o) { return (o.kind === 'block' || SIEGE[o.kind]) && isOwn(o); }).forEach(function (o) { cv.remove(o); });
  E.blocks.forEach(function (b) { if ((b.x < W / 2 ? 0 : 1) === t) cv.add(makeBlockObj(b)); });
  E.catapults.concat([]).forEach(function (q) { if (q.team === t) cv.add(makeMarker('catapult', t, q.x, q.y)); });
  E.rams.forEach(function (q) { if (q.team === t) cv.add(makeMarker('ram', t, q.x, q.y)); });
  cv.getObjects().forEach(function (o) {
    if (o.team !== t || SIEGE[o.kind] || !o.kind || o.kind === 'block') return;
    var q = E[o.kind + 's'][t]; o.set({ left: q.x, top: q.y }); o.setCoords();
  });
  checkOverlaps(); cv.requestRenderAll(); changed();
};

// ---------------------------------------------------------------- 단축키
document.addEventListener('keydown', function (e) {
  if (root.classList.contains('hide') || modalOpen) return;
  if (main.classList.contains('hide')) { if (e.key === 'Escape') closeAll(); return; }
  var tg = e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA') { if (e.key === 'Enter') e.target.blur(); return; }
  var k = e.key, ctrl = e.ctrlKey || e.metaKey;
  if (k === ' ') { spaceDown = true; e.preventDefault(); return; }
  if (ctrl && (k === 'z' || k === 'Z')) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
  if (ctrl && (k === 'y' || k === 'Y')) { e.preventDefault(); redo(); return; }
  if (ctrl && (k === 'd' || k === 'D')) { e.preventDefault(); dupSel(); return; }
  if (ctrl && (k === 's' || k === 'S')) { e.preventDefault(); if (!inBuild()) save(false); return; }
  if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); delSel(); return; }
  if (k === 'Escape') { if (placing) stopPlacing(); else { cv.discardActiveObject(); cv.requestRenderAll(); } return; }
  if (k === 'r' || k === 'R') { rotateSel(); return; }
  if (k === '1') setMat('wood'); if (k === '2') setMat('stone'); if (k === '3') setMat('iron');
  var st = e.shiftKey ? U : SN;
  if (k === 'ArrowLeft') { e.preventDefault(); nudge(-st, 0); } if (k === 'ArrowRight') { e.preventDefault(); nudge(st, 0); }
  if (k === 'ArrowUp') { e.preventDefault(); nudge(0, -st); } if (k === 'ArrowDown') { e.preventDefault(); nudge(0, st); }
});
document.addEventListener('keyup', function (e) { if (e.key === ' ') spaceDown = false; });
})();
