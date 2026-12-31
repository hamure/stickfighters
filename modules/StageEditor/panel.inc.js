  // ------------------------------------------------------------ 오른쪽 패널 (속성 + 레이어)
  renderSide() {
    const side = $(this.el, '.sfe-side'), objs = this.selected(), o = objs.length === 1 ? objs[0] : null;
    let h = '';
    const D = this.newDefaults;
    const sw = (key, cur, list) => `<div class="sfe-row">${(list || SWATCH).map((c) => `<span class="sfe-sw${cur === c ? ' on' : ''}" style="background:${c}" data-sw="${key}" data-v="${c}"></span>`).join('')}<input type="color" data-in="${key}" value="${/^#[0-9a-f]{6}$/i.test(cur) ? cur : '#888888'}"></div>`;
    // 바탕
    h += `<h3>바탕</h3><div class="sfe-row"><select data-in="base">${BASES.map((b) => `<option value="${b.key}"${this.stage.base === b.key ? ' selected' : ''}>${b.name}</option>`).join('')}</select>
      ${this.stage.base === 'plain' ? `<input type="color" data-in="baseColor" value="${this.stage.baseColor || '#f4f1ea'}">` : ''}</div>`;
    if (this.tool === 'draw') {
      h += `<h3>붓</h3><div class="sfe-grid">${[['pencil', '연필'], ['circle', '동그라미'], ['spray', '스프레이']].map(([k2, n]) => `<button data-brush="${k2}" class="${this.brush.kind === k2 ? 'on' : ''}">${n}</button>`).join('')}</div>
        <div class="sfe-row"><label>굵기</label><input type="range" min="1" max="80" value="${this.brush.width}" data-in="brushW"></div>${sw('brushC', this.brush.color)}`;
    }
    if (this.tool === 'sticker') {
      h += `<h3>스티커</h3><div class="sfe-grid">${[['cloud', '☁ 구름'], ['tree', '🌳 나무'], ['bush', '🌿 덤불'], ['sun', '☀ 해'], ['flag', '🚩 깃발'], ['rock', '🪨 바위'], ['house', '🏠 집']].map(([k2, n]) => `<button data-sticker="${k2}">${n}</button>`).join('')}</div>`;
    }
    if (!objs.length && ['block', 'floor'].includes(this.tool)) {
      const isB = this.tool === 'block';
      h += `<h3>새 ${isB ? '블럭' : '발판'} 모양</h3><div class="sfe-grid">${(isB ? BLOCK_STYLES : FLOOR_STYLES).map((s) => `<button data-defstyle="${s.key}" class="${(isB ? D.blockStyle : D.floorStyle) === s.key ? 'on' : ''}">${s.name}</button>`).join('')}</div>${sw(isB ? 'defBlockColor' : 'defFloorColor', isB ? D.blockColor : D.floorColor)}`;
    }
    if (!objs.length && ['rect', 'circle', 'triangle', 'star', 'polygon'].includes(this.tool)) h += `<h3>새 도형 색</h3><div class="sfe-row"><label>채우기</label></div>${sw('defFill', D.fill)}<div class="sfe-row"><label>테두리</label><input type="color" data-in="defStroke" value="${D.stroke}"><input type="number" min="0" max="40" data-in="defStrokeW" value="${D.strokeWidth}"></div>`;
    if (!objs.length && ['line', 'arrow'].includes(this.tool)) h += `<h3>새 선</h3>${sw('defLine', D.lineColor)}<div class="sfe-row"><label>굵기</label><input type="range" min="1" max="40" value="${D.lineWidth}" data-in="defLineW"></div>`;
    if (objs.length > 1) {
      h += `<h3>${objs.length}개 선택됨</h3>`;
      h += `<div class="sfe-grid"><button data-op="group">묶기</button><button data-op="dup">복제</button><button data-op="del" class="warn">삭제</button><button data-op="ground">바닥에</button></div>`;
    }
    if (objs.length) {
      h += `<h3>정렬 ${objs.length === 1 ? '<span style="color:#9a9cac;font-weight:400">(화면 기준)</span>' : ''}</h3><div class="sfe-grid">
        <button data-al="left">⇤ 왼쪽</button><button data-al="hcenter">↔ 가운데</button><button data-al="right">⇥ 오른쪽</button><button data-op="ground">⤓ 바닥</button>
        <button data-al="top">⤒ 위</button><button data-al="vcenter">↕ 중간</button><button data-al="bottom">⤓ 아래</button><button data-op="distH">가로 분배</button></div>
        <div class="sfe-grid" style="margin-top:4px"><button data-or="front">맨 앞</button><button data-or="up">앞으로</button><button data-or="down">뒤로</button><button data-or="back">맨 뒤</button></div>`;
    }
    if (o) {
      const b = o.getBoundingRect(), kind = o.sfKind, tname = kind === 'block' ? '블럭' : kind === 'floor' ? '발판' : kind === 'spawn' ? '시작 위치 ' + o.sfLabel : (o.sfName || TYPE_NAME[ctorType(o)] || ctorType(o));
      h += `<h3>${esc(tname)}</h3>`;
      if (!kind) h += `<div class="sfe-row"><label>이름</label><input data-in="sfName" value="${esc(o.sfName || '')}" maxlength="20" style="flex:1"></div>`;
      h += `<div class="sfe-row"><label>위치</label>X <input type="number" data-in="X" value="${Math.round(b.left)}"> Y <input type="number" data-in="Y" value="${Math.round(b.top)}"></div>`;
      if (kind !== 'spawn') h += `<div class="sfe-row"><label>크기</label>W <input type="number" data-in="Wd" value="${Math.round(b.width)}"> ${kind === 'floor' ? '' : `H <input type="number" data-in="Ht" value="${Math.round(b.height)}">`}</div>`;
      if (kind === 'block' || kind === 'floor') {
        h += `<div class="sfe-row"><label>높이</label><span>${GROUND - Math.round(b.top)} ${GROUND - b.top > 380 ? '<span style="color:#ff9a7a">(바닥에서 한 번에 못 올라가요)</span>' : ''}</span></div>`;
        h += `<div class="sfe-row"><label>모양</label></div><div class="sfe-grid">${(kind === 'block' ? BLOCK_STYLES : FLOOR_STYLES).map((s) => `<button data-style="${s.key}" class="${o.sfStyle === s.key ? 'on' : ''}">${s.name}</button>`).join('')}</div>`;
        h += `<div class="sfe-row"><label>색</label></div>${sw('sfColor', o.sfColor)}`;
      }
      if (!isGameplay(o)) {
        h += `<div class="sfe-row"><label>레이어</label><select data-in="sfLayer"><option value="back"${o.sfLayer !== 'front' ? ' selected' : ''}>캐릭터 뒤</option><option value="front"${o.sfLayer === 'front' ? ' selected' : ''}>캐릭터 앞</option></select></div>`;
        h += `<div class="sfe-row"><label>각도</label><input type="range" min="-180" max="180" value="${Math.round(o.angle > 180 ? o.angle - 360 : o.angle)}" data-in="angle"><input type="number" data-in="angleN" value="${Math.round(o.angle)}"></div>`;
        h += `<div class="sfe-row"><label>투명도</label><input type="range" min="5" max="100" value="${Math.round((o.opacity == null ? 1 : o.opacity) * 100)}" data-in="opacity"></div>`;
        const isText = ['IText', 'Textbox', 'FabricText', 'Text'].includes(ctorType(o));
        const isImg = ctorType(o) === 'Image' || ctorType(o) === 'FabricImage';
        const isLine = ctorType(o) === 'Line';
        if (!isImg && ctorType(o) !== 'Group') {
          if (!isLine) {
            const fillStr = typeof o.fill === 'string' ? o.fill : (o.fill && o.fill.colorStops ? o.fill.colorStops[0].color : '#888888');
            h += `<div class="sfe-row"><label>채우기</label></div>${sw('fill', fillStr)}`;
            const gtype = o.fill && o.fill.type ? (o.fill.type === 'pattern' ? 'pattern' : o.fill.type === 'radial' ? 'radial' : (o.fill.coords && o.fill.coords.x2 ? 'h' : 'v')) : 'none';
            h += `<div class="sfe-row"><label>효과</label><select data-in="fillMode"><option value="none"${gtype === 'none' ? ' selected' : ''}>단색</option><option value="v"${gtype === 'v' ? ' selected' : ''}>세로 그라데이션</option><option value="h"${gtype === 'h' ? ' selected' : ''}>가로 그라데이션</option><option value="radial"${gtype === 'radial' ? ' selected' : ''}>원형 그라데이션</option><option value="pattern"${gtype === 'pattern' ? ' selected' : ''}>무늬</option></select>
              ${gtype !== 'none' && gtype !== 'pattern' ? `<input type="color" data-in="grad2" value="${o.fill.colorStops && o.fill.colorStops[1] ? o.fill.colorStops[1].color : '#ffffff'}" title="두 번째 색">` : ''}</div>`;
            if (gtype === 'pattern') h += `<div class="sfe-grid">${[['dots', '점'], ['stripes', '빗금'], ['check', '체크'], ['brick', '벽돌'], ['grass', '풀']].map(([k2, n]) => `<button data-pat="${k2}" class="${o.__pat === k2 ? 'on' : ''}">${n}</button>`).join('')}</div>`;
          }
          h += `<div class="sfe-row"><label>${isLine ? '선 색' : '테두리'}</label><input type="color" data-in="stroke" value="${/^#[0-9a-f]{6}$/i.test(o.stroke) ? o.stroke : '#222222'}"><input type="number" min="0" max="60" data-in="strokeWidth" value="${o.strokeWidth || 0}">
            <select data-in="dash"><option value="">실선</option><option value="d"${o.strokeDashArray ? ' selected' : ''}>점선</option></select></div>`;
          if (ctorType(o) === 'Rect') h += `<div class="sfe-row"><label>둥글기</label><input type="range" min="0" max="120" value="${o.rx || 0}" data-in="rx"></div>`;
        }
        if (isText) {
          h += `<div class="sfe-row"><label>글꼴</label><select data-in="fontFamily">${FONTS.map(([f, n]) => `<option value="${esc(f)}"${o.fontFamily === f ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
            <div class="sfe-row"><label>크기</label><input type="number" min="8" max="400" data-in="fontSize" value="${Math.round(o.fontSize)}">
            <button data-tx="bold" class="${o.fontWeight === 'bold' || o.fontWeight >= 700 ? 'on' : ''}"><b>B</b></button><button data-tx="italic" class="${o.fontStyle === 'italic' ? 'on' : ''}"><i>I</i></button><button data-tx="underline" class="${o.underline ? 'on' : ''}"><u>U</u></button></div>
            <div class="sfe-grid"><button data-tx="left">왼쪽</button><button data-tx="center">가운데</button><button data-tx="right">오른쪽</button><button data-tx="edit">글 고치기</button></div>`;
        }
        if (isImg) {
          const has = (n) => (o.filters || []).some((f) => f && f.type === n);
          const val = (n, k3, d) => { const f = (o.filters || []).find((q) => q && q.type === n); return f ? f[k3] : d; };
          h += `<h3>이미지 필터</h3><div class="sfe-grid"><button data-flt="Grayscale" class="${has('Grayscale') ? 'on' : ''}">흑백</button><button data-flt="Sepia" class="${has('Sepia') ? 'on' : ''}">세피아</button><button data-flt="Invert" class="${has('Invert') ? 'on' : ''}">반전</button><button data-flt="reset">원래대로</button></div>
            <div class="sfe-row"><label>밝기</label><input type="range" min="-100" max="100" value="${Math.round(val('Brightness', 'brightness', 0) * 100)}" data-flt-r="Brightness"></div>
            <div class="sfe-row"><label>대비</label><input type="range" min="-100" max="100" value="${Math.round(val('Contrast', 'contrast', 0) * 100)}" data-flt-r="Contrast"></div>
            <div class="sfe-row"><label>흐림</label><input type="range" min="0" max="100" value="${Math.round(val('Blur', 'blur', 0) * 100)}" data-flt-r="Blur"></div>
            <div class="sfe-row"><label>모자이크</label><input type="range" min="1" max="30" value="${val('Pixelate', 'blocksize', 1)}" data-flt-r="Pixelate"></div>`;
        }
        const shd = o.shadow;
        h += `<div class="sfe-row"><label>그림자</label><select data-in="shadow"><option value="">없음</option><option value="soft"${shd && shd.blur >= 10 ? ' selected' : ''}>부드럽게</option><option value="hard"${shd && shd.blur < 10 ? ' selected' : ''}>또렷하게</option></select></div>`;
        h += `<div class="sfe-grid"><button data-op="flipX">좌우 뒤집기</button><button data-op="flipY">상하 뒤집기</button>${ctorType(o) === 'Group' ? '<button data-op="ungroup">묶음 풀기</button>' : ''}</div>`;
      }
      h += `<div class="sfe-grid" style="margin-top:6px"><button data-op="lock">${o.sfLocked ? '🔓 잠금 풀기' : '🔒 잠그기'}</button>${kind !== 'spawn' ? '<button data-op="dup">복제</button>' : ''}<button data-op="del" class="warn">삭제</button></div>`;
    }
    h += `<h3>레이어 <span><button data-or="up" title="앞으로">▲</button> <button data-or="down" title="뒤로">▼</button></span></h3><div class="sfe-layers"></div>`;
    side.innerHTML = h;
    this.bindSide(side, o, objs);
    this.renderLayers(); this.updateCount();
  }
  bindSide(side, o, objs) {
    const c = this.canvas, D = this.newDefaults;
    const commit = () => { c.requestRenderAll(); this.changed(); };
    const setColor = (key, v) => {
      if (key === 'brushC') { this.brush.color = v; this.applyBrush(); }
      else if (key === 'defBlockColor') D.blockColor = v; else if (key === 'defFloorColor') D.floorColor = v; else if (key === 'defFill') D.fill = v; else if (key === 'defLine') D.lineColor = v;
      else if (o && key === 'sfColor') { o.set({ sfColor: v }); commit(); }
      else if (o && key === 'fill') {
        if (o.fill && o.fill.type === 'pattern') { o.set('fill', new Pattern({ source: patternTile(o.__pat || 'dots', v), repeat: 'repeat' })); o.__patColor = v; }
        else if (o.fill && o.fill.colorStops) { o.fill.colorStops[0].color = v; o.set('dirty', true); }
        else o.set({ fill: v });
        commit();
      }
      this.renderSide();
    };
    side.querySelectorAll('[data-sw]').forEach((s) => s.addEventListener('click', () => setColor(s.dataset.sw, s.dataset.v)));
    side.querySelectorAll('input[type=color][data-in]').forEach((inp) => {
      const k = inp.dataset.in;
      if (['brushC', 'defBlockColor', 'defFloorColor', 'defFill', 'defLine', 'sfColor', 'fill'].includes(k)) inp.addEventListener('change', () => setColor(k, inp.value));
    });
    const on = (sel, ev, fn) => side.querySelectorAll(sel).forEach((x) => x.addEventListener(ev, (e) => fn(x, e)));
    on('[data-in=base]', 'change', (x) => { this.stage.base = x.value; this.applyBase(); this.changed(); this.renderSide(); });
    on('[data-in=baseColor]', 'change', (x) => { this.stage.baseColor = x.value; this.applyBase(); this.changed(); });
    on('[data-brush]', 'click', (x) => { this.brush.kind = x.dataset.brush; this.applyBrush(); this.renderSide(); });
    on('[data-in=brushW]', 'input', (x) => { this.brush.width = +x.value; this.applyBrush(); });
    on('[data-sticker]', 'click', (x) => this.addSticker(x.dataset.sticker));
    on('[data-defstyle]', 'click', (x) => { if (this.tool === 'block') D.blockStyle = x.dataset.defstyle; else D.floorStyle = x.dataset.defstyle; this.renderSide(); });
    on('[data-in=defStroke]', 'change', (x) => { D.stroke = x.value; });
    on('[data-in=defStrokeW]', 'change', (x) => { D.strokeWidth = +x.value; });
    on('[data-in=defLineW]', 'input', (x) => { D.lineWidth = +x.value; });
    on('[data-al]', 'click', (x) => this.align(x.dataset.al));
    on('[data-or]', 'click', (x) => this.order(x.dataset.or));
    on('[data-op]', 'click', (x) => {
      const op = x.dataset.op;
      if (op === 'group') this.group(); else if (op === 'ungroup') this.ungroup(); else if (op === 'dup') this.duplicate(); else if (op === 'del') this.deleteSelection();
      else if (op === 'ground') this.toGround(); else if (op === 'distH') this.distribute('h'); else if (op === 'flipX') this.flip('x'); else if (op === 'flipY') this.flip('y');
      else if (op === 'lock') { objs.forEach((q) => this.applyLock(q, !q.sfLocked)); c.requestRenderAll(); this.changed(); this.renderSide(); }
    });
    if (!o) return;
    const num = (sel, fn) => on(sel, 'change', (x) => { fn(+x.value); o.setCoords(); commit(); this.renderSide(); });
    num('[data-in=X]', (v) => { const b = o.getBoundingRect(); o.set({ left: o.left + (v - b.left) }); });
    num('[data-in=Y]', (v) => { const b = o.getBoundingRect(); o.set({ top: o.top + (v - b.top) }); });
    num('[data-in=Wd]', (v) => { if (isGameplay(o)) { o.set({ width: Math.max(40, v), scaleX: 1 }); } else { const b = o.getBoundingRect(); o.set({ scaleX: o.scaleX * Math.max(4, v) / b.width }); } });
    num('[data-in=Ht]', (v) => { if (isGameplay(o)) { o.set({ height: Math.max(30, v), scaleY: 1 }); } else { const b = o.getBoundingRect(); o.set({ scaleY: o.scaleY * Math.max(4, v) / b.height }); } });
    on('[data-style]', 'click', (x) => { o.set({ sfStyle: x.dataset.style }); commit(); this.renderSide(); });
    on('[data-in=sfName]', 'input', (x) => { o.sfName = x.value; this.changed(); });
    on('[data-in=sfLayer]', 'change', (x) => { o.set({ sfLayer: x.value }); commit(); this.toast(x.value === 'front' ? '캐릭터 앞에 그려져요 (편집기에서는 그대로 보여요)' : '캐릭터 뒤에 그려져요'); });
    on('[data-in=angle]', 'input', (x) => { o.rotate(+x.value); o.setCoords(); c.requestRenderAll(); });
    on('[data-in=angle]', 'change', () => commit());
    num('[data-in=angleN]', (v) => o.rotate(v));
    on('[data-in=opacity]', 'input', (x) => { o.set({ opacity: +x.value / 100 }); c.requestRenderAll(); });
    on('[data-in=opacity]', 'change', () => commit());
    on('[data-in=stroke]', 'change', (x) => { o.set({ stroke: x.value }); if (ctorType(o) === 'Path' && o.sfName === '화살표') o.set({ fill: x.value }); commit(); });
    num('[data-in=strokeWidth]', (v) => o.set({ strokeWidth: v }));
    on('[data-in=dash]', 'change', (x) => { o.set({ strokeDashArray: x.value ? [Math.max(6, o.strokeWidth * 2), Math.max(6, o.strokeWidth * 1.6)] : null }); commit(); });
    on('[data-in=rx]', 'input', (x) => { o.set({ rx: +x.value, ry: +x.value }); c.requestRenderAll(); });
    on('[data-in=rx]', 'change', () => commit());
    on('[data-in=fillMode]', 'change', (x) => {
      const base = typeof o.fill === 'string' ? o.fill : (o.fill && o.fill.colorStops ? o.fill.colorStops[0].color : (o.__patColor || '#3a6ec8'));
      const m = x.value;
      if (m === 'none') o.set({ fill: base });
      else if (m === 'pattern') { o.__pat = 'dots'; o.__patColor = base; o.set('fill', new Pattern({ source: patternTile('dots', base), repeat: 'repeat' })); }
      else {
        const coords = m === 'radial' ? { x1: 0.5, y1: 0.5, x2: 0.5, y2: 0.5, r1: 0, r2: 0.6 } : m === 'h' ? { x1: 0, y1: 0, x2: 1, y2: 0 } : { x1: 0, y1: 0, x2: 0, y2: 1 };
        o.set('fill', new Gradient({ type: m === 'radial' ? 'radial' : 'linear', gradientUnits: 'percentage', coords, colorStops: [{ offset: 0, color: base }, { offset: 1, color: '#ffffff' }] }));
      }
      commit(); this.renderSide();
    });
    on('[data-in=grad2]', 'change', (x) => { if (o.fill && o.fill.colorStops) { o.fill.colorStops[1].color = x.value; o.set('dirty', true); commit(); } });
    on('[data-pat]', 'click', (x) => { o.__pat = x.dataset.pat; o.set('fill', new Pattern({ source: patternTile(o.__pat, o.__patColor || '#3a6ec8'), repeat: 'repeat' })); commit(); this.renderSide(); });
    on('[data-in=fontFamily]', 'change', (x) => { o.set({ fontFamily: x.value }); commit(); });
    num('[data-in=fontSize]', (v) => o.set({ fontSize: v }));
    on('[data-tx]', 'click', (x) => {
      const t = x.dataset.tx;
      if (t === 'bold') o.set({ fontWeight: o.fontWeight === 'bold' ? 'normal' : 'bold' }); else if (t === 'italic') o.set({ fontStyle: o.fontStyle === 'italic' ? 'normal' : 'italic' });
      else if (t === 'underline') o.set({ underline: !o.underline }); else if (t === 'edit') { o.enterEditing(); o.selectAll(); c.requestRenderAll(); return; }
      else o.set({ textAlign: t });
      commit(); this.renderSide();
    });
    on('[data-in=shadow]', 'change', (x) => { o.set({ shadow: x.value ? new Shadow(x.value === 'soft' ? { color: 'rgba(0,0,0,0.45)', blur: 22, offsetX: 8, offsetY: 10 } : { color: 'rgba(0,0,0,0.6)', blur: 0, offsetX: 8, offsetY: 8 }) : null }); commit(); });
    const applyFilters = () => { o.applyFilters(); commit(); };
    on('[data-flt]', 'click', (x) => {
      const n = x.dataset.flt; o.filters = o.filters || [];
      if (n === 'reset') o.filters = [];
      else { const i = o.filters.findIndex((f) => f && f.type === n); if (i >= 0) o.filters.splice(i, 1); else o.filters.push(new filters[n]()); }
      applyFilters(); this.renderSide();
    });
    on('[data-flt-r]', 'change', (x) => {
      const n = x.dataset.fltR, v = +x.value; o.filters = (o.filters || []).filter((f) => f && f.type !== n);
      if (n === 'Brightness' && v) o.filters.push(new filters.Brightness({ brightness: v / 100 }));
      if (n === 'Contrast' && v) o.filters.push(new filters.Contrast({ contrast: v / 100 }));
      if (n === 'Blur' && v) o.filters.push(new filters.Blur({ blur: v / 100 }));
      if (n === 'Pixelate' && v > 1) o.filters.push(new filters.Pixelate({ blocksize: v }));
      applyFilters();
    });
  }
  renderLayers() {
    const box = $(this.el, '.sfe-layers'); if (!box) return;
    const sel = new Set(this.selected()), objs = this.canvas.getObjects().slice().reverse();
    box.innerHTML = objs.map((o, i) => {
      const name = o.sfKind === 'block' ? '블럭' : o.sfKind === 'floor' ? '발판' : o.sfKind === 'spawn' ? '시작 ' + o.sfLabel : (o.sfName || TYPE_NAME[ctorType(o)] || ctorType(o));
      const ic = KIND_ICON[o.sfKind] || (o.sfLayer === 'front' ? '⬆' : '◇');
      return `<div class="sfe-layer${sel.has(o) ? ' sel' : ''}" data-li="${objs.length - 1 - i}"><span>${ic}</span><span class="nm">${esc(name)}${o.sfLayer === 'front' ? ' <small style="color:#9fe0ff">(앞)</small>' : ''}</span>
        <span class="tg${o.visible ? '' : ' off'}" data-lv="1" title="보이기/숨기기">👁</span><span class="tg${o.sfLocked ? '' : ' off'}" data-ll="1" title="잠금">🔒</span></div>`;
    }).join('') || '<div style="padding:8px;color:#6a6c7c">아직 아무것도 없어요</div>';
    box.querySelectorAll('.sfe-layer').forEach((row) => row.addEventListener('click', (e) => {
      const o = this.canvas.getObjects()[+row.dataset.li]; if (!o) return;
      if (e.target.dataset.lv) { o.visible = !o.visible; if (!o.visible) this.canvas.discardActiveObject(); this.canvas.requestRenderAll(); this.changed(); this.renderLayers(); return; }
      if (e.target.dataset.ll) { this.applyLock(o, !o.sfLocked); this.canvas.requestRenderAll(); this.changed(); this.renderSide(); return; }
      if (!o.visible) return;
      this.canvas.setActiveObject(o); this.canvas.requestRenderAll(); this.renderSide();
    }));
  }
  updateCount() {
    const objs = this.canvas.getObjects(), nb = objs.filter((o) => o.sfKind === 'block').length, nf = objs.filter((o) => o.sfKind === 'floor').length;
    const p1 = objs.some((o) => o.sfLabel === 'P1'), p2 = objs.some((o) => o.sfLabel === 'P2');
    $(this.el, '[data-k=count]').textContent = `블럭 ${nb} · 발판 ${nf} · 장식 ${objs.length - nb - nf - (p1 ? 1 : 0) - (p2 ? 1 : 0)}` + (!p1 || !p2 ? ' · ⚠ 시작 위치 ' + (!p1 ? 'P1 ' : '') + (!p2 ? 'P2 ' : '') + '없음(기본 위치)' : '');
  }
  hint(s) { $(this.el, '[data-k=hint]').textContent = s; }
  toast(msg, ms) {
    const t = $(this.el, '.sfe-toast'); t.textContent = msg; t.style.opacity = 1;
    clearTimeout(this.toastT); this.toastT = setTimeout(() => { t.style.opacity = 0; }, ms || 2600);
  }
  destroy() {
    window.removeEventListener('keydown', this.onKey, true);
    window.removeEventListener('resize', this.onResize);
    if (this.ro) this.ro.disconnect();
    this.closeMenu(); this.closeModal();
    try { this.canvas.dispose(); } catch (e) { /* 무시 */ }
    this.root.innerHTML = ''; this.root.style.display = 'none';
  }
}

export function openStageEditor(root, opts) { return new StageEditor(root, opts); }
