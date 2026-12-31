// ---------------------------------------------------------------- 아이템
export function randomVehicle() { return VKINDS[Math.floor(Math.random() * VKINDS.length)]; }
export function installVehicles() { Object.assign(SPAWN, SP, HSP, CSP); Object.assign(UPD, U, HU, CU); }
