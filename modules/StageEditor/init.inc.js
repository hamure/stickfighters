class StageEditor {
  constructor(root, opts) {
    this.root = root; this.opts = opts || {};
    injectCSS();
    root.style.display = 'block'; root.style.position = 'fixed'; root.style.inset = '0';
    root.innerHTML = this.template();
    this.el = root.firstElementChild;
    this.tool = 'select'; this.grid = true; this.snap = true; this.guides = true; this.showHelpers = true;
    this.history = []; this.redo = []; this.loading = false; this.dirty = false; this.guideLines = [];
    this.stage = null; this.clip = null; this.userZoom = 1; this.pan = { x: 0, y: 0 };
    this.brush = { kind: 'pencil', color: '#222222', width: 8 };
    this.newDefaults = { fill: '#3a6ec8', stroke: '#222222', strokeWidth: 4, blockColor: '#c8463a', blockStyle: 'lego', floorColor: '#3a6ec8', floorStyle: 'lego', lineColor: '#222222', lineWidth: 8 };
    this.setupCanvas();
    this.bindUI();
    this.onKey = (e) => this.handleKey(e);
    window.addEventListener('keydown', this.onKey, true);
    this.onResize = () => this.fit();
    window.addEventListener('resize', this.onResize);
    this.fit();
    const lastId = localStorage.getItem('sf2_editor_last');
    const last = lastId && loadCustom().find((s) => s.id === lastId);
    if (last) this.loadStage(last); else this.loadStage(this.blankStage());
    if (!last) this.showLibrary(true);
  }
  template() {
    const tools = [
      ['select', '↖', '선택', 'V'], ['hand', '✋', '화면 이동', 'H'], 'sep',
      ['block', '🧱', '블럭', 'B'], ['floor', '▬', '발판', 'F'], ['spawn1', '①', '시작 P1', '1'], ['spawn2', '②', '시작 P2', '2'], 'sep',
      ['rect', '▭', '사각형', 'R'], ['circle', '◯', '원', 'O'], ['triangle', '△', '삼각형', ''], ['star', '☆', '별', ''], ['polygon', '⬠', '다각형', 'P'],
      ['line', '╱', '선', 'L'], ['arrow', '➜', '화살표', ''], ['text', 'T', '글자', 'T'], ['draw', '✎', '그리기', 'D'], ['sticker', '🌳', '스티커', ''], ['image', '🖼', '이미지', '']
    ];
    return `<div class="sfe">
      <div class="sfe-top">
        <span class="title">배경 편집기</span>
        <input class="name" data-k="name" maxlength="24" title="배경 이름">
        <button data-act="library">📂 목록</button>
        <button data-act="new">＋ 새로</button>
        <button data-act="save" class="main">💾 저장</button>
        <button data-act="saveas">📑 복제 저장</button>
        <button data-act="undo" title="Ctrl+Z">↶</button><button data-act="redo" title="Ctrl+Y">↷</button>
        <button data-act="export">⇩ 내보내기 ▾</button>
        <button data-act="import">⇧ 가져오기</button>
        <span class="dirty" data-k="dirty"></span>
        <span class="sp"></span>
        <button data-act="help">❔ 도움말</button>
        ${this.opts.embedded ? '<button data-act="test" class="main">▶ 시험 플레이</button><button data-act="exit">✕ 나가기</button>' : ''}
      </div>
      <div class="sfe-tools">${tools.map((t) => t === 'sep' ? '<div class="sep"></div>' : `<button data-tool="${t[0]}" title="${t[2]}${t[3] ? ' (' + t[3] + ')' : ''}"><span class="ic">${t[1]}</span>${t[2]}</button>`).join('')}</div>
      <div class="sfe-stage"><canvas></canvas><div class="sfe-toast" style="opacity:0"></div></div>
      <div class="sfe-side"></div>
      <div class="sfe-bottom">
        <span data-k="zoom">100%</span><span data-k="pos">x 0, y 0</span>
        <label><input type="checkbox" data-opt="grid" checked>격자 맞춤</label>
        <label><input type="checkbox" data-opt="guides" checked>스마트 가이드</label>
        <label><input type="checkbox" data-opt="helpers" checked>도움선</label>
        <button data-act="fit">화면 맞춤</button>
        <span class="hint" data-k="hint"></span>
        <span data-k="count"></span>
      </div>
      <input type="file" data-k="file" accept=".json,application/json,image/*,.svg" multiple style="display:none">
    </div>`;
  }
