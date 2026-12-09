// 네트워크 대전 (PeerJS · WebRTC 직접 연결)
//  · 호스트가 게임을 전부 계산하고, 손님은 입력만 보냄 → 호스트가 매 프레임 '화면 상태'를 압축해서 보내 줌
//  · 그래서 두 컴퓨터의 계산이 어긋날 일이 없음 (손님은 호스트 화면을 그대로 그림)
//  · 방 코드 6자리 · 링크(?room=코드)로 바로 참가 · 연결 중개는 PeerJS 공개 서버 (주소에 ?peer=호스트:포트 로 바꿀 수 있음)
import Peer from 'peerjs';
import { game } from '../game/state.js';
import { INP, BTN, rvPressed, setRemoteInput, sysPressed } from '../core/controls.js';
import { setAudioTap, sfx, tone, voice } from '../core/audio.js';
import { CHARS, DEFS } from '../data/characters.js';
import { BUILTIN } from '../chars/roster.js';
import { prepareStage } from '../stage/library.js';

const PREFIX = 'stickfighters-v1-';
const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FIGHT_MODES = new Set(['vscard', 'intro', 'fight', 'ko', 'revive', 'replay', 'result', 'pause']);
// 손님에게 보내지 않는 게임 값 (그림·물리·기록용이거나 각자 컴퓨터의 것)
const SKIP_G = new Set(['f', 'mobs', 'minions', 'buf', 'replay', 'scene', 'ents', 'parts', 'words', 'lines', 'stage', 'stagePrep', 'plats', 'spawns', 'stageHalo',
  'click', 'set', 'kb', 'keysFrom', 'notesOpen', 'menuSel', 'toasts', 'ms', 'curEnt', 'focus', 'training', 'mission', 'wave', 'race', 'aiBoth']);
const SKIP_F = new Set(['def', 'move', 'inp', 'body', 'pts', 'ghosts', 'trail', 'hitList', 'cdTgt', 'charx', 'tune']);

export const net = { role: null, peer: null, conn: null, code: '', status: 'idle', msg: '', ping: 0, peers: 0, connected: false,
  remote: { h: 0, p: 0, rv: false }, snap: null, snapSeq: 0, sendSeq: 0, lastApplied: 0, busy: false, stage: null, stageReady: null, savedChars: null, audio: [], badKeys: new Set(), badF: new Set(), lastIn: 0, pingT: 0 };

export function netHost() { return net.role === 'host' && net.connected; }
export function netGuest() { return net.role === 'guest' && net.connected; }
export function netActive() { return net.connected; }

function peerOpts() {
  const q = new URLSearchParams(location.search).get('peer');
  if (!q) return { debug: 1 };
  const [host, port] = q.split(':');
  return { host, port: +(port || 9000), path: '/', secure: false, debug: 1 };
}
function newCode() { let s = ''; for (let i = 0; i < 6; i++) s += CODE_CH[Math.floor(Math.random() * CODE_CH.length)]; return s; }
export function inviteLink() { const u = new URL(location.href); u.searchParams.set('room', net.code); return u.toString(); }

// ---------------------------------------------------------------- 연결
export function hostRoom(onChange) {
  closeNet(true);
  net.role = 'host'; net.code = newCode(); net.status = 'opening'; net.msg = '방을 여는 중…'; onChange && onChange();
  const peer = net.peer = new Peer(PREFIX + net.code, peerOpts());
  peer.on('open', () => { net.status = 'waiting'; net.msg = '친구를 기다리는 중…'; onChange && onChange(); });
  peer.on('connection', (c) => {
    if (net.conn) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 300); }); return; }
    attach(c, onChange);
  });
  peer.on('error', (e) => { if (e.type === 'unavailable-id') { hostRoom(onChange); return; } fail(e, onChange); });
  peer.on('disconnected', () => { if (!net.connected && net.peer) try { net.peer.reconnect(); } catch (e) { /* 무시 */ } });
}
export function joinRoom(code, onChange) {
  closeNet(true);
  net.role = 'guest'; net.code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); net.status = 'opening'; net.msg = '연결하는 중…'; onChange && onChange();
  if (net.code.length < 4) { net.status = 'error'; net.msg = '방 코드를 확인해 주세요'; onChange && onChange(); return; }
  const peer = net.peer = new Peer(peerOpts());
  peer.on('open', () => {
    const c = peer.connect(PREFIX + net.code, { reliable: true, serialization: 'binary' });
    attach(c, onChange);
    setTimeout(() => { if (!net.connected && net.role === 'guest' && net.status === 'opening') { net.status = 'error'; net.msg = '방을 찾지 못했어요 (코드 확인 · 호스트가 방을 열어 두었는지 확인)'; onChange && onChange(); } }, 12000);
  });
  peer.on('error', (e) => fail(e, onChange));
}
function fail(e, onChange) {
  const t = e && e.type;
  net.status = 'error';
  net.msg = t === 'peer-unavailable' ? '방을 찾지 못했어요 (코드를 다시 확인해 주세요)' : t === 'network' || t === 'server-error' || t === 'socket-error' ? '연결 중개 서버에 닿지 않아요 (인터넷 · 회사망 차단 여부 확인)' : t === 'browser-incompatible' ? '이 브라우저는 네트워크 대전을 지원하지 않아요' : '연결 오류: ' + (t || e);
  onChange && onChange();
}
function attach(c, onChange) {
  net.conn = c;
  c.on('open', () => {
    net.connected = true; net.status = 'connected'; net.msg = '연결됐어요!';
    c.send({ t: 'hello', ver: 1, role: net.role });
    startSession();
    onChange && onChange();
  });
  c.on('data', (d) => onData(d, onChange));
  c.on('close', () => lost('상대와 연결이 끊어졌어요', onChange));
  c.on('error', () => lost('연결 오류로 끊어졌어요', onChange));
}
function lost(msg, onChange) {
  if (!net.role) return;
  const was = net.connected;
  endSession();
  net.connected = false; net.conn = null; net.status = 'error'; net.msg = msg;
  if (was) { game.mode = 'online'; game.t = 0; game.netNotice = msg; }
  onChange && onChange();
}
export function closeNet(silent) {
  const c = net.conn, p = net.peer;
  if (c) { try { c.send({ t: 'bye' }); } catch (e) { /* 무시 */ } try { c.close(); } catch (e) { /* 무시 */ } }
  if (p) try { p.destroy(); } catch (e) { /* 무시 */ }
  endSession();
  Object.assign(net, { role: null, peer: null, conn: null, connected: false, status: 'idle', msg: silent ? '' : net.msg, snap: null, lastApplied: 0, stage: null, stageReady: null });
}

// 세션 동안은 기본 캐릭터만 (두 컴퓨터의 캐릭터 목록을 같게)
function startSession() {
  if (!net.savedChars) net.savedChars = CHARS.slice();
  CHARS.length = 0; BUILTIN.forEach((k) => { if (DEFS[k]) CHARS.push(k); });
  net.remote = { h: 0, p: 0, rv: false };
  if (net.role === 'host') {
    setRemoteInput(() => net.remote);
    setAudioTap((a) => { if (net.audio.length < 60) net.audio.push(a); });
  }
  showBadge();
}
function endSession() {
  setRemoteInput(null); setAudioTap(null);
  if (net.savedChars) { CHARS.length = 0; net.savedChars.forEach((k) => CHARS.push(k)); net.savedChars = null; }
  hideBadge();
}

// ---------------------------------------------------------------- 받은 메시지
function onData(d, onChange) {
  if (!d || typeof d !== 'object') return;
  switch (d.t) {
    case 'hello': break;
    case 'full': net.status = 'error'; net.msg = '이미 다른 사람이 들어간 방이에요'; onChange && onChange(); break;
    case 'bye': lost('상대가 나갔어요', onChange); break;
    case 'i': net.remote.h = d.h | 0; net.remote.p |= d.p | 0; net.remote.rv = !!d.rv; net.lastIn = performance.now(); break;
    case 'ping': net.conn && net.conn.send({ t: 'pong', s: d.s }); break;
    case 'pong': net.ping = Math.round(performance.now() - d.s); updateBadge(); break;
    case 's': if (d.n > net.snapSeq) { net.snapSeq = d.n; inflate(d.d).then((o) => { if (d.n >= net.lastApplied) { net.snap = o; net.lastApplied = d.n; } }).catch(() => {}); } break;
    case 'stage':
      net.stage = d.st; net.stageReady = null;
      prepareStage(d.st).then((prep) => { if (net.stage === d.st) { net.stageReady = prep; } }).catch(() => { net.msg = '배경을 불러오지 못했어요'; });
      break;
  }
}

// ---------------------------------------------------------------- 호스트: 매 프레임 화면 상태 보내기
const R = (k, v) => (typeof v === 'number' ? (Number.isInteger(v) ? v : Math.round(v * 10) / 10) : v);
function pickG() {
  const g = {};
  for (const k in game) {
    if (SKIP_G.has(k) || net.badKeys.has(k)) continue;
    const v = game[k];
    if (v == null || typeof v !== 'object') { if (typeof v !== 'function') g[k] = v; continue; }
    try { const s = JSON.stringify(v, R); if (s.length > 40000) { net.badKeys.add(k); continue; } g[k] = v; } catch (e) { net.badKeys.add(k); }
  }
  g.stageId = game.stage;
  return g;
}
function pickF(f) {
  const o = {};
  for (const k in f) {
    if (SKIP_F.has(k) || net.badF.has(k)) continue;
    const v = f[k];
    if (v == null || typeof v !== 'object') { if (typeof v !== 'function') o[k] = v; continue; }
    try { const s = JSON.stringify(v, R); if (s.length > 4000) { net.badF.add(k); continue; } o[k] = v; } catch (e) { net.badF.add(k); }
  }
  if (f.move) o.move = { total: f.move.total, title: f.move.title, super: !!f.move.super };
  return o;
}
export function netHostAfterTick() {
  if (!netHost() || !net.conn) return;
  if (game.mode === 'menu') { closeNet(true); return; }   // 호스트가 메뉴로 나가면 세션 끝
  if (net.busy) return;
  // 50ms 넘게 밀려 있으면 이번 프레임은 건너뜀 (느린 회선 보호)
  const dc = net.conn.dataChannel; if (dc && dc.bufferedAmount > 200000) return;
  const fight = FIGHT_MODES.has(game.mode) || game.mode === 'pause';
  let sc = null, rp = null;
  if (fight) {
    if (game.mode === 'replay' && game.replay) { const r = game.replay; sc = r.frames[Math.min(r.i, r.frames.length - 1)]; rp = {}; for (const k in r) if (k !== 'frames') rp[k] = r[k]; }
    else sc = game.scene;
  }
  const body = { g: pickG(), f: fight ? game.f.map(pickF) : null, sc, rp, a: net.audio.splice(0) };
  let json;
  try { json = JSON.stringify(body, R); } catch (e) { return; }
  const n = ++net.sendSeq;
  net.busy = true;
  deflate(json).then((buf) => { net.busy = false; if (net.conn && net.connected) net.conn.send({ t: 's', n, d: buf }); }).catch(() => { net.busy = false; });
  if (n % 60 === 0) net.conn.send({ t: 'ping', s: performance.now() });
}
export function netSendStage(st) { if (netHost() && net.conn) net.conn.send({ t: 'stage', st }); }

// ---------------------------------------------------------------- 손님: 입력 보내고 받은 화면 적용
let accP = 0, lastSentH = -1, sinceSend = 0;
export function netGuestTick() {
  if (!netGuest()) return;
  // 입력: 손님 자신의 1P 키·패드
  const I = INP[0]; let h = 0, p = 0;
  BTN.forEach((b, i) => { if (I[b]) h |= 1 << i; if (I['p' + b]) p |= 1 << i; });
  accP |= p; sinceSend++;
  const rv = !!rvPressed(0);
  if (h !== lastSentH || accP || rv || sinceSend >= 6) { net.conn.send({ t: 'i', h, p: accP, rv }); lastSentH = h; accP = 0; sinceSend = 0; }
  if (game.frame % 60 === 0) net.conn.send({ t: 'ping', s: performance.now() });
  if (sysPressed('Escape') && game.mode !== 'online') { if (window.confirm('네트워크 대전에서 나갈까요?')) { closeNet(); game.mode = 'menu'; game.t = 0; } return; }
  const S = net.snap; if (!S) return;
  net.snap = null;
  // 소리
  (S.a || []).forEach((a) => { if (a[0] === 's') sfx(a[1]); else if (a[0] === 'v') voice(a[1]); else if (a[0] === 't') tone(a[1], a[2], a[3], a[4], a[5], a[6]); });
  const g = S.g || {};
  const fightNow = FIGHT_MODES.has(g.mode);
  if (fightNow) {
    // 배경이 준비되기 전에는 대기 화면에 머무름
    const ready = net.stageReady && net.stageReady.stage && net.stageReady.stage.id === g.stageId;
    if (!ready) { if (game.mode !== 'online') { game.mode = 'online'; } game.netLoading = true; return; }
    if (game.stagePrep !== net.stageReady) useStagePrep(net.stageReady);
  }
  game.netLoading = false;
  const mode = g.mode;
  delete g.stageId;
  Object.assign(game, g);
  if (!fightNow && !['select', 'stage', 'vsel', 'online'].includes(mode)) game.mode = 'online';   // 호스트가 메뉴 등에 있을 때
  if (S.f) game.f = S.f.map((f) => Object.assign(f, { def: DEFS[f.key] || DEFS.orange }));
  if (S.sc) { game.scene = S.sc; game.ents = S.sc.ents || []; game.parts = S.sc.parts || []; game.words = S.sc.words || []; }
  if (S.rp) game.replay = Object.assign(S.rp, { frames: [S.sc], i: 0 });
}
let useStageFn = null;
export function setUseStage(fn) { useStageFn = fn; }
function useStagePrep(prep) { if (useStageFn) useStageFn(prep); }

// ---------------------------------------------------------------- 압축
async function deflate(str) {
  const cs = new CompressionStream('deflate-raw'), w = cs.writable.getWriter();
  w.write(new TextEncoder().encode(str)); w.close();
  return new Response(cs.readable).arrayBuffer();
}
async function inflate(buf) {
  const ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter();
  w.write(buf instanceof ArrayBuffer ? new Uint8Array(buf) : buf); w.close();
  return JSON.parse(await new Response(ds.readable).text());
}

// ---------------------------------------------------------------- 화면 구석 표시 (연결 상태 · 핑)
let badge = null;
function showBadge() {
  if (!badge) { badge = document.createElement('div'); badge.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:50;padding:4px 10px;border-radius:12px;background:rgba(10,20,40,.75);color:#9adcff;font:700 13px sans-serif;pointer-events:none'; document.body.appendChild(badge); }
  updateBadge();
}
function updateBadge() { if (badge) badge.textContent = '🌐 ' + (net.role === 'host' ? '호스트 (1P)' : '손님 (2P)') + ' · 방 ' + net.code + (net.ping ? ' · 핑 ' + net.ping + 'ms' : ''); }
function hideBadge() { if (badge) { badge.remove(); badge = null; } }
