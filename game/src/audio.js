// Synthesised sound for Cinder Sigil: every effect is a few WebAudio
// oscillators and noise bursts shaped by envelopes. No audio files, no
// network, and nothing plays until the player has clicked something
// (browser autoplay rules), which the first button press satisfies.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = !!value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain = 0.1, delay = 0, lowpass = 1200) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

// Named effects the game calls; each is a tiny composed gesture so card
// play, hits and victories feel distinct without any samples.
export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.06); },
  cardPlay() { noiseBurst(0.12, 0.08, 0, 2400); tone(420, 0.14, 'triangle', 0.07, 720); },
  draw() { noiseBurst(0.09, 0.05, 0, 3200); },
  hit() { noiseBurst(0.16, 0.16, 0, 900); tone(150, 0.18, 'sawtooth', 0.1, 70); },
  heavyHit() { noiseBurst(0.28, 0.22, 0, 600); tone(95, 0.32, 'sawtooth', 0.16, 45); },
  block() { tone(240, 0.16, 'square', 0.05, 180); noiseBurst(0.08, 0.06, 0, 1600); },
  burn() { noiseBurst(0.3, 0.1, 0, 700); tone(300, 0.3, 'sawtooth', 0.04, 520); },
  heal() { tone(523, 0.22, 'sine', 0.09); tone(784, 0.3, 'sine', 0.09, null, 0.1); },
  gold() { tone(1320, 0.1, 'triangle', 0.07); tone(1760, 0.16, 'triangle', 0.07, null, 0.07); },
  hurt() { tone(220, 0.22, 'sawtooth', 0.12, 110); noiseBurst(0.14, 0.1, 0, 800); },
  victory() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.11, null, i * 0.13));
  },
  defeat() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, 'sine', 0.11, null, i * 0.18));
  },
  power() { tone(392, 0.3, 'sine', 0.09, 784); tone(587, 0.36, 'triangle', 0.07, 1174, 0.08); },
  turnStart() { tone(880, 0.12, 'triangle', 0.05); tone(1174, 0.16, 'triangle', 0.045, null, 0.07); },
};
