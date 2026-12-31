  // ------------------------------------------------------------ 목록(라이브러리)
  showLibrary(first) {
    this.closeModal();
    const mine = loadCustom(), m = document.createElement('div'); m.className = 'sfe-modal';
    const card = (s, mineFlag) => `<div class="sfe-card" data-id="${esc(s.id)}" data-mine="${mineFlag ? 1 : 0}">
        ${s.thumb ? `<img src="${s.thumb}" data-a="open">` : `<div class="ph" data-a="open">${mineFlag ? '🖼' : '★'}</div>`}
        <div class="meta"><b>${esc(s.name)}</b>
        ${mineFlag ? '<button data-a="open">열기</button><button data-a="dup">복제</button><button data-a="ren">이름</button><button data-a="exp">⇩</button><button data-a="del" class="warn">삭제</button>' : '<button data-a="open">이걸로 시작</button>'}</div></div>`;
    m.innerHTML = `<div class="box"><h2>📂 배경 목록</h2>
      <div class="sfe-row"><button class="main" data-a="blank">＋ 빈 배경 만들기</button><button data-a="import">⇧ JSON 가져오기</button>${first ? '' : '<button data-a="close">닫기</button>'}
      <span style="color:#9a9cac">만든 배경은 이 브라우저에 저장되고, 게임의 배경 선택 화면에 나와요.</span></div>
      <h3 style="color:#9fe0ff">내 배경 (${mine.length})</h3>
      <div class="sfe-cards">${mine.length ? mine.map((s) => card(s, true)).join('') : '<div style="color:#9a9cac">아직 없어요. 빈 배경이나 아래 기본 배경으로 시작해 보세요.</div>'}</div>
      <h3 style="color:#9fe0ff">기본 배경으로 시작</h3>
      <div class="sfe-cards">${BUILTIN.map((s) => card(s, false)).join('')}</div></div>`;
    m.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-a]'); if (!a) { if (e.target === m && !first) this.closeModal(); return; }
      const act = a.dataset.a, cardEl = a.closest('.sfe-card'), id = cardEl && cardEl.dataset.id, mineFlag = cardEl && cardEl.dataset.mine === '1';
      const st = id && (mineFlag ? loadCustom().find((s) => s.id === id) : BUILTIN.find((s) => s.id === id));
      if (act === 'close') this.closeModal();
      else if (act === 'blank') { if (await this.confirmDiscard()) { this.closeModal(); this.loadStage(this.blankStage()); } }
      else if (act === 'import') this.pickFile('.json,application/json');
      else if (act === 'open' && st) { if (await this.confirmDiscard()) { this.closeModal(); this.loadStage(st); } }
      else if (act === 'dup' && st) { const c = { ...st, id: newId(), name: (st.name + ' 복사').slice(0, 24) }; upsertCustom(c); this.showLibrary(first); }
      else if (act === 'ren' && st) { const nm = await this.askText('새 이름 (24자까지)', st.name); if (nm && nm.trim()) { st.name = nm.trim().slice(0, 24); upsertCustom(st); if (this.stage.id === st.id) { this.stage.name = st.name; $(this.el, '[data-k=name]').value = st.name; } this.showLibrary(first); } }
      else if (act === 'exp' && st) { saveFile(safeName(st.name) + '.json', stageFileText(st), 'application/json'); }
      else if (act === 'del' && st) { if (await this.ask('"' + st.name + '"을(를) 지울까요? 되돌릴 수 없어요.', '지우기')) { deleteCustom(st.id); if (this.stage.id === st.id) this.setDirty(true); this.showLibrary(first); } }
    });
    this.root.appendChild(m); this.modal = m; this.libOpen = true;
  }
  closeModal() { if (this.modal) { this.modal.remove(); this.modal = null; } this.libOpen = false; }
  async confirmDiscard() { return !this.dirty || this.ask('저장하지 않은 변경이 있어요. 버리고 계속할까요?', '버리고 계속'); }
  // 브라우저 기본 창 대신 편집기 안의 작은 대화창 (아티팩트 화면에서도 동작)
  dialog(msg, withInput, def, okLabel) {
    return new Promise((res) => {
      const d = document.createElement('div'); d.className = 'sfe-modal'; d.style.zIndex = 60;
      d.innerHTML = `<div class="box" style="width:min(460px,90vw)"><div style="font-size:15px;margin-bottom:12px">${esc(msg)}</div>
        ${withInput ? `<input data-k="v" maxlength="24" style="width:100%;margin-bottom:12px" value="${esc(def || '')}">` : ''}
        <div class="sfe-row" style="justify-content:flex-end"><button data-r="0">취소</button><button data-r="1" class="main">${esc(okLabel || '확인')}</button></div></div>`;
      const done = (ok) => { const v = withInput ? d.querySelector('[data-k=v]').value : true; d.remove(); this.dialogOpen = false; res(ok ? v : (withInput ? null : false)); };
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1'); });
      d.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); done(true); } if (e.key === 'Escape') { e.preventDefault(); done(false); } e.stopPropagation(); });
      this.root.appendChild(d); this.dialogOpen = true;
      const inp = d.querySelector('input, button.main'); if (inp) { inp.focus(); if (inp.select) inp.select(); }
    });
  }
  ask(msg, okLabel) { return this.dialog(msg, false, null, okLabel); }
  askText(msg, def) { return this.dialog(msg, true, def, '확인'); }
  showHelp() {
    this.closeModal();
    const m = document.createElement('div'); m.className = 'sfe-modal';
    m.innerHTML = `<div class="box sfe-help"><h2>❔ 배경 편집기 도움말</h2>
      <p><b>게임 규칙이 있는 요소</b> — 🧱 <b>블럭</b>: 단단한 장애물, 옆으로 못 지나가고 위에 올라설 수 있어요(공중에 띄워도 돼요). ▬ <b>발판</b>: 아래에서 점프하면 통과해서 올라서고, 위에서 <kbd>↓</kbd> 로 내려가요. ①② <b>시작 위치</b>: 플레이어가 서는 곳.</p>
      <p><b>장식</b>은 충돌이 없어요. 오른쪽 속성에서 <b>레이어</b>를 '캐릭터 앞'으로 바꾸면 캐릭터를 가리는 앞쪽 장식이 돼요.</p>
      <p><b>단축키</b> — <kbd>V</kbd> 선택 · <kbd>H</kbd> 화면 이동 · <kbd>B</kbd> 블럭 · <kbd>F</kbd> 발판 · <kbd>R</kbd> 사각형 · <kbd>O</kbd> 원 · <kbd>L</kbd> 선 · <kbd>T</kbd> 글자 · <kbd>D</kbd> 그리기 · <kbd>P</kbd> 다각형<br>
      <kbd>Ctrl+Z</kbd> 되돌리기 · <kbd>Ctrl+Y</kbd> 다시 · <kbd>Ctrl+C/V</kbd> 복사/붙여넣기 · <kbd>Ctrl+D</kbd> 복제 · <kbd>Ctrl+G</kbd> 묶기 · <kbd>Ctrl+Shift+G</kbd> 풀기 · <kbd>Ctrl+A</kbd> 모두 선택 · <kbd>Del</kbd> 삭제 · 방향키 1px (<kbd>Shift</kbd> 10px) · <kbd>Ctrl+S</kbd> 저장 · <kbd>0</kbd> 화면 맞춤</p>
      <p><b>화면</b> — 마우스 휠로 확대/축소, <kbd>스페이스</kbd>+끌기 또는 가운데 단추로 이동. 끌 때 <kbd>Alt</kbd> 를 누르면 격자·가이드 없이 자유롭게.</p>
      <p><b>파일</b> — 💾 저장: 이 브라우저에 보관 · ⇩ 내보내기: JSON(다시 불러오기용) / PNG(그림) / SVG(벡터) · ⇧ 가져오기: JSON 배경, 이미지(PNG·JPG), SVG 그림. 화면에 파일을 끌어다 놓아도 돼요.</p>
      <div class="sfe-row"><button data-a="close" class="main">닫기</button></div></div>`;
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-a=close]')) this.closeModal(); });
    this.root.appendChild(m); this.modal = m;
  }
  popMenu(anchor, items) {
    this.closeMenu();
    const r = anchor.getBoundingClientRect(), m = document.createElement('div'); m.className = 'sfe-menu';
    m.style.left = r.left + 'px'; m.style.top = (r.bottom + 4) + 'px';
    items.forEach(([label, fn]) => { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { this.closeMenu(); fn(); }; m.appendChild(b); });
    this.root.appendChild(m); this.menu = m;
    setTimeout(() => { this.menuOff = (e) => { if (!m.contains(e.target)) this.closeMenu(); }; window.addEventListener('mousedown', this.menuOff); });
  }
  closeMenu() { if (this.menu) { this.menu.remove(); this.menu = null; } if (this.menuOff) { window.removeEventListener('mousedown', this.menuOff); this.menuOff = null; } }
