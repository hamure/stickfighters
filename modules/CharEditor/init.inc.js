class CharEditor {
  constructor(root, o) {
    this.root = root; this.opts = o || {};
    injectCSS();
    root.style.display = 'block'; root.style.position = 'fixed'; root.style.inset = '0';
    root.innerHTML = this.template();
    this.el = root.firstElementChild;
    this.mode = 'char'; this.tab = 'info'; this.tool = 'select'; this.history = []; this.redoStack = []; this.loading = false; this.dirty = false;
    this.brush = { color: '#222222', width: 8 };
    this.fill = '#e8321e'; this.stroke = '#222222'; this.strokeWidth = 5;
    this.t = 0; this.raf = 0;
    this.setupCanvas();
    this.bindUI();
    this.onKey = (e) => this.handleKey(e); window.addEventListener('keydown', this.onKey, true);
    this.onResize = () => this.fit(); window.addEventListener('resize', this.onResize);
    const lastId = localStorage.getItem('sf2_chared_last');
    const saved = loadChars().map(sanitize), last = lastId && saved.find((c) => c.id === lastId);
    this.loadChar(last || blankChar('orange'), !!last);
    if (!last) this.showLibrary(true);
    if (localStorage.getItem('sf2_tune') === '1') this.toggleTune();
    const loop = () => { this.t++; this.drawPreviews(); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }
  destroy() {
    cancelAnimationFrame(this.raf);
    if (this.tune) { this.tune.dispose(); this.tune = null; }
    window.removeEventListener('keydown', this.onKey, true); window.removeEventListener('resize', this.onResize);
    try { this.canvas.dispose(); } catch (e) { /* 무시 */ }
    delete DEFS[PREVIEW_KEY]; delete CINFO[PREVIEW_KEY]; uninstallVehicle(VKEY);
    this.root.innerHTML = ''; this.root.style.display = 'none';
  }
  template() {
    const tools = TOOLS.map((t) => (t === 'sep' ? '<div class="sep"></div>' : `<button data-tool="${t[0]}" title="${t[2]}${t[3] ? ' (' + t[3] + ')' : ''}"><span class="ic">${t[1]}</span>${t[2]}</button>`)).join('');
    return `<div class="sfe sce">
      <div class="sfe-top">
        <span class="title">캐릭터 편집기</span>
        <span class="sce-mode"><button data-mode="char" class="on">👤 캐릭터</button><button data-mode="veh">🚗 탈것</button></span>
        <input class="name" data-k="name" maxlength="10" placeholder="이름">
        <span class="dirty" data-k="dirty"></span>
        <button data-act="library">📂 목록</button>
        <button data-act="new">＋ 새로</button>
        <button data-act="save" class="main">💾 저장</button>
        <button data-act="saveas" title="복사본으로 저장">📑 복제</button>
        <button data-act="undo" title="Ctrl+Z">↶</button><button data-act="redo" title="Ctrl+Y">↷</button>
        <button data-act="export" title="파일(JSON)로 내보내기">⇩ 내보내기</button>
        <button data-act="import">⇧ 가져오기</button>
        <button data-act="tune" title="능력치·기술 값을 슬라이더로 세밀하게 고치는 조절판">🎛 조절판</button>
        <button data-act="random" data-cm title="이름·색·외형·능력치·기술을 무작위로">🎲 랜덤</button>
        <button data-act="card" data-cm title="캐릭터 카드를 그림(PNG)으로 저장">🖼 카드</button>
        <span class="sp"></span>
        <button data-act="help" title="도움말">❔</button>
        ${this.opts.embedded ? '<button data-act="train" data-cm>🥊 훈련장</button><button data-act="test" data-cm class="main">▶ 시험 플레이</button><button data-act="drive" data-vm class="main">🏁 시험 주행</button><button data-act="exit">✕ 나가기</button>' : ''}
      </div>
      <div class="sce-tabs"><span data-k="tabs"></span><span class="sp"></span><span class="sce-base" data-k="baseinfo"></span></div>
      <div class="sfe-tools">${tools}</div>
      <div class="sfe-stage"><canvas data-k="fab"></canvas><canvas class="sce-big" data-k="big"></canvas><div class="sfe-toast" data-k="toast" style="opacity:0"></div></div>
      <div class="sfe-side" data-k="side"></div>
      <div class="sfe-bottom"><span class="hint" data-k="hint"></span><span data-k="count"></span></div>
      <input type="file" data-k="file" accept=".json,application/json" style="display:none">
    </div>`;
  }
