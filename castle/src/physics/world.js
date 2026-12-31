// =====================================================================
//  전투 상태
// =====================================================================
var S = null; // 현재 전투 씬

function allBodies() { return Composite.allBodies(S.matter.world.localWorld); }
function addBody(b, gd) { b.gd = gd; return b; }

function makeGround() {
  var g = S.matter.add.rectangle(W / 2, G + 60, 2300, 120, { isStatic: true, friction: 0.9, frictionStatic: 1, collisionFilter: { group: 0, category: CAT.GROUND, mask: 0xffff } });
  addBody(g, { kind: 'ground' });
  [-20, W + 20].forEach(function (x) {
    var w = S.matter.add.rectangle(x, H / 2, 40, H * 3, { isStatic: true, friction: 0, collisionFilter: { group: 0, category: CAT.WALL, mask: CAT.FIGHTER } });
    addBody(w, { kind: 'wall' });
  });
}
var BLOCK_MASK = CAT.GROUND | CAT.BLOCK | CAT.FIGHTER | CAT.RAG | CAT.BALL | CAT.DEBRIS | CAT.PROJ | CAT.CANNON | CAT.KING;
function makeBlock(x, y, w, h, mat, o) {
  o = o || {};
  var m = MAT[mat];
  var b = S.matter.add.rectangle(x, y, w, h, {
    density: m.density, friction: 0.75, frictionStatic: 1.1, restitution: 0.02, frictionAir: 0.004, slop: 0.02, isStatic: !!o.isStatic,
    collisionFilter: { group: 0, category: CAT.BLOCK, mask: BLOCK_MASK }
  });
  addBody(b, { kind: 'block', mat: mat, hp: m.hp, max: m.hp, w: w, h: h, frozen: 0, hitT: 0, seed: Math.floor(rnd(1, 99999)), life: o.life || 0, owner: o.owner === undefined ? -1 : o.owner, dead: false });
  S.blocks.push(b);
  return b;
}
