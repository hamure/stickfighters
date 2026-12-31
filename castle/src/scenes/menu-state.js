// =====================================================================
//  Title scene
// =====================================================================
var MODES = [['ai', '1인 vs AI'], ['2p', '2인 대전'], ['watch', 'AI 관전'], ['boss', '보스전'], ['wave', '웨이브']];
var menuState = { mode: 0, p1: 0, p2: 1, build: true, ruins: true, party: 0 };
try { var mo = JSON.parse(localStorage.getItem('sfcb_opts') || 'null'); if (mo) { menuState.build = mo.build !== false; menuState.ruins = mo.ruins !== false; menuState.party = mo.party || 0; } } catch (e) {}
