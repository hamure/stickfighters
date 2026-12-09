// Phaser Arcade Physics 다리: 파이터마다 Zone + 동적 바디, 스테이지 블럭/발판은 정적 바디.
// 월드 자동 업데이트는 끄고 전투 고정 프레임마다 step() 으로 한 번씩 진행한다.
import { GROUND, WALL_L, WALL_R } from '../core/const.js';

const BODY_W = 60, BODY_H = 300;
let scene = null, fighterGroup = null, solidGroup = null, floorGroup = null, colliders = [];
const bodies = new Map(); // fighter → zone

export function physicsInit(sc, plats) {
  physicsDestroy();
  scene = sc;
  const world = sc.physics.world;
  world.isPaused = true;
  world.setBounds(WALL_L - BODY_W / 2, -4000, (WALL_R - WALL_L) + BODY_W, GROUND + 4000);
  world.setBoundsCollision(true, true, false, true);
  fighterGroup = sc.physics.add.group();
  solidGroup = sc.physics.add.staticGroup();
  floorGroup = sc.physics.add.staticGroup();
  (plats || []).forEach((q) => {
    const z = sc.add.zone(q.x0 + (q.x1 - q.x0) / 2, q.top + (q.bottom - q.top) / 2, q.x1 - q.x0, q.bottom - q.top);
    (q.thin ? floorGroup : solidGroup).add(z);
    if (q.thin) { z.body.checkCollision.down = false; z.body.checkCollision.left = false; z.body.checkCollision.right = false; }
    z.plat = q;
  });
  colliders = [sc.physics.add.collider(fighterGroup, solidGroup, null, processSolid), sc.physics.add.collider(fighterGroup, floorGroup, null, processFloor)];
}
function fOf(z) { return z.fighter; }
function processSolid(z) { const f = fOf(z); return !!f && f.state !== 'seized' && !f.wallBlast && f.state !== 'cdash' && !f.noClip; }
function processFloor(z) { const f = fOf(z); return !!f && f.state !== 'seized' && !f.wallBlast && f.state !== 'cdash' && !f.noClip && !(f.dropT > 0); }

export function physicsDestroy() {
  bodies.forEach((z) => { if (z.scene) z.destroy(); });
  bodies.clear();
  if (fighterGroup && fighterGroup.scene) { fighterGroup.destroy(true); solidGroup.destroy(true); floorGroup.destroy(true); }
  fighterGroup = solidGroup = floorGroup = null;
  colliders.forEach((c) => c.destroy()); colliders = [];
  scene = null;
}

function ensureBody(f) {
  let z = bodies.get(f);
  if (z) return z;
  z = scene.add.zone(f.x, f.y, BODY_W, BODY_H).setOrigin(0.5, 1);
  fighterGroup.add(z);
  z.body.setAllowGravity(false);
  z.body.setCollideWorldBounds(true);
  z.body.setMaxVelocity(100000, 100000);
  z.fighter = f; z.sc = 1;
  bodies.set(f, z);
  return z;
}

// 매 고정 프레임: 로직이 정한 vx/vy 로 바디를 움직이고 충돌을 풀어 위치를 돌려준다
export function physicsStep(fighters) {
  if (!scene) return;
  const alive = new Set();
  fighters.forEach((f) => {
    if (f.dummy) return;
    alive.add(f);
    const z = ensureBody(f);
    if (Math.abs(z.sc - f.sc) > 0.01) { z.setSize(BODY_W * f.sc, BODY_H * f.sc); z.body.setSize(BODY_W * f.sc, BODY_H * f.sc); z.sc = f.sc; }
    z.setPosition(f.x, f.y);
    const free = f.state === 'seized' || f.buried;
    z.body.moves = !free;
    z.body.velocity.set(free ? 0 : f.vx * 60, free ? 0 : f.vy * 60);
    if (f.dropT > 0) f.dropT--;
  });
  bodies.forEach((z, f) => { if (!alive.has(f)) { z.destroy(); bodies.delete(f); } });
  const w = scene.physics.world;
  w.isPaused = false; w.singleStep(); w.isPaused = true;
  bodies.forEach((z, f) => {
    if (z.body.moves) {
      f.x = z.x; f.y = z.y;
      const b = z.body;
      f.hitHead = b.blocked.up; f.onFloor = b.blocked.down;
      if (b.blocked.up && f.vy < 0) f.vy = 0;
      f.blockedSide = b.blocked.left ? -1 : b.blocked.right ? 1 : 0;
    }
  });
}
