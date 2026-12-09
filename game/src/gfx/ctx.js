// 전투 장면 그리기에서 공용으로 쓰는 ctx (Phaser Graphics 어댑터) 와 글자 도우미
import { GfxCtx, rrectPath } from './canvasAdapter.js';

export const ctx = new GfxCtx();
export function rrect(x, y, w, h, r) { rrectPath(ctx, x, y, w, h, r); }

// 외곽선 글자: 렌더러가 설정한 textLayer(TextPool)에 위임한다
let textLayer = null;
export function setTextLayer(tl) { textLayer = tl; ctx.textHook = tl ? tl.hook : null; }
export function outlinedText(text, x, y, size, fill, stroke, align, rot, scale, alpha) {
  if (!textLayer) return;
  // ctx 의 현재 변환(translate 등)을 반영
  const px = ctx._tx(x, y), py = ctx._ty(x, y), s = ctx._sc();
  textLayer.outlined(String(text), px, py, size * s, fill, stroke, align || 'center', rot || 0, scale || 1, (alpha == null ? 1 : alpha) * ctx.globalAlpha);
}

// 그리기 코드가 렌더러에 부탁하는 특수 처리 (땅에 박힌 모습 등)
export const hooks = { buried: null };
