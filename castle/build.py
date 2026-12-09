import pathlib
root = pathlib.Path(__file__).parent
phaser = (root / 'node_modules/phaser/dist/phaser.min.js').read_text(encoding='utf-8')
fabricjs = (root / 'node_modules/fabric/dist/fabric.min.js').read_text(encoding='utf-8')
peerjs = (root / 'node_modules/peerjs/dist/peerjs.min.js').read_text(encoding='utf-8').replace('//# sourceMappingURL=peerjs.min.js.map', '')
voice = (root / 'src/voice.html').read_text(encoding='utf-8').strip()
game = (root / 'src/game.js').read_text(encoding='utf-8')
chars2 = (root / 'src/chars2.js').read_text(encoding='utf-8')
poses = (root / 'src/poses_add.txt').read_text(encoding='utf-8')
chars2 = chars2.replace('/* @@POSES@@ */', 'Object.assign(PO, {\n' + poses + '\n});')
assert '/*@@CHARS2@@*/' in game
game = game.replace('/*@@CHARS2@@*/', chars2)
game = game.replace('/*@@DEFENSE@@*/', (root / 'src/defense.js').read_text(encoding='utf-8'))
assert '/*@@NET@@*/' in game
game = game.replace('/*@@NET@@*/', (root / 'src/net.js').read_text(encoding='utf-8'))
editor = (root / 'src/editor.js').read_text(encoding='utf-8')
for t in (phaser, fabricjs, peerjs, game, editor):
    assert '</script' not in t

CSS = r'''
html,body{margin:0;height:100%;background:#0d0d10;overflow:hidden}
#wrap{position:fixed;inset:0;display:flex;align-items:center;justify-content:center}
canvas{display:block;outline:none;touch-action:none}
#ed{position:fixed;inset:0;z-index:10;background:#15151b;color:#eee;font:15px/1.45 'Black Han Sans','Malgun Gothic','맑은 고딕','Apple SD Gothic Neo','Noto Sans KR',sans-serif}
#ed *{box-sizing:border-box;min-width:0}
.hide{display:none!important}
#ed button{font:inherit;font-size:14px;color:#eee;background:#2a2a35;border:2px solid #3c3c4a;border-radius:9px;padding:7px 11px;cursor:pointer;min-height:38px;display:inline-flex;align-items:center;gap:6px}
#ed button:hover{border-color:#ffe23c}
#ed button:focus-visible,#ed input:focus-visible,#ed textarea:focus-visible{outline:3px solid #ffe23c;outline-offset:1px}
#ed button.pri{background:#ffe23c;color:#111;border-color:#ffe23c;font-weight:700}
#ed button.danger{background:#5a1a1a;border-color:#a33}
#ed button.on{border-color:#ffe23c;background:#3a3520}
#ed button:disabled{opacity:.4;cursor:default}
#ed kbd{font:12px monospace;background:#0006;border-radius:4px;padding:1px 4px;color:#bbb}
#ed input,#ed textarea{font:inherit;font-size:16px;color:#111;background:#fff;border:2px solid #3c3c4a;border-radius:8px;padding:6px 9px}
.dim{color:#aab;font-size:13px}
.warn{color:#ff8a6a}
/* 목록 */
#edMgr{height:100%;display:flex;flex-direction:column}
.mtop{display:flex;align-items:center;gap:10px;padding:16px 22px;background:#1d1d25;border-bottom:3px solid #ffe23c;flex-wrap:wrap}
.mtop h2{margin:0 auto 0 0;font-size:28px;color:#ffe23c}
.mnote{padding:10px 22px;color:#aab;font-size:13px}
#mgrList{flex:1;overflow:auto;padding:6px 22px 26px;display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:16px;align-content:start}
.card{background:#1f1f28;border:3px solid #33333f;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:6px}
.card.sel{border-color:#ffe23c}
.thumb{width:100%;height:auto;border-radius:8px;border:2px solid #000}
.cname{font-size:19px}
.tag{font-size:12px;background:#333;border-radius:6px;padding:2px 6px;color:#ccc;vertical-align:middle}
.tag.on{background:#ffe23c;color:#111}
.cmeta{color:#aab;font-size:13px}
.cbtn{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
/* 편집 */
#edMain{height:100%;display:grid;grid-template-rows:auto 1fr auto;grid-template-columns:210px 1fr 230px}
.etop{grid-column:1/4;display:flex;align-items:center;gap:8px;padding:10px 14px;background:#1d1d25;border-bottom:3px solid #ffe23c;flex-wrap:wrap}
.etop #edName{width:220px}
.etop .sp{flex:1}
.etop label.tg{display:inline-flex;align-items:center;gap:6px;background:#2a2a35;border:2px solid #3c3c4a;border-radius:9px;padding:6px 10px;cursor:pointer;min-height:38px}
.etop label.tg input{width:18px;height:18px;accent-color:#ffe23c}
aside{background:#1b1b22;padding:12px;overflow:auto}
aside h4{margin:4px 0 8px;color:#ffe23c;font-size:16px}
#palMat,#palShape,#palSiege{display:grid;gap:6px;margin-bottom:14px}
#palSiege button{justify-content:flex-start;width:100%}
#ed small{color:#ffe23c;font-size:12px;margin-left:auto}
#edMain.bmode .lonly{display:none!important}
#edMain:not(.bmode) .bonly{display:none!important}
.btitle{font-size:20px;margin-right:6px}
.bstat{font-size:16px;background:#0006;border-radius:8px;padding:6px 10px}
.bstat b{color:#ffe23c;font-size:20px}
.bstat b.warn{color:#ff6a4a}
#palMat button,#palShape button{justify-content:flex-start;width:100%}
#palMat i,#props i{display:inline-block;width:18px;height:18px;border:2px solid;border-radius:3px}
#palShape .sw{width:62px;height:30px;display:inline-flex;align-items:center;justify-content:center}
#palShape .sw i{display:block;border:2px solid;border-radius:2px;max-width:60px}
#props .row{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
#props label{display:flex;align-items:center;gap:6px;margin:8px 0;font-size:14px}
#props label input{width:80px}
#props .wide{width:100%;justify-content:center;margin-top:6px}
#stageWrap{position:relative;overflow:hidden;background:#2a2a33}
.ebot{grid-column:1/4;padding:8px 14px;background:#1d1d25;font-size:13px;display:flex;gap:16px;flex-wrap:wrap;justify-content:space-between}
#edHint{color:#aab}
#edToast{position:fixed;left:50%;bottom:70px;transform:translateX(-50%) translateY(20px);background:#ffe23c;color:#111;padding:10px 18px;border-radius:10px;font-weight:700;opacity:0;pointer-events:none;transition:.2s;z-index:30;max-width:90vw;text-align:center}
#edToast.on{opacity:1;transform:translateX(-50%)}
#edModal{position:fixed;inset:0;background:#000a;display:flex;align-items:center;justify-content:center;z-index:20}
.mbox{background:#1f1f28;border:3px solid #ffe23c;border-radius:14px;padding:20px;width:min(520px,92vw)}
.mbox h3{margin:0 0 10px;color:#ffe23c;font-size:22px}
.mbox p{color:#ccd;margin:0 0 12px}
.mbox input,.mbox textarea{width:100%;margin-bottom:12px}
.mbox textarea{height:160px;font:12px monospace}
.mbtns{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
@media (max-width:900px){#edMain{grid-template-columns:150px 1fr;grid-template-rows:auto 1fr auto auto}#props{grid-column:1/3}.etop #edName{width:140px}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
'''

EDITOR_HTML = '''
<div id="ed" class="hide">
  <div id="edMgr">
    <div class="mtop"><h2>배경 편집</h2>
      <button id="mgrNew" class="pri">+ 새 배경</button>
      <button id="mgrImport">JSON 가져오기</button>
      <button id="mgrClose">닫기 <kbd>Esc</kbd></button>
    </div>
    <div class="mnote">'기본' 배경도 직접 고칠 수 있어요. 「처음 상태로」를 누르면 원래 기본 배경으로 돌아가요. 만든 배경은 이 브라우저에 저장되니, 다른 PC로 옮길 때는 「JSON 복사」를 쓰세요.</div>
    <div id="mgrList"></div>
  </div>
  <div id="edMain" class="hide">
    <div class="etop">
      <button id="edBack" class="lonly">← 목록</button>
      <input id="edName" class="lonly" maxlength="30" aria-label="배경 이름">
      <button id="edSave" class="pri lonly">저장</button>
      <b id="bTitle" class="bonly btitle">1P 성 짓기</b>
      <span class="bonly bstat">남은 시간 <b id="bTime">60</b>초 · 예산 <b id="bMoney">0</b></span>
      <button id="edUndo">↶ 되돌리기</button>
      <button id="edRedo">↷ 다시</button>
      <label class="tg lonly"><input type="checkbox" id="edMirror"> 좌우 대칭</label>
      <span class="sp"></span>
      <button id="edFit">화면 맞춤</button>
      <button id="edReset" class="lonly">기본 배치 불러오기</button>
      <button id="edClear" class="danger lonly">블록 모두 지우기</button>
      <button id="edTest" class="pri lonly">▶ 테스트 플레이</button>
      <button id="bLoadDef" class="bonly">기본 성 불러오기</button>
      <button id="bRepairAll" class="bonly">모두 수리</button>
      <button id="bClearMine" class="bonly danger">내 블록 모두 치우기</button>
      <button id="bDone" class="bonly pri">완료 ▶</button>
    </div>
    <aside>
      <h4>재질</h4><div id="palMat"></div>
      <h4>블록 놓기</h4><div id="palShape"></div>
      <h4>공성 무기</h4><div id="palSiege"></div>
      <p class="dim">나무: 가볍고 잘 부서짐<br>돌: 무겁고 튼튼함<br>쇠: 아주 튼튼함</p>
    </aside>
    <div id="stageWrap"><canvas id="fc"></canvas></div>
    <aside id="props"></aside>
    <div class="ebot"><span id="edStat"></span><span id="edHint"></span></div>
  </div>
  <div id="edModal" class="hide"></div>
  <div id="edToast"></div>
</div>
'''

html = f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>스틱파이터즈 : 캐슬 브레이크</title>
<style>{CSS}</style>
</head>
<body>
<div id="wrap"></div>
{EDITOR_HTML}
<!-- Phaser 3.80.1 (MIT), Fabric.js 5.3.0 (MIT), PeerJS 1.5.4 (MIT) 내장 -->
<script>{phaser}</script>
<script>{fabricjs}</script>
<script>{peerjs}</script>
{voice}
<script>
{game}
</script>
<script>
{editor}
</script>
</body>
</html>
'''
out = root / 'out' / '스틱파이터즈_캐슬브레이크_물리프로토타입.html'
out.write_text(html, encoding='utf-8')
print(out, len(html))
