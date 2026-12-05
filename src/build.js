const fs = require('fs');
let src = fs.readFileSync('original.html', 'utf8');
const net = fs.readFileSync('net.js', 'utf8');
function rep(a, b) { const n = src.split(a).length - 1; if (n !== 1) { console.error('expected 1 got ' + n + ': ' + a.slice(0, 80)); process.exit(1); } src = src.split(a).join(b); }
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
rep("<title>스틱파이터즈</title>", "<title>스틱파이터즈 (온라인)</title>")
rep("aria-label=\"2인용 대전격투 게임 화면\"", "aria-label=\"2인용 대전격투 게임 화면 (온라인 대전 지원)\"")
fs.writeFileSync(process.argv[2], src); console.log('ok', src.length);
