  // ------------------------------------------------------------ 미리보기 그리기
  drawPreviews() {
    if (!DEFS[PREVIEW_KEY]) return;
    const big = $(this.el, '[data-k=big]');
    if (this.mode === 'veh') { if (this.noCanvas() && big.width) drawVehShowcase(this, big, bindCanvas); const pv0 = $(this.el, '[data-k=pv]'); if (pv0) drawVehMini(this, pv0, bindCanvas); return; }
    if (this.noCanvas() && big.width) this.drawShowcase(big);
    const pv = $(this.el, '[data-k=pv]');
    if (pv) { if (this.isSkillTab()) this.drawSkillDemo(pv, this.tab); else this.drawMini(pv); }
  }
  bgFill(c2, w, h) {
    const g = c2.createLinearGradient(0, 0, 0, h); g.addColorStop(0, this.ch.bg); g.addColorStop(1, '#14151c');
    c2.fillStyle = g; c2.fillRect(0, 0, w, h);
    c2.strokeStyle = 'rgba(255,255,255,0.35)'; c2.lineWidth = 2; c2.beginPath(); c2.moveTo(0, h * 0.82); c2.lineTo(w, h * 0.82); c2.stroke();
  }
  // 기본 정보 탭: 크게 서서 움직이는 모습
  drawShowcase(cv) {
    const c2 = bindCanvas(cv), w = cv.width, h = cv.height; this.bgFill(c2, w, h);
    const s = Math.min(w / 900, h / 560) * 0.92, gy = h * 0.84, t = this.t % 360, mv = DEFS[PREVIEW_KEY].moves;
    let pose, wpn = null, act = '';
    if (t < 90) pose = lerpPose(PO.IDLE, PO.IDLE2, (Math.sin(t / 12) + 1) / 2);
    else if (t < 150) pose = PO['WALK' + (1 + Math.floor(t / 7) % 4)];
    else if (t < 150 + mv.h.total) { const f = t - 150; pose = poseAt(mv.h.anim, f); wpn = mv.h.wpn || null; act = '강공격'; }
    else if (t < 220) pose = lerpPose(PO.IDLE, PO.IDLE2, 0.5);
    else if (t < 220 + mv.s.total) { pose = poseAt(mv.s.anim, t - 220); act = '특수'; }
    else { pose = PO[CINFO[PREVIEW_KEY].pose] || PO.IDLE; act = '선택 화면 자세'; }
    wpn = act === '선택 화면 자세' ? CINFO[PREVIEW_KEY].wpn : weaponFor(PREVIEW_KEY, wpn);
    figure(pose, w * 0.5, gy, s, PREVIEW_KEY, 1, wpn);
    c2.font = '900 ' + Math.round(48 * s) + "px 'Malgun Gothic',sans-serif"; c2.textAlign = 'center';
    c2.lineWidth = 8 * s; c2.strokeStyle = '#000'; c2.strokeText(this.ch.name, w * 0.5, 30 + 44 * s); c2.fillStyle = this.ch.nameColor; c2.fillText(this.ch.name, w * 0.5, 30 + 44 * s);
    c2.font = '700 ' + Math.round(20 * s) + "px 'Malgun Gothic',sans-serif"; c2.fillStyle = '#e6e6ee'; c2.fillText(this.ch.desc, w * 0.5, 30 + 78 * s);
    if (act) { c2.fillStyle = 'rgba(255,255,255,0.6)'; c2.fillText(act, w * 0.5, gy + 40 * s); }
    // 선택 화면 칸처럼 작게
    const r = 112 * s * 0.6, bx = 24, by = h - r - 24;
    c2.fillStyle = '#fdfdfb'; c2.fillRect(bx, by, r, r); c2.strokeStyle = '#ffe23c'; c2.lineWidth = 4; c2.strokeRect(bx, by, r, r);
    figure(PO[CINFO[PREVIEW_KEY].pose] || PO.IDLE, bx + r / 2, by + r - 10, r / 560, PREVIEW_KEY, 1, CINFO[PREVIEW_KEY].wpn);
    c2.font = '700 14px sans-serif'; c2.fillStyle = 'rgba(255,255,255,0.7)'; c2.textAlign = 'left'; c2.fillText('선택 화면 모습', bx, by - 8);
  }
  // 머리·무기 탭: 작은 미리보기 (공격 자세를 번갈아)
  drawMini(cv) {
    const c2 = bindCanvas(cv), w = cv.width, h = cv.height; this.bgFill(c2, w, h);
    const t = this.t % 160, mv = DEFS[PREVIEW_KEY].moves, gy = h * 0.82;
    let pose, wpn = null;
    if (t < 70) pose = lerpPose(PO.IDLE, PO.IDLE2, (Math.sin(t / 10) + 1) / 2);
    else { const f = Math.min(mv.h.total, t - 70); pose = poseAt(mv.h.anim, f); wpn = mv.h.wpn || null; }
    figure(pose, w * 0.32, gy, 0.48, PREVIEW_KEY, 1, weaponFor(PREVIEW_KEY, wpn));
    if (this.tab === 'head') {
      const hp = PO.IDLE, k = 1.5, headY = -hp.hy + hp.p[3];
      c2.save(); c2.beginPath(); c2.rect(w * 0.58, 6, w * 0.4, h - 12); c2.clip();
      c2.fillStyle = 'rgba(0,0,0,0.25)'; c2.fillRect(w * 0.58, 6, w * 0.4, h - 12);
      figure(hp, w * 0.78 + hp.p[2] * k, h * 0.5 - headY * k, k, PREVIEW_KEY, -1, null); c2.restore();
    } else figure(PO.IDLE, w * 0.75, gy, 0.48, PREVIEW_KEY, -1, weaponFor(PREVIEW_KEY, 'sword') === '@art' || this.ch.weapon.mode === 'preset' ? weaponFor(PREVIEW_KEY, 'sword') : null);
  }
  // 기술 탭: 기술 쓰는 모습 반복
  drawSkillDemo(cv, slot) {
    const c2 = bindCanvas(cv), w = cv.width, h = cv.height; this.bgFill(c2, w, h);
    const sk = this.skillOf(slot), mv = DEFS[PREVIEW_KEY].moves[slot], gy = h * 0.82, sc = 0.42, cx0 = 50;
    let cx = cx0;
    const tx = w - 60;
    figure(PO.IDLE, tx, gy, sc, 'orange', -1, null);
    if (!sk || !mv) { const f = this.t % 70; figure(mv ? poseAt(mv.anim, Math.min(f, mv.total)) : PO.IDLE, cx, gy, sc, PREVIEW_KEY, 1, null); c2.font = '700 14px sans-serif'; c2.fillStyle = 'rgba(255,255,255,0.7)'; c2.textAlign = 'center'; c2.fillText('원래 기술', w / 2, 24); return; }
    const L = 120, t = this.t % L, f = Math.min(mv.total, t);
    if (sk.kind === 'dash' || sk.kind === 'grab') cx = cx0 + Math.min(1, f / 20) * (sk.kind === 'dash' ? tx - cx0 - 70 : tx - cx0 - 90);
    if (sk.kind === 'warp' && f >= 8) { cx = tx + 50; }
    figure(poseAt(mv.anim, f), cx, gy, sc, PREVIEW_KEY, sk.kind === 'warp' && f >= 8 ? -1 : 1, null);
    if (NODMG_KINDS.indexOf(sk.kind) >= 0 || sk.kind === 'dash' || sk.kind === 'grab' || sk.kind === 'warp' || sk.kind === 'trap') {
      const el2 = t - ((mv.spawn && mv.spawn.f) || 6);
      if (el2 >= 0 && sk.kind === 'trap') for (let i = 0; i < sk.count; i++) { const x = cx0 + (150 + i * 120) * sc; c2.fillStyle = sk.color; c2.beginPath(); c2.moveTo(x - 16, gy); c2.lineTo(x, gy - 14); c2.lineTo(x + 16, gy); c2.closePath(); c2.fill(); }
      if (el2 >= 0 && sk.kind === 'reflect' && el2 < 60) { c2.strokeStyle = sk.color; c2.lineWidth = 4; c2.beginPath(); c2.arc(cx, gy - 70, 70, 0, Math.PI * 2); c2.stroke(); }
      if (el2 >= 0 && sk.kind === 'clone') { c2.globalAlpha = 0.6; figure(PO.IDLE, cx + 60, gy, sc, PREVIEW_KEY, 1, null); c2.globalAlpha = 1; }
      if (el2 >= 0 && sk.kind === 'buff') { c2.globalAlpha = 0.35 + 0.2 * Math.sin(this.t * 0.4); c2.fillStyle = sk.color; c2.beginPath(); c2.ellipse(cx, gy - 70, 50, 90, 0, 0, Math.PI * 2); c2.fill(); c2.globalAlpha = 1; }
      c2.font = '700 14px sans-serif'; c2.fillStyle = 'rgba(255,255,255,0.75)'; c2.textAlign = 'center'; c2.fillText(sk.name + (NODMG_KINDS.indexOf(sk.kind) >= 0 ? '' : ' · 데미지 ' + sk.dmg), w / 2, 22);
      return;
    }
    const r = sk.size * sc, st = mv.spawn.f, el = t - st;
    const vis = (x, y, rad, dir, rot) => { if (sk.shape === 'art' && sk.art && sk.art.shapes && sk.art.shapes.length) drawSkillArt(sk.art.shapes, x, y, rad, dir, rot); else drawSkillShape(sk.shape === 'art' ? 'orb' : sk.shape, sk.color, x, y, rad, dir, this.t); };
    if (el < 0) return;
    if (sk.kind === 'shot') {
      for (let i = 0; i < sk.count; i++) {
        const e2 = el - (sk.path === 'straight' ? i * 5 : i * 8); if (e2 < 0) continue;
        const x = cx + 50 + e2 * sk.speed * sc; if (x > tx + 10) continue;
        let y = gy - 255 * sc + (sk.path === 'straight' && sk.count > 1 ? (i - (sk.count - 1) / 2) * r * 1.6 : 0), rot = 0;
        if (sk.path === 'arc') { const vy0 = -11 - i * 2.5; y += (vy0 * e2 + 0.55 * e2 * e2 / 2) * sc; if (y > gy) continue; rot = Math.atan2(vy0 + 0.55 * e2, sk.speed); }
        else if (sk.path === 'wave') y += Math.sin(e2 * 0.17) * 48 * sc;
        vis(x, y, r, 1, rot);
      }
    } else if (sk.kind === 'drop' || sk.kind === 'rise') {
      for (let i = 0; i < sk.count; i++) {
        const e2 = el - i * 9, x = tx + (i - (sk.count - 1) / 2) * Math.max(120, sk.size * 3.2) * sc; if (e2 < 0) continue;
        if (sk.kind === 'drop') {
          c2.globalAlpha = 0.5; c2.strokeStyle = sk.color; c2.lineWidth = 3; c2.setLineDash([6, 5]); c2.beginPath(); c2.ellipse(x, gy - 2, r * 1.6, r * 0.45, 0, 0, Math.PI * 2); c2.stroke(); c2.setLineDash([]); c2.globalAlpha = 1;
          if (e2 >= 26) { const y = -40 + Math.min(e2 - 26, 30) ** 2 * 2 * sc; if (y < gy) vis(x, y, r * 1.1, 1, Math.PI / 2); }
        } else if (e2 >= 24 && e2 < 58) {
          const g = e2 < 31 ? (e2 - 24) / 7 : e2 < 50 ? 1 : Math.max(0, 1 - (e2 - 50) / 8), H0 = Math.max(150, sk.size * 6.5) * sc * g, hw = Math.max(34, sk.size * 1.1) * sc;
          c2.fillStyle = sk.color; c2.beginPath(); c2.moveTo(x - hw, gy); c2.lineTo(x, gy - H0); c2.lineTo(x + hw, gy); c2.closePath(); c2.fill();
          vis(x, gy - H0, r * 0.9, 1, -Math.PI / 2);
        }
      }
    } else if (el < 26) {
      const rr = sk.size * sc * 4.2 * Math.min(1, el / 9), y = gy - 170 * sc;
      c2.globalAlpha = el < 14 ? 1 : Math.max(0, 1 - (el - 14) / 10); c2.strokeStyle = sk.color; c2.lineWidth = 6; c2.beginPath(); c2.arc(cx, y, rr, 0, Math.PI * 2); c2.stroke();
      for (let k = 0; k < 6; k++) { const an = k / 6 * Math.PI * 2 + el * 0.12; vis(cx + Math.cos(an) * rr, y + Math.sin(an) * rr, r * 0.55, 1, an); }
      c2.globalAlpha = 1;
    }
    c2.font = '700 14px sans-serif'; c2.fillStyle = 'rgba(255,255,255,0.75)'; c2.textAlign = 'center'; c2.fillText(sk.name + ' · 데미지 ' + sk.dmg, w / 2, 22);
  }
