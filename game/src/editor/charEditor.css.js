// 캐릭터 편집기 추가 스타일 (배경 편집기 스타일 위에 덧씌움)
export const CHAR_CSS = `
.sfe.sce { grid-template-columns: 76px 1fr 350px; grid-template-rows: 54px 40px 1fr 34px; }
.sfe.sce .sfe-top .title { color: #c8a8ff; }
.sce-tabs { grid-column: 1 / 4; display: flex; align-items: center; gap: 4px; padding: 0 10px; background: #171821; border-bottom: 1px solid #2c2e3c; }
.sce-tabs button { border-radius: 8px 8px 0 0; border-bottom: 0; padding: 8px 14px; font-weight: 700; }
.sce-tabs button.on { background: #4a2a7a; border-color: #c8a8ff; color: #fff; }
.sce-tabs .sp { flex: 1; }
.sce-base { color: #c8a8ff; font-weight: 700; }
.sfe.sce .sfe-tools, .sfe.sce .sfe-stage, .sfe.sce .sfe-side { grid-row: 3 / 4; }
.sfe.sce .sfe-bottom { grid-row: 4 / 5; }
.sce-big { position: absolute; inset: 0; display: none; }
.sfe.sce-info .sce-big { display: block; }
.sfe.sce-info .canvas-container { display: none; }
.sfe.sce-info .sfe-tools button { opacity: .3; pointer-events: none; }
.sce-pv { width: 100%; height: auto; border-radius: 10px; border: 1px solid #3a3d4c; background: #0c0d12; display: block; margin-bottom: 6px; }
.sce-note { color: #a8aabb; font-size: 12px; line-height: 1.5; margin: 4px 0 6px; }
.sce-sw { gap: 4px; }
.sce-sw .sfe-sw { width: 20px; height: 20px; }
.sce-tpl { grid-template-columns: repeat(2, 1fr); }
.sce-moves { background: #14151c; border: 1px solid #2c2e3c; border-radius: 8px; padding: 6px 8px; line-height: 1.7; color: #d8dae6; font-size: 12px; }
.sfe.sce .sfe-card canvas { width: 100%; display: block; cursor: pointer; }
.sfe.sce .sfe-top { gap: 4px; overflow-x: auto; overflow-y: hidden; scrollbar-width: thin; }
.sfe.sce .sfe-top button { padding: 6px 8px; font-size: 13px; white-space: nowrap; flex: 0 0 auto; }
.sfe.sce .sfe-top .name { width: 130px; flex: 0 1 130px; min-width: 80px; }
.sfe.sce .sfe-top .title { font-size: 15px; white-space: nowrap; }
.sfe.sce .sfe-top .dirty { min-width: 0; white-space: nowrap; font-size: 12px; }
.sce-tune { --tp-blade-value-width: 170px; --tp-base-font-family: 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif; position: absolute; top: 8px; right: 8px; width: 340px; max-height: calc(100% - 16px); overflow-y: auto; z-index: 20; border-radius: 8px; box-shadow: 0 6px 24px rgba(0,0,0,.45); }
.sce-tune .tp-sldtxtv_s { flex: 1.3; } .sce-tune .tp-sldtxtv_t { flex: 1; }
.sfe.sce .sfe-top button[data-act=tune].on { background: #2a5a7a; border-color: #8ad8ff; color: #fff; }
.sce-mode { display: inline-flex; gap: 2px; margin: 0 6px; }
.sce-mode button { padding: 6px 10px; }
.sce-mode button.on { background: #4a2a7a; border-color: #c8a8ff; color: #fff; }
.sfe.sce:not(.sce-veh) [data-vm] { display: none; }
.sfe.sce.sce-veh [data-cm] { display: none; }
.sfe.sce.sce-veh .sfe-top .title { color: #ffd23c; }
.sce-stat { gap: 6px; }
.sce-stat button { width: 28px; padding: 4px 0; }
.sce-bar { flex: 1; height: 14px; background: #14151c; border: 1px solid #3a3d4c; border-radius: 7px; position: relative; overflow: hidden; }
.sce-bar i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 7px; }
.sce-bar s { position: absolute; left: 50%; top: -2px; bottom: -2px; width: 2px; background: rgba(255,255,255,.5); }
.sce-pts { font-size: 13px; color: #6ad06a; margin-left: 8px; }
.sce-pts.bad { color: #ff6a4a; }
.sce-score { color: #ffd23c; font-size: 20px; margin-left: 6px; }
.sce-wslot { border: 1px solid #2c2e3c; border-radius: 8px; padding: 6px 8px; margin-bottom: 8px; background: #191a24; }
`;
