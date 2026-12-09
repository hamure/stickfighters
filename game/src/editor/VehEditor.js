// 탈것 편집기 (캐릭터 편집기 안의 「탈것」 쪽): 기본 7종 고치기 · 새 탈것 만들기
//  · 기본·색(몸체·바퀴·창문·무늬 · 크기 · 효과 색) · 그림(탈것 위에 직접 그리기) · 능력치(포인트 제한) · 무기·특성
import { PERKS } from '../data/vehicles.js';
import {
  BASE_VK, MAX_CUSTOM_V, VSTAT_DEFS, VRANGE, VSIZE, VSLOTS, WMAP, blankVeh, builtinVeh, defColors, DEF_FX, deleteVehicle, isFlyBase, loadVehicles, newVehId,
  pointsLeft, sanitizeVeh, statKeys, statMul, upsertVehicle, vehFileText, vpristine, vslots, weaponsFor, wLimit, cleanWeapon, installVehicle, uninstallVehicle
} from '../chars/vehicles.js';
import { drawVehicleAt } from '../draw/vehicle.js';
import { achUnlock } from '../game/achieve.js';

export const VKEY = '__vedit';
export const VTABS = [['vinfo', '기본 · 색'], ['vart', '그림'], ['vstats', '능력치'], ['vweap', '무기 · 특성']];
const AREA = { skate: [-200, 200, -260, 40, 1.5], bike: [-180, 180, -280, 40, 1.6], car: [-300, 300, -320, 40, 1], moto: [-220, 220, -300, 40, 1.3], gunship: [-470, 250, -340, 30, 0.8], scout: [-380, 250, -340, 30, 0.9], plane: [-400, 300, -320, 30, 0.85] };
export function vspace(base) { const a = AREA[base] || AREA.car, u = a[4]; return { w: (a[1] - a[0]) * u, h: (a[3] - a[2]) * u, ox: -a[0] * u, oy: -a[2] * u, unit: u, label: '탈것 그림' }; }
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const opts = (list, v) => list.map((x) => `<option value="${x[0]}"${x[0] === v ? ' selected' : ''}>${esc(x[1])}</option>`).join('');
const COLS = [['body', '몸체'], ['wheel', '바퀴 · 림'], ['window', '창문'], ['pattern', '무늬']];
const FXS = [['flame', '부스터 불꽃'], ['smoke', '매연'], ['trail', '미사일 꼬리']];
const SLOT_NAME = { vl: '약', vh: '강', vs: '특수' };

export function vehSide(ed) {
  const v = ed.v, P = vpristine(v.base), tab = ed.tab;
  if (tab === 'vinfo') {
    return `<h3>기본 · 색</h3>
      <div class="sfe-row"><label>기본 종류</label><select data-vf="base"${v.builtin ? ' disabled' : ''}>${opts(BASE_VK.map((k) => [k, vpristine(k).S.name]), v.base)}</select></div>
      <div class="sce-note">${v.builtin ? '기본 탈것 「' + P.S.name + '」을 고치는 중이에요. 「원래대로」로 되돌릴 수 있어요.' : '움직임·탈 때 자세는 기본 종류를 따라가요.'}</div>
      ${COLS.map(([k, lab]) => `<div class="sfe-row"><label>${lab}</label><input type="color" data-vc="${k}" value="${v.colors[k]}"></div>`).join('')}
      <div class="sfe-row"><button data-vdo="colreset">↺ 원래 색으로</button></div>
      <div class="sfe-row"><label>크기</label><input type="range" min="${VSIZE[0]}" max="${VSIZE[1]}" step="0.05" data-vf="size" value="${v.size}" style="flex:1"><b data-v="size" style="width:44px;text-align:right">${Math.round(v.size * 100)}%</b></div>
      <div class="sce-note">크면 부딪히는 곳(히트박스)도 커져요.</div>
      <h3>효과 색</h3>
      ${FXS.map(([k, lab]) => `<div class="sfe-row"><label>${lab}</label><input type="color" data-vx="${k}" value="${v.fx[k]}"></div>`).join('')}
      ${v.builtin ? '<div class="sfe-row"><button data-vdo="reset" class="warn">↺ 원래대로 되돌리기</button></div>' : ''}`;
  }
  if (tab === 'vstats') {
    const keys = statKeys(v.base), left = pointsLeft(v), S = P.S;
    const base = { spd: S.max.toFixed(0), acc: S.acc.toFixed(2), dur: (S.hp + '칸 · 대전 ' + P.hp), jump: Math.abs(S.jump), ram: S.ram, fuel: '100', ammo: S.ammo || '6' };
    return `<h3>능력치 <span class="sce-pts${left < 0 ? ' bad' : ''}">남은 포인트 ${left}</span></h3>
      <div class="sce-note">포인트 제한: 하나를 올리려면 다른 걸 내려야 해요 (한 칸 = 5%).</div>
      ${keys.map((k) => { const d = VSTAT_DEFS.find((x) => x[0] === k), n = v.stats[k], m = statMul(v, k); return `<div class="sfe-row sce-stat"><label>${d[1]}</label><button data-vs="${k}:-1"${n <= -VRANGE ? ' disabled' : ''}>−</button>
        <div class="sce-bar"><i style="width:${(n + VRANGE) / (VRANGE * 2) * 100}%;background:${n > 0 ? '#6ad06a' : n < 0 ? '#e86a4a' : '#8a8ca0'}"></i><s></s></div>
        <button data-vs="${k}:1"${n >= VRANGE || left <= 0 ? ' disabled' : ''}>＋</button><b style="width:48px;text-align:right">${Math.round(m * 100)}%</b></div><div class="sce-note" style="margin:-4px 0 4px 96px">기본 ${base[k]}</div>`; }).join('')}
      <div class="sfe-row"><button data-vs="reset">↺ 모두 보통으로</button></div>`;
  }
  if (tab === 'vweap') {
    const list = weaponsFor(v.base);
    let h = `<h3>무기</h3><div class="sce-note">연발은 5발까지, 쿨타임은 3초 이상이에요. 쿨타임을 길게 하면 위력·발수 한도가 커져요.</div>`;
    vslots(v.base).forEach((s) => {
      const w = v.weapons[s], d = WMAP[w.w], orig = s === 'vl' ? '기관총' : (P.info.weap[s === 'vh' ? 0 : 1] || '').replace(/^[^:]*:\s*/, ''), L = wLimit(w);
      h += `<div class="sce-wslot"><div class="sfe-row"><label>${SLOT_NAME[s]}</label><select data-vw="${s}:w" style="flex:1">${opts([['base', '원래 기술 (' + orig + ')']].concat(list.map((x) => [x[0], x[1]])), w.w)}</select></div>`;
      if (d) {
        h += `<div class="sce-note">${esc(d[6])}${d[5] ? ' · 탄약 사용' : ''}</div>`;
        if (d[4]) h += `<div class="sfe-row"><label>위력</label><input type="range" min="1" max="5" step="1" data-vw="${s}:pow" value="${w.pow}" style="flex:1"><b style="width:40px;text-align:right">${w.pow}</b></div>`;
        if (d[3]) h += `<div class="sfe-row"><label>발수</label><input type="range" min="1" max="5" step="1" data-vw="${s}:n" value="${w.n}" style="flex:1"><b style="width:40px;text-align:right">${w.n}발</b></div>`;
        h += `<div class="sfe-row"><label>쿨타임</label><input type="range" min="3" max="8" step="1" data-vw="${s}:cd" value="${w.cd}" style="flex:1"><b style="width:40px;text-align:right">${w.cd}초</b></div>
          <div class="sfe-row sce-stat"><label>한도</label><div class="sce-bar"><i style="width:${Math.min(100, L.used / L.max * 100)}%;background:${L.used >= L.max ? '#e8a01e' : '#6ad06a'}"></i></div><b style="width:60px;text-align:right">${L.used}/${L.max}</b></div>`;
      }
      h += '</div>';
    });
    h += `<h3>특성 (탈것 대전)</h3><div class="sfe-row"><select data-vf="perk" style="flex:1">${opts(PERKS.map((p) => (p[0] === 'base' ? ['base', '원래 특성 (' + P.info.perk + ')'] : p)), v.perk)}</select></div>
      <div class="sce-note">특성은 탈것 대전에서만 적용돼요. 땅 탈것은 약공격이 타는 사람의 원래 약공격이에요.</div>`;
    return h;
  }
  return `<h3>그림</h3><canvas class="sce-pv" data-k="pv" width="320" height="200"></canvas>
    <div class="sce-note">가운데 그림판에서 탈것 위에 무늬·스티커·장식을 그려요. 오른쪽이 앞이에요. 그림은 탈것과 함께 커지고 작아져요.</div>`;
}

export function bindVehSide(ed, side) {
  const v = ed.v, on = (sel, ev, fn) => side.querySelectorAll(sel).forEach((x) => x.addEventListener(ev, () => fn(x)));
  const done = (re) => { ed.markDirty(); ed.updatePreviewChar(); if (re) ed.renderSide(); };
  on('[data-vf]', 'input', (x) => {
    const k = x.dataset.vf;
    if (k === 'base') { const nb = blankVeh(x.value); Object.assign(v, { base: x.value, colors: defColors(x.value), stats: {}, weapons: {}, art: v.art }); if (v.name.indexOf('새 ') === 0) v.name = nb.name; Object.assign(v, sanitizeVeh(v)); ed.setNameField(v.name); done(true); ed.setTab(ed.tab, true); return; }
    if (k === 'size') { v.size = +x.value; const b = side.querySelector('[data-v=size]'); if (b) b.textContent = Math.round(v.size * 100) + '%'; done(false); return; }
    if (k === 'perk') { v.perk = x.value; done(false); }
  });
  on('[data-vc]', 'input', (x) => { v.colors[x.dataset.vc] = x.value; done(false); });
  on('[data-vx]', 'input', (x) => { v.fx[x.dataset.vx] = x.value; done(false); });
  on('[data-vs]', 'click', (x) => {
    if (x.dataset.vs === 'reset') statKeys(v.base).forEach((k) => { v.stats[k] = 0; });
    else { const [k, d] = x.dataset.vs.split(':'), nv = v.stats[k] + (+d); if (nv < -VRANGE || nv > VRANGE || (+d > 0 && pointsLeft(v) <= 0)) return; v.stats[k] = nv; }
    done(true);
  });
  on('[data-vw]', 'input', (x) => {
    const [s, k] = x.dataset.vw.split(':'), w = v.weapons[s];
    if (k === 'w') { const d = WMAP[x.value]; v.weapons[s] = d ? cleanWeapon({ w: x.value, pow: 3, n: d[3] || 1, cd: 3 }, v.base) : { w: 'base', pow: 3, n: 1, cd: 3 }; done(true); return; }
    w[k] = +x.value;
    // 한도를 넘으면 다른 값을 줄임 (방금 바꾼 값은 그대로)
    const d = WMAP[w.w]; let L = wLimit(w);
    while (L.used > L.max) { if (k !== 'pow' && d[4] && w.pow > 1) w.pow--; else if (k !== 'n' && d[3] && w.n > 1) w.n--; else if (k === 'cd') break; else { w[k]--; } L = wLimit(w); }
    done(true);
  });
  on('[data-vdo]', 'click', async (x) => {
    if (x.dataset.vdo === 'colreset') { v.colors = defColors(v.base); v.fx = Object.assign({}, DEF_FX); done(true); }
    if (x.dataset.vdo === 'reset' && await ed.ask('「' + vpristine(v.base).S.name + '」을(를) 원래대로 되돌릴까요?', '되돌리기')) { deleteVehicle(v.base); ed.loadVeh(builtinVeh(v.base), false); ed.toast('원래대로 되돌렸어요'); }
  });
}

// 큰 미리보기: 달리는 모습 (속도선·부스터·바퀴)
export function drawVehShowcase(ed, cv, bindCanvas) {
  const c2 = bindCanvas(cv), w = cv.width, h = cv.height, v = ed.v, t = ed.t;
  const g = c2.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a3048'); g.addColorStop(1, '#14151c'); c2.fillStyle = g; c2.fillRect(0, 0, w, h);
  const fly = isFlyBase(v.base), gy = h * 0.8, sc = Math.min(w / 1300, h / 760) * (fly ? 0.75 : 0.85) * Math.min(1, 1.2 / v.size) * ({ skate: 2, bike: 1.4, moto: 1.2 }[v.base] || 1);
  c2.strokeStyle = 'rgba(255,255,255,0.3)'; c2.lineWidth = 2; c2.beginPath(); c2.moveTo(0, gy); c2.lineTo(w, gy); c2.stroke();
  for (let i = 0; i < 14; i++) { const x = ((i * 140 - t * 9) % (w + 140) + w + 140) % (w + 140) - 70; c2.fillStyle = 'rgba(255,255,255,0.12)'; c2.fillRect(x, gy + 10, 60, 6); }
  const ph = t % 300, boost = ph > 200 && ph < 260, vv = boost ? 22 : 8;
  const y = fly ? gy - 180 * sc - Math.sin(t * 0.05) * 30 * sc : gy;
  drawVehicleAt(VKEY, w * 0.5, y, 1, sc * 1.3, { crank: t * 0.6, v: vv, boost: boost ? 30 : 0, pitch: fly ? Math.sin(t * 0.05) * 0.06 : 0 });
  if (boost) for (let i = 0; i < 6; i++) { c2.globalAlpha = 0.6; c2.fillStyle = i % 2 ? v.fx.flame : '#ffd23c'; c2.beginPath(); c2.arc(w * 0.5 - (vpristine(v.base).S.half * v.size + 30 + i * 22) * sc * 1.3, y - (30 + (i * 13) % 40) * sc, (14 - i) * sc * 1.3, 0, Math.PI * 2); c2.fill(); c2.globalAlpha = 1; }
  c2.textAlign = 'center'; c2.font = "900 40px 'Malgun Gothic',sans-serif"; c2.lineWidth = 8; c2.strokeStyle = '#000'; c2.strokeText(v.name, w / 2, 56); c2.fillStyle = '#ffd23c'; c2.fillText(v.name, w / 2, 56);
  c2.font = "700 18px 'Malgun Gothic',sans-serif"; c2.fillStyle = '#c8ccd8';
  c2.fillText(vpristine(v.base).S.name + ' 바탕 · 크기 ' + Math.round(v.size * 100) + '%' + (boost ? ' · 부스터!' : ''), w / 2, 86);
  const ws = vslots(v.base).map((s) => SLOT_NAME[s] + ': ' + (WMAP[v.weapons[s].w] ? WMAP[v.weapons[s].w][1] : '원래 기술')).join('   ');
  c2.fillText(ws, w / 2, h - 24);
}
export function drawVehMini(ed, cv, bindCanvas) {
  const c2 = bindCanvas(cv), w = cv.width, h = cv.height; c2.fillStyle = '#1a1c28'; c2.fillRect(0, 0, w, h);
  const fly = isFlyBase(ed.v.base), sc = fly ? 0.32 : 0.55;
  drawVehicleAt(VKEY, w * 0.5, fly ? h * 0.75 : h * 0.85, 1, sc, { crank: ed.t * 0.4 });
}
// 그림판 안내: 탈것을 흐리게 깔아 둠
export function drawVehGuide(ed, g, S, CanvasG, ctx) {
  g.globalAlpha = 0.45; ctx.bind(new CanvasG(g));
  ctx.save(); ctx.translate(S.ox, S.oy); ctx.scale(S.unit, S.unit);
  const keep = ed.v.art; ed.v.art = null; installVehicle(ed.v, VKEY + '_g');
  drawVehicleAt(VKEY + '_g', 0, 0, 1, 1 / (ed.v.size || 1), {});
  uninstallVehicle(VKEY + '_g'); ed.v.art = keep;
  ctx.restore(); g.globalAlpha = 1;
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.font = '700 16px sans-serif'; g.textAlign = 'center'; g.fillText('앞쪽 →', S.w - 60, 30);
  g.strokeStyle = 'rgba(255,255,255,0.15)'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(0, S.oy); g.lineTo(S.w, S.oy); g.stroke(); g.setLineDash([]);
}

// ---------------------------------------------------------------- 목록
export function showVehLibrary(ed, first) {
  ed.closeModal();
  const saved = loadVehicles().map(sanitizeVeh), customs = saved.filter((c) => !c.builtin), edited = {};
  saved.filter((c) => c.builtin).forEach((c) => { edited[c.base] = c; });
  const d = document.createElement('div'); d.className = 'sfe-modal'; ed.modal = d;
  const card = (key, title, sub, btns) => `<div class="sfe-card"><canvas width="230" height="150" data-vth="${key}" data-vopen="${key}"></canvas><div class="meta"><b>${esc(title)}</b><span style="flex:1 1 100%;color:#9a9cac;font-size:12px">${esc(sub)}</span>${btns}</div></div>`;
  d.innerHTML = `<div class="box"><h2>탈것 목록 ${first ? '<span style="font-size:14px;color:#b8bac8">— 고칠 탈것을 고르거나 새로 만드세요</span>' : ''}</h2>
    <h3 style="color:#9fe0ff">새 탈것 만들기 <span style="font-size:12px;color:#9a9cac">(바탕이 될 종류를 고르세요 · ${customs.length}/${MAX_CUSTOM_V}대)</span></h3>
    <div class="sfe-row">${BASE_VK.map((k) => `<button data-vnew="${k}">＋ ${esc(vpristine(k).S.name)} 바탕</button>`).join('')}</div>
    <h3 style="color:#9fe0ff">내가 만든 탈것</h3>
    <div class="sfe-cards">${customs.length ? customs.map((c) => card(c.id, c.name, vpristine(c.base).S.name + ' 바탕', `<button data-vopen="${c.id}">✎ 편집</button><button data-vcopy="${c.id}">복제</button><button data-vexp="${c.id}">⇩</button><button data-vdel="${c.id}" class="warn">지우기</button>`)).join('') : '<div class="sce-note">아직 없어요. 위에서 하나 만들어 보세요.</div>'}</div>
    <h3 style="color:#9fe0ff">기본 탈것 고치기</h3>
    <div class="sfe-cards">${BASE_VK.map((k) => card(k, edited[k] ? edited[k].name : vpristine(k).S.name, edited[k] ? '고친 상태' : '원래 상태', `<button data-vopen="${k}">✎ 고치기</button>${edited[k] ? `<button data-vreset="${k}" class="warn">원래대로</button>` : ''}`)).join('')}</div>
    <div class="sfe-row" style="justify-content:flex-end;margin-top:14px"><button data-va="import">⇧ 파일 가져오기</button>${saved.length ? '<button data-va="expall">⇩ 모두 내보내기</button>' : ''}${first ? '' : '<button data-va="close">닫기</button>'}</div></div>`;
  ed.root.appendChild(d);
  d.querySelectorAll('[data-vth]').forEach((cv) => {
    const k = cv.dataset.vth, v = saved.find((x) => x.id === k) || builtinVeh(k), key = VKEY + '_th';
    installVehicle(v, key); const c2 = ed.bindCv(cv); c2.fillStyle = '#20222e'; c2.fillRect(0, 0, cv.width, cv.height);
    drawVehicleAt(key, cv.width / 2, cv.height - (isFlyBase(v.base) ? 30 : 22), 1, ({ skate: 0.55, bike: 0.42, car: 0.3, moto: 0.36, gunship: 0.2, scout: 0.25, plane: 0.22 }[v.base]) / v.size, {});
    uninstallVehicle(key);
  });
  d.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-vnew],[data-vopen],[data-vcopy],[data-vexp],[data-vdel],[data-vreset],[data-va]'); if (!b) { if (e.target === d && !first) ed.closeModal(); return; }
    const ds = b.dataset;
    if (ds.va === 'close') return ed.closeModal();
    if (ds.va === 'import') return ed.pickFile();
    if (ds.va === 'expall') return ed.saveFileAs('스틱파이터즈_탈것.json', vehFileText(loadVehicles().map(sanitizeVeh)));
    if (!(await ed.confirmDiscard())) return;
    if (ds.vnew) { if (customs.length >= MAX_CUSTOM_V) return ed.toast('새 탈것은 ' + MAX_CUSTOM_V + '대까지예요'); ed.closeModal(); await ed.loadVeh(blankVeh(ds.vnew), false); ed.dirty = true; ed.updateTop(); return; }
    if (ds.vopen) { ed.closeModal(); const c = saved.find((x) => x.id === ds.vopen); await ed.loadVeh(c || builtinVeh(ds.vopen), !!c); return; }
    if (ds.vcopy) { const c = saved.find((x) => x.id === ds.vcopy); if (!c) return; if (customs.length >= MAX_CUSTOM_V) return ed.toast('새 탈것은 ' + MAX_CUSTOM_V + '대까지예요'); const n = JSON.parse(JSON.stringify(c)); n.id = newVehId(); n.name = (c.name + ' 2').slice(0, 10); upsertVehicle(n); showVehLibrary(ed, first); return; }
    if (ds.vexp) { const c = saved.find((x) => x.id === ds.vexp); if (c) ed.saveFileAs(c.name + '.json', vehFileText([c])); return; }
    if (ds.vdel) { const c = saved.find((x) => x.id === ds.vdel); if (c && await ed.ask('「' + c.name + '」을(를) 지울까요? 되돌릴 수 없어요.', '지우기')) { deleteVehicle(c.id); if (ed.v && ed.v.id === c.id) { ed.dirty = false; await ed.loadVeh(builtinVeh('car'), false); } showVehLibrary(ed, first); } return; }
    if (ds.vreset) { if (await ed.ask('「' + vpristine(ds.vreset).S.name + '」을(를) 원래대로 되돌릴까요?', '되돌리기')) { deleteVehicle(ds.vreset); showVehLibrary(ed, first); } }
  });
}
export function saveVeh(ed, asCopy) {
  const v = ed.v; v.name = ed.nameField().trim().slice(0, 10) || (v.builtin ? vpristine(v.base).S.name : '새 탈것');
  if (asCopy) { v.builtin = false; v.id = newVehId(); v.name = (v.name + ' 2').slice(0, 10); ed.setNameField(v.name); }
  if (!v.builtin) { const customs = loadVehicles().filter((c) => !c.builtin && c.id !== v.id); if (customs.length >= MAX_CUSTOM_V) { ed.toast('새 탈것은 ' + MAX_CUSTOM_V + '대까지 만들 수 있어요'); return false; } }
  const out = sanitizeVeh(JSON.parse(JSON.stringify(v)));
  if (!upsertVehicle(out)) { ed.toast('저장하지 못했어요 (저장 공간이 부족할 수 있어요)'); return false; }
  ed.v.id = out.id; ed.dirty = false; ed.savedOnce = true; ed.updateTop();
  achUnlock('mechanic');
  localStorage.setItem('sf2_vehed_last', out.id);
  ed.toast(asCopy ? '복제해서 저장했어요' : '저장했어요 — 탈것 상자·탈것 대전에 나와요');
  return true;
}
export { vehFileText, sanitizeVeh, loadVehicles, builtinVeh };
