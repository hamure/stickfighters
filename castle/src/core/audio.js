// ---------------------------------------------------------------- audio (본판 그대로)
var AC = null, OUT = null, NB = null, muted = false, VO = {}, lastSfx = {};
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  var Ctor = window.AudioContext || window.webkitAudioContext; if (!Ctor) return;
  try { AC = new Ctor(); } catch (e) { AC = null; return; }
  var comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(AC.destination);
  OUT = AC.createGain(); OUT.gain.value = 0.7; OUT.connect(comp);
  NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  var d = NB.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  var VD = window.VOICE_DATA || {};
  Object.keys(VD).forEach(function (k) {
    try {
      var bin = atob(VD[k]), buf = new Uint8Array(bin.length);
      for (var j = 0; j < bin.length; j++) buf[j] = bin.charCodeAt(j);
      AC.decodeAudioData(buf.buffer, function (b) { VO[k] = b; }, function () {});
    } catch (e) {}
  });
}
function voice(k) {
  if (!AC || muted || !VO[k]) return;
  var s = AC.createBufferSource(), g = AC.createGain(); s.buffer = VO[k]; g.gain.value = 1.4;
  s.connect(g); g.connect(OUT); s.start();
}
function tone(type, f0, f1, dur, vol, delay) {
  if (!AC || muted) return;
  var t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(OUT); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, ft, f0, f1, q, delay, att) {
  if (!AC || muted) return;
  var t = AC.currentTime + (delay || 0), s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = NB; f.type = ft; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  f.Q.value = q || 1; att = att || 0.004;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(OUT); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.05);
}
var SFX = {
  punch: function () { tone('sine', 170, 45, 0.16, 0.9); noise(0.06, 0.7, 'lowpass', 3000, 600, 1); },
  clang: function () {
    [[1180, 0.4], [1830, 0.3], [2650, 0.22], [3720, 0.15]].forEach(function (p) { tone('sine', p[0], p[0] * 0.995, p[1], 0.2); });
    noise(0.03, 0.5, 'highpass', 3000, 3000, 1); tone('sine', 150, 50, 0.12, 0.5);
  },
  whoosh: function () { noise(0.3, 0.6, 'bandpass', 400, 2600, 1.4, 0, 0.12); },
  crunch: function () { for (var i = 0; i < 5; i++) noise(0.05, 0.5, 'highpass', 1800, 1100, 1, i * 0.025); tone('sine', 130, 50, 0.13, 0.6); },
  boom: function () { tone('sine', 95, 30, 0.7, 1); noise(0.5, 0.8, 'lowpass', 1200, 150, 1); noise(0.04, 0.5, 'highpass', 2000, 2000, 1); },
  boom_s: function () { tone('sine', 120, 40, 0.35, 0.8); noise(0.3, 0.6, 'lowpass', 2000, 300, 1); },
  block: function () { tone('triangle', 300, 160, 0.09, 0.5); noise(0.05, 0.35, 'bandpass', 1500, 900, 3); },
  fire: function () { noise(0.4, 0.5, 'bandpass', 300, 1400, 1, 0, 0.05); tone('sawtooth', 140, 70, 0.3, 0.12); },
  shard: function () { tone('square', 1500, 900, 0.05, 0.12); },
  shield: function () { tone('sine', 520, 520, 0.7, 0.25); tone('sine', 784, 784, 0.7, 0.18); noise(0.15, 0.3, 'highpass', 4000, 4000, 1); },
  jump: function () { tone('sine', 260, 520, 0.08, 0.12); },
  land: function () { tone('sine', 120, 60, 0.08, 0.3); },
  thud: function () { tone('sine', 90, 40, 0.22, 0.7); noise(0.14, 0.45, 'lowpass', 800, 200, 1); },
  select: function () { tone('triangle', 880, 880, 0.12, 0.3); tone('triangle', 1320, 1320, 0.22, 0.3, 0.1); },
  reload: function () { tone('square', 900, 900, 0.03, 0.15); tone('square', 600, 600, 0.04, 0.15, 0.08); },
  tick: function () { tone('square', 2200, 1600, 0.03, 0.05); },
  // 캐슬 브레이크 추가음
  cannon: function () { tone('sine', 80, 28, 0.7, 1); noise(0.55, 0.9, 'lowpass', 2200, 120, 1); noise(0.05, 0.6, 'highpass', 2500, 2500, 1); },
  wood: function () { tone('triangle', 420, 180, 0.08, 0.35); noise(0.06, 0.4, 'bandpass', 1400, 700, 2); },
  stone: function () { tone('sine', 160, 60, 0.12, 0.5); noise(0.08, 0.45, 'lowpass', 1600, 400, 1); },
  iron: function () { tone('sine', 900, 880, 0.25, 0.15); tone('sine', 1350, 1340, 0.2, 0.1); noise(0.03, 0.4, 'highpass', 3000, 3000, 1); },
  crumble: function () { for (var i = 0; i < 4; i++) noise(0.14, 0.4, 'lowpass', 900, 200, 1, i * 0.05); tone('sine', 70, 35, 0.3, 0.5); },
  freeze: function () { tone('sine', 1800, 600, 0.3, 0.2); noise(0.25, 0.35, 'highpass', 5000, 3000, 1); },
  zap: function () { tone('sawtooth', 1800, 300, 0.12, 0.12); noise(0.1, 0.3, 'highpass', 2000, 4000, 1); },
  dash: function () { noise(0.18, 0.35, 'bandpass', 800, 2400, 1); tone('sine', 300, 900, 0.1, 0.1); },
  gun: function () { noise(0.12, 0.8, 'lowpass', 3000, 600, 1); tone('square', 220, 60, 0.08, 0.25); },
  bhit: function () { tone('square', 600, 200, 0.04, 0.12); },
  coin: function () { tone('square', 1320, 1320, 0.06, 0.12); tone('square', 1760, 1760, 0.12, 0.1, 0.06); },
  boing: function () { tone('sine', 220, 660, 0.18, 0.25); },
  spike: function () { noise(0.14, 0.4, 'bandpass', 600, 1800, 1); tone('triangle', 300, 120, 0.1, 0.25); }
};
function sfx(n, gap) {
  if (!AC || muted || !SFX[n]) return;
  var now = AC.currentTime; gap = gap === undefined ? 0.035 : gap;
  if (lastSfx[n] && now - lastSfx[n] < gap) return;
  lastSfx[n] = now; SFX[n]();
}

