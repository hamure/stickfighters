// 🎛 조절판 (Tweakpane): 능력치·외형·기술·탈것 값을 슬라이더로 세밀하게 고치고 바뀌는 걸 바로 지켜봄
//  · 포인트 제한·기술 위력 한도·무기 한도는 편집기와 똑같이 지켜짐
//  · 전투력은 그래프로 변화를 보여줌
import { Pane } from 'tweakpane';
import { STAT_DEFS, STAT_RANGE, STAT_STEP, statsLeft, powerScore, skillPower, SKILL_CAP, NODMG_KINDS, MULTI_KINDS } from '../chars/charx.js';
import { sanitizeSkill } from '../chars/roster.js';
import { VSTAT_DEFS, VRANGE, VSTEP, VSIZE, statKeys, pointsLeft, vslots, WMAP, wLimit } from '../chars/vehicles.js';

const SK_LABEL = { s: '특수', us: '↑+특수', ds: '↓+특수', cmf: '↓→+공격', cmb: '↓←+공격' };
const VS_LABEL = { vl: '약', vh: '강', vs: '특수' };
const pctFmt = (step) => (v) => (v > 0 ? '+' : '') + Math.round(v) + ' · ' + Math.round((1 + Math.round(v) * step) * 100) + '%';

export class TunePane {
  constructor(ed, host) {
    this.ed = ed; this.busy = false;
    this.el = document.createElement('div'); this.el.className = 'sce-tune';
    host.appendChild(this.el);
    this.M = { left: 0, score: 1000, scoreG: 1000 };
    this.build();
  }
  dispose() { clearTimeout(this.rt); if (this.pane) this.pane.dispose(); this.pane = null; this.el.remove(); }
  // 칸 구성이 바뀌면(기술·무기 추가 등) 다시 만듦
  sig() {
    const ed = this.ed;
    if (ed.mode === 'veh') return 'v' + ed.tab + ed.v.base + vslots(ed.v.base).map((s) => ed.v.weapons[s].w).join();
    return 'c' + ed.tab + ['s', 'us', 'ds', 'cmf', 'cmb'].map((t) => { const k = ed.skillOf(t); return k ? k.kind + k.name : '-'; }).join() + (ed.ch.superX ? ed.ch.superX.kind + ed.ch.superX.name : '');
  }
  build() {
    if (this.pane) this.pane.dispose();
    const ed = this.ed; this.lastSig = this.sig();
    this.updateMon();
    this.pane = new Pane({ container: this.el, title: '🎛 조절판 — ' + (ed.mode === 'veh' ? '탈것' : '캐릭터') });
    if (ed.mode === 'veh') this.buildVeh(); else this.buildChar();
    this.updateMon();
  }
  // 바뀐 값을 편집기에 반영 (오른쪽 패널은 잠시 뒤 다시 그림)
  after() {
    const ed = this.ed;
    this.busy = true; ed.markDirty(); ed.updatePreviewChar(); this.busy = false;
    this.updateMon();
    clearTimeout(this.rt); this.rt = setTimeout(() => { this.busy = true; ed.renderSide(); this.busy = false; if (this.sig() !== this.lastSig) this.build(); }, 150);
  }
  refresh() { if (!this.pane || this.busy) return; if (this.sig() !== this.lastSig) { this.build(); return; } this.updateMon(); this.pane.refresh(); }
  updateMon() {
    const ed = this.ed, M = this.M;
    if (ed.mode === 'veh') {
      M.left = pointsLeft(ed.v);
      vslots(ed.v.base).forEach((s) => { const w = ed.v.weapons[s], L = wLimit(w); M['lim_' + s] = WMAP[w.w] ? L.used + ' / ' + L.max : '원래 기술'; });
      return;
    }
    M.left = statsLeft(ed.ch.stats); M.score = M.scoreG = powerScore(ed.ch);
    ['s', 'us', 'ds', 'cmf', 'cmb'].forEach((t) => { const sk = ed.skillOf(t); M['pw_' + t] = sk ? skillPower(sk) + ' / ' + SKILL_CAP : '-'; });
  }
  bind(folder, obj, key, opt, fix) {
    const b = folder.addBinding(obj, key, opt);
    b.on('change', () => { if (this.busy) return; if (fix) { this.busy = true; fix(); this.busy = false; this.pane.refresh(); } this.after(); });
    return b;
  }
  // ---------------------------------------------------------------- 캐릭터
  buildChar() {
    const ed = this.ed, ch = ed.ch, P = this.pane, M = this.M;
    const mon = P.addFolder({ title: '지켜보기' });
    mon.addBinding(M, 'left', { readonly: true, label: '남은 포인트', format: (v) => String(Math.round(v)) });
    mon.addBinding(M, 'score', { readonly: true, label: '전투력', format: (v) => String(Math.round(v)) });
    mon.addBinding(M, 'scoreG', { readonly: true, label: '전투력 변화', view: 'graph', min: 800, max: 1500, interval: 250 });
    const st = P.addFolder({ title: '능력치 (포인트 제한)' });
    STAT_DEFS.forEach(([k, lab]) => {
      this.bind(st, ch.stats, k, { label: lab, min: -STAT_RANGE, max: STAT_RANGE, step: 1, format: pctFmt(STAT_STEP) }, () => {
        const left = statsLeft(ch.stats); if (left < 0) ch.stats[k] += left;   // 포인트를 넘으면 되돌림
      });
    });
    st.addButton({ title: '↺ 모두 보통으로' }).on('click', () => { STAT_DEFS.forEach(([k]) => { ch.stats[k] = 0; }); this.pane.refresh(); this.after(); });
    const lk = P.addFolder({ title: '외형', expanded: ed.tab === 'look' || ed.tab === 'info' });
    this.bind(lk, ch.look, 'thick', { label: '몸 굵기', min: 4, max: 14, step: 1 });
    this.bind(lk, ch.look, 'height', { label: '키', min: 0.8, max: 1.2, step: 0.05, format: (v) => Math.round(v * 100) + '%' });
    this.bind(lk, ch, 'color', { label: '몸 색' }, () => { ed.touchedColor = true; });
    this.bind(lk, ch, 'aura', { label: '기운 색' });
    this.bind(lk, ch, 'bg', { label: '배경 색' });
    this.bind(lk, ch.look, 'hairColor', { label: '머리카락 색' });
    ['s', 'us', 'ds', 'cmf', 'cmb'].forEach((t) => {
      const sk = ed.skillOf(t); if (!sk) return;
      const f = P.addFolder({ title: SK_LABEL[t] + ' 기술 · ' + sk.name, expanded: ed.tab === t });
      const nod = NODMG_KINDS.indexOf(sk.kind) >= 0, shaped = ['shot', 'drop', 'rise', 'burst', 'trap'].indexOf(sk.kind) >= 0;
      const cap = () => { Object.assign(sk, sanitizeSkill(sk), { art: sk.art }); };
      if (!nod) this.bind(f, sk, 'dmg', { label: '데미지', min: 5, max: 150, step: 1 }, cap);
      if (shaped) this.bind(f, sk, 'size', { label: '크기', min: 10, max: 70, step: 1 }, cap);
      if (sk.kind === 'shot') this.bind(f, sk, 'speed', { label: '속도', min: 4, max: 32, step: 1 }, cap);
      if (MULTI_KINDS.indexOf(sk.kind) >= 0) this.bind(f, sk, 'count', { label: '개수', min: 1, max: 3, step: 1 }, cap);
      if (!nod) this.bind(f, sk, 'crit', { label: '치명타 %', min: 0, max: 20, step: 1 }, cap);
      this.bind(f, sk, 'color', { label: '색' });
      if (!nod) f.addBinding(M, 'pw_' + t, { readonly: true, label: '위력 / 한도' });
    });
    if (ch.superX) {
      const f = P.addFolder({ title: '필살기 · ' + ch.superX.name, expanded: ed.tab === 'moves' });
      this.bind(f, ch.superX, 'hits', { label: '때리는 횟수', min: 3, max: 12, step: 1 });
      this.bind(f, ch.superX, 'color', { label: '색' });
      this.bind(f, ch.superX, 'slow', { label: '슬로우 모션' });
      this.bind(f, ch.superX, 'zoom', { label: '집중 연출' });
    }
  }
  // ---------------------------------------------------------------- 탈것
  buildVeh() {
    const ed = this.ed, v = ed.v, P = this.pane, M = this.M;
    const mon = P.addFolder({ title: '지켜보기' });
    mon.addBinding(M, 'left', { readonly: true, label: '남은 포인트', format: (x) => String(Math.round(x)) });
    const st = P.addFolder({ title: '능력치 (포인트 제한)' });
    statKeys(v.base).forEach((k) => {
      const lab = VSTAT_DEFS.find((d) => d[0] === k)[1];
      this.bind(st, v.stats, k, { label: lab, min: -VRANGE, max: VRANGE, step: 1, format: pctFmt(VSTEP) }, () => { const left = pointsLeft(v); if (left < 0) v.stats[k] += left; });
    });
    st.addButton({ title: '↺ 모두 보통으로' }).on('click', () => { statKeys(v.base).forEach((k) => { v.stats[k] = 0; }); this.pane.refresh(); this.after(); });
    const lk = P.addFolder({ title: '모양 · 색', expanded: ed.tab === 'vinfo' });
    this.bind(lk, v, 'size', { label: '크기', min: VSIZE[0], max: VSIZE[1], step: 0.05, format: (x) => Math.round(x * 100) + '%' });
    [['body', '몸체'], ['wheel', '바퀴 · 림'], ['window', '창문'], ['pattern', '무늬']].forEach(([k, lab]) => this.bind(lk, v.colors, k, { label: lab }));
    [['flame', '부스터 불꽃'], ['smoke', '매연'], ['trail', '미사일 꼬리']].forEach(([k, lab]) => this.bind(lk, v.fx, k, { label: lab }));
    vslots(v.base).forEach((s) => {
      const w = v.weapons[s], d = WMAP[w.w]; if (!d) return;
      const f = P.addFolder({ title: VS_LABEL[s] + ' · ' + d[1], expanded: ed.tab === 'vweap' });
      // 한도를 넘으면 방금 바꾼 값이 아닌 쪽을 줄임
      const fix = (key) => () => { let L = wLimit(w); while (L.used > L.max) { if (key !== 'pow' && d[4] && w.pow > 1) w.pow--; else if (key !== 'n' && d[3] && w.n > 1) w.n--; else if (key === 'cd') break; else w[key]--; L = wLimit(w); } };
      if (d[4]) this.bind(f, w, 'pow', { label: '위력', min: 1, max: 5, step: 1 }, fix('pow'));
      if (d[3]) this.bind(f, w, 'n', { label: '발수', min: 1, max: 5, step: 1 }, fix('n'));
      this.bind(f, w, 'cd', { label: '쿨타임 (초)', min: 3, max: 8, step: 1 }, fix('cd'));
      f.addBinding(M, 'lim_' + s, { readonly: true, label: '한도' });
    });
  }
}
