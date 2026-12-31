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
  if (act === 'use') { reportStorage(API.setSel(id), '「' + L.name + '」 배경으로 플레이합니다'); showManager(); }
  else if (act === 'edit') {
    editLayout(id);
  } else if (act === 'reset') {
    modal({ title: '기본 배경 되돌리기', text: '고친 기본 배경을 처음 상태로 되돌립니다.', choices: [{ label: '되돌리기', value: 1, cls: 'danger' }, { label: '취소', value: 0 }] }).then(function (r) {
      if (r.value) { reportStorage(API.resetDefaultLayout(), '기본 배경을 처음 상태로 되돌렸어요'); showManager(); }
    });
  } else if (act === 'dup') {
    var d = deep(L); d.id = API.newId(); d.name = uniqueName(L.name + ' 복사본'); delete d.builtIn;
    reportStorage(API.saveUserLayout(d)); showManager();
  } else if (act === 'ren') {
    modal({ title: '이름 바꾸기', input: L.name, choices: [{ label: '바꾸기', value: 1, cls: 'pri' }, { label: '취소', value: 0 }] }).then(function (r) {
      if (r.value && r.input.trim()) { L.name = r.input.trim(); reportStorage(API.saveUserLayout(L)); showManager(); }
    });
  } else if (act === 'del') {
    modal({ title: '배경 삭제', text: '「' + L.name + '」을(를) 지울까요? 되돌릴 수 없어요.', choices: [{ label: '삭제', value: 1, cls: 'danger' }, { label: '취소', value: 0 }] }).then(function (r) {
      if (r.value) { reportStorage(API.deleteLayout(id)); showManager(); }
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
    reportStorage(API.saveUserLayout(L)); editLayout(L.id);
  });
};
$('mgrImport').onclick = function () {
  modal({ title: 'JSON 가져오기', text: '「JSON 복사」로 받아 둔 내용을 붙여 넣으세요.', textarea: '', choices: [{ label: '가져오기', value: 1, cls: 'pri' }, { label: '취소', value: 0 }] }).then(function (r) {
    if (!r.value) return;
    try {
      var L = JSON.parse(r.input);
      if (!API.validLayout(L)) throw new Error('bad');
      L.id = API.newId(); L.name = uniqueName(String(L.name || '가져온 배경')); delete L.builtIn;
      reportStorage(API.saveUserLayout(L), '「' + L.name + '」을(를) 가져왔어요'); showManager();
    } catch (e) { toast('배경 JSON이 아니에요. 내용을 다시 확인해 주세요', 3500); }
  });
};
$('mgrClose').onclick = closeAll;

