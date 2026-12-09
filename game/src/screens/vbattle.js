// 탈것 대전 화면: 1인/2인 고르기 · 탈것 고르기
import { sfx } from '../core/audio.js';
import { FONT, H, W } from '../core/const.js';
import { INP, sysPressed } from '../core/controls.js';
import { inRect } from '../core/util.js';
import { game } from '../game/state.js';
import { VEH, VKINDS } from '../game/vehicle.js';
import { BK } from '../data/vehicles.js';
import { VB_HP, VB_INFO } from '../game/vbattle.js';
import { drawVehicleAt } from '../draw/vehicle.js';
import { ctx, outlinedText, rrect } from '../gfx/ctx.js';
import { openSelect, openStage } from './legacy.js';

function bg(t) {
  ctx.fillStyle = '#16171f'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 30;
  for (let s2 = -H; s2 < W; s2 += 100) { ctx.beginPath(); ctx.moveTo(s2 + (t * 2) % 100, H); ctx.lineTo(s2 + H + (t * 2) % 100, 0); ctx.stroke(); }
}

// ---------------------------------------------------------------- 1인 / 2인
const VBM_BTN = (i) => [460, 560 + i * 150, 1000, 120];
export function vbMenuFrame() {
  game.t++;
  if (sysPressed('Escape')) { game.vbattle = false; game.mode = 'menu'; game.t = 0; return; }
  if (sysPressed('ArrowUp') || sysPressed('KeyW') || sysPressed('ArrowDown') || sysPressed('KeyS')) { game.vbmSel = 1 - (game.vbmSel || 0); sfx('tick'); }
  let act = -1;
  if (game.click) for (let i = 0; i < 2; i++) if (inRect(game.click, VBM_BTN(i))) act = i;
  if (sysPressed('Enter') || sysPressed('NumpadEnter') || sysPressed('Space') || INP[0].pl) act = game.vbmSel || 0;
  if (act === 0) { sfx('select'); game.mode = 'diff'; game.t = 0; }                       // AI 난이도 → 캐릭터 선택
  else if (act === 1) { sfx('select'); game.ai = false; openSelect(); }
}
export function drawVbMenu() {
  const t = game.t; bg(t);
  outlinedText(game.vrace ? '탈것 레이스' : '탈것 대전', W / 2, 130, 120, '#ffffff', '#e8a01e', 'center', -0.02);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 34px ' + FONT; ctx.fillStyle = '#ffd23c'; ctx.fillText('데스매치: 상대의 탈것 3대를 먼저 부수면 승리!', W / 2, 250);
  ctx.font = '700 28px ' + FONT; ctx.fillStyle = '#d8dce8';
  ['탄 사람은 다치지 않고 탈것이 대신 맞아요 · 부서지면 3초 뒤 재출격',
    '앞앞 = 니트로 부스터 (트릭·드리프트로 충전) · 하늘 탈것은 연료가 있어요 (착륙하면 충전)',
    '정비 상자(수리·니트로·탄약·방패) · 점프대 · 부스터 패드 · 기름 웅덩이',
    '맨몸일 때 상대 탈것 위로 뛰어올라 연타하면 빼앗아 탈 수 있어요 · 위+강 = 대공 사격'].forEach((s, i) => ctx.fillText(s, W / 2, 320 + i * 46));
  ['1인 (AI 상대)', '2인 (사람끼리)'].forEach((lab, i) => {
    const r = VBM_BTN(i), on = (game.vbmSel || 0) === i, pul = on ? Math.sin(t / 6) * 3 : 0;
    ctx.fillStyle = on ? '#e8a01e' : '#5a3a0a'; rrect(r[0] - pul, r[1] - pul, r[2] + pul * 2, r[3] + pul * 2, 20); ctx.fill();
    ctx.lineWidth = on ? 7 : 3; ctx.strokeStyle = on ? '#ffe23c' : '#4a4c5c'; ctx.stroke();
    ctx.font = '900 54px ' + FONT; ctx.fillStyle = '#fff'; ctx.fillText(lab, r[0] + r[2] / 2, r[1] + r[3] / 2 + 2);
  });
  ctx.font = '700 26px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('↑↓ 로 고르고 Enter (또는 약공격) · Esc: 처음 화면', W / 2, 1020);
}

// ---------------------------------------------------------------- 탈것 고르기
const nV = () => VKINDS.length;
function CARD(i) {
  const n = nV(); if (n <= 7) return [60 + i * 260, 250, 240, 250];
  const cols = Math.ceil(n / 2), w = Math.floor(1800 / cols) - 12, row = i < cols ? 0 : 1, c = i % cols;
  return [60 + c * (w + 12), 180 + row * 180, w, 168];
}
const iconSc = (k) => (ICON_SC[BK(k)] || 0.4) / ((VEH[k] && VEH[k].size) || 1) * (nV() > 7 ? 0.62 : 1);
const ICON_SC = { skate: 0.9, bike: 0.62, car: 0.42, moto: 0.55, gunship: 0.27, scout: 0.36, plane: 0.31 };
export function openVsel() {
  game.mode = 'vsel'; game.t = 0; sfx('select');
  const prev = (game.vpick || ['car', 'moto']).map((k) => (VEH[k] ? k : 'car'));
  game.vs = [{ cur: Math.max(0, VKINDS.indexOf(prev[0])), done: false }, { cur: Math.max(0, VKINDS.indexOf(prev[1])), done: false }];
  game.vsT = 0; game.vsAiT = 0;
}
export function vselFrame() {
  game.t++;
  if (sysPressed('Escape')) { openSelect(); return; }
  const players = game.ai ? 1 : 2;
  for (let p = 0; p < players; p++) {
    const c = game.vs[p], inp = INP[p];
    if (!c.done) {
      if (inp.pleft) { c.cur = (c.cur + nV() - 1) % nV(); sfx('tick'); }
      if (inp.pright) { c.cur = (c.cur + 1) % nV(); sfx('tick'); }
      if (inp.pup || inp.pl) { c.done = true; sfx('select'); }
    } else if (inp.pdown || inp.ph) { c.done = false; sfx('tick'); }
  }
  if (game.click) for (let i = 0; i < nV(); i++) if (inRect(game.click, CARD(i))) {
    const p = (game.ai || !game.vs[0].done) ? 0 : 1, c = game.vs[p];
    if (c.done && c.cur === i) c.done = false; else { c.cur = i; c.done = true; sfx('select'); }
  }
  if (game.ai) {
    // AI 는 플레이어가 고른 뒤 무작위로 하나
    const a = game.vs[1];
    if (!game.vs[0].done) { a.done = false; game.vsAiT = 0; }
    else if (!a.done) { game.vsAiT++; if (game.vsAiT % 5 === 1) { a.cur = Math.floor(Math.random() * nV()); sfx('tick'); } if (game.vsAiT > 35) { a.done = true; sfx('select'); } }
  }
  if (game.vs[0].done && game.vs[1].done) {
    if (++game.vsT > 40) { game.vpick = [VKINDS[game.vs[0].cur], VKINDS[game.vs[1].cur]]; openStage(); }
  } else game.vsT = 0;
}
function statBar(x, y, label, v, col) {
  ctx.textAlign = 'left'; ctx.font = '700 22px ' + FONT; ctx.fillStyle = '#c8ccd8'; ctx.fillText(label, x, y);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + 80, y - 8, 300, 16);
  ctx.fillStyle = col; ctx.fillRect(x + 80, y - 8, 300 * v, 16);
}
export function drawVsel() {
  const t = game.t; bg(t);
  outlinedText('탈것 고르기', W / 2, 110, 100, '#ffffff', '#e8a01e', 'center', -0.02);
  ctx.textBaseline = 'middle';
  for (let i = 0; i < nV(); i++) {
    const k = VKINDS[i], r = CARD(i), p0 = game.vs[0].cur === i, p1 = game.vs[1].cur === i;
    ctx.fillStyle = '#22253a'; rrect(r[0], r[1], r[2], r[3], 16); ctx.fill();
    ctx.lineWidth = p0 || p1 ? 7 : 3; ctx.strokeStyle = p0 && p1 ? '#ffffff' : p0 ? '#ff7a2a' : p1 ? '#3a8aff' : '#3a3c4c'; ctx.stroke();
    const bk = BK(k), sm = nV() > 7;
    drawVehicleAt(k, r[0] + r[2] / 2 + (bk === 'gunship' ? 40 : bk === 'plane' ? 20 : 0) * (sm ? 0.6 : 1), r[1] + r[3] - (sm ? 40 : 60), 1, iconSc(k), { crank: t * 0.05 });
    ctx.textAlign = 'center'; ctx.font = '900 ' + (sm ? 24 : 30) + 'px ' + FONT; ctx.fillStyle = '#ffffff'; ctx.fillText(VEH[k].name, r[0] + r[2] / 2, r[1] + r[3] - (sm ? 16 : 24));
    if (p0) outlinedText(game.vs[0].done ? '1P ✔' : '1P', r[0] + 40, r[1] + 26, 30, '#ff7a2a', '#161616', 'center');
    if (p1) outlinedText(game.vs[1].done ? (game.ai ? 'AI ✔' : '2P ✔') : (game.ai ? 'AI' : '2P'), r[0] + r[2] - 40, r[1] + 26, 30, '#3a8aff', '#161616', 'center');
  }
  // 아래: 플레이어별 정보
  [0, 1].forEach((p) => {
    const k = VKINDS[game.vs[p].cur], S = VEH[k], I = VB_INFO[k], x = p === 0 ? 120 : 1020, y = 560;
    ctx.fillStyle = 'rgba(14,16,26,0.86)'; rrect(x - 30, y - 30, 820, 380, 18); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = p === 0 ? '#ff7a2a' : '#3a8aff'; ctx.stroke();
    ctx.textAlign = 'left'; ctx.font = '900 44px ' + FONT; ctx.fillStyle = p === 0 ? '#ff9a5a' : '#7ab0ff';
    ctx.fillText((p === 0 ? '1P' : game.ai ? 'AI' : '2P') + '  ' + S.name + (S.fly ? '  (하늘)' : ''), x, y + 10);
    statBar(x, y + 80, '속도', Math.min(1, S.max / 20), '#ffd23c');
    statBar(x, y + 120, '내구도', Math.min(1, VB_HP[k] / 480), '#6ad0c8');
    ctx.font = '700 26px ' + FONT; ctx.fillStyle = '#e6e6ee';
    ['약: ' + (S.fly ? (I.weapL || '기관총') : '원래 약공격'), I.weap[0], I.weap[1]].forEach((s, j) => ctx.fillText(s, x, y + 175 + j * 38));
    ctx.font = '900 26px ' + FONT; ctx.fillStyle = '#ffd23c'; ctx.fillText('고유 능력: ' + I.perk, x, y + 300);
  });
  ctx.textAlign = 'center'; ctx.font = '700 26px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText('←→ 로 고르고 위/약 = 결정 · 아래/강 = 취소 · 마우스로 눌러도 돼요 · Esc: 캐릭터 다시 고르기', W / 2, 1010);
}
