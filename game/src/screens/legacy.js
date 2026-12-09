// 메뉴·캐릭터 선택·키 설정·결과 화면 (v1 화면을 Phaser Graphics/Text 로 그린다)
import { ctx, rrect, outlinedText } from '../gfx/ctx.js';
import { audio, sfx, voice } from '../core/audio.js';
import { game } from '../game/state.js';
import { ACTIONS, ALT, BIND, DEFAULT_ALT, DEFAULT_BIND, INP, SLOT, bindLine, captureNextKey, clearSys, keyLabel, rebuildKeymap, resetBind, saveBind, slotObj, sysPressed, PAD, PAD_ACTIONS, PADINFO, padName, setPadButton, resetPad, captureNextPad, cancelPadCapture } from '../core/controls.js';
import { clone, inRect, lerp, rnd } from '../core/util.js';
import { FONT, H, W } from '../core/const.js';
import { AI_LV, plabel } from '../game/ai.js';
import { CHARS, CINFO, DEFS } from '../data/characters.js';
import { drawFigureAt, drawFigurePose } from '../draw/hud.js';
import { PO, lerpPose } from '../data/poses.js';
import { drawNotesBox, drawNotesOverlay, notesFrame } from './patchnotes.js';
import { openVsel } from './vbattle.js';
import { cyclePal, drawPalHint } from './fun.js';
import { drawToasts } from '../draw/fun.js';

export var KEYBTN = [1530, 30, 360, 74];
export var KB_ROW0 = 260, KB_DY = 66, KB_COLX = [380, 730, 1130, 1480], KB_W = 330, KB_H = 54;
export var KB_BTNS = { reset: [370, 900, 380, 70], pad: [770, 900, 380, 70], back: [1170, 900, 380, 70] };
var PB_COLX = [640, 1060], PB_W = 380, PB_ROW0 = 330, PB_DY = 74, PB_H = 60;   // 패드 설정 칸
export function openKeys(from) { game.keysFrom = from; game.mode = 'keys'; game.kb = { row: 0, col: 0, binding: false, msg: '', pad: false }; clearSys(); }
export function assignKey(row, col, code) {
  var act = ACTIONS[row][0], tgt = slotObj(col), old = tgt[act], msg = '';
  if (code) for (var c = 0; c < 4; c++) { var o = slotObj(c); for (var a in o) {
    if (o[a] === code && !(c === col && a === act)) { o[a] = old; msg = '플레이어' + (SLOT[c][0] + 1) + ' ' + ACTIONS.filter(function (x) { return x[0] === a; })[0][1] + ' 키와 서로 바꿨어요'; }
  } }
  if (!code && SLOT[col][1] === 'b') { game.kb.msg = '기본 키는 비울 수 없어요 (보조 칸만 Delete로 비울 수 있어요)'; return; }
  tgt[act] = code; rebuildKeymap(); saveBind(); sfx('select');
  game.kb.msg = msg || (code ? '' : '보조 키를 비웠어요');
}
export function keysFrame() {
  var kb = game.kb, c = game.click;
  if (kb.pad) { padKeysFrame(kb, c); return; }
  if (c && inRect(c, KB_BTNS.pad)) { kb.pad = true; kb.row = 0; kb.col = 0; kb.binding = false; kb.msg = ''; sfx('select'); return; }
  if (!kb.binding && sysPressed('KeyP')) { kb.pad = true; kb.row = 0; kb.col = 0; kb.msg = ''; sfx('select'); return; }
  if (kb.binding && !kb.capturing) {
    kb.capturing = true;
    var row0 = kb.row, col0 = kb.col;
    captureNextKey(function (code) { kb.capturing = false; kb.binding = false; if (code === 'Delete') assignKey(row0, col0, null); else if (code !== 'Escape') assignKey(row0, col0, code); });
  }
  if (c) {
    for (var r = 0; r < ACTIONS.length; r++) for (var col = 0; col < 4; col++)
      if (inRect(c, [KB_COLX[col], KB_ROW0 + r * KB_DY, KB_W, KB_H])) { kb.row = r; kb.col = col; kb.binding = true; kb.msg = ''; sfx('tick'); }
    if (inRect(c, KB_BTNS.reset)) { resetBind(); kb.msg = '기본값으로 되돌렸어요'; sfx('select'); }
    if (inRect(c, KB_BTNS.back)) { closeKeys(); return; }
  }
  if (kb.binding) return;
  if (sysPressed('ArrowUp')) kb.row = (kb.row + ACTIONS.length - 1) % ACTIONS.length;
  if (sysPressed('ArrowDown')) kb.row = (kb.row + 1) % ACTIONS.length;
  if (sysPressed('ArrowLeft')) kb.col = (kb.col + 3) % 4;
  if (sysPressed('ArrowRight')) kb.col = (kb.col + 1) % 4;
  if (sysPressed('Enter') || sysPressed('NumpadEnter')) { kb.binding = true; kb.msg = ''; }
  if (sysPressed('Backspace')) { resetBind(); kb.msg = '기본값으로 되돌렸어요'; }
  if (sysPressed('Escape') || sysPressed('Tab')) closeKeys();
}
// ── 패드 설정 화면 ──
function padKeysFrame(kb, c) {
  var N = PAD_ACTIONS.length;
  if (kb.binding && !kb.capturing) {
    kb.capturing = true; var row0 = kb.row, col0 = kb.col;
    if (!PADINFO[col0]) { kb.binding = false; kb.capturing = false; kb.msg = '플레이어' + (col0 + 1) + ' 패드가 연결되지 않았어요 (블루투스 연결 후 아무 버튼이나 눌러 주세요)'; return; }
    captureNextPad(col0, function (btn) {
      kb.capturing = false; kb.binding = false;
      var sw = setPadButton(col0, PAD_ACTIONS[row0][0], btn); sfx('select');
      kb.msg = padName(btn) + ' 버튼으로 정했어요' + (sw ? ' (' + PAD_ACTIONS.filter(function (x) { return x[0] === sw; })[0][1] + '과 서로 바꿨어요)' : '');
    });
  }
  if (kb.binding) { if (sysPressed('Escape')) { cancelPadCapture(); kb.binding = false; kb.capturing = false; kb.msg = '취소했어요'; } return; }
  if (c) {
    for (var r = 0; r < N; r++) for (var col = 0; col < 2; col++)
      if (inRect(c, [PB_COLX[col], PB_ROW0 + r * PB_DY, PB_W, PB_H])) { kb.row = r; kb.col = col; kb.binding = true; kb.msg = ''; sfx('tick'); }
    if (inRect(c, KB_BTNS.reset)) { resetPad(); kb.msg = '프로컨 기본 배치로 되돌렸어요'; sfx('select'); }
    if (inRect(c, KB_BTNS.pad)) { kb.pad = false; kb.row = 0; kb.col = 0; kb.msg = ''; sfx('select'); return; }
    if (inRect(c, KB_BTNS.back)) { closeKeys(); return; }
  }
  if (kb.binding) return;
  if (sysPressed('ArrowUp')) kb.row = (kb.row + N - 1) % N;
  if (sysPressed('ArrowDown')) kb.row = (kb.row + 1) % N;
  if (sysPressed('ArrowLeft') || sysPressed('ArrowRight')) kb.col = 1 - kb.col;
  if (sysPressed('Enter') || sysPressed('NumpadEnter')) { kb.binding = true; kb.msg = ''; }
  if (sysPressed('Backspace')) { resetPad(); kb.msg = '프로컨 기본 배치로 되돌렸어요'; }
  if (sysPressed('KeyP')) { kb.pad = false; kb.row = 0; kb.col = 0; kb.msg = ''; }
  else if (sysPressed('Escape') || sysPressed('Tab')) closeKeys();
}
function drawPadKeys(kb) {
  var N = PAD_ACTIONS.length;
  [0, 1].forEach(function (p) {
    var cx = PB_COLX[p] + PB_W / 2, info = PADINFO[p];
    ctx.font = '900 42px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = p ? '#d0d0d8' : '#ff9a3a'; ctx.fillText('🎮 플레이어' + (p + 1), cx, 196);
    ctx.font = '700 22px ' + FONT; ctx.fillStyle = info ? '#7ee08a' : '#8a8c9c';
    var nm = info ? (/pro controller|057e/i.test(info.id) ? '프로컨 연결됨' : '연결됨: ' + info.id.replace(/\(.*\)/, '').slice(0, 26)) : '연결 안 됨';
    ctx.fillText(nm, cx, 240);
    if (info && info.down.length) { ctx.fillStyle = '#ffe23c'; ctx.fillText('누르는 중: ' + info.down.map(padName).join(' · '), cx, 274); }
  });
  for (var r = 0; r < N; r++) {
    var y = PB_ROW0 + r * PB_DY;
    ctx.font = '700 32px ' + FONT; ctx.textAlign = 'right'; ctx.fillStyle = '#e6e6ee'; ctx.fillText(PAD_ACTIONS[r][1], PB_COLX[0] - 28, y + PB_H / 2);
    for (var col = 0; col < 2; col++) {
      var x = PB_COLX[col], sel = kb.row === r && kb.col === col, bi = PAD[col][PAD_ACTIONS[r][0]];
      var live = PADINFO[col] && PADINFO[col].down.indexOf(bi) >= 0;
      ctx.fillStyle = sel ? (kb.binding ? (Math.floor(game.frame / 12) % 2 ? '#ffe23c' : '#ffb000') : '#3a4a8a') : live ? '#2a6a3a' : '#2c2e3c';
      rrect(x, y, PB_W, PB_H, 10); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = sel ? '#ffe23c' : '#4a4c5c'; ctx.stroke();
      ctx.font = '900 30px ' + FONT; ctx.textAlign = 'center';
      ctx.fillStyle = sel && kb.binding ? '#1b1c26' : '#fff';
      ctx.fillText(sel && kb.binding ? '패드 버튼을 누르세요' : padName(bi), x + PB_W / 2, y + PB_H / 2 + 1);
    }
  }
  ctx.font = '700 26px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = '#9a9cac';
  ctx.fillText('이동은 왼쪽 스틱이나 십자키 · + = 시작/일시정지 · − = 뒤로 · 메뉴에서는 A = 선택, B = 뒤로', W / 2, 800);
}

export function closeKeys() { game.mode = game.keysFrom || 'menu'; game.t = 0; clearSys(); }
export function drawKeys() {
  var kb = game.kb;
  ctx.fillStyle = '#1b1c26'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e15f14'; ctx.fillRect(0, 0, W, 14);
  outlinedText(kb.pad ? '패드 설정' : '키 설정', W / 2, 110, 84, '#fff', '#c01e00', 'center');
  if (kb.pad) { drawPadKeys(kb); drawKbButtons(kb); return; }
  ctx.font = '900 46px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff9a3a'; ctx.fillText('플레이어1', (KB_COLX[0] + KB_COLX[1] + KB_W) / 2, 190);
  ctx.fillStyle = '#d0d0d8'; ctx.fillText('플레이어2', (KB_COLX[2] + KB_COLX[3] + KB_W) / 2, 190);
  ctx.font = '700 28px ' + FONT; ctx.fillStyle = '#9a9cac';
  for (var hc = 0; hc < 4; hc++) ctx.fillText(hc % 2 ? '보조 키' : '기본 키', KB_COLX[hc] + KB_W / 2, 236);
  for (var r = 0; r < ACTIONS.length; r++) {
    var y = KB_ROW0 + r * KB_DY;
    ctx.font = '700 32px ' + FONT; ctx.textAlign = 'right'; ctx.fillStyle = '#e6e6ee'; ctx.fillText(ACTIONS[r][1], KB_COLX[0] - 24, y + KB_H / 2);
    for (var col = 0; col < 4; col++) {
      var x = KB_COLX[col], sel = kb.row === r && kb.col === col;
      ctx.fillStyle = sel ? (kb.binding ? (Math.floor(game.frame / 12) % 2 ? '#ffe23c' : '#ffb000') : '#3a4a8a') : '#2c2e3c';
      rrect(x, y, KB_W, KB_H, 10); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = sel ? '#ffe23c' : '#4a4c5c'; ctx.stroke();
      ctx.font = '900 30px ' + FONT; ctx.textAlign = 'center';
      ctx.fillStyle = sel && kb.binding ? '#1b1c26' : '#fff';
      var kv = slotObj(col)[ACTIONS[r][0]];
      ctx.fillStyle = sel && kb.binding ? '#1b1c26' : kv ? '#fff' : '#6a6c7c';
      ctx.fillText(sel && kb.binding ? '키를 누르세요' : kv ? keyLabel(kv) : '없음', x + KB_W / 2, y + KB_H / 2 + 1);
    }
  }
  drawKbButtons(kb);
}
function drawKbButtons(kb) {
  [['reset', '기본값으로 되돌리기', '#4a4c5c'], ['pad', kb.pad ? '⌨ 키보드 설정' : '🎮 패드 설정', '#2a6aa0'], ['back', '저장하고 돌아가기', '#e15f14']].forEach(function (b) {
    var rr = KB_BTNS[b[0]]; ctx.fillStyle = b[2]; rrect(rr[0], rr[1], rr[2], rr[3], 12); ctx.fill();
    ctx.font = '900 34px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(b[1], rr[0] + rr[2] / 2, rr[1] + rr[3] / 2 + 1);
  });
  ctx.font = '700 28px ' + FONT; ctx.fillStyle = '#ffe23c'; ctx.fillText(kb.msg || '', W / 2, 870);
  ctx.fillStyle = '#9a9cac';
  if (kb.pad) {
    ctx.fillText('칸을 고르고 Enter(또는 패드 A) → 쓰고 싶은 패드 버튼 누르기 · 겹치면 서로 바뀜 · Esc 취소', W / 2, 1010);
    ctx.fillText('Backspace: 프로컨 기본 배치 · P: 키보드 설정으로 · Esc/Tab: 저장하고 돌아가기', W / 2, 1050);
  } else {
    ctx.fillText('칸을 클릭하거나 방향키로 고른 뒤 Enter → 원하는 키 입력 · 보조 칸은 Delete로 비우기 · Esc 취소 · 겹치면 서로 바뀜', W / 2, 1010);
    ctx.fillText('Backspace: 기본값 · P: 패드 설정 · Esc 또는 Tab: 저장하고 돌아가기 · 설정은 이 브라우저에 저장돼요', W / 2, 1050);
  }
}
export var DIFF_BTN = function (i) { return [460, 205 + i * 120, 1000, 104]; };
export function diffFrame() {
  game.t++;
  if (sysPressed('Escape')) { game.mode = 'menu'; game.t = 0; return; }
  if (sysPressed('ArrowUp') || sysPressed('KeyW')) { game.diffSel = (game.diffSel + AI_LV.length - 1) % AI_LV.length; sfx('tick'); }
  if (sysPressed('ArrowDown') || sysPressed('KeyS')) { game.diffSel = (game.diffSel + 1) % AI_LV.length; sfx('tick'); }
  var act = -1;
  if (game.click) for (var i = 0; i < AI_LV.length; i++) if (inRect(game.click, DIFF_BTN(i))) act = i;
  if (sysPressed('Enter') || sysPressed('NumpadEnter') || sysPressed('Space') || INP[0].pl) act = game.diffSel;
  if (act >= 0) { game.aiLv = act; game.diffSel = act; game.ai = true; game.waveMode = false; sfx('select'); openSelect(); }
}
export function drawDiff() {
  var t = game.t;
  ctx.fillStyle = '#16171f'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 30;
  for (var s2 = -H; s2 < W; s2 += 100) { ctx.beginPath(); ctx.moveTo(s2 + (t * 2) % 100, H); ctx.lineTo(s2 + H + (t * 2) % 100, 0); ctx.stroke(); }
  outlinedText('AI 난이도 선택', W / 2, 120, 96, '#ffffff', '#e15f14', 'center');
  for (var i = 0; i < AI_LV.length; i++) {
    var r = DIFF_BTN(i), L = AI_LV[i], on = game.diffSel === i, pul = on ? Math.sin(t / 6) * 3 : 0;
    ctx.fillStyle = on ? '#2c3460' : '#24263a'; rrect(r[0] - pul, r[1] - pul, r[2] + pul * 2, r[3] + pul * 2, 18); ctx.fill();
    ctx.lineWidth = on ? 7 : 3; ctx.strokeStyle = on ? '#ffe23c' : '#3a3c4c'; ctx.stroke();
    ctx.fillStyle = L.col; rrect(r[0] + 18, r[1] + 18, 16, r[3] - 36, 8); ctx.fill();
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.font = '900 50px ' + FONT; ctx.fillStyle = L.col; ctx.fillText(L.name, r[0] + 60, r[1] + r[3] / 2 + 2);
    ctx.font = '700 32px ' + FONT; ctx.fillStyle = '#e6e6ee'; ctx.fillText(L.desc, r[0] + 300, r[1] + r[3] / 2 + 2);
  }
  ctx.font = '700 28px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('↑↓ 로 고르고 Enter (또는 약공격) · 마우스로 눌러도 돼요 · Esc: 처음 화면', W / 2, 1010);
}
export function splitBG(t, k) {
  var sh = Math.sin(t / 30) * 40;
  ctx.fillStyle = '#e15f14'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1060 + sh, 0); ctx.lineTo(860 + sh, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#26283a'; ctx.beginPath(); ctx.moveTo(1060 + sh, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(860 + sh, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 24;
  var off = (t * 6) % 90;
  for (var s = -H; s < W; s += 90) { ctx.beginPath(); ctx.moveTo(s + off, H); ctx.lineTo(s + H + off, 0); ctx.stroke(); }
  ctx.strokeStyle = '#fff2c8'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(1060 + sh, 0); ctx.lineTo(860 + sh, H); ctx.stroke();
}
// 메뉴 단추: 1줄 큰 단추 · 2~3줄 대전 모드 3개씩 · 4줄 편집·업적·설정 4개
export var MENU_BTNS = [[330, 566, 620, 80],
  [340, 658, 400, 68], [760, 658, 400, 68], [1180, 658, 400, 68],
  [340, 738, 400, 68], [760, 738, 400, 68], [1180, 738, 400, 68],
  [336, 822, 300, 58], [652, 822, 300, 58], [968, 822, 300, 58], [1284, 822, 300, 58],
  [970, 566, 620, 80]];
var MENU_N = 12;
var MENU_LABELS = ['1인 모드 (AI 대전)', '2인 모드', '웨이브 모드', '👑 보스전', '🚗 탈것 대전', '🏁 탈것 레이스', '🎯 미션', '배경 편집', '캐릭터 편집', '🏆 업적', '⚙ 설정', '🌐 네트워크 대전'];
var MENU_COLS = [['#ff7a2a', '#c4520f'], ['#2a9a4a', '#1e6a34'], ['#c03a3a', '#7a2020'], ['#8a3ad0', '#4a1e7a'], ['#e8a01e', '#8a5a0a'], ['#1e9ad0', '#145a7a'], ['#d0501e', '#7a2e10'], ['#1aa08a', '#145a50'], ['#8a4ae0', '#4a2a7a'], ['#b8860b', '#6a4e08'], ['#3a4a8a', '#2c2e3c'], ['#2a6ad0', '#1a3a7a']];
var MENU_DESC = ['AI와 1:1 대전 · 난이도를 골라요', '친구와 1:1 대전', '몰려오는 적을 버텨요 (2인 협동 가능)', '거대 보스를 혼자 또는 둘이서 잡아요', '탈것을 타고 싸워요', '탈것으로 4바퀴 먼저 돌기', '캐릭터마다 과제 4개 · 별 모으기', '대전 배경 그리기', '캐릭터·탈것 만들기', '업적과 해금한 색 팔레트', '특별규칙(규칙 룰렛·스테이지 사건) · 키 설정', '인터넷으로 다른 컴퓨터의 친구와 1:1 대전 (방 코드 · 초대 링크)'];
export function figureFor(key, x, y, s, facing, outline) {
  var ci = CINFO[key]; drawFigureAt(ci.pose, x, y, s, DEFS[key].color, facing, ci.wpn, outline, key);
}
// 시작 화면: 지금까지 만든 모든 캐릭터가 대기 자세로 줄지어 천천히 지나감
function drawMenuLineup(t) {
  var keys = CHARS.filter(function (k) { return DEFS[k] && CINFO[k]; }), gap = 300, n = keys.length, total = n * gap, off = (t * 1.6) % total;
  keys.forEach(function (k, i) {
    var x = i * gap - off + 150; while (x < -160) x += total; while (x > -160 + total) x -= total;
    if (x > W + 160) return;
    var d = DEFS[k], st = d.stance, ph = Math.sin(t / 9 + i * 1.3) * 0.5 + 0.5;
    var pose = st && PO[st] && PO[st + '2'] ? lerpPose(PO[st], PO[st + '2'], ph) : lerpPose(PO.IDLE, PO.IDLE2, ph);
    drawFigurePose(pose, x, 540, 0.56, DEFS[k].color, 1, d.hold || CINFO[k].wpn || null, false, k);
    outlinedText(d.name || '', x, 336, 34, CINFO[k].name || '#ffffff', '#1a1a22', 'center');
  });
}
export function drawMenu() {
  var t = game.t;
  ctx.fillStyle = '#16171f'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 30;
  for (var s2 = -H; s2 < W; s2 += 100) { ctx.beginPath(); ctx.moveTo(s2 + (t * 2) % 100, H); ctx.lineTo(s2 + H + (t * 2) % 100, 0); ctx.stroke(); }
  if (game.notesOpen) { drawNotesOverlay(); return; }   // 글자는 그림 위에 그려지므로, 열려 있을 때는 메뉴를 그리지 않음
  ctx.fillStyle = '#fdfdfb'; ctx.fillRect(0, 300, W, 260);
  ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 540); ctx.lineTo(W, 540); ctx.stroke();
  drawMenuLineup(t);
  var bob = Math.sin(t / 20) * 6;
  outlinedText('스틱파이터즈', W / 2, 160 + bob, 170, '#ffffff', '#e15f14', 'center', -0.03);
  ctx.font = '900 34px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#9fe0ff';
  ctx.fillText('STICK FIGHTERS  ·  1인 AI 대전 · 2인 대전 · 웨이브 · 탈것 대전', W / 2, 270);
  for (var i = 0; i < MENU_N; i++) {
    var r = MENU_BTNS[i], on = game.menuSel === i, pul = on ? Math.sin(t / 6) * 4 : 0;
    ctx.fillStyle = MENU_COLS[i][on ? 0 : 1];
    rrect(r[0] - pul, r[1] - pul, r[2] + pul * 2, r[3] + pul * 2, 18); ctx.fill();
    ctx.lineWidth = on ? 7 : 3; ctx.strokeStyle = on ? '#ffe23c' : '#4a4c5c'; ctx.stroke();
    ctx.font = '900 ' + (i === 0 || i === 11 ? 40 : i < 7 ? 36 : 28) + 'px ' + FONT; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(MENU_LABELS[i], r[0] + r[2] / 2, r[1] + r[3] / 2 + 2);
  }
  ctx.font = '900 28px ' + FONT; ctx.fillStyle = '#ffe23c';
  ctx.fillText(MENU_DESC[game.menuSel] || '', W / 2, 920);
  ctx.font = '700 24px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('↑↓←→ 로 고르고 Enter (또는 약공격) · 마우스로 눌러도 돼요', W / 2, 970);
  ctx.font = '700 24px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillText(bindLine(0), W / 2, 1022); ctx.fillText(bindLine(1), W / 2, 1056);
  drawNotesBox();
}
export function menuFrame() {
  if (!game.netAutoTried && /[?&]room=/.test(location.search)) { game.mode = 'online'; game.t = 0; return; }   // 초대 링크로 열면 바로 참가
  if (notesFrame()) return;
  var c = game.click;
  // 줄: [0] [1 2 3] [4 5 6] [7 8 9 10]
  var ROWS = [[0, 11], [1, 2, 3], [4, 5, 6], [7, 8, 9, 10]], ms = game.menuSel = Math.min(MENU_N - 1, game.menuSel || 0);
  var ri = ROWS.findIndex(function (r) { return r.indexOf(ms) >= 0; }), ci = ROWS[ri].indexOf(ms);
  function goRow(d) { var nr = (ri + d + ROWS.length) % ROWS.length, row = ROWS[nr]; game.menuSel = row[Math.min(row.length - 1, Math.round(ci * (row.length - 1) / Math.max(1, ROWS[ri].length - 1)))]; sfx('tick'); }
  if (sysPressed('ArrowUp') || sysPressed('KeyW')) goRow(-1);
  if (sysPressed('ArrowDown') || sysPressed('KeyS')) goRow(1);
  if (sysPressed('ArrowLeft') || sysPressed('KeyA')) { game.menuSel = (ms + MENU_N - 1) % MENU_N; sfx('tick'); }
  if (sysPressed('ArrowRight') || sysPressed('KeyD')) { game.menuSel = (ms + 1) % MENU_N; sfx('tick'); }
  var act = -1;
  if (c) for (var i = 0; i < MENU_N; i++) if (inRect(c, MENU_BTNS[i])) act = i;
  if (sysPressed('Enter') || sysPressed('NumpadEnter') || sysPressed('Space') || INP[0].pl || INP[1].pl) act = game.menuSel;
  if (sysPressed('Tab')) { sfx('select'); openKeys('menu'); return; }
  if (act >= 0) { game.vbattle = false; game.vrace = false; game.bossMode = false; game.waveMode = false; game.mission = null; game.training = null; game.race = null; }
  if (act === 0) { sfx('select'); game.mode = 'diff'; game.t = 0; }
  else if (act === 1) { sfx('select'); game.ai = false; openSelect(); }
  else if (act === 2) { sfx('select'); game.waveMode = true; game.ai = false; openSelect(); }
  else if (act === 3) { sfx('select'); game.waveMode = true; game.bossMode = true; game.ai = false; openSelect(); }
  else if (act === 4) { sfx('select'); game.vbattle = true; game.mode = 'vbmenu'; game.t = 0; }
  else if (act === 5) { sfx('select'); game.vrace = true; game.mode = 'vbmenu'; game.t = 0; }
  else if (act === 6) { sfx('select'); game.mode = 'mission'; game.t = 0; }
  else if (act === 7) { sfx('select'); game.mode = 'edlist'; game.t = 0; }
  else if (act === 8) { sfx('select'); game.mode = 'chared'; game.t = 0; }
  else if (act === 9) { sfx('select'); game.mode = 'achieve'; game.t = 0; }
  else if (act === 10) { sfx('select'); game.mode = 'settings'; game.t = 0; game.set = { row: 0 }; }
  else if (act === 11) { sfx('select'); game.mode = 'online'; game.t = 0; }
}
export var CS_SQ = 128, CS_GAP = 10, CS_Y = 344;
// 캐릭터 칸: 한 줄에 6칸, 캐릭터가 많으면 칸을 줄이고 여러 줄로
export function csLayout() {
  var n = CHARS.length, rows = Math.ceil(n / 6), sq = rows <= 1 ? CS_SQ : rows === 2 ? 104 : 82, gap = rows <= 1 ? CS_GAP : 8;
  return { rows: rows, sq: sq, gap: gap, y0: rows <= 1 ? CS_Y : 300 - (rows - 2) * 18 };
}
export function csRect(p, i) {
  var L = csLayout(), n = CHARS.length, row = Math.floor(i / 6), inRow = Math.min(6, n - row * 6), col = i % 6;
  var cx = p === 0 ? 480 : 1440, x0 = cx - (L.sq * inRow + L.gap * (inRow - 1)) / 2;
  return [x0 + col * (L.sq + L.gap), L.y0 + row * (L.sq + L.gap), L.sq, L.sq];
}
export function openSelect() {
  game.mode = 'select'; game.t = 0; game.csAiT = 0;
  var a = CHARS.indexOf(game.sel[0]), b = CHARS.indexOf(game.sel[1]);
  game.cs = [{ cur: a < 0 ? 0 : a, done: false, msg: 0 }, { cur: b < 0 ? 2 : b, done: false, msg: 0, joined: !game.waveMode || !!game.wave2 }];
}
export function csTaken(p, i) { var o = game.cs[1 - p]; return o.done && o.cur === i; }
export function csConfirm(p) {
  var c = game.cs[p];
  if (c.done) return;
  if (csTaken(p, c.cur)) { c.msg = 40; sfx('block'); return; }
  c.done = true; sfx('select'); voice(CINFO[CHARS[c.cur]].voice);
}
export function selectFrame() {
  game.t++;
  if (sysPressed('Escape')) { game.mode = 'menu'; game.t = 0; return; }
  if (game.ai) {
    var ca = game.cs[1];
    if (!game.cs[0].done) { ca.done = false; game.csAiT = 0; }
    else if (!ca.done) {
      game.csAiT = (game.csAiT || 0) + 1;
      if (game.csAiT % 5 === 1) { var opts = []; for (var oi = 0; oi < CHARS.length; oi++) if (oi !== game.cs[0].cur) opts.push(oi); ca.cur = opts[Math.floor(Math.random() * opts.length)]; sfx('tick'); }
      if (game.csAiT > 40) { ca.done = true; sfx('select'); voice(CINFO[CHARS[ca.cur]].voice); }
    }
  }
  if (game.waveMode) {
    var c1 = game.cs[1];
    if (!c1.joined) {
      if (INP[1].pup || INP[1].pl || (game.click && inRect(game.click, WJOIN))) { c1.joined = true; c1.done = false; sfx('select'); game.click = null; INP[1].pup = INP[1].pl = false; }
    } else if (!c1.done && (INP[1].pdown || INP[1].ph)) { c1.joined = false; sfx('tick'); INP[1].pdown = INP[1].ph = false; }
  }
  for (var p = 0; p < (game.ai ? 1 : 2); p++) {
    var c = game.cs[p], inp = INP[p];
    if (game.waveMode && p === 1 && !c.joined) continue;
    if (c.msg > 0) c.msg--;
    if (!c.done) {
      if (inp.pleft) { c.cur = (c.cur + CHARS.length - 1) % CHARS.length; sfx('tick'); }
      if (inp.pright) { c.cur = (c.cur + 1) % CHARS.length; sfx('tick'); }
      if (inp.pup || inp.pl) csConfirm(p);
      if (inp.ps) cyclePal(p);
    } else if (inp.pdown || inp.ph) { c.done = false; sfx('tick'); }
    if (game.click) for (var i = 0; i < CHARS.length; i++) if (inRect(game.click, csRect(p, i))) {
      if (c.done && c.cur === i) { c.done = false; } else { c.done = false; c.cur = i; csConfirm(p); }
    }
  }
  var solo = game.waveMode && !game.cs[1].joined;
  if (game.cs[0].done && (game.cs[1].done || solo)) {
    game.csT = (game.csT || 0) + 1;
    if (game.csT > (solo ? 100 : 50)) { game.csT = 0; game.wave2 = game.waveMode && !solo; game.sel = [CHARS[game.cs[0].cur], solo ? game.sel[1] : CHARS[game.cs[1].cur]]; if (game.vbattle || game.vrace) openVsel(); else openStage(); }
  } else game.csT = 0;
}
export function startVS() { game.mode = 'vscard'; game.t = 0; sfx('select'); }
export var WJOIN = [1190, 360, 500, 150];
export function drawJoinHalf(t) {
  ctx.fillStyle = '#20222e'; ctx.fillRect(960, 0, 960, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 26;
  for (var s2 = -H; s2 < 960; s2 += 90) { ctx.beginPath(); ctx.moveTo(960 + s2 + (t * 3) % 90, H); ctx.lineTo(960 + s2 + H + (t * 3) % 90, 0); ctx.stroke(); }
  outlinedText('플레이어2', 1440, 100, 90, '#ffffff', '#1e3cb4', 'center');
  outlinedText('함께 싸우려면 참가하세요', 1440, 200, 46, '#ffe23c', '#000', 'center');
  var r = WJOIN, pul = Math.sin(t / 6) * 4;
  ctx.fillStyle = '#2a6ad8'; rrect(r[0] - pul, r[1] - pul, r[2] + pul * 2, r[3] + pul * 2, 22); ctx.fill();
  ctx.lineWidth = 7; ctx.strokeStyle = '#ffe23c'; ctx.stroke();
  outlinedText('플레이어2 참가', r[0] + r[2] / 2, r[1] + r[3] / 2 + 4, 62, '#ffffff', '#0a1e5a', 'center');
  ctx.font = '700 30px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#e6e6ee';
  ctx.fillText('참가하면 적이 양쪽에서 나와요', 1440, 620);
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '700 28px ' + FONT;
  ctx.fillText(keyLabel(BIND[1].up) + ' 또는 약공격 키 · 클릭으로 참가', 1440, 940);
}
export function drawSelect() {
  var t = game.t;
  for (var p = 0; p < 2; p++) {
    if (game.waveMode && p === 1 && !game.cs[1].joined) { drawJoinHalf(t); continue; }
    var c = game.cs[p], key = CHARS[c.cur], ci = CINFO[key], hx = p === 0 ? 0 : 960, cx = hx + 480;
    ctx.fillStyle = ci.bg; ctx.fillRect(hx, 0, 960, H);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(hx, 0, 960, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 26;
    for (var s2 = -H; s2 < 960; s2 += 90) { ctx.beginPath(); ctx.moveTo(hx + s2 + (t * 3) % 90, H); ctx.lineTo(hx + s2 + H + (t * 3) % 90, 0); ctx.stroke(); }
    outlinedText(p === 1 && game.ai ? 'AI · ' + AI_LV[game.aiLv].name : '플레이어' + (p + 1), cx, 100, 90, '#ffffff', p === 0 ? '#c4520f' : '#1e3cb4', 'center');
    var st = c.done ? '선택 완료!' : (p === 1 && game.ai ? (game.cs[0].done ? 'AI가 고르는 중...' : '플레이어1을 기다리는 중') : '캐릭터를 고르세요');
    outlinedText(st, cx, 200, 46, c.done ? '#7dff8a' : '#ffe23c', '#000', 'center');
    for (var i = 0; i < CHARS.length; i++) {
      var r = csRect(p, i), k2 = CHARS[i], on = c.cur === i, taken = csTaken(p, i);
      ctx.save();
      rrect(r[0], r[1], r[2], r[3], 16); ctx.fillStyle = '#fdfdfb'; ctx.fill(); ctx.clip();
      ctx.strokeStyle = '#d8d8d8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r[0], r[1] + r[3] - 16); ctx.lineTo(r[0] + r[2], r[1] + r[3] - 16); ctx.stroke();
      figureFor(k2, r[0] + r[2] / 2 - (p === 0 ? 10 : -10) * r[2] / CS_SQ, r[1] + r[3] - 16 * r[2] / CS_SQ, 0.22 * r[2] / CS_SQ, p === 0 ? 1 : -1, false);
      if (taken) { ctx.fillStyle = 'rgba(0,0,0,0.62)'; ctx.fillRect(r[0], r[1], r[2], r[3]); }
      ctx.restore();
      if (taken) outlinedText('선택 불가', r[0] + r[2] / 2, r[1] + r[3] / 2, 26, '#ddd', '#000', 'center');
      rrect(r[0], r[1], r[2], r[3], 16);
      if (on) { ctx.lineWidth = 10 + (c.done ? 0 : Math.sin(t / 5) * 2); ctx.strokeStyle = c.done ? '#7dff8a' : '#ffe23c'; }
      else { ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; }
      ctx.stroke();
    }
    outlinedText(DEFS[key].name, cx, 640, 92, '#ffffff', '#000', 'center');
    ctx.font = '700 34px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ci.name;
    ctx.fillText(ci.weapon, cx, 720); ctx.fillStyle = '#e6e6ee'; ctx.fillText(ci.desc, cx, 770);
    if (c.msg > 0) outlinedText('상대가 이미 고른 캐릭터예요', cx, 850, 40, '#ff8a7a', '#000', 'center');
    var b = BIND[p];
    ctx.font = '700 28px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.85)';
    if (p === 1 && game.ai) ctx.fillText('플레이어1이 고르면 AI가 자동으로 골라요', cx, 940); else ctx.fillText(keyLabel(b.left) + ' ' + keyLabel(b.right) + ' 이동  ·  ' + keyLabel(b.up) + ' 선택  ·  ' + keyLabel(b.down) + ' 취소  ·  클릭도 가능', cx, 940);
  }
  ctx.fillStyle = '#fff'; ctx.fillRect(956, 0, 8, H);
  ctx.beginPath(); ctx.arc(960, 430, 62, 0, Math.PI * 2); ctx.fillStyle = '#16171f'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#ffe23c'; ctx.stroke();
  if (game.waveMode) outlinedText('WAVE', 960, 432, 38, '#ff8a6a', '#3a0a0a', 'center'); else outlinedText('VS', 960, 432, 64, '#ffdc32', '#b41400', 'center');
  ctx.font = '700 26px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText(game.waveMode ? '웨이브 모드 · 같은 캐릭터는 고를 수 없어요  ·  Esc: 처음 화면' : '같은 캐릭터는 고를 수 없어요  ·  Esc: 처음 화면', W / 2, 1040);
  if (game.waveMode && game.cs[0].done && !game.cs[1].joined) outlinedText('혼자 시작합니다…', W / 2, 560, 70, '#ffe23c', '#c01e00', 'center');
  if (game.cs[0].done && game.cs[1].done) outlinedText('READY!', W / 2, 560, 120, '#ffe23c', '#c01e00', 'center', -0.05, Math.max(1, 2 - (game.csT || 0) * 0.15));
  drawPalHint();
}
export function splitBG2(t, a, b) {
  var sh = Math.sin(t / 30) * 40;
  ctx.fillStyle = CINFO[a].bg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1060 + sh, 0); ctx.lineTo(860 + sh, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = CINFO[b].bg; ctx.beginPath(); ctx.moveTo(1060 + sh, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(860 + sh, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 24;
  var off = (t * 6) % 90;
  for (var s = -H; s < W; s += 90) { ctx.beginPath(); ctx.moveTo(s + off, H); ctx.lineTo(s + H + off, 0); ctx.stroke(); }
  ctx.strokeStyle = '#fff2c8'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(1060 + sh, 0); ctx.lineTo(860 + sh, H); ctx.stroke();
}
export function drawVSCard() {
  var t = game.t, a = game.sel[0], b = game.sel[1];
  splitBG2(t, a, b);
  var e = 1 - Math.pow(1 - Math.min(t / 16, 1), 3);
  var shx = 0, shy = 0;
  if (game.shake > 0) { shx = rnd(-game.shake, game.shake); shy = rnd(-game.shake, game.shake); }
  ctx.save(); ctx.translate(shx, shy);
  figureFor(a, lerp(-400, 470, e), 640, 1.3, 1, true);
  figureFor(b, lerp(W + 400, 1450, e), 640, 1.3, -1, true);
  if (t > 12) {
    var al = Math.min(1, (t - 12) / 8);
    outlinedText(plabel(0), 470, 110, 44, '#fff', '#000', 'center', 0, 1, al);
    outlinedText(plabel(1), 1450, 110, 44, '#fff', '#000', 'center', 0, 1, al);
    outlinedText(DEFS[a].name, 470, 720, 84, '#fff', '#000', 'center', 0, 1, al);
    outlinedText(CINFO[a].weapon, 470, 800, 34, '#fff', '#000', 'center', 0, 1, al);
    outlinedText(DEFS[b].name, 1450, 720, 84, '#fff', '#000', 'center', 0, 1, al);
    outlinedText(CINFO[b].weapon, 1450, 800, 34, '#fff', '#000', 'center', 0, 1, al);
  }
  if (t >= 22) outlinedText('VS', 960, 400, 260, '#ffdc32', '#b41400', 'center', -0.08, Math.max(1, 3 - (t - 22) * 0.4));
  ctx.restore();
  if (t > 190) { ctx.fillStyle = 'rgba(0,0,0,' + ((t - 190) / 20) + ')'; ctx.fillRect(0, 0, W, H); }
}
export function drawResult() {
  var t = game.t, w = game.winner;
  if (w < 0) {
    ctx.fillStyle = '#26283a'; ctx.fillRect(0, 0, W, H);
    figureFor(game.f[0].key, 560, 820, 1.0, 1, true); figureFor(game.f[1].key, 1360, 820, 1.0, -1, true);
    outlinedText('무승부', W / 2, 300, 170, '#ffffff', '#1e3cb4', 'center', -0.04, Math.max(1, 2.2 - t * 0.12));
    outlinedText('남은 체력이 같아요', W / 2, 450, 52, '#fff', '#000', 'center');
    resultHint(t); return;
  }
  var wk = game.f[w].key, def = DEFS[wk];
  ctx.fillStyle = CINFO[wk].bg; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 30;
  for (var s = -H; s < W; s += 110) { ctx.beginPath(); ctx.moveTo(s + (t * 3) % 110, H); ctx.lineTo(s + H + (t * 3) % 110, 0); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(180, 880); ctx.lineTo(940, 880); ctx.stroke();
  drawFigureAt(def.win, 560, 880, 1.2, def.color, 1, def.winWpn, true, wk);
  var sc = Math.max(1, 2.2 - t * 0.12);
  outlinedText('WINNER', 1320, 330, 170, '#ffdc32', '#b41400', 'center', -0.04, sc);
  outlinedText(plabel(w), 1320, 470, 56, '#fff', '#000', 'center', 0, 1);
  outlinedText(def.name, 1320, 560, 120, '#fff', '#000', 'center', 0, 1);
  outlinedText(game.f[0].def.name + ' ' + game.wins[0] + '  :  ' + game.wins[1] + ' ' + game.f[1].def.name, 1320, 690, 52, '#fff', '#000', 'center');
  resultHint(t);
  drawToasts();
}
export function resultHint(t) {
  var left = Math.max(0, Math.ceil((270 - t) / 60));
  var a = 0.55 + 0.45 * Math.sin(t / 10);
  outlinedText(left + '초 뒤 캐릭터 선택으로 이동    Enter: 바로 가기    Esc: 처음 화면', 960, 990, 44, '#ffe23c', '#000', 'center', 0, 1, a);
}
export function drawPause() {
  ctx.fillStyle = 'rgba(10,10,16,0.92)'; ctx.fillRect(0, 0, W, H);
  outlinedText('일시정지', W / 2, 110, 90, '#fff', '#1e3cb4', 'center');
  var col = game.f.map(function (f, i) { return [plabel(i) + '  ' + f.def.name, CINFO[f.key].name, CINFO[f.key].moves]; });
  col.forEach(function (c, i) {
    var x = i === 0 ? 180 : 1010;
    ctx.font = '900 54px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = c[1]; ctx.fillText(c[0], x, 190);
    ctx.font = '700 34px ' + FONT; ctx.fillStyle = '#f0f0f0';
    c[2].forEach(function (l, j) { ctx.fillText(l, x, 268 + j * 50); });
  });
  ctx.font = '700 32px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = '#7fe6ff';
  ctx.fillText('패리: 공격이 닿기 0.4초 안에 뒤로(막기 방향)를 누르면 데미지 0 · 공격한 쪽은 잠깐 휘청 (투사체·필살기도 가능)', W / 2, 630);
  ctx.fillStyle = '#ff8a7a';
  ctx.fillText('반격기: 공격이 닿기 0.2초 안에 뒤로 + 약/강 동시에 → 데미지 90 + 2초 그로기 (가까운 공격만 · 원거리 공격은 패리로)', W / 2, 680);
  ctx.fillStyle = '#ffe23c';
  ctx.fillText('공통: 뒤로 누르기 = 막기 · 앞앞/뒤뒤 = 대시 · 약→강→특수 순서로 이어 치기 가능 · 공중에서 약/강 = 점프 공격', W / 2, 730);
  ctx.fillStyle = '#9fe0ff';
  ctx.fillText('3~30초마다 상자 낙하: 빨간 2× = 10초 거대화(공격력 1.3배) / 녹색 소총 = 15발 자동 발사(막기 가능·다 맞으면 100)', W / 2, 785);
  ctx.fillStyle = '#ddd';
  ctx.fillText(bindLine(0), W / 2, 840);
  ctx.fillText(bindLine(1), W / 2, 885);
  ctx.fillText('부활: KO 후 필살 게이지 MAX일 때 Shift → 게이지 전부 소모, 체력 1/3 · 그 판 동안 오라 + 공격력 1.2배', W / 2, 930);
  outlinedText('Esc: 계속하기    Tab: 키 설정    Q: 처음 화면    M: 소리 ' + (audio.muted ? '켜기' : '끄기'), W / 2, 1010, 44, '#fff', '#000', 'center');
}
export function drawReplay() {
  var rp = game.replay, sc = rp.frames[Math.min(rp.i, rp.frames.length - 1)];
  ctx.fillStyle = 'rgba(255,200,140,0.08)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 96); ctx.fillRect(0, H - 96, W, 96);
  if (Math.floor(game.frame / 15) % 2 === 0) { ctx.fillStyle = '#f01e1e'; ctx.beginPath(); ctx.arc(80, 48, 18, 0, Math.PI * 2); ctx.fill(); }
  ctx.font = '900 48px ' + FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText('REPLAY', 120, 50);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffdc50'; ctx.fillText('SLOW ×0.5', W - 60, 50);
  ctx.textAlign = 'center'; ctx.font = '700 36px ' + FONT; ctx.fillStyle = '#ddd'; ctx.fillText('K.O. 결정적 순간   ·   Enter: 건너뛰기', W / 2, H - 48);
}

// ---------------------------------------------------------------- render

export function openStage() { game.mode = 'stage'; game.t = 0; sfx('select'); }
