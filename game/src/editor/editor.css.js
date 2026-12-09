// 편집기 화면 스타일 (한 파일 배포를 위해 JS 문자열로 둔다)
export const EDITOR_CSS = `
.sfe { position: fixed; inset: 0; display: grid; grid-template-columns: 76px 1fr 300px; grid-template-rows: 54px 1fr 34px; background: #14151c; color: #e8e9f0;
  font-family: 'Malgun Gothic','맑은 고딕','Apple SD Gothic Neo','Noto Sans KR',sans-serif; font-size: 13px; user-select: none; z-index: 20; }
.sfe * { box-sizing: border-box; }
.sfe button { font: inherit; color: inherit; background: #2a2c38; border: 1px solid #3a3d4c; border-radius: 7px; padding: 6px 10px; cursor: pointer; white-space: nowrap; }
.sfe button:hover { background: #363948; border-color: #50546a; }
.sfe button.on { background: #1aa08a; border-color: #ffe23c; color: #fff; }
.sfe button.warn { background: #6a1e1e; border-color: #8a2a2a; }
.sfe button.main { background: #c4520f; border-color: #e8752e; color: #fff; font-weight: 700; }
.sfe button:disabled { opacity: .4; cursor: default; }
.sfe input, .sfe select { font: inherit; color: #fff; background: #1c1d26; border: 1px solid #3a3d4c; border-radius: 6px; padding: 4px 6px; }
.sfe input[type=color] { padding: 0; width: 34px; height: 26px; border-radius: 6px; cursor: pointer; }
.sfe input[type=range] { width: 100%; }
.sfe input[type=number] { width: 64px; }
.sfe-top { grid-column: 1 / 4; display: flex; align-items: center; gap: 6px; padding: 0 10px; background: #1b1c26; border-bottom: 1px solid #2c2e3c; }
.sfe-top .title { font-weight: 900; font-size: 17px; color: #3ad0b4; margin-right: 6px; }
.sfe-top .name { width: 200px; font-weight: 700; }
.sfe-top .sp { flex: 1; }
.sfe-top .dirty { color: #ffb35a; font-weight: 700; min-width: 70px; }
.sfe-tools { grid-row: 2 / 3; display: flex; flex-direction: column; gap: 4px; padding: 6px; background: #1b1c26; border-right: 1px solid #2c2e3c; overflow-y: auto; }
.sfe-tools button { display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 5px 2px; font-size: 11px; }
.sfe-tools button .ic { font-size: 20px; line-height: 22px; }
.sfe-tools .sep { height: 1px; background: #2c2e3c; margin: 3px 0; }
.sfe-stage { grid-row: 2 / 3; position: relative; overflow: hidden; background: #0c0d12; }
.sfe-stage .canvas-container { position: absolute !important; }
.sfe-side { grid-row: 2 / 3; overflow-y: auto; background: #1b1c26; border-left: 1px solid #2c2e3c; padding: 8px; }
.sfe-side h3 { margin: 10px 0 6px; font-size: 13px; color: #9fe0ff; display: flex; align-items: center; justify-content: space-between; }
.sfe-side h3:first-child { margin-top: 2px; }
.sfe-row { display: flex; align-items: center; gap: 6px; margin: 5px 0; flex-wrap: wrap; }
.sfe-row label { min-width: 54px; color: #b8bac8; }
.sfe-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
.sfe-grid button { padding: 5px 2px; font-size: 12px; }
.sfe-sw { width: 26px; height: 26px; border-radius: 6px; border: 2px solid #3a3d4c; cursor: pointer; }
.sfe-sw.on { border-color: #ffe23c; }
.sfe-layers { max-height: 300px; overflow-y: auto; border: 1px solid #2c2e3c; border-radius: 7px; }
.sfe-layer { display: flex; align-items: center; gap: 4px; padding: 4px 6px; border-bottom: 1px solid #23252f; cursor: pointer; }
.sfe-layer:hover { background: #262836; }
.sfe-layer.sel { background: #1f4a44; }
.sfe-layer .nm { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sfe-layer .tg { width: 24px; text-align: center; opacity: .8; }
.sfe-layer .tg.off { opacity: .25; }
.sfe-bottom { grid-column: 1 / 4; display: flex; align-items: center; gap: 12px; padding: 0 10px; background: #1b1c26; border-top: 1px solid #2c2e3c; color: #9a9cac; }
.sfe-bottom label { display: flex; align-items: center; gap: 4px; cursor: pointer; }
.sfe-bottom .hint { flex: 1; color: #c8cad6; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.sfe-toast { position: absolute; left: 50%; top: 14px; transform: translateX(-50%); background: rgba(10,10,14,.92); color: #ffe23c; padding: 9px 18px; border-radius: 20px; font-weight: 700; pointer-events: none; transition: opacity .3s; z-index: 5; }
.sfe-menu { position: absolute; background: #23252f; border: 1px solid #3a3d4c; border-radius: 8px; padding: 4px; z-index: 30; display: flex; flex-direction: column; gap: 2px; min-width: 150px; box-shadow: 0 8px 24px rgba(0,0,0,.5); }
.sfe-menu button { text-align: left; border: 0; background: transparent; }
.sfe-menu button:hover { background: #363948; }
.sfe-modal { position: fixed; inset: 0; background: rgba(0,0,0,.65); z-index: 40; display: flex; align-items: center; justify-content: center; }
.sfe-modal .box { width: min(1100px, 94vw); max-height: 88vh; overflow: auto; background: #1b1c26; border: 1px solid #3a3d4c; border-radius: 14px; padding: 18px; }
.sfe-modal h2 { margin: 0 0 12px; color: #3ad0b4; }
.sfe-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 12px; }
.sfe-card { background: #23252f; border: 2px solid #3a3d4c; border-radius: 10px; overflow: hidden; }
.sfe-card:hover { border-color: #3ad0b4; }
.sfe-card img, .sfe-card .ph { width: 100%; aspect-ratio: 16/9; display: block; background: #0c0d12; object-fit: cover; cursor: pointer; }
.sfe-card .ph { display: flex; align-items: center; justify-content: center; font-size: 44px; color: #3ad0b4; }
.sfe-card .meta { padding: 7px 8px; display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.sfe-card .meta b { flex: 1 1 100%; }
.sfe-card .meta button { padding: 3px 7px; font-size: 12px; }
.sfe-help { color: #b8bac8; line-height: 1.6; }
.sfe-help kbd { background: #2a2c38; border: 1px solid #3a3d4c; border-radius: 4px; padding: 0 5px; }
`;
