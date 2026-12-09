// 소리: Phaser의 WebAudio 컨텍스트 위에서 효과음을 합성하고, 음성 클립은 Phaser 사운드로 재생
import VOICE_DATA from '../generated/voices.js';

let AC = null, OUT = null, NB = null;
let phaserSound = null;
const VO = {};
export const audio = { muted: false };

// Boot 장면에서 한 번 호출 (scene.sound 가 WebAudioSoundManager 일 때)
export function initAudio(soundManager) {
  phaserSound = soundManager || phaserSound;
  if (AC) return;
  const ctx = phaserSound && phaserSound.context;
  if (!ctx) return;
  AC = ctx;
  const comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(AC.destination);
  OUT = AC.createGain(); OUT.gain.value = 0.75; OUT.connect(comp);
  NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  Object.keys(VOICE_DATA).forEach((k) => {
    try {
      const bin = atob(VOICE_DATA[k]), buf = new Uint8Array(bin.length);
      for (let j = 0; j < bin.length; j++) buf[j] = bin.charCodeAt(j);
      AC.decodeAudioData(buf.buffer, (b) => { VO[k] = b; }, () => {});
    } catch (e) { /* 무시 */ }
  });
}
export function resumeAudio() { if (AC && AC.state === 'suspended') AC.resume(); }
export function setMuted(m) { audio.muted = m; if (phaserSound) phaserSound.mute = m; }

// 네트워크 대전: 호스트에서 난 소리를 손님에게도 들려주기 위해 기록 (sfx 안쪽에서 부르는 tone 은 따로 기록하지 않음)
let tap = null, inSfx = 0;
export function setAudioTap(fn) { tap = fn; }
export function voice(k) {
  if (tap && !inSfx) tap(['v', k]);
  if (!AC || audio.muted || !VO[k]) return;
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = VO[k]; g.gain.value = 1.4;
  s.connect(g); g.connect(OUT); s.start();
}
export function tone(type, f0, f1, dur, vol, delay) {
  if (tap && !inSfx) tap(['t', type, f0, f1, dur, vol, delay || 0]);
  if (!AC || audio.muted) return;
  const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(OUT); o.start(t); o.stop(t + dur + 0.05);
}
export function noise(dur, vol, ft, f0, f1, q, delay, att) {
  if (!AC || audio.muted) return;
  const t = AC.currentTime + (delay || 0), s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = NB; f.type = ft; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  f.Q.value = q || 1; att = att || 0.004;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(OUT); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.05);
}
const SFX = {
  punch() { tone('sine', 170, 45, 0.16, 0.9); noise(0.06, 0.7, 'lowpass', 3000, 600, 1); },
  clang() {
    [[1180, 0.4], [1830, 0.3], [2650, 0.22], [3720, 0.15]].forEach((p) => tone('sine', p[0], p[0] * 0.995, p[1], 0.2));
    noise(0.03, 0.5, 'highpass', 3000, 3000, 1); tone('sine', 150, 50, 0.12, 0.5);
  },
  whoosh() { noise(0.3, 0.6, 'bandpass', 400, 2600, 1.4, 0, 0.12); },
  crunch() { for (let i = 0; i < 5; i++) noise(0.05, 0.5, 'highpass', 1800, 1100, 1, i * 0.025); tone('sine', 130, 50, 0.13, 0.6); },
  boom() { tone('sine', 95, 30, 0.7, 1); noise(0.5, 0.8, 'lowpass', 1200, 150, 1); noise(0.04, 0.5, 'highpass', 2000, 2000, 1); },
  boom_s() { tone('sine', 120, 40, 0.35, 0.8); noise(0.3, 0.6, 'lowpass', 2000, 300, 1); },
  zap() { tone('square', 110, 90, 0.12, 0.22); noise(0.1, 0.35, 'highpass', 2500, 2500, 1); },
  block() { tone('triangle', 300, 160, 0.09, 0.5); noise(0.05, 0.35, 'bandpass', 1500, 900, 3); },
  fire() { noise(0.4, 0.5, 'bandpass', 300, 1400, 1, 0, 0.05); tone('sawtooth', 140, 70, 0.3, 0.12); },
  shard() { tone('square', 1500, 900, 0.05, 0.12); },
  spike() { noise(0.08, 0.5, 'highpass', 1200, 800, 1); tone('sine', 200, 60, 0.12, 0.5); },
  shield() { tone('sine', 520, 520, 0.7, 0.25); tone('sine', 784, 784, 0.7, 0.18); noise(0.15, 0.3, 'highpass', 4000, 4000, 1); },
  jump() { tone('sine', 260, 520, 0.08, 0.12); },
  land() { tone('sine', 120, 60, 0.08, 0.3); },
  thud() { tone('sine', 90, 40, 0.22, 0.7); noise(0.14, 0.45, 'lowpass', 800, 200, 1); },
  dash() { noise(0.16, 0.35, 'bandpass', 800, 2200, 1, 0, 0.03); },
  select() { tone('triangle', 880, 880, 0.12, 0.3); tone('triangle', 1320, 1320, 0.22, 0.3, 0.1); },
  super() { noise(0.8, 0.5, 'highpass', 300, 5000, 1, 0, 0.6); tone('sawtooth', 160, 900, 0.8, 0.12); tone('sine', 60, 40, 0.5, 0.9, 0.0); },
  laser() {
    if (!AC || audio.muted) return;
    const t = AC.currentTime, d = 1.25, g = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.05);
    g.gain.setValueAtTime(0.22, t + d - 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    lfo.frequency.value = 9; lg.gain.value = 18; lfo.connect(lg);
    [['sawtooth', 70], ['square', 141]].forEach((p) => {
      const o = AC.createOscillator(); o.type = p[0]; o.frequency.value = p[1]; lg.connect(o.frequency);
      o.connect(g); o.start(t); o.stop(t + d);
    });
    g.connect(OUT); lfo.start(t); lfo.stop(t + d);
    noise(d, 0.25, 'highpass', 3000, 2500, 1);
  },
  rumble() { noise(1.3, 0.6, 'lowpass', 220, 70, 1, 0, 0.4); },
  gun() { noise(0.05, 0.6, 'highpass', 1600, 900, 1); tone('square', 180, 60, 0.06, 0.22); },
  bhit() { tone('sine', 320, 120, 0.05, 0.3); },
  reload() { tone('square', 900, 900, 0.03, 0.15); tone('square', 600, 600, 0.04, 0.15, 0.08); },
  boing() { tone('sine', 220, 520, 0.18, 0.4); tone('sine', 520, 260, 0.2, 0.3, 0.16); },
  sprout() { tone('triangle', 400, 900, 0.15, 0.2); noise(0.12, 0.3, 'highpass', 2000, 3000, 1); },
  tick() { tone('square', 2200, 1600, 0.03, 0.05); }
};
export function sfx(n) { if (tap && !inSfx) tap(['s', n]); if (SFX[n]) { inSfx++; try { SFX[n](); } finally { inSfx--; } } }
