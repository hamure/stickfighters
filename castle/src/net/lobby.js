// ---------------------------------------------------------------- 로비 창 (HTML)
(function () {
  var css = document.createElement('style');
  css.textContent = '#netUI{position:fixed;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;z-index:50;font-family:' + FONT + ',sans-serif}' +
    '#netUI.hide{display:none}#netBox{background:#15151b;border:4px solid #ffe23c;border-radius:18px;padding:26px 30px;width:min(560px,92vw);color:#fff;box-shadow:0 10px 40px #000}' +
    '#netBox h2{margin:0 0 6px;font-size:28px;color:#ffe23c}#netBox p{margin:6px 0;color:#ccc;font-size:15px;line-height:1.5}' +
    '#netBox .row{display:flex;gap:10px;margin:14px 0;align-items:center;flex-wrap:wrap}#netBox button{font:inherit;font-weight:800;font-size:17px;padding:10px 16px;border-radius:10px;border:0;cursor:pointer;background:#ffe23c;color:#111}' +
    '#netBox button.g{background:#3a3a46;color:#fff}#netBox input{font:inherit;font-size:22px;font-weight:800;letter-spacing:4px;width:170px;padding:8px 10px;border-radius:10px;border:2px solid #555;background:#0d0d10;color:#fff;text-transform:uppercase}' +
    '#netCode{font-size:44px;font-weight:900;letter-spacing:8px;color:#fff;background:#0d0d10;border-radius:12px;padding:6px 16px}#netMsg{min-height:22px;color:#9ae6ff!important;font-weight:700}#netMsg.err{color:#ff8a7a!important}';
  document.head.appendChild(css);
  var d = document.createElement('div'); d.id = 'netUI'; d.className = 'hide';
  d.innerHTML = '<div id="netBox"><h2>네트워크 대전</h2>' +
    '<p>방을 만든 사람이 <b>호스트(1P)</b>, 들어온 사람이 <b>2P</b>예요. 호스트가 모드·배경을 고르고, 2P는 자기 캐릭터를 ← → (또는 A D)로 골라요.</p>' +
    '<p>2인 대전 · 보스전/웨이브의 <b>2인 협동</b>에서 친구가 2P로 싸워요. (네트워크 중에는 건설·폐허 단계는 꺼져요)</p>' +
    '<div class="row"><button id="netHost">방 만들기</button><span id="netCode"></span><button id="netCopy" class="g">초대 링크 복사</button></div>' +
    '<div class="row"><input id="netIn" maxlength="8" placeholder="코드"><button id="netJoin">참가하기</button></div>' +
    '<p id="netMsg"></p><div class="row"><button id="netLeave" class="g">연결 끊기</button><button id="netClose" class="g">닫기</button></div>' +
    '<p style="font-size:13px;color:#888">연결 중개: PeerJS 공개 서버 · 회사 내부망에서는 막힐 수 있어요 · 같은 게임 주소(GitHub Pages)로 접속해야 해요</p></div>';
  document.body.appendChild(d);
  var $ = function (id) { return document.getElementById(id); };
  $('netHost').onclick = function () { hostRoom(); };
  $('netJoin').onclick = function () { joinRoom($('netIn').value); };
  $('netIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') joinRoom($('netIn').value); e.stopPropagation(); });
  $('netCopy').onclick = function () {
    if (!NET.code || NET.role !== 'host') return;
    var link = netInvite();
    (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { NET.msg = '초대 링크를 복사했어요: ' + link; netRender(); }, function () { NET.msg = '복사가 안 돼요. 이 링크를 보내 주세요: ' + link; netRender(); });
  };
  $('netLeave').onclick = function () { closeNet('연결을 끊었어요'); };
  $('netClose').onclick = function () { netCloseUI(); };
  // 링크로 들어오면 바로 참가
  var room = new URLSearchParams(location.search).get('room');
  if (room) setTimeout(function () { netOpenUI(); $('netIn').value = room; joinRoom(room); }, 900);
})();
function netOpenUI() { var d = document.getElementById('netUI'); if (!d) return; d.classList.remove('hide'); window.__SF_UI_OPEN = true; keys = {}; netRender(); }
function netCloseUI() { var d = document.getElementById('netUI'); if (!d) return; d.classList.add('hide'); window.__SF_UI_OPEN = false; keys = {}; }
function netRender() {
  var $ = function (id) { return document.getElementById(id); };
  if (!$('netMsg')) return;
  $('netCode').textContent = NET.role === 'host' && NET.code ? NET.code : '';
  $('netCopy').style.display = NET.role === 'host' && NET.code ? '' : 'none';
  $('netLeave').style.display = NET.role ? '' : 'none';
  $('netMsg').textContent = NET.msg || '';
  $('netMsg').className = NET.status === 'error' ? 'err' : '';
}
function netStatusLine() {
  if (netHost()) return '네트워크: 연결됨 (방 ' + NET.code + ') · 친구 = 2P' + (NET.ping ? ' · ' + NET.ping + 'ms' : '');
  if (NET.role === 'host') return '네트워크: 방 ' + NET.code + ' · 친구를 기다리는 중';
  return '';
}
window.__NET = NET;
