// 캐릭터 편집기 추가 패널: 외형 · 능력치(포인트 제한) · 기본기·필살기 · 랜덤 · 캐릭터 카드 · AI 대결
import { BUILTIN, SKILL_KINDS, SKILL_EFFECTS, pristine } from '../chars/roster.js';
import {
  STAT_DEFS, STAT_RANGE, FACES, HAIRS, WIN_POSES, SUPER_KINDS, PASSIVES, PARTS, SUPER_TOTAL, statsLeft, statMulOf, powerScore,
  defaultSuper, randomizeChar, skillPower, SKILL_CAP
} from '../chars/charx.js';
import { CINFO } from '../data/characters.js';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const opts = (list, v) => list.map((x) => `<option value="${x[0]}"${x[0] === v ? ' selected' : ''}>${esc(x[1])}</option>`).join('');
const pct = (m) => Math.round(m * 100) + '%';

export function lookPanel(ed) {
  const L = ed.ch.look, P = L.parts;
  return `<h3>외형</h3>
    <div class="sce-note">비워 둔 부위는 「몸 색」(기본 정보)을 써요.</div>
    ${PARTS.map(([k, lab]) => `<div class="sfe-row"><label>${lab}</label><input type="color" data-lk="part:${k}" value="${P[k] || (k === 'skin' ? '#ffffff' : ed.ch.color)}">
      <label style="min-width:auto"><input type="checkbox" data-lk="use:${k}"${P[k] ? ' checked' : ''}> 따로 칠하기</label></div>`).join('')}
    <div class="sfe-row"><label>몸 굵기</label><input type="range" min="4" max="14" step="1" data-lk="thick" value="${L.thick}" style="flex:1"><b data-v="thick" style="width:44px;text-align:right">${L.thick === 7 ? '보통' : L.thick < 7 ? '마름' : '근육'}</b></div>
    <div class="sfe-row"><label>키</label><input type="range" min="0.8" max="1.2" step="0.05" data-lk="height" value="${L.height}" style="flex:1"><b data-v="height" style="width:44px;text-align:right">${pct(L.height)}</b></div>
    <div class="sce-note">키가 크면 손발이 멀리 닿지만 맞는 곳도 커져요.</div>
    <h3>얼굴 · 머리카락</h3>
    <div class="sfe-row"><label>얼굴</label><select data-lk="face">${opts(FACES, L.face)}</select></div>
    <div class="sfe-row"><label>머리카락</label><select data-lk="hair">${opts(HAIRS, L.hair)}</select><input type="color" data-lk="hairColor" value="${L.hairColor}"></div>
    <h3>효과 색 · 글자</h3>
    <div class="sfe-row"><label>잔상 색</label><input type="color" data-lk="ghost" value="${L.ghost || ed.ch.color}"><label style="min-width:auto"><input type="checkbox" data-lk="useGhost"${L.ghost ? ' checked' : ''}> 바꾸기</label></div>
    <div class="sfe-row"><label>기운 색</label><input type="color" data-f="aura" value="${ed.ch.aura}"></div>
    <div class="sfe-row"><label>때릴 때 글자</label><input data-lk="hitWord" maxlength="6" style="width:90px" value="${esc(L.hitWord)}" placeholder="(원래대로)"><input type="color" data-lk="hitColor" value="${L.hitColor}"></div>
    <h3>승리</h3>
    <div class="sfe-row"><label>승리 자세</label><select data-lk="winPose">${opts(WIN_POSES, L.winPose)}</select></div>
    <div class="sfe-row"><label>승리 대사</label><input data-lk="winLine" maxlength="24" style="flex:1" value="${esc(L.winLine)}" placeholder="예: 다음엔 더 세게!"></div>`;
}

export function statsPanel(ed) {
  const st = ed.ch.stats, left = statsLeft(st);
  const rows = STAT_DEFS.map(([k, lab]) => {
    const v = st[k], m = statMulOf(st, k), w = (v + STAT_RANGE) / (STAT_RANGE * 2) * 100;
    return `<div class="sfe-row sce-stat"><label>${lab}</label><button data-st="${k}:-1"${v <= -STAT_RANGE ? ' disabled' : ''}>−</button>
      <div class="sce-bar"><i style="width:${w}%;background:${v > 0 ? '#6ad06a' : v < 0 ? '#e86a4a' : '#8a8ca0'}"></i><s></s></div>
      <button data-st="${k}:1"${v >= STAT_RANGE || left <= 0 ? ' disabled' : ''}>＋</button><b style="width:48px;text-align:right">${pct(k === 'def' ? 2 - m : k === 'weight' ? 2 - m : m)}</b></div>`;
  }).join('');
  const score = powerScore(ed.ch);
  return `<h3>능력치 <span class="sce-pts${left < 0 ? ' bad' : ''}">남은 포인트 ${left}</span></h3>
    <div class="sce-note">포인트 제한: 하나를 올리려면 다른 걸 내려야 해요 (한 칸 = 5%). 방어력·무게는 받는 데미지·밀리는 거리 비율이에요.</div>
    ${rows}
    <div class="sfe-row"><button data-st="reset">↺ 모두 보통으로</button></div>
    <h3>패시브 (1개)</h3>
    <div class="sfe-row"><select data-px="passive" style="flex:1">${opts(PASSIVES, ed.ch.passive)}</select></div>
    <div class="sce-note">${ed.ch.base === 'gambler' ? '「원래대로」는 겜블러의 각성 패시브예요.' : '「원래대로」는 패시브 없음이에요.'}</div>
    <h3>전투력 <b class="sce-score">${score}</b></h3>
    <div class="sce-note">능력치·기술 위력·패시브로 계산한 점수예요 (기본 캐릭터는 1000~1150쯤). 정확히 재 보려면 AI 대결을 해 보세요.</div>
    ${ed.opts.sim ? `<div class="sfe-row"><label>상대</label><select data-px="simOpp">${opts(BUILTIN.map((k) => [k, pristine(k).def.name]), ed.simOpp || 'orange')}</select><button data-px="sim" class="main">🤖 AI끼리 10판</button></div>
    <div class="sce-note" data-k="simres">${ed.simRes ? esc(ed.simRes) : '저장한 내용으로 AI(어려움)끼리 10판 싸워서 승률을 보여줘요.'}</div>` : '<div class="sce-note">AI 대결은 게임 안에서 연 편집기(처음 화면 → 캐릭터 편집)에서 할 수 있어요.</div>'}`;
}

export function movesPanel(ed) {
  const ch = ed.ch, sx = ch.superX, bases = [['base', '원래 기본기']].concat(BUILTIN.map((k) => [k, pristine(k).def.name + ' 기본기']));
  const revs = [['base', '원래 부활 연출']].concat(BUILTIN.map((k) => [k, pristine(k).def.name + ' 부활 연출']));
  let h = `<h3>약 · 강 공격</h3>
    <div class="sfe-row"><label>약공격</label><select data-mv="l" style="flex:1">${opts(bases, ch.normals.l)}</select></div>
    <div class="sfe-row"><label>강공격</label><select data-mv="h" style="flex:1">${opts(bases, ch.normals.h)}</select></div>
    <div class="sce-note">다른 캐릭터의 기본기(서서·앉아서·점프)를 빌려 써요. 무기를 쓰는 공격은 그 무기가 보여요.</div>
    <h3>커맨드 기술</h3>
    <div class="sfe-row"><label>↓→+공격</label><select data-mv="cmf">${opts([['off', '없음'], ['on', '만들기 (탭에서 고치기)']], ch.cmd.f ? 'on' : 'off')}</select></div>
    <div class="sfe-row"><label>↓←+공격</label><select data-mv="cmb">${opts([['off', '없음'], ['on', '만들기 (탭에서 고치기)']], ch.cmd.b ? 'on' : 'off')}</select></div>
    <div class="sce-note">아래 → 앞(또는 뒤) 을 빠르게 누르고 약/강. 「만들기」를 고르면 위쪽에 탭이 생겨요.</div>
    <h3>필살기</h3>
    <div class="sfe-row"><label>종류</label><select data-sx="kind" style="flex:1">${opts(SUPER_KINDS, sx ? sx.kind : 'base')}</select></div>`;
  if (sx) {
    h += `<div class="sfe-row"><label>이름</label><input data-sx="name" maxlength="12" style="flex:1" value="${esc(sx.name)}"><input type="color" data-sx="color" value="${sx.color}"></div>
      <div class="sfe-row"><label>때리는 횟수</label><input type="range" min="3" max="12" step="1" data-sx="hits" value="${sx.hits}" style="flex:1"><b data-v="hits" style="width:34px;text-align:right">${sx.hits}</b></div>
      <div class="sce-note">총 데미지는 ${SUPER_TOTAL}으로 정해져 있어요 → 한 번에 ${Math.round(SUPER_TOTAL / sx.hits)}씩.</div>
      <div class="sfe-row"><label><input type="checkbox" data-sx="slow"${sx.slow ? ' checked' : ''}> 슬로우 모션</label><label><input type="checkbox" data-sx="zoom"${sx.zoom ? ' checked' : ''}> 집중 연출 (검은 띠·집중선)</label></div>`;
  }
  h += `<h3>부활 연출</h3><div class="sfe-row"><select data-mv="revive" style="flex:1">${opts(revs, ch.revive)}</select></div>`;
  return h;
}

export function skillExtraRows(sk) {
  const p = skillPower(sk), nodmg = ['reflect', 'clone', 'buff'].indexOf(sk.kind) >= 0;
  return (nodmg ? '' : `<div class="sfe-row"><label>치명타</label><input type="range" min="0" max="20" step="1" data-s="crit" value="${sk.crit || 0}" style="flex:1"><b data-v="crit" style="width:34px;text-align:right">${sk.crit || 0}%</b></div>
    <div class="sfe-row sce-stat"><label>위력</label><div class="sce-bar"><i style="width:${Math.min(100, p / SKILL_CAP * 100)}%;background:${p >= SKILL_CAP ? '#e8a01e' : '#6ad06a'}"></i></div><b style="width:70px;text-align:right">${p}/${SKILL_CAP}</b></div>
    <div class="sce-note">밸런스 제한: 데미지 × 개수 × (효과·치명타) 가 ${SKILL_CAP}을 넘으면 데미지가 자동으로 줄어요.</div>`);
}

// 패널 입력 연결
export function bindPanels(ed, side) {
  const ch = ed.ch, on = (sel, ev, fn) => side.querySelectorAll(sel).forEach((x) => x.addEventListener(ev, () => fn(x)));
  const done = (re) => { ed.markDirty(); ed.updatePreviewChar(); if (re) ed.renderSide(); };
  on('[data-lk]', 'input', (x) => {
    const [k, sub] = x.dataset.lk.split(':'), L = ch.look, v = x.type === 'checkbox' ? x.checked : x.type === 'range' ? +x.value : x.value;
    if (k === 'part') { L.parts[sub] = v; const cb = side.querySelector(`[data-lk="use:${sub}"]`); if (cb) cb.checked = true; }
    else if (k === 'use') { L.parts[sub] = v ? side.querySelector(`[data-lk="part:${sub}"]`).value : null; }
    else if (k === 'useGhost') L.ghost = v ? side.querySelector('[data-lk=ghost]').value : null;
    else if (k === 'ghost') { L.ghost = v; side.querySelector('[data-lk=useGhost]').checked = true; }
    else L[k] = v;
    const vb = side.querySelector(`[data-v="${k}"]`);
    if (vb && k === 'thick') vb.textContent = v === 7 ? '보통' : v < 7 ? '마름' : '근육';
    if (vb && k === 'height') vb.textContent = pct(v);
    done(false);
  });
  on('[data-st]', 'click', (x) => {
    const st = ch.stats;
    if (x.dataset.st === 'reset') STAT_DEFS.forEach(([k]) => { st[k] = 0; });
    else { const [k, d] = x.dataset.st.split(':'); const nv = st[k] + (+d); if (nv < -STAT_RANGE || nv > STAT_RANGE || (+d > 0 && statsLeft(st) <= 0)) return; st[k] = nv; }
    done(true);
  });
  on('select[data-px=passive]', 'input', (x) => { ch.passive = x.value; done(true); });
  on('select[data-px=simOpp]', 'input', (x) => { ed.simOpp = x.value; });
  on('button[data-px=sim]', 'click', () => ed.runSim());
  on('[data-mv]', 'input', async (x) => {
    const k = x.dataset.mv;
    if (k === 'l' || k === 'h') ch.normals[k] = x.value;
    else if (k === 'revive') ch.revive = x.value;
    else if (k === 'cmf' || k === 'cmb') { ch.cmd[k === 'cmf' ? 'f' : 'b'] = x.value === 'on' ? Object.assign(ed.newSkill(), { name: k === 'cmf' ? '돌진기' : '대공기', kind: k === 'cmf' ? 'dash' : 'rise' }) : null; ed.renderTabs(); }
    done(true);
  });
  on('[data-sx]', 'input', (x) => {
    const k = x.dataset.sx;
    if (k === 'kind') { if (x.value === 'base') ch.superX = null; else { ch.superX = ch.superX || defaultSuper(); ch.superX.kind = x.value; } done(true); return; }
    const sx = ch.superX; if (!sx) return;
    sx[k] = x.type === 'checkbox' ? x.checked : x.type === 'range' ? +x.value : x.value;
    const vb = side.querySelector(`[data-v="${k}"]`); if (vb) vb.textContent = x.value;
    done(k === 'hits');
  });
}

export function randomize(ed) {
  randomizeChar(ed.ch, { skills: true, kinds: SKILL_KINDS, effects: SKILL_EFFECTS });
}

// 캐릭터 카드 이미지 (PNG)
export function cardCanvas(ed, figureFn, bindFn) {
  const cv = document.createElement('canvas'); cv.width = 720; cv.height = 1000;
  const c2 = bindFn(cv), ch = ed.ch, ci = CINFO[ed.previewKey()];
  const g = c2.createLinearGradient(0, 0, 0, 1000); g.addColorStop(0, ch.bg); g.addColorStop(1, '#101118'); c2.fillStyle = g; c2.fillRect(0, 0, 720, 1000);
  c2.strokeStyle = ch.nameColor; c2.lineWidth = 10; c2.strokeRect(14, 14, 692, 972);
  c2.fillStyle = 'rgba(255,255,255,0.08)'; c2.fillRect(40, 130, 640, 440);
  figureFn(cv);
  c2.textAlign = 'center'; c2.font = "900 64px 'Malgun Gothic',sans-serif"; c2.lineWidth = 10; c2.strokeStyle = '#000'; c2.strokeText(ch.name, 360, 100); c2.fillStyle = ch.nameColor; c2.fillText(ch.name, 360, 100);
  c2.font = "700 22px 'Malgun Gothic',sans-serif"; c2.fillStyle = '#e6e6ee'; c2.fillText(ch.desc || '', 360, 605);
  c2.textAlign = 'left'; c2.font = "800 22px 'Malgun Gothic',sans-serif";
  STAT_DEFS.forEach(([k, lab], i) => {
    const y = 650 + i * 30, v = ch.stats[k];
    c2.fillStyle = '#c8ccd8'; c2.fillText(lab, 60, y + 8);
    c2.fillStyle = 'rgba(255,255,255,0.15)'; c2.fillRect(240, y - 8, 300, 16);
    c2.fillStyle = v > 0 ? '#6ad06a' : v < 0 ? '#e86a4a' : '#9a9cb0'; c2.fillRect(240, y - 8, 300 * (v + STAT_RANGE) / (STAT_RANGE * 2), 16);
  });
  c2.fillStyle = '#ffd23c'; c2.font = "900 30px 'Malgun Gothic',sans-serif"; c2.fillText('전투력 ' + powerScore(ch), 560, 690);
  c2.font = "700 17px 'Malgun Gothic',sans-serif"; c2.fillStyle = '#e6e6ee';
  (ci ? ci.moves : []).slice(0, 9).forEach((t, i) => c2.fillText(String(t).slice(0, 34), 60 + (i % 2) * 320, 880 + Math.floor(i / 2) * 26));
  c2.textAlign = 'right'; c2.fillStyle = 'rgba(255,255,255,0.5)'; c2.font = "700 16px 'Malgun Gothic',sans-serif"; c2.fillText('스틱파이터즈 캐릭터 카드', 690, 975);
  return cv;
}
