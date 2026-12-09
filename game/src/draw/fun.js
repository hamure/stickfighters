// 재미 기능 그리기: 규칙 룰렛 · 사건 알림 · 용암 · 운석 표시 · 보스 · 레이스 · 미션 · 업적 알림
import { FONT, GROUND, H, W, WALL_R } from '../core/const.js';
import { ctx, outlinedText, rrect } from '../gfx/ctx.js';
import { RULES, RULE_MAP } from '../data/fun.js';
import { game } from '../game/state.js';
import { BOSS_NAME, theBoss, bossPhase } from '../game/boss.js';
import { RACE_LAPS } from '../game/race.js';

// ---------------------------------------------------------------- 규칙 룰렛 (라운드 소개 중) · 규칙 표시 (대전 중)
export function drawRuleHud() {
  const r = game.rule && RULE_MAP[game.rule]; if (!r) return;
  if (game.mode === 'intro' && game.roulette) {
    const t = game.t, land = 70;
    let shown = r;
    if (t < land) { const sp = Math.max(1, Math.floor(1 + (t / land) * 7)); shown = RULES[Math.floor(t / sp) % RULES.length]; }
    const pop = t >= land ? Math.min(1, (t - land) / 6) : 0, y = 700;
    ctx.fillStyle = 'rgba(10,12,20,0.86)'; rrect(W / 2 - 360, y - 70, 720, 140, 24); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = t >= land ? shown.col : '#ffffff'; ctx.stroke();
    outlinedText('🎰 규칙 룰렛', W / 2, y - 92, 34, '#ffe23c', '#000', 'center');
    outlinedText(shown.icon + ' ' + shown.name, W / 2, y - 10, 66 + pop * 10, t >= land ? shown.col : '#ffffff', '#000', 'center');
    if (t >= land) outlinedText(shown.desc, W / 2, y + 44, 30, '#e6e6ee', '#000', 'center');
    return;
  }
  if (game.mode !== 'fight' && game.mode !== 'intro') return;
  ctx.font = '900 26px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const txt = r.icon + ' ' + r.name, w = ctx.measureText(txt).width + 36;
  ctx.fillStyle = 'rgba(10,12,20,0.8)'; rrect(W / 2 - w / 2, 150, w, 40, 14); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = r.col; ctx.stroke();
  ctx.fillStyle = r.col; ctx.fillText(txt, W / 2, 171);
}
// 스테이지 사건 알림
export function drawEventHud() {
  const b = game.evBanner;
  if (b) {
    b.t++;
    if (b.t < 150) {
      const a = b.t < 10 ? b.t / 10 : b.t > 130 ? (150 - b.t) / 20 : 1, sc = b.t < 10 ? 1.4 - b.t * 0.04 : 1;
      ctx.globalAlpha = a;
      outlinedText(b.text, W / 2, 300, 96, b.col, '#000', 'center', -0.02, sc);
      outlinedText(b.sub, W / 2, 372, 34, '#ffffff', '#000', 'center');
      ctx.globalAlpha = 1;
    } else game.evBanner = null;
  }
  const E = game.ev;
  if (E && game.mode === 'fight') {
    const left = Math.max(0, Math.ceil((E.dur - E.t) / 60));
    ctx.font = '900 24px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('⚠ 사건 ' + left + '초', W / 2, game.rule ? 212 : 172);
  }
}
// 용암 (월드 좌표, 사람 위에 반투명으로)
export function drawLava() {
  const h = game.lavaH; if (!(h > 0)) return;
  const f = game.frame || 0, y = GROUND - h;
  ctx.globalAlpha = 0.78; ctx.fillStyle = '#ff4a1e'; ctx.beginPath(); ctx.moveTo(0, GROUND + 40);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y + Math.sin(x * 0.02 + f * 0.12) * 8);
  ctx.lineTo(W, GROUND + 40); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffb41e';
  for (let i = 0; i < 12; i++) { const x = (i * 173 + f * 2) % W, yy = y + 14 + Math.sin(f * 0.2 + i) * 6; ctx.beginPath(); ctx.arc(x, yy, 6 + (i % 3) * 3, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;
}
export function drawEvMeteor(e) {
  const blink = Math.floor(e.t / 5) % 2 === 0;
  ctx.globalAlpha = 0.25 + (blink ? 0.25 : 0); ctx.fillStyle = e.rock ? '#c8a060' : '#ff3a1e';
  ctx.beginPath(); ctx.ellipse(e.x, e.gy - 4, e.r, e.r * 0.25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.9; ctx.strokeStyle = e.rock ? '#c8a060' : '#ff3a1e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(e.x, e.gy - 4, e.r * (0.4 + 0.6 * (e.warn / 55)), e.r * 0.25 * (0.4 + 0.6 * (e.warn / 55)), 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
  if (e.warn <= 18) {
    const r = e.rock ? 30 : 46;
    ctx.fillStyle = e.rock ? '#7a6248' : '#5a3a2a'; ctx.strokeStyle = '#161616'; ctx.lineWidth = 5;
    ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, rr = r * (i % 2 ? 0.8 : 1); ctx.lineTo(e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke();
    if (!e.rock) { ctx.fillStyle = '#ff8a2a'; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(e.x - r * 0.7, e.y - r * 0.5); ctx.lineTo(e.x, e.y - r * 3); ctx.lineTo(e.x + r * 0.7, e.y - r * 0.5); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
  }
}
// ---------------------------------------------------------------- 보스
export function drawBsWave(e) {
  const gy = GROUND - 2, hgt = 70 + Math.sin(e.t * 0.6) * 10;
  ctx.fillStyle = '#8a6a4a'; ctx.strokeStyle = '#161616'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(e.x - 50, gy); ctx.lineTo(e.x - e.dir * 10, gy - hgt); ctx.lineTo(e.x + e.dir * 30, gy - hgt * 0.6); ctx.lineTo(e.x + 50, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
}
export function drawBsFire(e) {
  const p = 1 + 0.15 * Math.sin(e.t * 0.8);
  ctx.fillStyle = '#b07aff'; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(e.x, e.y, 34 * p, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#ff6a1e'; ctx.beginPath(); ctx.arc(e.x, e.y, 22 * p, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(e.x, e.y, 10, 0, Math.PI * 2); ctx.fill();
}
export function drawBossHud() {
  const m = theBoss(); if (!m) return;
  const x = W / 2 - 520, y = 214, w = 1040, r = Math.max(0, m.hp / m.maxHp), ph = bossPhase(m);
  ctx.fillStyle = 'rgba(10,8,16,0.88)'; rrect(x - 14, y - 46, w + 28, 92, 16); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = ph === 3 ? '#ff3a2a' : '#b07aff'; ctx.stroke();
  outlinedText('👑 ' + BOSS_NAME + '  ·  ' + ph + '단계' + (ph === 3 ? ' (분노)' : ''), W / 2, y - 22, 30, ph === 3 ? '#ff6a4a' : '#e0c8ff', '#000', 'center');
  ctx.fillStyle = '#2a2030'; ctx.fillRect(x, y, w, 26);
  ctx.fillStyle = ph === 3 ? '#ff3a2a' : ph === 2 ? '#c85aff' : '#8a5aff'; ctx.fillRect(x, y, w * r, 26);
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; [0.33, 0.66].forEach((q) => ctx.fillRect(x + w * q - 2, y - 4, 4, 34));
  ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, 26);
  ctx.font = '900 20px ' + FONT; ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(Math.ceil(m.hp) + ' / ' + m.maxHp, x + w - 8, y + 14);
  const w0 = game.wave;
  if (w0 && w0.startF && w0.phase === 'fight') { ctx.textAlign = 'left'; ctx.fillText('⏱ ' + Math.floor((game.frame - w0.startF) / 60) + '초', x + 8, y + 14); }
}
export function drawBossOver() {
  const w = game.wave, t = game.t; if (t < 70) return false;
  if (game.ov && (game.ov.text === '패배…' || game.ov.text === '보스 격파!')) game.ov = null;   // 큰 글자와 겹치지 않게
  const a = Math.min(1, (t - 70) / 20);
  ctx.fillStyle = 'rgba(0,0,0,' + (0.6 * a) + ')'; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a;
  const won = w.phase === 'won';
  outlinedText(won ? '보스 격파!' : '패배…', W / 2, 330, 170, won ? '#ffd23c' : '#ff3a2a', '#000', 'center', -0.03);
  if (won) outlinedText('기록: ' + (w.winT / 60).toFixed(1) + '초' + (w.two ? ' (2인)' : ' (1인)'), W / 2, 520, 72, '#ffffff', '#000', 'center');
  else { const m = theBoss(); outlinedText('보스 남은 체력: ' + (m ? Math.ceil(m.hp / m.maxHp * 100) : 0) + '%', W / 2, 520, 64, '#ffffff', '#000', 'center'); }
  ctx.font = '700 32px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = '#e6e6ee';
  ctx.fillText('Enter / 약공격: 캐릭터 다시 고르기  ·  Esc: 처음 화면', W / 2, 760);
  ctx.globalAlpha = 1;
  return true;
}
// ---------------------------------------------------------------- 레이스
export function drawRaceObj(e) {
  const f = game.frame || 0;
  if (e.type === 'rcrate') {
    ctx.fillStyle = '#b08850'; ctx.strokeStyle = '#161616'; ctx.lineWidth = 4; ctx.fillRect(e.x - 34, e.y - 64, 68, 64); ctx.strokeRect(e.x - 34, e.y - 64, 68, 64);
    ctx.beginPath(); ctx.moveTo(e.x - 34, e.y - 64); ctx.lineTo(e.x + 34, e.y); ctx.moveTo(e.x + 34, e.y - 64); ctx.lineTo(e.x - 34, e.y); ctx.stroke();
  } else if (e.type === 'rboost') {
    ctx.fillStyle = '#2a2c3a'; ctx.fillRect(e.x - 70, e.y - 10, 140, 10);
    for (let i = 0; i < 3; i++) { const on = (Math.floor(f / 6) + i) % 3 === 0; ctx.fillStyle = on ? '#ffe23c' : '#3ad0ff'; ctx.beginPath(); ctx.moveTo(e.x - 50 + i * 36, e.y - 9); ctx.lineTo(e.x - 30 + i * 36, e.y - 5); ctx.lineTo(e.x - 50 + i * 36, e.y - 1); ctx.closePath(); ctx.fill(); }
  } else if (e.type === 'roil') {
    ctx.fillStyle = 'rgba(20,20,30,0.85)'; ctx.beginPath(); ctx.ellipse(e.x, e.y - 3, 90, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(150,120,255,0.4)'; ctx.beginPath(); ctx.ellipse(e.x - 20, e.y - 5, 30, 4, 0, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'rring') {
    ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(e.x, e.y, 34, 100, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(e.x, e.y, 34, 100, 0, -1 + f * 0.05, f * 0.05); ctx.stroke();
  }
}
export function drawRaceHud() {
  const R = game.race; if (!R) return;
  const x0 = 360, x1 = 1560, y = 168;
  ctx.fillStyle = 'rgba(10,12,20,0.82)'; rrect(x0 - 30, y - 34, x1 - x0 + 60, 86, 16); ctx.fill();
  ctx.fillStyle = '#3a3c4c'; ctx.fillRect(x0, y - 4, x1 - x0, 8);
  for (let i = 1; i < RACE_LAPS; i++) { ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(x0 + (x1 - x0) * i / RACE_LAPS - 1, y - 10, 2, 20); }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#fff' : '#000'; ctx.fillRect(x1 + 4 + j * 8, y - 24 + i * 8, 8, 8); }
  const cols = ['#ff7a2a', '#3a8aff'];
  [0, 1].forEach((i) => {
    const q = Math.min(1, R.d[i] / R.len), mx = x0 + (x1 - x0) * q;
    ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.arc(mx, y + (i ? 14 : -14), 13, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.font = '900 16px ' + FONT; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i ? (game.ai ? 'AI' : '2') : '1', mx, y + (i ? 14 : -14));
  });
  ctx.font = '900 24px ' + FONT; ctx.textBaseline = 'middle';
  ctx.textAlign = 'left'; ctx.fillStyle = cols[0]; ctx.fillText('P1 ' + Math.min(RACE_LAPS, R.lap[0] + 1) + '/' + RACE_LAPS + '바퀴', x0 - 20, y + 36);
  ctx.textAlign = 'right'; ctx.fillStyle = cols[1]; ctx.fillText((game.ai ? 'AI ' : 'P2 ') + Math.min(RACE_LAPS, R.lap[1] + 1) + '/' + RACE_LAPS + '바퀴', x1 + 20, y + 36);
  const lead = R.d[0] === R.d[1] ? -1 : R.d[0] > R.d[1] ? 0 : 1;
  if (lead >= 0) { ctx.textAlign = 'center'; ctx.fillStyle = cols[lead]; ctx.fillText((lead ? (game.ai ? 'AI' : 'P2') : 'P1') + ' 선두!', W / 2, y + 36); }
}
// 레이스: 화면 오른쪽 끝 결승선 표시 (월드 좌표)
export function drawRaceLine() {
  if (!game.race) return;
  for (let i = 0; i < 18; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#ffffff' : '#161616'; ctx.globalAlpha = 0.55; ctx.fillRect(WALL_R - 8 + j * 12, GROUND - 18 * 12 + i * 12, 12, 12); }
  ctx.globalAlpha = 1;
}
// ---------------------------------------------------------------- 미션
export function drawMissionHud() {
  const M = game.mission; if (!M) return;
  const D = M.D, y = 158;
  ctx.fillStyle = 'rgba(10,12,20,0.85)'; rrect(W / 2 - 440, y - 30, 880, 116, 18); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#ffd23c'; ctx.stroke();
  outlinedText('🎯 ' + D.name, W / 2, y + 2, 40, '#ffe23c', '#000', 'center');
  let prog = D.kind === 'combo' ? '이번 콤보 ' + (game.training ? (game.frame - game.training.lastT < 60 ? game.training.combo : 0) : 0) + ' / ' + D.n + '  (최고 ' + M.best + ')' : D.kind === 'beat' ? '상대를 쓰러뜨리세요' : M.cnt + ' / ' + D.n;
  if (M.done) prog = M.res.ok ? '성공!' : '실패';
  ctx.font = '900 28px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff';
  ctx.fillText(prog + '   ·   ⏱ ' + (M.t / 60).toFixed(1) + '초 / ' + D.limit + '초', W / 2, y + 48);
  ctx.font = '700 20px ' + FONT; ctx.fillStyle = '#c8ccd8';
  ctx.fillText('★★ ' + D.t2 + '초 안 · ★★★ ' + (D.kind === 'beat' ? '체력 70% 이상 남기기' : D.t3 + '초 안') + '   ·   Esc: 미션 고르기', W / 2, y + 74);
  if (M.done && M.res) {
    const a = Math.min(1, M.endT / 12);
    ctx.fillStyle = 'rgba(0,0,0,' + (0.55 * a) + ')'; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = a;
    outlinedText(M.res.ok ? '미션 성공!' : (M.t > D.limit * 60 ? '시간 초과' : '실패'), W / 2, 420, 150, M.res.ok ? '#ffd23c' : '#ff4a3a', '#000', 'center');
    if (M.res.ok) {
      for (let i = 0; i < 3; i++) { const on = i < M.res.stars, s = on && M.endT > 20 + i * 10 ? 1 : 0.8; outlinedText('★', W / 2 - 150 + i * 150, 590, 150 * s, on ? '#ffd23c' : '#3a3c4c', '#000', 'center'); }
      outlinedText('기록 ' + M.res.sec.toFixed(1) + '초' + (M.res.better ? '  ·  새 기록!' : ''), W / 2, 720, 50, '#ffffff', '#000', 'center');
    }
    ctx.font = '700 28px ' + FONT; ctx.fillStyle = '#e6e6ee'; ctx.fillText('Enter: 미션 고르기로', W / 2, 800);
    ctx.globalAlpha = 1;
  }
}
// ---------------------------------------------------------------- 업적 알림 (오른쪽 위)
export function drawToasts(y0) {
  const q = game.toasts; if (!q || !q.length) return;
  let y = y0 || 30;   // 대전 화면에선 체력바·진행판 아래에
  q.slice(0, 3).forEach((o) => {
    o.t++;
    const a = o.t < 12 ? o.t / 12 : o.t > 200 ? Math.max(0, (230 - o.t) / 30) : 1, x = W - 560 + (1 - Math.min(1, o.t / 12)) * 200;
    ctx.globalAlpha = a; ctx.fillStyle = 'rgba(16,18,28,0.94)'; rrect(x, y, 530, 86, 16); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = o.col; ctx.stroke();
    ctx.font = '900 28px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = o.col; ctx.fillText(o.text, x + 20, y + 30);
    ctx.font = '700 20px ' + FONT; ctx.fillStyle = '#d8dce6'; ctx.fillText(o.sub || '', x + 20, y + 62);
    ctx.globalAlpha = 1; y += 96;
  });
  while (q.length && q[0].t > 230) q.shift();
}
