// Tiny WebAudio synth: no audio files, everything is generated.
// Card plays thump, spells shimmer, hits crackle, wins arpeggiate.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, delay = 0, lowpass = 1200) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  summon() { tone(180, 0.18, 'triangle', 0.16, 90); noise(0.12, 0.05, 0, 700); },
  spell() { tone(880, 0.25, 'sine', 0.1, 1760); tone(1320, 0.3, 'sine', 0.06, 1980, 0.05); },
  hit() { noise(0.14, 0.14, 0, 2400); tone(140, 0.12, 'square', 0.05, 70); },
  heroHit() { noise(0.25, 0.18, 0, 900); tone(98, 0.3, 'triangle', 0.18, 55); },
  heal() { tone(523, 0.2, 'sine', 0.08); tone(784, 0.28, 'sine', 0.08, null, 0.09); },
  death() { tone(320, 0.3, 'sawtooth', 0.05, 60); noise(0.2, 0.06, 0, 500); },
  draw() { noise(0.06, 0.04, 0, 4000); },
  turn() { tone(440, 0.12, 'triangle', 0.08); tone(587, 0.16, 'triangle', 0.08, null, 0.08); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, null, i * 0.16)); },
  denied() { tone(160, 0.12, 'square', 0.05, 120); },
  epicSummon() {
    tone(196, 0.4, 'triangle', 0.16, 392);
    tone(587, 0.35, 'sine', 0.1, null, 0.1);
    noise(0.3, 0.05, 0, 1600);
  },
};
