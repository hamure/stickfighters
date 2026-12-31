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

