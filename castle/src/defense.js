// =====================================================================
//  방어 모드 — 보스전 · 웨이브
//  · 내 성(왼쪽)만 있고, 적은 오른쪽 끝에서 나와 전사와 싸운 뒤 왕을 죽이러 감
//  · 왕이 쓰러지면 게임 오버 (기록: 버틴 시간 · 넣은 대미지 · 웨이브)
//  · 혼자 / AI와 협동 / 2인 협동 / AI 관전
// =====================================================================
var PARTIES = [['solo', '혼자'], ['ai', 'AI와 협동'], ['2p', '2인 협동'], ['watch', 'AI 관전']];
var REC_KEY = 'sfcb_records_v1';
function loadRecords() { try { return Object.assign({ bossDmg: 0, bossTime: 0, wave: 0 }, JSON.parse(localStorage.getItem(REC_KEY) || '{}')); } catch (e) { return { bossDmg: 0, bossTime: 0, wave: 0 }; } }
function saveRecords(r) { menuSummary = null; try { localStorage.setItem(REC_KEY, JSON.stringify(r)); } catch (e) {} }
function fmtTime(fr) { var s = Math.floor(fr / 60); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
function fmtNum(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function isDefMode(m) { return m === 'boss' || m === 'wave'; }

