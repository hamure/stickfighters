// 탈것 대전 그리기: 경기장 장치 · 정비 상자 · 남은 탈것 · 재출격 표시
import { FONT, GROUND, W } from '../core/const.js';
import { game } from '../game/state.js';
import { ctx, outlinedText, rrect } from '../gfx/ctx.js';
import { iconK, drawVehicleAt } from './vehicle.js';

const INK = '#161616';
// 점프대 · 부스터 패드 · 기름 웅덩이 (무대 바닥 위)
export function drawVbDevices() {
  if (!game.vbattle || !game.vbDev) return;
  const t = game.frame || 0, y = GROUND;
  game.vbDev.forEach((d) => {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.translate(d.x, y); ctx.scale(0.45, 0.45); ctx.translate(-d.x, -y);   // 작아진 탈것에 맞게
    if (d.k === 'ramp') {
      ctx.fillStyle = '#d9a066'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(d.x - 90, y); ctx.lineTo(d.x - 30, y - 46); ctx.lineTo(d.x + 30, y - 46); ctx.lineTo(d.x + 90, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 6;
      [[-60, -1], [60, 1]].forEach(([ox, s]) => { ctx.beginPath(); ctx.moveTo(d.x + ox - 12 * s, y - 12); ctx.lineTo(d.x + ox, y - 26); ctx.lineTo(d.x + ox + 12 * s, y - 12); ctx.stroke(); });
    } else if (d.k === 'boost') {
      const on = Math.floor(t / 6) % 2;
      ctx.fillStyle = '#2a2c3a'; rrect(d.x - 70, y - 10, 140, 12, 5); ctx.fill();
      ctx.strokeStyle = on ? '#ffd23c' : '#ff8a2a'; ctx.lineWidth = 6;
      for (let i = 0; i < 3; i++) { const ox = 14 + i * 18; [1, -1].forEach((s) => { ctx.beginPath(); ctx.moveTo(d.x + s * (ox - 6), y - 9); ctx.lineTo(d.x + s * ox, y - 4); ctx.lineTo(d.x + s * (ox - 6), y + 1); ctx.stroke(); }); }
    } else if (d.k === 'oil') {
      ctx.fillStyle = '#141418'; ctx.beginPath(); ctx.ellipse(d.x, y - 2, 80, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(160,120,255,0.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(d.x - 14, y - 4, 34, 4, 0, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(90,220,200,0.45)'; ctx.beginPath(); ctx.ellipse(d.x + 22, y - 3, 22, 3, 0, Math.PI, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  });
}
// 정비 상자 그림
export function drawCrate(it) {
  const x = it.x, y = it.y;
  const col = { repair: '#3cdc5a', nitro: '#ff8a2a', ammo: '#e8c040', shield: '#6aa8ff' }[it.ck] || '#ccc';
  ctx.save();
  ctx.fillStyle = '#5a4630'; ctx.strokeStyle = INK; ctx.lineWidth = 4; rrect(x - 40, y - 36, 80, 72, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = col; rrect(x - 30, y - 26, 60, 52, 8); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.fillStyle = INK;
  if (it.ck === 'repair') { ctx.beginPath(); ctx.moveTo(x - 14, y + 14); ctx.lineTo(x + 10, y - 10); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 12, y - 12, 8, 0, Math.PI * 2); ctx.stroke(); }
  else if (it.ck === 'nitro') { ctx.beginPath(); ctx.moveTo(x + 4, y - 20); ctx.lineTo(x - 10, y + 2); ctx.lineTo(x + 2, y + 2); ctx.lineTo(x - 4, y + 20); ctx.lineTo(x + 12, y - 4); ctx.lineTo(x, y - 4); ctx.closePath(); ctx.fill(); }
  else if (it.ck === 'ammo') { for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 12, y - 16); ctx.lineTo(x + i * 12 + 5, y - 8); ctx.lineTo(x + i * 12 + 5, y + 16); ctx.lineTo(x + i * 12 - 5, y + 16); ctx.lineTo(x + i * 12 - 5, y - 8); ctx.closePath(); ctx.fill(); } }
  else if (it.ck === 'shield') { ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x + 18, y - 12); ctx.lineTo(x + 14, y + 8); ctx.lineTo(x, y + 20); ctx.lineTo(x - 14, y + 8); ctx.lineTo(x - 18, y - 12); ctx.closePath(); ctx.stroke(); }
  ctx.restore();
}
// HUD: 이름 아래에 남은 탈것 · 맨몸이면 머리 위에 재출격까지 남은 시간
export function drawVbHud() {
  game.f.forEach((f, i) => {
    const lives = f.vlives == null ? 3 : f.vlives, kind = (game.vpick && game.vpick[i]) || 'car';
    const x0 = i === 0 ? 70 : W - 70, y = 150;
    ctx.font = '900 26px ' + FONT; ctx.textBaseline = 'middle'; ctx.textAlign = i === 0 ? 'left' : 'right'; ctx.fillStyle = '#ffffff';
    ctx.fillText('남은 탈것', x0, y);
    for (let j = 0; j < 3; j++) {
      const cx = i === 0 ? x0 + 150 + j * 70 : x0 - 150 - j * 70;
      ctx.globalAlpha = j < lives ? 1 : 0.22;
      drawVehicleAt(kind, cx, y + 16, 1, iconK(kind, 0.72), {});
      ctx.globalAlpha = 1;
    }
    if (!f.ride && f.hp > 0 && lives > 0 && f.vbPending && f.vbWait > 0 && f.pts) {
      outlinedText('재출격 ' + Math.ceil(f.vbWait / 60), f.pts[4], f.pts[5] - 70, 36, '#ffd23c', '#161616', 'center');
    }
  });
}
