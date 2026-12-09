// 처음 화면 왼쪽 위의 업데이트 노트: 작은 상자(최신이 위) → 누르면 전체 목록 (위아래 스크롤 · Esc 닫기)
import { FONT, H, W } from '../core/const.js';
import { clearSys, sysPressed } from '../core/controls.js';
import { sfx } from '../core/audio.js';
import { inRect } from '../core/util.js';
import { PATCHES } from '../data/patchnotes.js';
import { game } from '../game/state.js';
import { ctx, rrect } from '../gfx/ctx.js';

export const NOTES_BOX = [20, 18, 410, 240];
const OV = [260, 70, 1400, 940];
window.addEventListener('wheel', (e) => { if (game.notesOpen) { game.notesScroll = (game.notesScroll || 0) + e.deltaY * 0.8; } }, { passive: true });

function ellipsis(t, n) { return t.length > n ? t.slice(0, n - 1) + '…' : t; }
function wrap(t, n) { const out = []; let s = t; while (s.length > n) { let cut = s.lastIndexOf(' ', n); if (cut < n * 0.5) cut = n; out.push(s.slice(0, cut)); s = s.slice(cut).replace(/^ /, ''); } out.push(s); return out; }

// 작은 상자
export function drawNotesBox() {
  const [x, y, w, h] = NOTES_BOX, hover = false;
  ctx.fillStyle = 'rgba(14,16,26,0.86)'; rrect(x, y, w, h, 14); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = hover ? '#ffe23c' : '#4a6a9a'; ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = '900 26px ' + FONT; ctx.fillStyle = '#ffe23c'; ctx.fillText('업데이트 노트', x + 18, y + 26);
  ctx.font = '700 18px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.textAlign = 'right'; ctx.fillText('눌러서 전체 보기 ▸', x + w - 16, y + 27);
  ctx.textAlign = 'left';
  const n = PATCHES.length, rows = 6;
  for (let i = 0; i < Math.min(rows, n); i++) {
    const idx = n - 1 - i, p = PATCHES[idx], ly = y + 64 + i * 28;
    ctx.font = '900 19px ' + FONT; ctx.fillStyle = i === 0 ? '#8fd8ff' : '#9aa4b8'; ctx.fillText((idx + 1) + '번째 패치', x + 18, ly);
    ctx.font = '700 19px ' + FONT; ctx.fillStyle = i === 0 ? '#ffffff' : '#c8ccd8'; ctx.fillText('- ' + ellipsis(p.title, 14), x + 130, ly);
  }
  if (n > rows) { ctx.font = '700 16px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillText('… 이전 패치 ' + (n - rows) + '개 더', x + 18, y + h - 16); }
}
// 펼친 목록: 최신 패치가 위, 첫 번째 패치가 맨 아래
export function drawNotesOverlay() {
  ctx.fillStyle = 'rgba(6,8,14,0.6)'; ctx.fillRect(0, 0, W, H);
  const [x, y, w, h] = OV;
  ctx.fillStyle = '#151826'; rrect(x, y, w, h, 22); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#4a6a9a'; ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = '900 46px ' + FONT; ctx.fillStyle = '#ffe23c'; ctx.fillText('업데이트 노트', x + 40, y + 52);
  ctx.font = '700 22px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.textAlign = 'right';
  ctx.fillText('↑↓ 또는 마우스 휠로 넘기기 · Esc / 클릭으로 닫기', x + w - 40, y + 56);
  ctx.textAlign = 'left';
  // 줄 목록 만들기
  const lines = [];
  for (let i = PATCHES.length - 1; i >= 0; i--) {
    const p = PATCHES[i];
    lines.push({ t: (i + 1) + '번째 패치 - ' + p.title, d: p.date, head: true, latest: i === PATCHES.length - 1 });
    p.items.forEach((it) => wrap(it, 46).forEach((ln, j) => lines.push({ t: (j ? '    ' : '  · ') + ln })));
    lines.push({ t: '', gap: true });
  }
  const LH = 38, top = y + 110, view = h - 140, maxScroll = Math.max(0, lines.length * LH - view);
  game.notesScroll = Math.max(0, Math.min(maxScroll, game.notesScroll || 0));
  const s0 = game.notesScroll;
  lines.forEach((ln, i) => {
    const ly = top + i * LH - s0;
    if (ly < top - 10 || ly > top + view) return;
    if (ln.head) {
      ctx.font = '900 30px ' + FONT; ctx.fillStyle = ln.latest ? '#8fd8ff' : '#ffffff'; ctx.fillText(ln.t, x + 44, ly);
      ctx.font = '700 22px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.textAlign = 'right'; ctx.fillText(ln.d, x + w - 44, ly); ctx.textAlign = 'left';
    } else if (!ln.gap) { ctx.font = '700 25px ' + FONT; ctx.fillStyle = '#d8dce8'; ctx.fillText(ln.t, x + 44, ly); }
  });
  // 스크롤 막대
  if (maxScroll > 0) {
    const bh = Math.max(60, view * view / (lines.length * LH)), by = top + (view - bh) * (s0 / maxScroll);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + w - 18, top, 6, view);
    ctx.fillStyle = '#8fd8ff'; ctx.fillRect(x + w - 18, by, 6, bh);
  }
}
// 처음 화면에서 매 프레임: 열려 있으면 true (메뉴 입력은 막음)
export function notesFrame() {
  const c = game.click;
  if (!game.notesOpen) {
    if (c && inRect(c, NOTES_BOX)) { game.notesOpen = true; game.notesScroll = 0; game.click = null; sfx('select'); return true; }
    return false;
  }
  if (sysPressed('ArrowDown') || sysPressed('KeyS')) game.notesScroll = (game.notesScroll || 0) + 120;
  if (sysPressed('ArrowUp') || sysPressed('KeyW')) game.notesScroll = Math.max(0, (game.notesScroll || 0) - 120);
  if (sysPressed('Escape') || sysPressed('Enter') || sysPressed('Backspace') || (c && !inRect(c, OV))) { game.notesOpen = false; sfx('tick'); clearSys(); }
  game.click = null;
  return true;
}
