  // ------------------------------------------------------------ 저장·목록
  async save(asCopy) {
    this.commitCanvas();
    if (this.mode === 'veh') return saveVeh(this, asCopy);
    const ch = this.ch; ch.name = ($(this.el, '[data-k=name]').value || '').trim().slice(0, 10) || (ch.builtin ? pristine(ch.base).def.name : '새 캐릭터');
    if (asCopy) { ch.builtin = false; ch.id = newCharId(); ch.name = (ch.name + ' 2').slice(0, 10); $(this.el, '[data-k=name]').value = ch.name; }
    if (!ch.builtin) {
      const all = loadChars(), customs = all.filter((c) => !c.builtin && c.id !== ch.id);
      if (customs.length >= MAX_CUSTOM) { this.toast('새 캐릭터는 ' + MAX_CUSTOM + '명까지 만들 수 있어요'); return false; }
    }
    const out = sanitize(clone(ch)); if (ch.builtin) { out.builtin = true; out.id = ch.base; }
    if (!upsertChar(out)) { this.toast('저장하지 못했어요 (저장 공간이 부족할 수 있어요)'); return false; }
    this.ch.id = out.id; this.dirty = false; this.savedOnce = true; this.updateTop();
    localStorage.setItem('sf2_chared_last', out.id);
    this.lastCharKey = ch.builtin ? ch.base : out.id;
    achUnlock('maker');
    this.toast(asCopy ? '복제해서 저장했어요' : '저장했어요 — 캐릭터 선택에 나와요');
    return true;
  }
  toast(msg) { const t = $(this.el, '[data-k=toast]'); t.textContent = msg; t.style.opacity = 1; clearTimeout(this.toastT); this.toastT = setTimeout(() => { t.style.opacity = 0; }, 2200); }
  async confirmDiscard() { return !this.dirty || this.ask('저장하지 않은 변경이 있어요. 버리고 계속할까요?', '버리고 계속'); }
  dialog(msg, okLabel) {
    return new Promise((res) => {
      const d = document.createElement('div'); d.className = 'sfe-modal'; d.style.zIndex = 60;
      d.innerHTML = `<div class="box" style="width:min(460px,90vw)"><div style="font-size:15px;margin-bottom:14px">${esc(msg)}</div>
        <div class="sfe-row" style="justify-content:flex-end"><button data-r="0">취소</button><button data-r="1" class="main">${esc(okLabel || '확인')}</button></div></div>`;
      const done = (ok) => { d.remove(); this.dialogOpen = false; res(ok); };
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1'); });
      d.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); done(true); } if (e.key === 'Escape') { e.preventDefault(); done(false); } e.stopPropagation(); });
      this.root.appendChild(d); this.dialogOpen = true; d.querySelector('button.main').focus();
    });
  }
  ask(msg, ok) { return this.dialog(msg, ok); }
  closeModal() { if (this.modal) { this.modal.remove(); this.modal = null; } }
  thumb(cv, key) {
    const c2 = bindCanvas(cv); const ci = CINFO[key];
    c2.fillStyle = ci.bg; c2.fillRect(0, 0, cv.width, cv.height);
    c2.fillStyle = '#fdfdfb'; c2.fillRect(cv.width / 2 - 70, 10, 140, cv.height - 20);
    figure(PO[ci.pose] || PO.IDLE, cv.width / 2, cv.height - 22, 0.36, key, 1, ci.wpn);
  }
  showLibrary(first) {
    if (this.mode === 'veh') { showVehLibrary(this, first); return; }
    this.closeModal();
    const saved = loadChars().map(sanitize), customs = saved.filter((c) => !c.builtin), edited = {};
    saved.filter((c) => c.builtin).forEach((c) => { edited[c.base] = c; });
    const d = document.createElement('div'); d.className = 'sfe-modal'; this.modal = d;
    const card = (key, title, sub, btns) => `<div class="sfe-card"><canvas width="230" height="150" data-th="${key}" data-open="${key}"></canvas><div class="meta"><b>${esc(title)}</b><span style="flex:1 1 100%;color:#9a9cac;font-size:12px">${esc(sub)}</span>${btns}</div></div>`;
    d.innerHTML = `<div class="box"><h2>캐릭터 목록 ${first ? '<span style="font-size:14px;color:#b8bac8">— 고칠 캐릭터를 고르거나 새로 만드세요</span>' : ''}</h2>
      <h3 style="color:#9fe0ff">새 캐릭터 만들기 <span style="font-size:12px;color:#9a9cac">(기반 동작을 고르세요 · ${customs.length}/${MAX_CUSTOM}명)</span></h3>
      <div class="sfe-row">${BUILTIN.map((k) => `<button data-new="${k}">＋ ${esc(pristine(k).def.name)} 기반</button>`).join('')}</div>
      <h3 style="color:#9fe0ff">내가 만든 캐릭터</h3>
      <div class="sfe-cards">${customs.length ? customs.map((c) => card(c.id, c.name, pristine(c.base).def.name + ' 기반', `<button data-open="${c.id}">✎ 편집</button><button data-copy="${c.id}">복제</button><button data-exp="${c.id}">⇩</button><button data-del="${c.id}" class="warn">지우기</button>`)).join('') : '<div style="color:#9a9cac">아직 없어요. 위에서 새로 만들어 보세요.</div>'}</div>
      <h3 style="color:#9fe0ff">기본 캐릭터 고치기</h3>
      <div class="sfe-cards">${BUILTIN.map((k) => card(k, (edited[k] ? edited[k].name : pristine(k).def.name), edited[k] ? '고친 상태' : '원래 상태', `<button data-open="${k}">✎ 고치기</button>${edited[k] ? `<button data-reset="${k}" class="warn">원래대로</button>` : ''}`)).join('')}</div>
      <div class="sfe-row" style="justify-content:flex-end;margin-top:14px"><button data-a="import">⇧ 파일 가져오기</button>${customs.length + Object.keys(edited).length ? '<button data-a="expall">⇩ 모두 내보내기</button>' : ''}${first ? '' : '<button data-a="close">닫기</button>'}</div></div>`;
    this.root.appendChild(d);
    d.querySelectorAll('[data-th]').forEach((cv) => { const k = cv.dataset.th; if (CINFO[k]) this.thumb(cv, k); });
    d.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-new],[data-open],[data-copy],[data-exp],[data-del],[data-reset],[data-a]'); if (!b) { if (e.target === d && !first) this.closeModal(); return; }
      const ds = b.dataset;
      if (ds.a === 'close') return this.closeModal();
      if (ds.a === 'import') return this.pickFile();
      if (ds.a === 'expall') return saveFile('스틱파이터즈_캐릭터.json', charFileText(loadChars().map(sanitize)));
      if (!(await this.confirmDiscard())) return;
      if (ds.new) { if (customs.length >= MAX_CUSTOM) return this.toast('새 캐릭터는 ' + MAX_CUSTOM + '명까지예요'); this.closeModal(); this.touchedColor = false; await this.loadChar(blankChar(ds.new), false); this.dirty = true; this.updateTop(); return; }
      if (ds.open) {
        this.closeModal();
        const c = saved.find((x) => x.id === ds.open);
        if (c) { await this.loadChar(c, true); localStorage.setItem('sf2_chared_last', c.id); }
        else if (BUILTIN.indexOf(ds.open) >= 0) { const b0 = blankChar(ds.open); b0.id = ds.open; b0.builtin = true; b0.name = pristine(ds.open).def.name; await this.loadChar(b0, false); }
        this.touchedColor = true; return;
      }
      if (ds.copy) { const c = saved.find((x) => x.id === ds.copy); if (!c) return; if (customs.length >= MAX_CUSTOM) return this.toast('새 캐릭터는 ' + MAX_CUSTOM + '명까지예요'); const n = clone(c); n.id = newCharId(); n.name = (c.name + ' 2').slice(0, 10); upsertChar(n); this.showLibrary(first); return; }
      if (ds.exp) { const c = saved.find((x) => x.id === ds.exp); if (c) saveFile(safeName(c.name) + '.json', charFileText([c])); return; }
      if (ds.del) { const c = saved.find((x) => x.id === ds.del); if (c && await this.ask('「' + c.name + '」을(를) 지울까요? 되돌릴 수 없어요.', '지우기')) { deleteChar(c.id); if (this.ch.id === c.id) { this.dirty = false; await this.loadChar(blankChar('orange'), false); } this.showLibrary(first); } return; }
      if (ds.reset) { if (await this.ask('「' + pristine(ds.reset).def.name + '」을(를) 원래대로 되돌릴까요?', '되돌리기')) { deleteChar(ds.reset); this.showLibrary(first); } }
    });
  }
  pickFile() { const f = $(this.el, '[data-k=file]'); f.value = ''; f.click(); }
  async importFile(file) {
    try {
      const text = await file.text(), data = JSON.parse(text);
      if (data && (data.format === 'stickfighters-vehicle' || data.vehicle || data.vehicles)) {
        const vl = parseVehData(data); if (!vl.length) throw new Error('empty');
        let n = 0; const cus = loadVehicles().filter((c) => !c.builtin);
        vl.forEach((v) => { if (!v.builtin && !cus.some((x) => x.id === v.id) && cus.length + n >= MAX_CUSTOM_V) return; upsertVehicle(v); if (!v.builtin) n++; });
        this.toast('탈것 ' + vl.length + '대를 가져왔어요');
        if (this.modal) showVehLibrary(this, false); else if (vl.length === 1 && (await this.confirmDiscard())) this.loadVeh(vl[0], true);
        return;
      }
      const list = parseCharFile(text);
      if (!list.length) throw new Error('empty');
      let n = 0; const customs = loadChars().filter((c) => !c.builtin);
      list.forEach((c) => {
        if (!c.builtin && !customs.some((x) => x.id === c.id) && customs.length + n >= MAX_CUSTOM) return;
        upsertChar(c); if (!c.builtin) n++;
      });
      this.toast('캐릭터 ' + list.length + '명을 가져왔어요');
      if (this.modal) this.showLibrary(false);
      else if (list.length === 1 && (await this.confirmDiscard())) this.loadChar(list[0], true);
    } catch (e) { this.toast('캐릭터 파일(JSON)을 읽지 못했어요'); }
  }
  showHelp() {
    this.closeModal();
    const d = document.createElement('div'); d.className = 'sfe-modal'; this.modal = d;
    d.innerHTML = `<div class="box sfe-help" style="width:min(760px,94vw)"><h2>캐릭터 편집기 도움말</h2>
      <p><b>기본 정보</b> — 이름, 몸 색, 배경 색, 설명을 정해요. 새 캐릭터는 <b>기반 동작</b>(걷기·약공격·강공격·필살기)을 기본 캐릭터 중에서 골라요.</p>
      <p><b>머리 장식 · 무기</b> — 가운데 그림판에 도형과 펜으로 그려요. 템플릿을 넣고 색·크기를 바꿔도 돼요. 그림은 게임에서 머리와 손을 따라 움직여요.</p>
      <p><b>특수 기술 3칸</b> — 「새 기술 만들기」를 고르면 종류(발사·낙하·솟음·폭발), 모양, 크기, 데미지, 속도, 개수, 효과(띄우기·넘어뜨리기·얼리기·독·기절·끌어당기기·벽까지 날리기)를 정할 수 있어요. 모양을 「직접 그린 그림」으로 하면 그림판의 그림이 기술이 돼요.</p>
      <p><b>저장</b> — 저장하면 캐릭터 선택 화면에 나와요(새 캐릭터 최대 ${MAX_CUSTOM}명). 기본 캐릭터를 고친 경우 목록에서 「원래대로」로 되돌릴 수 있어요.</p>
      <p><b>🎛 조절판</b> — 위쪽 버튼으로 열고 닫아요. 능력치·외형·기술 값을 슬라이더로 세밀하게 고치고, 남은 포인트·전투력·위력 한도를 바로 볼 수 있어요. 탈것 편집기에서도 돼요.</p>
      <p><b>다른 PC로 옮기기</b> — 내보내기(JSON) → 다른 PC의 편집기에서 가져오기.</p>
      <p><b>단축키</b> — <kbd>V</kbd> 선택 <kbd>R</kbd> 사각형 <kbd>O</kbd> 원 <kbd>E</kbd> 타원 <kbd>P</kbd> 다각형 <kbd>L</kbd> 선 <kbd>D</kbd> 펜 <kbd>X</kbd> 지우개 · <kbd>Ctrl+Z</kbd>/<kbd>Ctrl+Y</kbd> 되돌리기 · <kbd>Ctrl+D</kbd> 복제 · <kbd>Ctrl+G</kbd> 묶기 · <kbd>Delete</kbd> 지우기 · <kbd>Ctrl+S</kbd> 저장 · 방향키로 옮기기</p>
      <div class="sfe-row" style="justify-content:flex-end"><button data-a="close" class="main">닫기</button></div></div>`;
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-a=close]')) this.closeModal(); });
    this.root.appendChild(d);
  }
