// 네트워크 대전 대기실: 방 만들기(코드·초대 링크) / 코드로 참가 / 연결되면 캐릭터 고르기로
import { FixedScene } from '../scenes/base.js';
import { game } from '../game/state.js';
import { ctx, outlinedText, rrect } from '../gfx/ctx.js';
import { FONT, H, W } from '../core/const.js';
import { sfx } from '../core/audio.js';
import { sysPressed } from '../core/controls.js';
import { closeNet, hostRoom, inviteLink, joinRoom, net } from '../net/net.js';
import { openSelect } from './legacy.js';
import { figureFor } from '../draw/hud.js';

const CSS = `
#sfOnline{position:fixed;left:50%;top:56%;transform:translate(-50%,-50%);z-index:40;width:min(560px,92vw);background:rgba(14,18,30,.94);border:3px solid #3a6ad0;border-radius:18px;padding:22px 24px;color:#e8eeff;font:600 16px 'Noto Sans KR',sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.5)}
#sfOnline h3{margin:0 0 12px;font-size:20px;color:#9adcff}
#sfOnline .row{display:flex;gap:10px;margin:10px 0;flex-wrap:wrap}
#sfOnline button{flex:1;min-width:140px;padding:14px 10px;border:0;border-radius:12px;font:900 18px 'Noto Sans KR',sans-serif;color:#fff;cursor:pointer;background:#2a5ac8}
#sfOnline button.alt{background:#3a3d4a}#sfOnline button.go{background:#e15f14}
#sfOnline button:disabled{opacity:.45;cursor:default}
#sfOnline input{flex:2;min-width:160px;padding:12px;border-radius:12px;border:2px solid #3a6ad0;background:#0a0e18;color:#fff;font:900 24px monospace;letter-spacing:6px;text-transform:uppercase;text-align:center}
#sfOnline .code{font:900 46px monospace;letter-spacing:10px;color:#ffe23c;text-align:center;margin:6px 0}
#sfOnline .msg{min-height:22px;color:#ffd27a;text-align:center;margin-top:6px}
#sfOnline .small{font-size:13px;color:#9aa3bb;line-height:1.5}
`;
let el = null;
function mk() {
  if (el) return el;
  if (!document.getElementById('sfOnlineCss')) { const st = document.createElement('style'); st.id = 'sfOnlineCss'; st.textContent = CSS; document.head.appendChild(st); }
  el = document.createElement('div'); el.id = 'sfOnline'; document.body.appendChild(el);
  window.__editorOpen = true;   // 입력칸에 글자를 칠 수 있게 (게임 키 막기 해제)
  render();
  return el;
}
function rm() { if (el) { el.remove(); el = null; } window.__editorOpen = false; }
function render() {
  if (!el) return;
  const st = net.status, host = net.role === 'host';
  if (net.connected) { el.innerHTML = `<h3>🌐 연결됐어요!</h3><div class="msg">${host ? '캐릭터 고르기로 넘어가요…' : '호스트가 화면을 여는 중…'}</div>`; return; }
  if (host && (st === 'opening' || st === 'waiting')) {
    el.innerHTML = `<h3>🌐 방을 만들었어요</h3>
      <div class="small">친구에게 아래 코드를 알려 주거나 초대 링크를 보내 주세요. 친구가 들어오면 바로 시작해요. (나는 1P · 친구는 2P)</div>
      <div class="code">${st === 'waiting' ? net.code : '······'}</div>
      <div class="row"><button id="sfoCopy" ${st === 'waiting' ? '' : 'disabled'}>🔗 초대 링크 복사</button><button class="alt" id="sfoCancel">취소</button></div>
      <div class="msg">${net.msg || ''}</div>`;
  } else if (net.role === 'guest' && st === 'opening') {
    el.innerHTML = `<h3>🌐 참가하는 중</h3><div class="code">${net.code}</div><div class="msg">${net.msg}</div><div class="row"><button class="alt" id="sfoCancel">취소</button></div>`;
  } else {
    const q = new URLSearchParams(location.search).get('room') || '';
    el.innerHTML = `<h3>🌐 네트워크 대전</h3>
      <div class="small">인터넷으로 다른 컴퓨터의 친구와 1:1 대전을 해요. 방을 만든 사람(호스트)의 컴퓨터가 게임을 계산하고, 들어온 사람은 화면을 받아서 함께 해요.</div>
      <div class="row"><button class="go" id="sfoHost">방 만들기</button></div>
      <div class="row"><input id="sfoCode" maxlength="6" placeholder="방 코드" value="${q}"><button id="sfoJoin">참가</button></div>
      <div class="row"><button class="alt" id="sfoBack">← 메뉴로</button></div>
      <div class="msg">${st === 'error' ? net.msg : game.netNotice || ''}</div>
      <div class="small">· 기본 캐릭터 14명으로 대전해요 (편집기로 만든 캐릭터는 아직 안 돼요)<br>· 회사·학교 망에서는 연결이 막힐 수 있어요</div>`;
  }
  const $ = (id) => el.querySelector('#' + id);
  if ($('sfoHost')) $('sfoHost').onclick = () => { sfx('select'); game.netNotice = ''; hostRoom(changed); };
  if ($('sfoJoin')) $('sfoJoin').onclick = () => { sfx('select'); game.netNotice = ''; joinRoom($('sfoCode').value, changed); };
  if ($('sfoCode')) { $('sfoCode').onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') $('sfoJoin').click(); }; }
  if ($('sfoBack')) $('sfoBack').onclick = () => { sfx('select'); leave(); };
  if ($('sfoCancel')) $('sfoCancel').onclick = () => { sfx('select'); closeNet(true); render(); };
  if ($('sfoCopy')) $('sfoCopy').onclick = () => {
    const link = inviteLink();
    (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => { net.msg = '링크를 복사했어요! 친구에게 보내 주세요'; render(); }).catch(() => { window.prompt('이 링크를 복사해서 보내 주세요', link); });
  };
}
function changed() {
  if (net.connected && net.role === 'host') {
    // 호스트: 2인 대전처럼 캐릭터 고르기부터
    Object.assign(game, { ai: false, waveMode: false, bossMode: false, vbattle: false, vrace: false, mission: null, training: null, race: null });
    rm(); openSelect(); return;
  }
  if (net.connected) { rm(); return; }
  render();
}
function leave() { closeNet(true); rm(); game.netNotice = ''; game.mode = 'menu'; game.t = 0; }

export class OnlineScene extends FixedScene {
  constructor() { super('Online', { noClickLatch: true }); }
  create() {
    this.initFixed();
    this.layer = this.makeCanvasLayer(10);
    this.cameras.main.setBackgroundColor('#0e1424');
    this.events.once('shutdown', () => rm());
    if (!net.connected) mk();
    // 초대 링크로 들어왔으면 바로 참가
    const q = new URLSearchParams(location.search).get('room');
    if (q && !net.connected && !net.role && !game.netAutoTried) { game.netAutoTried = true; joinRoom(q, changed); }
  }
  tick() {
    game.t++;
    if (!net.connected && !el) mk();
    if (net.connected && el) rm();
    if (!net.connected && sysPressed('Escape')) leave();
  }
  draw() {
    this.drawLayer(this.layer, () => {
      const t = game.t;
      ctx.fillStyle = '#0e1424'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(106,200,255,0.06)'; ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(W / 2, H / 2, 120 + i * 110 + (t * 2) % 110, 0, Math.PI * 2); ctx.stroke(); }
      outlinedText('🌐 네트워크 대전', W / 2, 140, 96, '#ffffff', '#2a5ac8', 'center');
      figureFor('orange', 330, 640, 0.9, 1, true);
      figureFor('grey', W - 330, 640, 0.9, -1, true);
      if (net.connected && net.role === 'guest') {
        ctx.fillStyle = 'rgba(10,20,40,0.85)'; rrect(W / 2 - 420, 430, 840, 200, 24); ctx.fill();
        ctx.font = '900 44px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#9adcff';
        ctx.fillText(game.netLoading ? '배경을 불러오는 중…' : '연결됐어요! 호스트를 기다리는 중', W / 2, 500);
        ctx.font = '700 28px ' + FONT; ctx.fillStyle = '#c8d4f0';
        ctx.fillText('나는 2P · 내 1P 키(WASD · F G H R)나 패드로 조작해요 · Esc: 나가기', W / 2, 570);
      }
    });
  }
}
