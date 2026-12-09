// 업적 · 해금 · 미션 별 저장 (localStorage 'sf2_ach')
//  · 업적을 깨면 화면 오른쪽 위에 알림 (game.toasts)
//  · 업적 개수에 따라 색 팔레트가 열림 (캐릭터 고르기에서 특수 버튼으로 바꿈)
import { ACHIEVEMENTS, ACH_MAP, PALETTES, MISSION_DEFS } from '../data/fun.js';
import { game } from './state.js';

const KEY = 'sf2_ach';
let S = { done: {}, prog: {}, chars: {}, miss: {}, best: {} };
try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); S = Object.assign(S, s); } catch (e) { /* 처음 */ }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 꽉 참 */ } }
let onUnlock = null;
export function setAchSound(fn) { onUnlock = fn; }
export function achState() { return S; }
export function achDone(id) { return !!S.done[id]; }
export function achProg(id) { return S.prog[id] || 0; }
export function achCount() { return Object.keys(S.done).filter((k) => ACH_MAP[k]).length; }
// 지금 사람이 조종하는 선수인지 (AI끼리 시험할 때·훈련장은 업적 없음)
export function human(f) {
  if (!f || game.aiBoth || game.training || f.minion || f.mob) return false;
  return f.idx === 0 || (f.idx === 1 && !game.ai);
}
function toast(text, sub, col) {
  (game.toasts || (game.toasts = [])).push({ text, sub, col: col || '#ffd23c', t: 0 });
  if (onUnlock) try { onUnlock(); } catch (e) { /* 소리 실패 */ }
}
function unlock(id) {
  if (S.done[id] || !ACH_MAP[id]) return;
  const before = achCount();
  S.done[id] = Date.now(); save();
  toast('🏆 업적: ' + ACH_MAP[id][1], ACH_MAP[id][2]);
  const after = achCount();
  PALETTES.forEach((p) => { if (p.need > before && p.need <= after) toast('🎨 새 색 팔레트: ' + p.name, '캐릭터 고르기에서 특수 버튼으로 바꿔요', '#7ae8ff'); });
}
// 진행도 +n (목표에 닿으면 해금)
export function achAdd(id, n) {
  const a = ACH_MAP[id]; if (!a || S.done[id]) return;
  S.prog[id] = (S.prog[id] || 0) + (n == null ? 1 : n);
  if (S.prog[id] >= a[3]) unlock(id); else save();
}
// 진행도를 값으로 (별 개수처럼 다시 셀 수 있는 것)
export function achSet(id, v) {
  const a = ACH_MAP[id]; if (!a || S.done[id]) return;
  if (v > (S.prog[id] || 0)) S.prog[id] = v;
  if (S.prog[id] >= a[3]) unlock(id); else save();
}
export function achWinChar(key) {
  if (S.chars[key]) return;
  S.chars[key] = 1; achSet('all_chars', Object.keys(S.chars).length);
}
export function palUnlocked(id) { const p = PALETTES.find((x) => x.id === id); return !!p && achCount() >= p.need; }
export function unlockedPals() { return PALETTES.filter((p) => achCount() >= p.need); }
// ---------------------------------------------------------------- 미션 별
export function missionStars(key, i) { return ((S.miss[key] || [])[i]) || 0; }
export function missionTotal() { let n = 0; for (const k in S.miss) (S.miss[k] || []).forEach((s) => { n += s || 0; }); return n; }
export function setMissionStars(key, i, stars) {
  const a = S.miss[key] || (S.miss[key] = MISSION_DEFS.map(() => 0));
  const better = stars > (a[i] || 0);
  if (better) { a[i] = stars; save(); }
  const tot = missionTotal(); achSet('mission10', tot); achSet('mission30', tot);
  return better;
}
// ---------------------------------------------------------------- 대전 결과에서 부름
export function achRoundWin(w, l) {
  if (!human(w)) return;
  if (w.hp >= w.maxHp) unlock('perfect');
  if (w.revived) unlock('revive_win');
  if (game.rule) achAdd('roulette5');
  if (game.rule === 'mirror') unlock('mirror');
  const c = game.koCause;
  if (l && l.hp <= 0) {
    if (c === 'nuke') unlock('nuke_ko');
    if (c === 'ram') unlock('ride_ko');
    if (c === 'event') unlock('event_ko');
  }
}
export function achMatchWin(w) {
  if (!human(w)) return;
  unlock('first_win'); achAdd('wins50');
  if (game.ai && w.idx === 0 && game.aiLv >= 2) unlock('hard_win');
  if (game.vbattle) unlock('vb_win');
  const base = w.def && (w.def.base || w.key);
  if (['orange', 'ice', 'grey', 'nature', 'volt', 'mecha', 'replica', 'hayate', 'flare', 'gambler', 'bomber', 'water', 'assassin', 'gravity'].indexOf(w.key) >= 0) achWinChar(w.key);
  else if (base) achWinChar(base);
}
export { unlock as achUnlock, ACHIEVEMENTS };
