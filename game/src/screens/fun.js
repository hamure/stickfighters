// 새 화면: 설정(특별규칙) · 미션 고르기 · 업적
import { ctx, rrect, outlinedText } from '../gfx/ctx.js';
import { sfx, voice } from '../core/audio.js';
import { game } from '../game/state.js';
import { INP, clearSys, sysPressed } from '../core/controls.js';
import { inRect } from '../core/util.js';
import { FONT, H, W } from '../core/const.js';
import { CINFO, DEFS } from '../data/characters.js';
import { cfg, saveCfg, RULE_OPTS, EVENT_OPTS, FREQ, RULE_MAP, EVENT_MAP, MISSION_DEFS, ACHIEVEMENTS, PALETTES } from '../data/fun.js';
import { achCount, achDone, achProg, missionStars, missionTotal, unlockedPals } from '../game/achieve.js';
import { MISSION_CHARS, startMission } from '../game/mission.js';
import { drawFigureAt } from '../draw/hud.js';
import { drawToasts } from '../draw/fun.js';
import { openKeys } from './legacy.js';
function hue(h) { const f = (n) => { const k = (n + h / 30) % 12, v = 0.55 - 0.44 * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1))); return Math.round(v * 255).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }

function bg(t, c1) {
  ctx.fillStyle = '#16171f'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = c1 || 'rgba(255,255,255,0.04)'; ctx.lineWidth = 30;
  for (let s = -H; s < W; s += 100) { ctx.beginPath(); ctx.moveTo(s + (t * 2) % 100, H); ctx.lineTo(s + H + (t * 2) % 100, 0); ctx.stroke(); }
}
const back = () => { sfx('tick'); game.mode = 'menu'; game.t = 0; clearSys(); };
function pressedOK() { return sysPressed('Enter') || sysPressed('NumpadEnter') || sysPressed('Space') || INP[0].pl; }

// ---------------------------------------------------------------- 설정
const SROWS = [
  { k: 'rule', name: '특별규칙 · 규칙 룰렛', opts: RULE_OPTS, desc: (v) => v === 'off' ? '보통 대전' : v === 'random' ? '라운드가 시작될 때마다 룰렛을 돌려 규칙 하나가 걸려요' : RULE_MAP[v].desc + ' (매 라운드)' },
  { k: 'event', name: '특별규칙 · 스테이지 사건', opts: EVENT_OPTS, desc: (v) => v === 'off' ? '사건 없음' : v === 'random' ? '운석·용암·강풍·지진·보급 중 하나가 가끔 일어나요' : EVENT_MAP[v].desc },
  { k: 'freq', name: '사건 빈도', opts: FREQ, desc: () => '스테이지 사건이 얼마나 자주 일어날지' },
  { k: 'keys', name: '⌨ 키 설정', desc: () => '조작 키 바꾸기' },
  { k: 'back', name: '↩ 처음 화면으로', desc: () => '설정은 자동으로 저장돼요' }
];
const SROW = (i) => [360, 230 + i * 128, 1200, 104];
export function settingsFrame() {
  game.t++;
  const st = game.set || (game.set = { row: 0 });
  if (sysPressed('Escape')) { back(); return; }
  if (sysPressed('ArrowUp') || sysPressed('KeyW')) { st.row = (st.row + SROWS.length - 1) % SROWS.length; sfx('tick'); }
  if (sysPressed('ArrowDown') || sysPressed('KeyS')) { st.row = (st.row + 1) % SROWS.length; sfx('tick'); }
  let d = 0;
  if (sysPressed('ArrowLeft') || sysPressed('KeyA')) d = -1;
  if (sysPressed('ArrowRight') || sysPressed('KeyD')) d = 1;
  let ok = pressedOK();
  const c = game.click;
  if (c) SROWS.forEach((r, i) => { const R = SROW(i); if (inRect(c, R)) { st.row = i; if (r.opts) d = c.x < R[0] + R[2] / 2 + 100 ? -1 : 1; else ok = true; } });
  const r = SROWS[st.row];
  if (r.opts && (d || ok)) { const i = r.opts.findIndex((o) => o[0] === cfg[r.k]), n = r.opts.length; cfg[r.k] = r.opts[(Math.max(0, i) + (d || 1) + n) % n][0]; saveCfg(); sfx('tick'); }
  else if (ok && r.k === 'keys') { sfx('select'); openKeys('settings'); }
  else if (ok && r.k === 'back') back();
}
export function drawSettings() {
  const t = game.t, st = game.set || { row: 0 };
  bg(t);
  outlinedText('⚙ 설정', W / 2, 120, 100, '#ffffff', '#3a4a8a', 'center');
  SROWS.forEach((r, i) => {
    const R = SROW(i), on = st.row === i;
    ctx.fillStyle = on ? '#2c3460' : '#24263a'; rrect(R[0], R[1], R[2], R[3], 18); ctx.fill();
    ctx.lineWidth = on ? 6 : 3; ctx.strokeStyle = on ? '#ffe23c' : '#3a3c4c'; ctx.stroke();
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = '900 34px ' + FONT; ctx.fillStyle = '#ffffff';
    ctx.fillText(r.name, R[0] + 30, R[1] + 36);
    ctx.font = '700 22px ' + FONT; ctx.fillStyle = '#b8bccc'; ctx.fillText(r.desc(cfg[r.k]), R[0] + 30, R[1] + 76);
    if (r.opts) {
      const o = r.opts.find((x) => x[0] === cfg[r.k]) || r.opts[0];
      ctx.textAlign = 'center'; ctx.font = '900 32px ' + FONT; ctx.fillStyle = o[0] === 'off' ? '#8a8ca0' : '#ffd23c';
      ctx.fillText('◀  ' + o[1] + '  ▶', R[0] + R[2] - 280, R[1] + 36);
    }
  });
  ctx.font = '700 26px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('↑↓ 고르기 · ←→ 바꾸기 · 특별규칙은 1인·2인 대전에 적용돼요 · Esc: 처음 화면', W / 2, 1010);
}

// ---------------------------------------------------------------- 미션 고르기
const MC = (i) => { const n = MISSION_CHARS.length, w = 150, gap = 10, x0 = (W - (n * w + (n - 1) * gap)) / 2; return [x0 + i * (w + gap), 190, w, 200]; };
const MR = (i) => [380, 470 + i * 118, 1160, 100];
export function missionsFrame() {
  game.t++;
  const ms = game.ms || (game.ms = { c: 0, m: 0, busy: false });
  if (ms.busy) return;
  if (sysPressed('Escape')) { back(); return; }
  const n = MISSION_CHARS.length;
  if (sysPressed('ArrowLeft') || sysPressed('KeyA')) { ms.c = (ms.c + n - 1) % n; sfx('tick'); }
  if (sysPressed('ArrowRight') || sysPressed('KeyD')) { ms.c = (ms.c + 1) % n; sfx('tick'); }
  if (sysPressed('ArrowUp') || sysPressed('KeyW')) { ms.m = (ms.m + 3) % 4; sfx('tick'); }
  if (sysPressed('ArrowDown') || sysPressed('KeyS')) { ms.m = (ms.m + 1) % 4; sfx('tick'); }
  let go = pressedOK();
  const c = game.click;
  if (c) { for (let i = 0; i < n; i++) if (inRect(c, MC(i))) { ms.c = i; sfx('tick'); } for (let i = 0; i < 4; i++) if (inRect(c, MR(i))) { if (ms.m === i) go = true; ms.m = i; sfx('tick'); } }
  if (go) {
    ms.busy = true; sfx('select'); voice(CINFO[MISSION_CHARS[ms.c]].voice);
    startMission(MISSION_CHARS[ms.c], ms.m).then(() => { ms.busy = false; }).catch(() => { ms.busy = false; game.mode = 'mission'; });
  }
}
export function drawMissions() {
  const t = game.t, ms = game.ms || { c: 0, m: 0 };
  bg(t);
  outlinedText('🎯 미션', W / 2, 90, 90, '#ffffff', '#c8501e', 'center');
  ctx.font = '900 28px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23c'; ctx.textBaseline = 'middle';
  ctx.fillText('모은 별 ★ ' + missionTotal() + ' / ' + MISSION_CHARS.length * 12, W / 2, 158);
  MISSION_CHARS.forEach((k, i) => {
    const R = MC(i), on = ms.c === i, st = MISSION_DEFS.reduce((a, d, j) => a + missionStars(k, j), 0);
    ctx.fillStyle = on ? CINFO[k].bg : '#24263a'; rrect(R[0], R[1], R[2], R[3], 14); ctx.fill();
    ctx.lineWidth = on ? 6 : 2; ctx.strokeStyle = on ? '#ffe23c' : '#3a3c4c'; ctx.stroke();
    drawFigureAt(CINFO[k].pose, R[0] + R[2] / 2, R[1] + 150, 0.3, DEFS[k].color, 1, CINFO[k].wpn, false, k);
    ctx.font = '900 20px ' + FONT; ctx.fillStyle = '#fff'; ctx.fillText(DEFS[k].name, R[0] + R[2] / 2, R[1] + 170);
    ctx.font = '900 18px ' + FONT; ctx.fillStyle = st >= 12 ? '#ffd23c' : '#c8ccd8'; ctx.fillText('★ ' + st + '/12', R[0] + R[2] / 2, R[1] + 190);
  });
  const key = MISSION_CHARS[ms.c];
  outlinedText(DEFS[key].name + '의 미션', W / 2, 432, 44, CINFO[key].name, '#000', 'center');
  MISSION_DEFS.forEach((d, i) => {
    const R = MR(i), on = ms.m === i, s = missionStars(key, i);
    ctx.fillStyle = on ? '#2c3460' : '#24263a'; rrect(R[0], R[1], R[2], R[3], 16); ctx.fill();
    ctx.lineWidth = on ? 6 : 2; ctx.strokeStyle = on ? '#ffe23c' : '#3a3c4c'; ctx.stroke();
    ctx.textAlign = 'left'; ctx.font = '900 34px ' + FONT; ctx.fillStyle = '#fff'; ctx.fillText((i + 1) + '. ' + d.name, R[0] + 30, R[1] + 36);
    ctx.font = '700 21px ' + FONT; ctx.fillStyle = '#b8bccc';
    ctx.fillText('★ 성공 · ★★ ' + d.t2 + '초 안 · ★★★ ' + (d.kind === 'beat' ? '체력 70% 이상 남기기' : d.t3 + '초 안') + ' · 제한 ' + d.limit + '초', R[0] + 30, R[1] + 74);
    ctx.textAlign = 'right'; ctx.font = '900 54px ' + FONT;
    for (let j = 0; j < 3; j++) { ctx.fillStyle = j < s ? '#ffd23c' : '#3a3c4c'; ctx.fillText('★', R[0] + R[2] - 30 - (2 - j) * 56, R[1] + 52); }
  });
  ctx.font = '700 26px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('←→ 캐릭터 · ↑↓ 미션 · Enter 시작 · 미션 중 Esc: 돌아오기 · Esc: 처음 화면', W / 2, 1010);
  if (game.ms && game.ms.busy) outlinedText('불러오는 중…', W / 2, 960, 36, '#ffe23c', '#000', 'center');
  drawToasts();
}

// ---------------------------------------------------------------- 업적
const AC = (i) => [70 + (i % 5) * 360, 190 + Math.floor(i / 5) * 132, 340, 118];
export function achieveFrame() {
  game.t++;
  if (sysPressed('Escape') || pressedOK() || (game.click && game.click.y > 960)) back();
}
export function drawAchieve() {
  const t = game.t; bg(t);
  outlinedText('🏆 업적', W / 2, 90, 90, '#ffffff', '#b8860b', 'center');
  ctx.font = '900 28px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffd23c';
  ctx.fillText('달성 ' + achCount() + ' / ' + ACHIEVEMENTS.length, W / 2, 156);
  ACHIEVEMENTS.forEach((a, i) => {
    const R = AC(i), done = achDone(a[0]), p = Math.min(a[3], achProg(a[0]));
    ctx.fillStyle = done ? '#3a3220' : '#22242e'; rrect(R[0], R[1], R[2], R[3], 14); ctx.fill();
    ctx.lineWidth = done ? 4 : 2; ctx.strokeStyle = done ? '#ffd23c' : '#3a3c4c'; ctx.stroke();
    ctx.textAlign = 'left'; ctx.font = '900 26px ' + FONT; ctx.fillStyle = done ? '#ffd23c' : '#9a9cac';
    ctx.fillText((done ? '🏆 ' : '🔒 ') + a[1], R[0] + 16, R[1] + 30);
    ctx.font = '700 17px ' + FONT; ctx.fillStyle = done ? '#e6e0c8' : '#8a8ca0';
    ctx.fillText(a[2], R[0] + 16, R[1] + 64);
    if (a[3] > 1 && !done) { ctx.fillStyle = '#3a3c4c'; ctx.fillRect(R[0] + 16, R[1] + 88, R[2] - 100, 12); ctx.fillStyle = '#6ad06a'; ctx.fillRect(R[0] + 16, R[1] + 88, (R[2] - 100) * p / a[3], 12); ctx.font = '700 17px ' + FONT; ctx.fillStyle = '#c8ccd8'; ctx.fillText(p + '/' + a[3], R[0] + R[2] - 76, R[1] + 95); }
  });
  const pals = unlockedPals().map((p) => p.id), y = 880;
  ctx.textAlign = 'center'; ctx.font = '900 26px ' + FONT; ctx.fillStyle = '#9fe0ff'; ctx.fillText('🎨 색 팔레트 (캐릭터 고르기에서 특수 버튼으로 바꿔요)', W / 2, y);
  PALETTES.forEach((p, i) => {
    const x = W / 2 - 2 * 260 + i * 260, open = pals.indexOf(p.id) >= 0, col = p.color === 'rainbow' ? hue((t * 4) % 360) : p.color || '#e15f14';
    ctx.fillStyle = open ? '#24263a' : '#1a1b22'; rrect(x - 110, y + 24, 220, 60, 12); ctx.fill();
    ctx.fillStyle = open ? col : '#3a3c4c'; ctx.beginPath(); ctx.arc(x - 70, y + 54, 16, 0, Math.PI * 2); ctx.fill();
    ctx.font = '900 22px ' + FONT; ctx.fillStyle = open ? '#fff' : '#6a6c7c'; ctx.textAlign = 'left';
    ctx.fillText(open ? p.name : '🔒 업적 ' + p.need + '개', x - 44, y + 54);
  });
  ctx.font = '700 24px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillText('Esc / Enter: 처음 화면', W / 2, 1040);
}
// 캐릭터 고르기: 색 팔레트 바꾸기 (특수 버튼)
export function cyclePal(p) {
  const list = unlockedPals(); if (list.length <= 1) return false;
  const pal = game.pal || (game.pal = ['base', 'base']);
  const i = list.findIndex((x) => x.id === pal[p]);
  pal[p] = list[(i + 1) % list.length].id; sfx('tick');
  return true;
}
export function drawPalHint() {
  const list = unlockedPals(); if (list.length <= 1) return;
  const pal = game.pal || ['base', 'base'];
  ctx.font = '900 24px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  [0, 1].forEach((p) => {
    if (p === 1 && game.ai) return;
    const P = PALETTES.find((x) => x.id === pal[p]) || PALETTES[0];
    ctx.fillStyle = 'rgba(10,12,20,0.75)'; rrect((p ? 1440 : 480) - 230, 828, 460, 44, 12); ctx.fill();
    ctx.fillStyle = P.color && P.color !== 'rainbow' ? P.color : P.color === 'rainbow' ? hue((game.t * 4) % 360) : '#ffffff';
    ctx.fillText('🎨 색: ' + P.name + '  (특수 버튼으로 바꾸기)', p ? 1440 : 480, 850);
  });
}
