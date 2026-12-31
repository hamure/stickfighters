// ---------------------------------------------------------------- 배경(성 배치) 저장소
// 형식: { id, name, mirror, blocks:[{x,y,w,h,mat,a}], kings:[{x,y}], cannons:[{x,y}], spawns:[{x,y}] }
//  x,y = 블록 중심 / 왕·부활 지점은 발 위치 / 대포는 바닥 가운데. mirror=true면 왼쪽만 저장하고 오른쪽은 좌우 반전.
var LAYOUT_KEY = 'sfcb_layouts_v1', LAYOUT_SEL_KEY = 'sfcb_layout_sel';
var DEFAULT_KEY = 'sfcb_default_v1';
// A quota failure can leave an older, readable value on disk. Prefer pending edits
// in this tab until that key is saved successfully. Never write on a read.
var pendingLayouts = new Map(), lastLayoutValues = new Map();
var menuSummary = null;
window.addEventListener('storage', function (e) {
  if (e.key == null || [LAYOUT_KEY, LAYOUT_SEL_KEY, DEFAULT_KEY, REC_KEY].includes(e.key)) {
    menuSummary = null;
  }
});
function readLayoutValue(key) {
  if (pendingLayouts.has(key)) return pendingLayouts.get(key);
  try { lastLayoutValues.set(key, localStorage.getItem(key)); } catch (e) {}
  return lastLayoutValues.get(key);
}
function writeLayoutValue(key, value) {
  menuSummary = null;
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    pendingLayouts.delete(key);
    lastLayoutValues.set(key, value);
    return true;
  } catch (e) {
    pendingLayouts.set(key, value);
    return false;
  }
}
function r1(v) { return Math.round(v * 10) / 10; }
function defaultLayout() {
  var o;
  try { o = JSON.parse(readLayoutValue(DEFAULT_KEY) || 'null'); } catch (e) {}
  if (o && validLayout(o)) { var c = cleanLayout(o); c.id = 'default'; c.name = '기본'; c.builtIn = true; c.edited = true; return c; }
  return factoryLayout();
}
function factoryLayout() {
  return {
    id: 'default', name: '기본', builtIn: true, mirror: true,
    blocks: CASTLE.map(function (c) { return { x: r1(CX0 + (c[0] + c[2] / 2) * U), y: r1(G - (c[1] + c[3] / 2) * U), w: c[2] * U, h: c[3] * U, mat: c[4], a: 0 }; }),
    kings: [{ x: colX(0, KING_COL), y: G }], cannons: [{ x: colX(0, CANNON_COL), y: G - CANNON_ROW * U }], spawns: [{ x: r1(colX(0, SPAWN_COL)), y: G }],
    catapults: [{ x: 690, y: G }], rams: [{ x: 820, y: G }]
  };
}
function isPt(p) { return p && isFinite(p.x) && isFinite(p.y); }
function validLayout(L) {
  if (!L || typeof L !== 'object' || !Array.isArray(L.blocks)) return false;
  var need = L.mirror ? 1 : 2;
  if (!['kings', 'cannons', 'spawns'].every(function (k) { return Array.isArray(L[k]) && L[k].length >= need && L[k].slice(0, need).every(isPt); })) return false;
  if (!['catapults', 'rams'].every(function (k) { return L[k] === undefined || (Array.isArray(L[k]) && L[k].every(isPt)); })) return false;
  return L.blocks.every(function (b) { return b && isFinite(b.x) && isFinite(b.y) && b.w > 0 && b.h > 0 && (b.mat === 'wood' || b.mat === 'stone' || b.mat === 'iron'); });
}
function cleanLayout(L) {
  var need = L.mirror ? 1 : 2;
  function pt(p) { return { x: r1(p.x), y: r1(p.y) }; }
  return {
    id: String(L.id), name: String(L.name || '이름 없는 배경').slice(0, 30), mirror: !!L.mirror,
    blocks: L.blocks.map(function (b) { return { x: r1(b.x), y: r1(b.y), w: r1(b.w), h: r1(b.h), mat: b.mat, a: r1(b.a || 0) }; }),
    kings: L.kings.slice(0, need).map(pt), cannons: L.cannons.slice(0, need).map(pt), spawns: L.spawns.slice(0, need).map(pt),
    catapults: (L.catapults || []).map(function (q) { var o = pt(q); if (!L.mirror) o.team = q.team === undefined ? (q.x < W / 2 ? 0 : 1) : q.team; return o; }),
    rams: (L.rams || []).map(function (q) { var o = pt(q); if (!L.mirror) o.team = q.team === undefined ? (q.x < W / 2 ? 0 : 1) : q.team; return o; })
  };
}
function loadLayouts() {
  try {
    var a = JSON.parse(readLayoutValue(LAYOUT_KEY) || 'null');
    if (Array.isArray(a)) return a.filter(validLayout);
  } catch (e) {}
  return [];
}
function saveLayouts(arr) {
  return writeLayoutValue(LAYOUT_KEY, JSON.stringify(arr));
}
function allLayouts() { return [defaultLayout()].concat(loadLayouts()); }
function getLayout(id) { var all = allLayouts(); for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i]; return all[0]; }
function selectedLayout() { return getLayout(readLayoutValue(LAYOUT_SEL_KEY) || 'default'); }
function getSel() { return selectedLayout().id; }
function setSel(id) { return writeLayoutValue(LAYOUT_SEL_KEY, id); }
function getMenuSummary() {
  if (!menuSummary) menuSummary = { name: selectedLayout().name, records: loadRecords() };
  return menuSummary;
}
function expandLayout(L) {
  var o = { blocks: [], kings: [], cannons: [], spawns: [], catapults: [], rams: [] };
  L.blocks.forEach(function (b) {
    o.blocks.push(b);
    if (L.mirror) o.blocks.push({ x: W - b.x, y: b.y, w: b.w, h: b.h, mat: b.mat, a: -(b.a || 0), hp: b.hp });
  });
  ['catapults', 'rams'].forEach(function (k) {
    (L[k] || []).forEach(function (q) {
      if (L.mirror) { o[k].push({ x: q.x, y: q.y, team: 0 }); o[k].push({ x: W - q.x, y: q.y, team: 1 }); }
      else o[k].push({ x: q.x, y: q.y, team: q.team === undefined ? (q.x < W / 2 ? 0 : 1) : q.team });
    });
  });
  ['kings', 'cannons', 'spawns'].forEach(function (k) {
    var a = L[k];
    o[k] = L.mirror ? [a[0], { x: W - a[0].x, y: a[0].y }] : [a[0], a[1]];
  });
  return o;
}
