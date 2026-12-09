// Fabric.js 공용 설정: 게임 규칙이 있는 오브젝트(블럭·발판·시작 위치) 클래스와 직렬화 속성.
// 편집기(Canvas)와 게임 로더(StaticCanvas)가 같은 클래스로 같은 그림을 그린다.
import { Rect, FabricObject, classRegistry, StaticCanvas } from 'fabric';
import { GROUND, W, H } from '../core/const.js';
import { drawBlockArt, drawFloorArt } from './art.js';

// 모든 오브젝트에 함께 저장할 사용자 속성
//  sfKind  : 'block' | 'floor' | 'spawn' | (없음 = 장식)
//  sfLayer : 'back'(캐릭터 뒤, 기본) | 'front'(캐릭터 앞)
//  sfStyle : 블럭/발판 그림 스타일, sfColor : 블럭/발판 색, sfLabel : 시작 위치 'P1'/'P2', sfName : 레이어 이름
export const SF_PROPS = ['sfKind', 'sfLayer', 'sfStyle', 'sfColor', 'sfLabel', 'sfName', 'sfLocked'];
FabricObject.customProperties = SF_PROPS.slice();

export const FLOOR_H = 26;

const BLOCK_DEF = { sfKind: 'block', sfStyle: 'lego', sfColor: '#c8463a', objectCaching: false, lockRotation: true, lockSkewingX: true, lockSkewingY: true, fill: 'transparent', strokeWidth: 0, padding: 0 };
const FLOOR_DEF = { sfKind: 'floor', sfStyle: 'lego', sfColor: '#3a6ec8', objectCaching: false, lockRotation: true, lockScalingY: true, lockSkewingX: true, lockSkewingY: true, fill: 'transparent', strokeWidth: 0 };
const SPAWN_DEF = { sfKind: 'spawn', sfLabel: 'P1', width: 90, height: 300, objectCaching: false, lockRotation: true, lockScalingX: true, lockScalingY: true, hasControls: false, fill: 'transparent', strokeWidth: 0 };
export class SFBlock extends Rect {
  static type = 'SFBlock';
  constructor(options) { super({ ...BLOCK_DEF, ...(options || {}) }); }
  _render(c) {
    const w = this.width, h = this.height;
    drawBlockArt(c, -w / 2, -h / 2, w, h, this.sfColor, this.sfStyle);
  }
}
export class SFFloor extends Rect {
  static type = 'SFFloor';
  constructor(options) { super({ height: FLOOR_H, ...FLOOR_DEF, ...(options || {}) }); }
  _render(c) {
    const w = this.width, h = this.height;
    drawFloorArt(c, -w / 2, -h / 2, w, h, this.sfColor, this.sfStyle);
  }
}
export class SFSpawn extends Rect {
  static type = 'SFSpawn';
  constructor(options) { super({ ...SPAWN_DEF, ...(options || {}) }); }
  _render(c) {
    const col = this.sfLabel === 'P2' ? '#2a5ad8' : '#e15f14', dir = this.sfLabel === 'P2' ? -1 : 1;
    const by = this.height / 2; // 발 위치
    c.save();
    c.globalAlpha *= 0.75; c.strokeStyle = col; c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.arc(0, by - 255, 26, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(0, by - 228); c.lineTo(0, by - 130); c.lineTo(-30, by); c.moveTo(0, by - 130); c.lineTo(30, by);
    c.moveTo(0, by - 200); c.lineTo(dir * 40, by - 160); c.moveTo(0, by - 200); c.lineTo(-dir * 34, by - 150); c.stroke();
    c.globalAlpha = 1; c.setLineDash([10, 8]); c.lineWidth = 2; c.strokeRect(-this.width / 2, -this.height / 2, this.width, this.height); c.setLineDash([]);
    c.font = "900 34px 'Black Han Sans','Malgun Gothic',sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 7; c.strokeStyle = '#000'; c.strokeText(this.sfLabel, 0, -this.height / 2 - 22); c.fillStyle = col; c.fillText(this.sfLabel, 0, -this.height / 2 - 22);
    c.restore();
  }
}
classRegistry.setClass(SFBlock);
classRegistry.setClass(SFFloor);
classRegistry.setClass(SFSpawn);

export function isGameplay(o) { return o && (o.sfKind === 'block' || o.sfKind === 'floor' || o.sfKind === 'spawn'); }

// 저장용 JSON (캔버스 → 객체)
export function canvasToJSON(canvas) { return canvas.toObject(SF_PROPS); }

// StaticCanvas 로 스테이지를 불러와 게임에 필요한 정보와 그림을 만든다
export async function renderStage(stage) {
  const sc = new StaticCanvas(undefined, { width: W, height: H, enableRetinaScaling: false, renderOnAddRemove: false });
  const json = stage.fabric || { objects: [] };
  await sc.loadFromJSON({ ...json, background: '', backgroundImage: undefined, overlayImage: undefined });
  const objs = sc.getObjects();
  const plats = [], spawns = {};
  objs.forEach((o) => {
    if (o.sfKind === 'block' || o.sfKind === 'floor') {
      const b = o.getBoundingRect();
      plats.push({ x0: b.left, x1: b.left + b.width, top: b.top, bottom: b.top + b.height, thin: o.sfKind === 'floor', col: o.sfColor, style: o.sfStyle });
    } else if (o.sfKind === 'spawn') {
      const b = o.getBoundingRect();
      spawns[o.sfLabel || 'P1'] = { x: b.left + b.width / 2, y: b.top + b.height };
    }
  });
  // 그림 레이어: 뒤(블럭·발판·장식) / 앞(앞 레이어 장식)
  const layer = (front) => {
    objs.forEach((o) => { o.visible = o.sfKind !== 'spawn' && ((o.sfLayer === 'front') === front) && o.__vis !== false; });
    sc.renderAll();
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    c.getContext('2d').drawImage(sc.getElement(), 0, 0);
    return c;
  };
  objs.forEach((o) => { o.__vis = o.visible; });
  const back = layer(false), front = layer(true);
  const hasFront = objs.some((o) => o.sfLayer === 'front' && o.__vis !== false);
  sc.dispose();
  return { plats, spawns, back, front: hasFront ? front : null };
}

// 블럭 위치 보정: 발판 높이 고정, 크기 변경은 width/height 에 반영 (scale=1 유지)
export function normalizeGameplayObject(o) {
  if (o.sfKind === 'block' || o.sfKind === 'floor') {
    const w = Math.max(40, Math.round(o.width * o.scaleX)), h = o.sfKind === 'floor' ? FLOOR_H : Math.max(30, Math.round(o.height * o.scaleY));
    o.set({ width: w, height: h, scaleX: 1, scaleY: 1, angle: 0, skewX: 0, skewY: 0 });
    o.setCoords();
  }
}
export function makeBlock(opts) { return new SFBlock({ originX: 'left', originY: 'top', left: 300, top: GROUND - 160, width: 240, height: 160, ...opts }); }
export function makeFloor(opts) { return new SFFloor({ originX: 'left', originY: 'top', left: 700, top: GROUND - 300, width: 280, ...opts }); }
export function makeSpawn(label, x) { return new SFSpawn({ originX: 'left', originY: 'top', sfLabel: label, left: x - 45, top: GROUND - 300 }); }
