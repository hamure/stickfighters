// 입력: 키보드(두 플레이어 키 바인딩, 보조 키) + 게임패드
// 매 고정 프레임마다 poll() → INP[p] 에 눌림(held)과 이번 프레임 눌림(p접두) 상태가 채워진다.
import { clone } from './util.js';
import { resumeAudio } from './audio.js';

export const ACTIONS = [['up', '위 (점프)'], ['down', '아래 (앉기)'], ['left', '왼쪽'], ['right', '오른쪽'], ['l', '약공격'], ['h', '강공격'], ['s', '특수'], ['sp', '필살기'], ['rv', '부활']];
export const BTN = ['up', 'down', 'left', 'right', 'l', 'h', 's', 'sp'];
export const DEFAULT_BIND = [
  { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', l: 'KeyF', h: 'KeyG', s: 'KeyH', sp: 'KeyR', rv: 'ShiftLeft' },
  { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', l: 'Numpad1', h: 'Numpad2', s: 'Numpad3', sp: 'Enter', rv: 'ShiftRight' }
];
export const DEFAULT_ALT = [
  { up: null, down: null, left: null, right: null, l: null, h: null, s: null, sp: null, rv: null },
  { up: null, down: null, left: null, right: null, l: 'Comma', h: 'Period', s: 'Slash', sp: 'NumpadEnter', rv: null }
];
export let BIND = clone(DEFAULT_BIND), ALT = clone(DEFAULT_ALT);
let KEYMAP = {};
try {
  const saved2 = JSON.parse(localStorage.getItem('sfg_keys_v2') || 'null');
  if (saved2 && saved2.b && saved2.a) { BIND = saved2.b; ALT = saved2.a; }
} catch (e) { /* 무시 */ }

export function mkInput() { const o = {}; BTN.forEach((b) => { o[b] = false; o['p' + b] = false; }); return o; }
export const INP = [mkInput(), mkInput()];
const PREV = [mkInput(), mkInput()];
export const EMPTY = mkInput();
export let keys = {};
let latch = [{}, {}];
let sysLatch = {};
const padPrevStart = [false, false];
let capture = null;            // 키 설정 화면에서 다음 키를 받을 콜백

export function rebuildKeymap() {
  KEYMAP = {};
  for (let p = 0; p < 2; p++) for (const a in BIND[p]) if (a !== 'rv') { if (ALT[p][a]) KEYMAP[ALT[p][a]] = [p, a]; if (BIND[p][a]) KEYMAP[BIND[p][a]] = [p, a]; }
}
rebuildKeymap();
export function saveBind() { try { localStorage.setItem('sfg_keys_v2', JSON.stringify({ b: BIND, a: ALT })); } catch (e) { /* 무시 */ } }
export function resetBind() { BIND = clone(DEFAULT_BIND); ALT = clone(DEFAULT_ALT); rebuildKeymap(); saveBind(); }
export function setBinding(p, slot, action, code) {
  const tbl = slot === 'a' ? ALT : BIND;
  if (code) {
    // 같은 키가 다른 곳에 있으면 비운다
    for (let q = 0; q < 2; q++) for (const t of [BIND, ALT]) for (const a in t[q]) if (t[q][a] === code) t[q][a] = null;
  }
  tbl[p][action] = code;
  rebuildKeymap(); saveBind();
}
export function captureNextKey(cb) { capture = cb; }

const PREVENT = new Set(['Space', 'Escape', 'Backspace', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
window.addEventListener('keydown', (e) => {
  resumeAudio();
  if (capture) { e.preventDefault(); const cb = capture; capture = null; cb(e.code); sysLatch = {}; return; }
  const tgt = e.target;
  if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.isContentEditable)) return; // 편집기 입력칸
  const m = KEYMAP[e.code];
  if (m || PREVENT.has(e.code) || e.code === BIND[0].rv || e.code === BIND[1].rv || e.code === ALT[0].rv || e.code === ALT[1].rv) {
    if (!window.__editorOpen) e.preventDefault();
  }
  if (e.repeat) return;
  keys[e.code] = true;
  if (m) latch[m[0]][m[1]] = true;
  sysLatch[e.code] = true;
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
window.addEventListener('blur', () => { keys = {}; });
window.addEventListener('pointerdown', () => resumeAudio());

export function sysPressed(c) { return !!sysLatch[c]; }
export function latchSys(c) { sysLatch[c] = true; }
export function clearSys() { sysLatch = {}; }
export function clearKeys() { keys = {}; latch = [{}, {}]; sysLatch = {}; }
export function rvPressed(p) {
  const c1 = BIND[p].rv, c2 = ALT[p].rv;
  if (remoteFn && p === 1) return !!remoteFn().rv;
  return (c1 && (sysPressed(c1) || keys[c1])) || (c2 && (sysPressed(c2) || keys[c2])) || padRv[p] || padRvEdge[p];
}
export function startPressed() {
  return sysPressed('Enter') || sysPressed('NumpadEnter') || sysPressed('Click') || sysPressed('PadStart') || INP[0].pl || INP[1].pl;
}

// ── 게임패드 (닌텐도 프로컨 기준 기본 배치 · 키 설정 화면에서 바꿀 수 있음) ──
// 크롬/엣지 표준 배치 번호: 0=B 1=A 2=Y 3=X 4=L 5=R 6=ZL 7=ZR 8=− 9=+ 10=L스틱 11=R스틱 12~15=십자키 16=HOME 17=캡처
export const PAD_ACTIONS = [['l', '약공격'], ['h', '강공격'], ['s', '특수'], ['sp', '필살기'], ['up', '점프'], ['rv', '부활']];
export const PAD_NAMES = ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'L스틱 누름', 'R스틱 누름', '십자 ↑', '십자 ↓', '십자 ←', '십자 →', 'HOME', '캡처'];
export const DEFAULT_PAD = [{ l: 2, h: 3, s: 1, sp: 5, up: 0, rv: 4 }, { l: 2, h: 3, s: 1, sp: 5, up: 0, rv: 4 }];
export let PAD = clone(DEFAULT_PAD);
try { const sp = JSON.parse(localStorage.getItem('sf2_pad') || 'null'); if (sp && sp[0] && sp[1]) PAD = [Object.assign({}, DEFAULT_PAD[0], sp[0]), Object.assign({}, DEFAULT_PAD[1], sp[1])]; } catch (e) { /* 무시 */ }
export function savePad() { try { localStorage.setItem('sf2_pad', JSON.stringify(PAD)); } catch (e) { /* 무시 */ } }
export function resetPad() { PAD = clone(DEFAULT_PAD); savePad(); }
export function setPadButton(p, act, btn) {
  const t = PAD[p], old = t[act]; let swapped = null;
  for (const a in t) if (t[a] === btn && a !== act) { t[a] = old; swapped = a; }   // 겹치면 서로 바꿈
  t[act] = btn; savePad(); return swapped;
}
export function padName(i) { return i == null ? '없음' : PAD_NAMES[i] || ('버튼 ' + i); }
let padCap = null;             // 패드 설정 화면에서 다음 버튼을 받을 [플레이어, 콜백]
export function captureNextPad(p, cb) { padCap = [p, cb]; }
export function cancelPadCapture() { padCap = null; }
let padNavFn = () => true;     // 메뉴 화면이면 패드로 메뉴 이동 (대전 중엔 끔)
export function setPadNav(fn) { padNavFn = fn; }
const padPrev = [[], []], padRv = [false, false], padRvEdge = [false, false];
const navPrev = [{}, {}];
export const PADINFO = [null, null];   // 연결된 패드 이름 · 지금 눌린 버튼 (설정 화면 표시용)
export function connectedPads() {
  const all = navigator.getGamepads ? navigator.getGamepads() : [];
  const out = []; for (let i = 0; i < all.length; i++) if (all[i] && all[i].connected !== false) out.push(all[i]);
  return out;   // 먼저 연결된 패드 = 플레이어1, 두 번째 = 플레이어2
}

export function poll() {
  for (let p = 0; p < 2; p++) { const o = INP[p]; BTN.forEach((b) => { PREV[p][b] = o[b]; o[b] = false; }); }
  for (const k in keys) if (keys[k] && KEYMAP[k]) INP[KEYMAP[k][0]][KEYMAP[k][1]] = true;
  const pads = connectedPads(), nav = padNavFn();
  for (let i = 0; i < 2; i++) {
    const gp = pads[i]; padRvEdge[i] = false;
    if (!gp) { PADINFO[i] = null; padRv[i] = false; continue; }
    const o2 = INP[i], b = gp.buttons, ax = gp.axes, map = PAD[i];
    const pr = (n) => n != null && b[n] && (b[n].pressed || b[n].value > 0.5);
    const down = []; for (let n = 0; n < b.length; n++) if (pr(n)) down.push(n);
    PADINFO[i] = { id: gp.id, down };
    // 설정 화면: 새로 누른 버튼 하나를 받음
    if (padCap && padCap[0] === i) {
      const nb = down.find((n) => padPrev[i].indexOf(n) < 0);
      if (nb != null) { const cb = padCap[1]; padCap = null; cb(nb); padPrev[i] = down; continue; }
    }
    const L = ax[0] < -0.5 || pr(14), R = ax[0] > 0.5 || pr(15), U = ax[1] < -0.5 || pr(12), D = ax[1] > 0.5 || pr(13);
    if (!padCap) {
      if (L) o2.left = true; if (R) o2.right = true; if (U) o2.up = true; if (D) o2.down = true;
      ['l', 'h', 's', 'sp', 'up'].forEach((a) => { if (pr(map[a])) o2[a] = true; });
      const rv = pr(map.rv); padRvEdge[i] = rv && !padRv[i]; padRv[i] = rv;
    }
    const st = pr(9); if (st && !padPrevStart[i]) sysLatch.PadStart = true; padPrevStart[i] = st;
    if (pr(8) && padPrev[i].indexOf(8) < 0) sysLatch.Escape = true;              // − = 뒤로
    // 메뉴 이동: 십자키/스틱 → 방향키, A → Enter, B → Esc
    if (nav && !padCap) {
      const np = navPrev[i], now = { ArrowLeft: L, ArrowRight: R, ArrowUp: U, ArrowDown: D, Enter: pr(1), Escape: pr(0) };
      for (const k in now) { if (now[k] && !np[k]) sysLatch[k] = true; np[k] = now[k]; }
    } else navPrev[i] = {};
    padPrev[i] = down;
  }
  // 네트워크 대전 호스트: 2P 입력은 손님이 보낸 것으로 바꿈
  let rp = 0;
  if (remoteFn) {
    const Rm = remoteFn(), o = INP[1];
    BTN.forEach((b, i) => { o[b] = !!(Rm.h & (1 << i)) || !!(Rm.p & (1 << i)); });
    rp = Rm.p; Rm.p = 0; latch[1] = {};
  }
  for (let q = 0; q < 2; q++) {
    const oo = INP[q];
    BTN.forEach((b, i) => { oo['p' + b] = (oo[b] && !PREV[q][b]) || !!latch[q][b] || (q === 1 && !!(rp & (1 << i))); if (latch[q][b]) oo[b] = true; });
    latch[q] = {};
  }
}
let remoteFn = null;
export function setRemoteInput(fn) { remoteFn = fn; }

export function keyLabel(c, short) {
  if (!c) return '-';
  const m = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Enter: 'Enter', NumpadEnter: '패드Enter',
    ShiftLeft: short ? 'L.Shift' : '왼쪽 Shift', ShiftRight: short ? 'R.Shift' : '오른쪽 Shift', ControlLeft: short ? 'L.Ctrl' : '왼쪽 Ctrl', ControlRight: short ? 'R.Ctrl' : '오른쪽 Ctrl',
    AltLeft: short ? 'L.Alt' : '왼쪽 Alt', AltRight: short ? 'R.Alt' : '오른쪽 Alt', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'",
    BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`', Tab: 'Tab', CapsLock: 'CapsLock', Backspace: 'Backspace' };
  if (m[c]) return m[c];
  if (c.indexOf('Key') === 0) return c.substr(3);
  if (c.indexOf('Digit') === 0) return c.substr(5);
  if (c.indexOf('Numpad') === 0) return (short ? '패드' : '숫자패드 ') + c.substr(6);
  return c;
}
export function bindLine(p) {
  const b = BIND[p], a = ALT[p];
  const two = (k) => keyLabel(b[k], true) + (a[k] ? '/' + keyLabel(a[k], true) : '');
  return '플레이어' + (p + 1) + '  이동 ' + [b.up, b.left, b.down, b.right].map((c) => keyLabel(c, true)).join(' ') + '  ·  약 ' + two('l') + '  강 ' + two('h') + '  특수 ' + two('s') + '  필살 ' + two('sp') + '  부활 ' + two('rv');
}
export const SLOT = [[0, 'b'], [0, 'a'], [1, 'b'], [1, 'a']];
export function slotObj(col) { return (SLOT[col][1] === 'b' ? BIND : ALT)[SLOT[col][0]]; }
