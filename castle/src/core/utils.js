// ---------------------------------------------------------------- utils
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function ease(t) { return t * t * (3 - 2 * t); }
function rnd(a, b) { return a + Math.random() * (b - a); }
function sgn(v) { return v < 0 ? -1 : 1; }
function seeded(s) { return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }
var CC = {};
function C(hex) { if (typeof hex === 'number') return hex; var c = CC[hex]; if (c === undefined) { c = parseInt(hex.slice(1), 16); CC[hex] = c; } return c; }
function getV(b) { return Body.getVelocity(b); }
function wake(b) { if (b.isSleeping) M.Sleeping.set(b, false); }
function wakeAround(x, y, r) { if (!S) return; var bb = { min: { x: x - r, y: y - r }, max: { x: x + r, y: y + r } }; allBodies().forEach(function (b) { if (b.isSleeping && M.Bounds.overlaps(b.bounds, bb)) M.Sleeping.set(b, false); }); }
function partAngle(b) { var v = b.vertices; return Math.atan2(v[1].y - v[0].y, v[1].x - v[0].x); }
var NOSLEEP = Infinity;
function spd(v) { return Math.sqrt(v.x * v.x + v.y * v.y); }

