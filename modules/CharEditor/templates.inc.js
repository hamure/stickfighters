const starPts = (r1, r2, n, cx, cy) => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? r2 : r1, a = -Math.PI / 2 + i * Math.PI / n; return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }; });

// ---------------------------------------------------------------- 템플릿 (편집기 좌표로 Fabric 도형을 만든다)
function templates(space, S0) {
  const S = S0 || SPACE[space], ox = S.ox, oy = S.oy;
  const st = { stroke: '#222222', strokeWidth: 5, strokeLineJoin: 'round' };
  const R = (x, y, w, h, fill, o) => new Rect({ originX: 'center', originY: 'center', left: ox + x, top: oy + y, width: w, height: h, fill, ...st, ...(o || {}) });
  const C = (x, y, r, fill, o) => new Circle({ originX: 'center', originY: 'center', left: ox + x, top: oy + y, radius: r, fill, ...st, ...(o || {}) });
  const P = (pts, fill, o) => new Polygon(pts.map((q) => ({ x: ox + q[0], y: oy + q[1] })), { fill, ...st, ...(o || {}) });
  const E = (x, y, rx, ry, fill, o) => new Ellipse({ originX: 'center', originY: 'center', left: ox + x, top: oy + y, rx, ry, fill, ...st, ...(o || {}) });
  if (space === 'head') return [
    ['crown', '👑 왕관', () => [P([[-80, -60], [-95, -165], [-45, -115], [0, -185], [45, -115], [95, -165], [80, -60]], '#ffd23c'), C(0, -150, 12, '#e8321e', { strokeWidth: 3 })]],
    ['hat', '🎩 중절모', () => [R(0, -150, 150, 110, '#2a2a32', { rx: 10, ry: 10 }), R(0, -112, 150, 18, '#e8321e', { strokeWidth: 3 }), E(0, -92, 150, 20, '#2a2a32')]],
    ['horns', '😈 뿔', () => [P([[-70, -60], [-115, -175], [-25, -85]], '#e8321e'), P([[70, -60], [115, -175], [25, -85]], '#e8321e')]],
    ['cat', '🐱 고양이 귀', () => [P([[-85, -40], [-95, -150], [-20, -95]], '#2a2a32'), P([[-75, -60], [-82, -122], [-38, -92]], '#ff8ab4', { strokeWidth: 0 }), P([[85, -40], [95, -150], [20, -95]], '#2a2a32'), P([[75, -60], [82, -122], [38, -92]], '#ff8ab4', { strokeWidth: 0 })]],
    ['band', '🥋 머리띠', () => [R(0, -45, 210, 30, '#e8321e', { rx: 8, ry: 8 }), P([[-100, -50], [-175, -10], [-160, 10], [-95, -35]], '#e8321e')]],
    ['glasses', '😎 선글라스', () => [R(55, -12, 70, 42, '#111111', { rx: 14, ry: 14, stroke: '#111111' }), R(-15, -12, 60, 42, '#111111', { rx: 14, ry: 14, stroke: '#111111' }), new Line([ox + 15, oy - 18, ox + 22, oy - 18], { stroke: '#111111', strokeWidth: 8 })]],
    ['ninja', '🥷 복면', () => [new Path(`M ${ox - 100} ${oy + 5} Q ${ox} ${oy + 140} ${ox + 100} ${oy + 5} L ${ox + 100} ${oy - 25} L ${ox - 100} ${oy - 25} Z`, { fill: '#2a2a32', ...st })]],
    ['halo', '😇 천사 고리', () => [E(0, -150, 90, 24, null, { stroke: '#ffd23c', strokeWidth: 14 })]]
  ];
  if (space === 'weapon') return [
    ['axe', '🪓 도끼', () => [R(110, 0, 300, 18, '#8a5a30', { rx: 6, ry: 6 }), new Path(`M ${ox + 210} ${oy - 10} Q ${ox + 260} ${oy - 120} ${ox + 330} ${oy - 90} L ${ox + 320} ${oy + 90} Q ${ox + 260} ${oy + 120} ${ox + 210} ${oy + 10} Z`, { fill: '#c8ccd6', ...st })]],
    ['hammer', '🔨 망치', () => [R(120, 0, 320, 20, '#8a5a30', { rx: 6, ry: 6 }), R(300, 0, 90, 170, '#7a7a86', { rx: 10, ry: 10 })]],
    ['staff', '🪄 마법 지팡이', () => [R(140, 0, 380, 16, '#6a3a1a', { rx: 6, ry: 6 }), new Polygon(starPts(60, 26, 5, ox + 350, oy), { fill: '#ffd23c', ...st })]],
    ['saber', '⚔ 광선검', () => [R(-5, 0, 80, 26, '#5a5f70', { rx: 6, ry: 6 }), R(230, 0, 400, 34, '#5af0ff', { rx: 17, ry: 17, stroke: '#1a8aaa', strokeWidth: 4, opacity: 0.9 }), R(230, 0, 380, 12, '#ffffff', { rx: 6, ry: 6, strokeWidth: 0 })]],
    ['katana', '🗡 일본도', () => [R(-10, 0, 90, 20, '#2a2a32', { rx: 4, ry: 4 }), E(40, 0, 10, 30, '#ffd23c', { strokeWidth: 3 }), new Path(`M ${ox + 50} ${oy - 9} Q ${ox + 280} ${oy - 30} ${ox + 470} ${oy - 60} Q ${ox + 300} ${oy + 5} ${ox + 50} ${oy + 9} Z`, { fill: '#e6eaf2', ...st, strokeWidth: 4 })]]
  ];
  if (space === 'clothes') {
    const q = refPts(), u = S.unit, X = (i) => q[i] * u, Y = (i) => q[i + 1] * u;
    return [
      ['belt', '🥋 띠', () => [R(X(0), Y(0), 60 * u, 14 * u, '#222222', { rx: 4, ry: 4, strokeWidth: 3 }), P([[X(0) - 10 * u, Y(0)], [X(0) - 40 * u, Y(0) + 50 * u], [X(0) - 26 * u, Y(0) + 54 * u], [X(0), Y(0) + 6 * u]], '#222222', { strokeWidth: 3 })]],
      ['scarf', '🧣 목도리', () => [R(X(2), Y(2) + 6 * u, 44 * u, 16 * u, '#e8321e', { rx: 6, ry: 6, strokeWidth: 3 }), P([[X(2) - 10 * u, Y(2) + 6 * u], [X(2) - 70 * u, Y(2) + 26 * u], [X(2) - 66 * u, Y(2) + 40 * u], [X(2) - 4 * u, Y(2) + 16 * u]], '#e8321e', { strokeWidth: 3 })]],
      ['cape', '🦸 망토', () => [P([[X(2) - 6 * u, Y(2)], [X(2) - 70 * u, Y(0) + 60 * u], [X(2) - 20 * u, Y(0) + 70 * u], [X(2) + 4 * u, Y(2) + 10 * u]], '#8a4ae0', { strokeWidth: 3 })]],
      ['pads', '🛡 어깨 보호대', () => [E(X(2), Y(2) + 14 * u, 24 * u, 14 * u, '#7a7a86', { strokeWidth: 3 })]],
      ['shirt', '👕 조끼', () => [R(X(0), (Y(0) + Y(2)) / 2, 44 * u, Math.abs(Y(2) - Y(0)), '#3a6ec8', { rx: 10, ry: 10, strokeWidth: 3, opacity: 0.9 })]],
      ['gloves', '🧤 장갑', () => [C(X(8), Y(8), 14 * u, '#e8321e', { strokeWidth: 3 }), C(X(12), Y(12), 14 * u, '#e8321e', { strokeWidth: 3 })]],
      ['boots', '👢 신발', () => [R(X(16) + 8 * u, Y(16) - 8 * u, 40 * u, 18 * u, '#5a3a1a', { rx: 6, ry: 6, strokeWidth: 3 }), R(X(20) + 8 * u, Y(20) - 8 * u, 40 * u, 18 * u, '#5a3a1a', { rx: 6, ry: 6, strokeWidth: 3 })]]
    ];
  }
  if (space === 'veh') {
    const u = S.unit, cy = oy - 90 * u;
    return [
      ['vstar', '⭐ 별 스티커', () => [new Polygon(starPts(36 * u, 16 * u, 5, ox, cy), { fill: '#ffd23c', ...st })]],
      ['vnum', '🔢 번호판', () => [C(0, cy - oy, 34 * u, '#ffffff'), new Polygon(starPts(10 * u, 10 * u, 2, ox, cy), { fill: '#222222', strokeWidth: 0 })]],
      ['vfire', '🔥 불꽃 무늬', () => [new Path(`M ${ox - 120 * u} ${cy} Q ${ox - 60 * u} ${cy - 50 * u} ${ox} ${cy - 10 * u} Q ${ox + 40 * u} ${cy - 60 * u} ${ox + 100 * u} ${cy - 20 * u} L ${ox + 90 * u} ${cy + 20 * u} L ${ox - 120 * u} ${cy + 20 * u} Z`, { fill: '#ff6a1e', ...st })]],
      ['vbolt', '⚡ 번개', () => [P([[-20 * u, -150 * u], [20 * u, -150 * u], [0, -110 * u], [30 * u, -110 * u], [-30 * u, -40 * u], [-10 * u, -95 * u], [-40 * u, -95 * u]], '#ffe23c')]],
      ['vstripe', '〰 줄무늬', () => [R(0, -70 * u, 260 * u, 12 * u, '#ffffff', { strokeWidth: 0 }), R(0, -50 * u, 260 * u, 8 * u, '#ffffff', { strokeWidth: 0 })]],
      ['vwing', '🪽 날개', () => [P([[-60 * u, -120 * u], [-150 * u, -190 * u], [-130 * u, -130 * u], [-170 * u, -120 * u], [-70 * u, -100 * u]], '#d8dce6')]]
    ];
  }
  return [
    ['flame', '🔥 불꽃', () => [new Path(`M ${ox + 100} ${oy} Q ${ox + 60} ${oy - 90} ${ox - 40} ${oy - 70} Q ${ox - 20} ${oy - 30} ${ox - 130} ${oy} Q ${ox - 20} ${oy + 30} ${ox - 40} ${oy + 70} Q ${ox + 60} ${oy + 90} ${ox + 100} ${oy} Z`, { fill: '#ff8a1e', ...st }), C(40, 0, 40, '#ffd23c', { strokeWidth: 0 })]],
    ['heart', '💗 하트', () => [new Path(`M ${ox} ${oy + 90} C ${ox - 160} ${oy - 10} ${ox - 80} ${oy - 130} ${ox} ${oy - 50} C ${ox + 80} ${oy - 130} ${ox + 160} ${oy - 10} ${ox} ${oy + 90} Z`, { fill: '#ff5ad2', ...st })]],
    ['shuriken', '✴ 수리검', () => [new Polygon(starPts(100, 28, 4, ox, oy), { fill: '#9aa0b0', ...st }), C(0, 0, 16, '#222222', { strokeWidth: 0 })]],
    ['energy', '🔵 에너지탄', () => [C(0, 0, 100, '#3a6ec8', { opacity: 0.35, strokeWidth: 0 }), C(0, 0, 70, '#5af0ff'), C(-20, -20, 22, '#ffffff', { strokeWidth: 0 })]],
    ['banana', '🍌 바나나', () => [new Path(`M ${ox - 100} ${oy - 40} Q ${ox} ${oy + 110} ${ox + 100} ${oy - 40} Q ${ox} ${oy + 40} ${ox - 100} ${oy - 40} Z`, { fill: '#ffd23c', ...st })]]
  ];
}

// ---------------------------------------------------------------- 편집기
