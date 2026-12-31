  // ------------------------------------------------------------ 오른쪽 패널
  renderSide() {
    const side = $(this.el, '[data-k=side]'), ch = this.ch; if (!ch) return;
    let h = '';
    const pv = '<canvas class="sce-pv" data-k="pv" width="320" height="200"></canvas>';
    if (this.mode === 'veh' && this.tab !== 'vart') { side.innerHTML = vehSide(this); bindVehSide(this, side); return; }
    if (this.tab === 'look' || this.tab === 'stats' || this.tab === 'moves') {
      side.innerHTML = this.tab === 'look' ? lookPanel(this) : this.tab === 'stats' ? statsPanel(this) : movesPanel(this);
      this.bindSide(side); bindPanels(this, side); return;
    }
    if (this.tab === 'vart') h += vehSide(this);
    if (this.tab === 'info') {
      const bases = BUILTIN.map((k) => [k, pristine(k).def.name]);
      h += `<h3>기본 정보</h3>
        <div class="sfe-row"><label>기반 동작</label><select data-f="base"${ch.builtin ? ' disabled' : ''}>${opts(bases, ch.base)}</select></div>
        <div class="sce-note">${ch.builtin ? '기본 캐릭터를 고치는 중이에요. 이름·색·그림·기술을 바꿀 수 있고 「원래대로」로 되돌릴 수 있어요.' : '걷기·점프·약공격·강공격·필살기는 기반 캐릭터의 동작을 써요.'}</div>
        <div class="sfe-row"><label>몸 색</label><input type="color" data-f="color" value="${ch.color}"> <label style="min-width:auto">배경</label><input type="color" data-f="bg" value="${ch.bg}"></div>
        <div class="sfe-row"><label>이름 색</label><input type="color" data-f="nameColor" value="${ch.nameColor}"> <label style="min-width:auto">기운</label><input type="color" data-f="aura" value="${ch.aura}"></div>
        <div class="sfe-row sce-sw">${SWATCH.map((c) => `<span class="sfe-sw" data-body="${c}" style="background:${c}" title="몸 색"></span>`).join('')}</div>
        <div class="sfe-row"><label>한 줄 설명</label><input data-f="desc" maxlength="40" style="flex:1" value="${esc(ch.desc)}"></div>
        <div class="sfe-row"><label>무기 설명</label><input data-f="weaponText" maxlength="40" style="flex:1" value="${esc(ch.weaponText)}"></div>
        ${ch.builtin ? '<div class="sfe-row"><button data-do="reset" class="warn">↺ 원래대로 되돌리기</button></div>' : ''}
        <h3>기술 목록</h3><div class="sce-moves">${this.movesText().map((t) => '<div>' + esc(t) + '</div>').join('')}</div>`;
    } else {
      const sp = this.space(), sel = this.selected(), o = sel[0];
      if (this.tab === 'head') {
        h += `<h3>머리 장식</h3>${pv}
          <div class="sce-note">머리(흰 원)에 씌울 모자·가면·뿔 등을 그려요. 오른쪽이 얼굴 앞쪽이에요.</div>
          ${ch.base === 'mecha' || ch.base === 'replica' || ch.base === 'bomber' || ch.base === 'water' || ch.base === 'assassin' || ch.base === 'gravity' ? `<div class="sfe-row"><label><input type="checkbox" data-f="hideBase"${ch.head.hideBase ? ' checked' : ''}> ${ch.base === 'mecha' ? '메카 헬멧' : ch.base === 'bomber' ? '폭탄 머리·심지' : '래플리커 머리띠'} 숨기기</label></div>` : ''}`;
      } else if (this.tab === 'clothes') {
        h += `<h3>옷</h3>${pv}<div class="sce-note">몸 위에 띠·목도리·조끼·장갑·신발 등을 그려요. 도형 하나는 가장 가까운 뼈(몸통·팔·다리)에 붙어 같이 움직여요 — 팔과 다리는 따로따로 그리세요.</div>`;
      } else if (this.tab === 'vart') {
        h += '';
      } else if (this.tab === 'weapon') {
        const w = ch.weapon;
        h += `<h3>무기</h3>${pv}
          <div class="sfe-row"><label>무기</label><select data-f="wmode">${opts([['base', '원래 무기'], ['preset', '다른 무기 고르기'], ['art', '직접 그린 무기'], ['none', '무기 없음']], w.mode)}</select></div>
          ${w.mode === 'preset' ? `<div class="sfe-row"><label>고르기</label><select data-f="wpreset">${opts(WEAPON_PRESETS, w.preset)}</select></div>` : ''}
          ${w.mode === 'preset' || w.mode === 'art' ? `<div class="sfe-row"><label><input type="checkbox" data-f="walways"${w.always ? ' checked' : ''}> 항상 들고 있기</label></div>` : ''}
          <div class="sce-note">그리기 시작하면 「직접 그린 무기」로 바뀌어요. 무기를 쓰는 공격 때 보이고, 「항상 들고 있기」를 켜면 늘 보여요. 판정 거리는 그대로예요.</div>`;
      } else {
        h += this.skillPanel(pv);
      }
      if (this.isSkillTab() && !this.skillOf(this.tab)) { side.innerHTML = h; this.bindSide(side); return; }
      h += `<h3>그림 템플릿</h3><div class="sfe-grid sce-tpl">${templates(sp, this.spaceDef()).map((t) => `<button data-tpl="${t[0]}">${t[1]}</button>`).join('')}</div>`;
      h += `<h3>${sel.length ? sel.length + '개 고름' : '새 도형'}</h3>
        <div class="sfe-row"><label>채우기</label><input type="color" data-p="fill" value="${o && typeof o.fill === 'string' && o.fill[0] === '#' ? o.fill.slice(0, 7) : this.fill}"><button data-p="nofill">채우기 없음</button></div>
        <div class="sfe-row sce-sw">${SWATCH.map((c) => `<span class="sfe-sw" data-swf="${c}" style="background:${c}"></span>`).join('')}</div>
        <div class="sfe-row"><label>선 색</label><input type="color" data-p="stroke" value="${o && typeof o.stroke === 'string' && o.stroke[0] === '#' ? o.stroke.slice(0, 7) : this.stroke}">
          <label style="min-width:auto">굵기</label><input type="range" min="0" max="30" step="1" data-p="strokeWidth" value="${o ? o.strokeWidth || 0 : this.strokeWidth}" style="width:90px"></div>
        ${sel.length ? `<div class="sfe-row"><label>투명도</label><input type="range" min="0.1" max="1" step="0.05" data-p="opacity" value="${o.opacity == null ? 1 : o.opacity}" style="width:150px"></div>
        <div class="sfe-grid"><button data-ar="front">맨 앞</button><button data-ar="up">앞으로</button><button data-ar="down">뒤로</button><button data-ar="back">맨 뒤</button>
          <button data-ar="flipX">↔ 뒤집기</button><button data-ar="flipY">↕ 뒤집기</button><button data-ar="group">묶기</button><button data-ar="ungroup">풀기</button>
          <button data-do="dup">복제</button><button data-do="del" class="warn">지우기</button></div>` : ''}
        <h3>펜</h3><div class="sfe-row"><label>색</label><input type="color" data-b="color" value="${this.brush.color}"><label style="min-width:auto">굵기</label><input type="range" min="2" max="40" data-b="width" value="${this.brush.width}" style="width:110px"></div>
        <div class="sfe-row"><button data-do="clear" class="warn">이 그림 모두 지우기</button></div>`;
    }
    side.innerHTML = h;
    this.bindSide(side);
  }
  skillPanel(pv) {
    const slot = this.tab, lab = SKILL_LABEL[slot], sk = this.skillOf(slot), cmd = slot === 'cmf' || slot === 'cmb';
    const orig = cmd ? '' : pristine(this.ch.base).info.moves[slot === 's' ? 3 : slot === 'us' ? 4 : 5];
    let h = `<h3>${lab} 기술</h3>${pv}
      <div class="sfe-row"><label>쓸 기술</label><select data-f="skuse">${opts(cmd ? [['orig', '없음'], ['new', '기술 만들기']] : [['orig', '원래 기술'], ['new', '새 기술 만들기']], sk ? 'new' : 'orig')}</select></div>`;
    if (!sk) return h + (cmd ? '<div class="sce-note">이 커맨드 기술은 쓰지 않아요.</div>' : `<div class="sce-note">지금은 원래 기술을 써요 — ${esc(orig.replace(/^[^:]*:\s*/, ''))}</div>`);
    const nod = NODMG_KINDS.indexOf(sk.kind) >= 0, multi = MULTI_KINDS.indexOf(sk.kind) >= 0, shaped = ['shot', 'drop', 'rise', 'burst', 'trap'].indexOf(sk.kind) >= 0;
    const rng = (k, lo, hi, st, unit) => `<div class="sfe-row"><label>${unit}</label><input type="range" min="${lo}" max="${hi}" step="${st}" data-s="${k}" value="${sk[k]}" style="flex:1"><b data-v="${k}" style="width:34px;text-align:right">${sk[k]}</b></div>`;
    h += `<div class="sfe-row"><label>이름</label><input data-s="name" maxlength="16" style="flex:1" value="${esc(sk.name)}"></div>
      <div class="sfe-row"><label>종류</label><select data-s="kind">${opts(SKILL_KINDS, sk.kind)}</select></div>
      <div class="sce-note">${esc((SKILL_KINDS.find((k) => k[0] === sk.kind) || [])[2] || '')}</div>
      <div class="sfe-row">${shaped ? `<label>모양</label><select data-s="shape">${opts(SKILL_SHAPES, sk.shape)}</select>` : '<label>색</label>'}<input type="color" data-s="color" value="${sk.color}"></div>
      ${shaped ? rng('size', 10, 70, 1, '크기') : ''}${nod ? '' : rng('dmg', 5, 150, 1, '데미지')}
      ${sk.kind === 'shot' ? rng('speed', 4, 32, 1, '속도') + `<div class="sfe-row"><label>궤도</label><select data-s="path">${opts(SKILL_PATHS, sk.path)}</select></div>` : ''}
      ${multi ? rng('count', 1, 3, 1, '개수') : ''}
      ${nod ? '' : `<div class="sfe-row"><label>효과</label><select data-s="effect">${opts(SKILL_EFFECTS, sk.effect)}</select></div>`}
      <div class="sfe-row"><label>소리</label><select data-s="sound">${opts(SKILL_SOUNDS, sk.sound)}</select>${nod ? '' : `<label style="min-width:auto">글자</label><input data-s="word" maxlength="6" style="width:70px" value="${esc(sk.word)}">`}</div>
      ${skillExtraRows(sk)}
      ${shaped ? '<div class="sce-note">모양을 「직접 그린 그림」으로 하면 가운데 그림판의 그림이 날아가요. 그리기 시작하면 자동으로 바뀌어요.</div>' : ''}`;
    return h;
  }
  movesText() { const c = CINFO[PREVIEW_KEY]; return c ? c.moves : []; }
  bindSide(side) {
    const ch = this.ch;
    const on = (sel, ev, fn) => side.querySelectorAll(sel).forEach((x) => x.addEventListener(ev, () => fn(x)));
    on('[data-f]', 'input', (x) => {
      const k = x.dataset.f, v = x.type === 'checkbox' ? x.checked : x.value;
      if (k === 'base') { const nb = blankChar(v); ch.base = v; if (!this.touchedColor) { ch.color = nb.color; ch.bg = nb.bg; ch.nameColor = nb.nameColor; ch.aura = nb.aura; ch.desc = nb.desc; ch.weaponText = nb.weaponText; } this.renderSide(); }
      else if (k === 'hideBase') ch.head.hideBase = v;
      else if (k === 'wmode') { ch.weapon.mode = v; if (v !== 'base' && v !== 'none' && !pristine(ch.base).info.wpn && !ch.weapon.always) ch.weapon.always = true; this.renderSide(); }
      else if (k === 'wpreset') ch.weapon.preset = v;
      else if (k === 'walways') ch.weapon.always = v;
      else if (k === 'skuse') { this.setSkill(this.tab, v === 'new' ? defaultSkill() : null); this.setTab(this.tab, true); }
      else { ch[k] = v; if (k === 'color' || k === 'bg') this.touchedColor = true; }
      this.markDirty(); this.updatePreviewChar();
      if (k === 'desc' || k === 'weaponText' || k === 'color' || k === 'bg' || k === 'nameColor' || k === 'aura') return;
      if (this.tab === 'info' && k !== 'base') this.refreshMoves();
    });
    on('[data-body]', 'click', (x) => { ch.color = x.dataset.body; this.touchedColor = true; this.markDirty(); this.updatePreviewChar(); this.renderSide(); });
    on('[data-s]', 'input', (x) => {
      const sk = this.skillOf(this.tab); if (!sk) return; const k = x.dataset.s;
      sk[k] = x.type === 'range' ? +x.value : x.value;
      const vb = side.querySelector(`[data-v="${k}"]`); if (vb) vb.textContent = x.value + (k === 'crit' ? '%' : '');
      Object.assign(sk, sanitizeSkill(sk), { art: sk.art });
      this.markDirty(); this.updatePreviewChar();
      if (k === 'kind' || k === 'shape' || k === 'effect') this.renderSide();
    });
    on('input[type=range][data-s]', 'change', () => this.renderSide());
    on('[data-p]', 'input', (x) => this.applyProp(x.dataset.p, x.value));
    on('button[data-p]', 'click', (x) => this.applyProp(x.dataset.p, true));
    on('[data-swf]', 'click', (x) => { this.applyProp('fill', x.dataset.swf); this.renderSide(); });
    on('[data-b]', 'input', (x) => { this.brush[x.dataset.b] = x.dataset.b === 'width' ? +x.value : x.value; this.canvas.freeDrawingBrush.color = this.brush.color; this.canvas.freeDrawingBrush.width = this.brush.width; });
    on('[data-tpl]', 'click', (x) => this.insertTemplate(x.dataset.tpl));
    on('[data-ar]', 'click', (x) => this.arrange(x.dataset.ar));
    on('[data-do]', 'click', async (x) => {
      const d = x.dataset.do;
      if (d === 'dup') this.copySel(20); else if (d === 'del') this.deleteSel();
      else if (d === 'clear') { if (await this.ask('이 그림판의 도형을 모두 지울까요?', '모두 지우기')) { this.canvas.clear(); this.changed(); this.renderSide(); } }
      else if (d === 'reset') {
        if (await this.ask('「' + pristine(ch.base).def.name + '」을(를) 원래대로 되돌릴까요? 고친 내용이 사라져요.', '되돌리기')) {
          deleteChar(ch.base); const b = blankChar(ch.base); b.id = ch.base; b.builtin = true; b.name = pristine(ch.base).def.name; this.loadChar(b, false); this.toast('원래대로 되돌렸어요');
        }
      }
    });
  }
  refreshMoves() { const m = $(this.el, '.sce-moves'); if (m) m.innerHTML = this.movesText().map((t) => '<div>' + esc(t) + '</div>').join(''); }
