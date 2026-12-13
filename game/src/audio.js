/**
 * Offline procedural Web Audio synthesizer: brass Bank-Shot pings, Shield Shove slams,
 * electric Cobalt Arc crackles, water splashes, cover-miss deflects, and victory chords.
 */

let audioCtx = null;
let muted = false;

export function playBankShotPing() {
  tone(1180, 0.14, 'sine', 0.14, 0, 1760);
  tone(880, 0.18, 'triangle', 0.11, 0.09, 520);
}

export function playShieldSlam() {
  tone(160, 0.18, 'sawtooth', 0.14, 0, 58);
  tone(320, 0.11, 'square', 0.08, 0.04, 110);
}

export function playMissFeedbackTone() {
  tone(420, 0.1, 'triangle', 0.09, 0, 260);
  tone(240, 0.14, 'sine', 0.07, 0.08, 170);
}

export function playVictoryFanfare() {
  [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => tone(n, 0.32, 'triangle', 0.11, i * 0.11));
}

export function playTacticsSound(kind) {
  switch (kind) {
    case 'ricochet':
      playBankShotPing();
      break;
    case 'shove':
      playShieldSlam();
      break;
    case 'miss':
      playMissFeedbackTone();
      break;
    case 'victory':
      playVictoryFanfare();
      break;
    case 'arc':
      tone(740, 0.12, 'sawtooth', 0.09, 0, 1320);
      tone(1040, 0.14, 'sine', 0.08, 0.06, 620);
      break;
    case 'splash':
      tone(380, 0.18, 'sine', 0.1, 0, 210);
      tone(620, 0.12, 'triangle', 0.06, 0.05, 860);
      break;
    case 'step':
      tone(210, 0.055, 'triangle', 0.06, 0, 140);
      break;
    case 'telegraph':
      tone(300, 0.2, 'sawtooth', 0.07, 0, 180);
      break;
    case 'hit':
      tone(290, 0.12, 'sawtooth', 0.11, 0, 120);
      break;
    default:
      tone(640, 0.05, 'sine', 0.05, 0, 720);
      break;
  }
}

export function toggleAudioMute() {
  muted = !muted;
  return muted;
}

export function isAudioMuted() {
  return muted;
}

function ensureContext() {
  if (muted) return null;
  if (!audioCtx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function tone(freq, duration, type = 'triangle', gainPeak = 0.12, delay = 0, freqEnd = null) {
  const ctx = ensureContext();
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}
