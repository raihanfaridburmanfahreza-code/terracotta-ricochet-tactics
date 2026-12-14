/**
 * Offline procedural Web Audio synthesizer with seeded pitch variance:
 * metallic Bank-Shot pings, Shield Shove slams, electric Cobalt Arc crackles,
 * canal splashes, cover-miss deflects, and Mediterranean victory chords.
 */

let audioCtx = null;
let muted = false;

export function playBankShotPing(rng) {
  const pv = pitchJitter(rng);
  tone(1180 * pv, 0.14, 'sine', 0.13, 0, 1760 * pv);
  tone(880 * pv, 0.18, 'triangle', 0.11, 0.09, 520 * pv);
}

export function playShieldSlam(rng) {
  const pv = pitchJitter(rng);
  tone(160 * pv, 0.18, 'sawtooth', 0.13, 0, 58 * pv);
  tone(320 * pv, 0.11, 'square', 0.08, 0.04, 110 * pv);
}

export function playMissFeedbackTone(rng) {
  const pv = pitchJitter(rng);
  tone(420 * pv, 0.1, 'triangle', 0.09, 0, 260 * pv);
  tone(240 * pv, 0.14, 'sine', 0.07, 0.08, 170 * pv);
}

export function playVictoryFanfare() {
  [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => tone(n, 0.34, 'triangle', 0.11, i * 0.11));
}

export function playTacticsSound(kind, rng = null) {
  const pv = pitchJitter(rng);
  switch (kind) {
    case 'ricochet':
      playBankShotPing(rng);
      break;
    case 'shove':
      playShieldSlam(rng);
      break;
    case 'miss':
      playMissFeedbackTone(rng);
      break;
    case 'victory':
      playVictoryFanfare();
      break;
    case 'arc':
      tone(740 * pv, 0.12, 'sawtooth', 0.09, 0, 1320 * pv);
      tone(1040 * pv, 0.14, 'sine', 0.08, 0.06, 620 * pv);
      break;
    case 'splash':
      tone(380 * pv, 0.18, 'sine', 0.1, 0, 210 * pv);
      tone(620 * pv, 0.12, 'triangle', 0.06, 0.05, 860 * pv);
      break;
    case 'step':
      tone(210 * pv, 0.055, 'triangle', 0.06, 0, 140 * pv);
      break;
    case 'telegraph':
      tone(300 * pv, 0.2, 'sawtooth', 0.07, 0, 180 * pv);
      break;
    case 'hit':
      tone(290 * pv, 0.12, 'sawtooth', 0.11, 0, 120 * pv);
      break;
    default:
      tone(640 * pv, 0.05, 'sine', 0.05, 0, 720 * pv);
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

function pitchJitter(rng) {
  return rng ? 1 + (rng() - 0.5) * 0.08 : 1;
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
