// 원본 게임(src/original.html) + 온라인 코드(src/net.js) → 온라인 버전(index.html)
// 사용법: node src/build.js [출력 파일]   (기본: 저장소 맨 위의 index.html)
require('../../tools/parts.cjs');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ORIG = path.join(__dirname, 'original.html'), NETJS = path.join(__dirname, 'net.js');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
let src = fs.readFileSync(ORIG, 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n');
let net = fs.readFileSync(NETJS, 'utf8').replace(/\r\n/g, '\n');
if (src.indexOf('var NET_VER') >= 0) { console.error('이 파일은 이미 온라인 버전이에요. 온라인 기능을 넣기 전의 원본 HTML을 주세요.'); process.exit(2); }
// 원본+온라인 코드 내용으로 버전 번호를 자동으로 만든다 → 다른 빌드끼리는 접속할 때 "버전이 달라요"로 막힘
const ver = crypto.createHash('sha1').update(src).update(net).digest('hex').slice(0, 8);
net = net.replace("var NET_VER = 'sf-online-1'", "var NET_VER = 'sf-online-" + ver + "'");
const failed = [];
function rep(a, b, optional) {
  const n = src.split(a).length - 1;
  if (n !== 1) { if (!optional) failed.push((n === 0 ? '못 찾음' : n + '군데 있음') + ': ' + a.split('\n')[0].trim().slice(0, 90)); return; }
  src = src.split(a).join(b);
}
// deterministic randomness during simulation
rep("function rnd(a, b) { return a + Math.random() * (b - a); }",
    "var simRng = null;\nfunction rnd(a, b) { return a + (simRng ? simRng() : Math.random()) * (b - a); }")
rep("if (Math.random() < 0.65) game.parts.push", "if (rnd(0, 1) < 0.65) game.parts.push")
rep("var kind = Math.random() < 0.5 ? 'rifle' : 'giant';", "var kind = rnd(0, 1) < 0.5 ? 'rifle' : 'giant';")

// input overrides during online lockstep
rep("function rvPressed(p) { var c1",
    "function rvPressed(p) { if (NET.lock) return !!(NET.cur[p] & 256); var c1")
rep("function startPressed() {\n  return",
    "function startPressed() {\n  if (NET.lock) return !!((NET.cur[0] | NET.cur[1]) & 512) || INP[0].pl || INP[1].pl;\n  return")
rep("window.addEventListener('keydown', function (e) {\n  initAudio();",
    "window.addEventListener('keydown', function (e) {\n  initAudio();\n  if (netCodeKey(e)) return;")
rep("if (game.mode !== 'menu' && game.mode !== 'select') sysLatch.Click = true;",
    "if (game.mode !== 'menu' && game.mode !== 'select' && game.mode !== 'online' && game.mode !== 'oselect') sysLatch.Click = true;")

// frame(): no local polling in lockstep, new modes
rep("function frame() {\n  game.frame++;\n  pollInput();",
    "function frame() {\n  game.frame++;\n  if (!NET.lock) pollInput();")
rep("    case 'select':\n      selectFrame();\n      break;",
    "    case 'select':\n      selectFrame();\n      break;\n    case 'online':\n      onlineFrame();\n      break;\n    case 'oselect':\n      oselectFrame();\n      break;")
rep("function openSelect() {\n", "function openSelect() {\n  if (NET.on) { netOpenSelect(); return; }\n")

// menu: three buttons
rep("var MENU_BTNS = [[660, 640, 600, 120], [710, 800, 500, 96]];",
    "var MENU_BTNS = [[660, 596, 600, 112], [660, 724, 600, 100], [710, 840, 500, 80]];")
rep(`  var labels = ['시작하기', '키 설정'];
  for (var i = 0; i < 2; i++) {
    var r = MENU_BTNS[i], on = game.menuSel === i, pul = on ? Math.sin(t / 6) * 4 : 0;
    ctx.fillStyle = i === 0 ? (on ? '#ff7a2a' : '#c4520f') : (on ? '#3a4a8a' : '#2c2e3c');`,
`  var labels = ['시작하기 (한 컴퓨터 2인)', '온라인 대전', '키 설정'];
  for (var i = 0; i < 3; i++) {
    var r = MENU_BTNS[i], on = game.menuSel === i, pul = on ? Math.sin(t / 6) * 4 : 0;
    ctx.fillStyle = i === 0 ? (on ? '#ff7a2a' : '#c4520f') : i === 1 ? (on ? '#2f6fe0' : '#1e4a9a') : (on ? '#3a4a8a' : '#2c2e3c');`)
rep("ctx.font = '900 ' + (i === 0 ? 60 : 46) + 'px ' + FONT;",
    "ctx.font = '900 ' + (i === 0 ? 50 : i === 1 ? 54 : 40) + 'px ' + FONT;")
rep(`  if (sysPressed('ArrowUp') || sysPressed('KeyW') || sysPressed('ArrowDown') || sysPressed('KeyS')) { game.menuSel = 1 - game.menuSel; sfx('tick'); }
  var act = -1;
  if (c) { if (inRect(c, MENU_BTNS[0])) act = 0; else if (inRect(c, MENU_BTNS[1])) act = 1; }`,
`  if (sysPressed('ArrowUp') || sysPressed('KeyW')) { game.menuSel = (game.menuSel + 2) % 3; sfx('tick'); }
  if (sysPressed('ArrowDown') || sysPressed('KeyS')) { game.menuSel = (game.menuSel + 1) % 3; sfx('tick'); }
  var act = -1;
  if (c) for (var bi = 0; bi < 3; bi++) if (inRect(c, MENU_BTNS[bi])) act = bi;`)
rep(`  if (sysPressed('Tab')) act = 1;
  if (act === 0) { sfx('select'); openSelect(); }
  else if (act === 1) { sfx('select'); openKeys('menu'); }`,
`  if (sysPressed('Tab')) act = 2;
  if (act === 0) { sfx('select'); openSelect(); }
  else if (act === 1) { sfx('select'); netOpenLobby(); }
  else if (act === 2) { sfx('select'); openKeys('menu'); }`)

// select screen texts for online
rep("outlinedText('플레이어' + (p + 1), cx, 100, 90,",
    "outlinedText('플레이어' + (p + 1) + (NET.on ? (p === NET.me ? ' · 나' : ' · 상대') : ''), cx, 100, 90,")
rep(`    ctx.fillText(keyLabel(b.left) + ' ' + keyLabel(b.right) + ' 이동  ·  ' + keyLabel(b.up) + ' 선택  ·  ' + keyLabel(b.down) + ' 취소  ·  클릭도 가능', cx, 940);`,
`    if (NET.on) ctx.fillText(p === NET.me ? '← → 이동  ·  ↑ 또는 약공격 선택  ·  ↓ 또는 강공격 취소  ·  클릭도 가능' : (c.done ? '상대가 선택을 마쳤어요' : '상대가 고르는 중' + netDots(t)), cx, 940);
    else ctx.fillText(keyLabel(b.left) + ' ' + keyLabel(b.right) + ' 이동  ·  ' + keyLabel(b.up) + ' 선택  ·  ' + keyLabel(b.down) + ' 취소  ·  클릭도 가능', cx, 940);`)
rep("ctx.fillText('같은 캐릭터는 고를 수 없어요  ·  Esc: 처음 화면', W / 2, 1040);",
    "ctx.fillText(NET.on ? '온라인 대전  ·  같은 캐릭터는 고를 수 없어요  ·  핑 ' + netPingText() + '  ·  Esc: 나가기' : '같은 캐릭터는 고를 수 없어요  ·  Esc: 처음 화면', W / 2, 1040);")
rep("outlinedText(left + '초 뒤 캐릭터 선택으로 이동    Enter: 바로 가기    Esc: 처음 화면',",
    "outlinedText(left + '초 뒤 캐릭터 선택으로 이동    Enter: 바로 가기    Esc: ' + (NET.on ? '나가기' : '처음 화면'),")

// render
rep("  else if (m === 'select') { drawSelect(); }",
    "  else if (m === 'select' || m === 'oselect') { drawSelect(); }\n  else if (m === 'online') { drawOnline(); }")
rep("  if (game.mode === 'pause') drawPause();",
    "  if (game.mode === 'pause') drawPause();\n  if (NET.on) netDrawOverlay();")

// loop
rep("var n = 0; while (acc >= STEP && n < 5) { frame(); acc -= STEP; n++; }",
    "var n = 0; while (acc >= STEP && n < 5) { if (NET.lock) netTick(); else frame(); acc -= STEP; n++; }\n  if (NET.connected && performance.now() - NET.lastMsg > 10000) netLost('상대의 응답이 없어요. 연결이 끊긴 것 같아요.');")

// insert online module before the main loop
rep("var last = performance.now(), acc = 0, STEP = 1000 / 60;",
    net + "\nvar last = performance.now(), acc = 0, STEP = 1000 / 60;")
rep("window.__game = game;", "window.__game = game; window.__net = NET;")
rep("<title>스틱파이터즈</title>", "<title>스틱파이터즈 (온라인)</title>", true)
rep("aria-label=\"2인용 대전격투 게임 화면\"", "aria-label=\"2인용 대전격투 게임 화면 (온라인 대전 지원)\"", true)

if (failed.length) {
  console.error('온라인 기능을 붙일 자리를 찾지 못했어요 (' + failed.length + '곳). 원본 코드의 해당 부분이 바뀐 것 같아요:');
  failed.forEach(function (f) { console.error('  - ' + f); });
  process.exit(3);
}
// 스크립트 문법 검사
const scripts = src.split('<script>').slice(1).map(function (x) { return x.split('</script>')[0]; });
const main = scripts.reduce(function (a, b) { return b.length > a.length && b.indexOf('var NET_VER') >= 0 ? b : a; }, '');
if (!main) throw Error("온라인 스크립트 누락");
try { new Function(main); } catch (e) { console.error('만들어진 게임 코드에 문법 오류가 있어요: ' + e.message); process.exit(4); }
// 시뮬레이션에서 Math.random을 직접 쓰면 두 화면이 어긋날 수 있다 (자동 보정은 되지만 알려 준다)
const known = ['(simRng ? simRng() : Math.random())', 'd[i] = Math.random() * 2 - 1', 's.start(t, Math.random() * 0.4)', 'NET_CODECH[Math.floor(Math.random()', 'Math.floor(Math.random() * 4294967295)'];
main.split('\n').forEach(function (line, i) {
  if (line.indexOf('Math.random') < 0) return;
  if (known.some(function (k) { return line.indexOf(k) >= 0; })) return;
  console.warn('주의: Math.random을 직접 쓰는 줄이 있어요 (온라인에서 화면이 어긋날 수 있음, 가능하면 rnd()로): ' + line.trim().slice(0, 100));
});
fs.writeFileSync(OUT, src);
console.log('완료: ' + path.basename(OUT) + ' (' + Math.round(src.length / 1024) + 'KB, 버전 sf-online-' + ver + ')');
