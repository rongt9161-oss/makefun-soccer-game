// All sound is synthesised with WebAudio — no audio files, no network.
// The context is created on the first user gesture; until then every call
// is a no-op, so headless screenshot runs stay silent and safe.
let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freqStart, freqEnd, seconds, type, gainValue) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t + seconds);
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

function noise(seconds, filterFreq, gainValue) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

export function playKick(power = 0.5) {
  tone(150 + power * 60, 55, 0.09, 'sine', 0.25 + power * 0.3);
  noise(0.05, 900, 0.08);
}

export function playWhistle(kind = 'kickoff') {
  if (kind === 'fulltime') {
    tone(2350, 2250, 0.28, 'square', 0.10);
    setTimeout(() => tone(2350, 2250, 0.28, 'square', 0.10), 300);
    setTimeout(() => tone(2350, 2100, 0.55, 'square', 0.12), 620);
  } else {
    tone(2350, 2200, 0.35, 'square', 0.11);
  }
}

export function playCheer() {
  noise(1.6, 1100, 0.22);
  noise(1.2, 700, 0.12);
}

export function playClick() {
  tone(660, 520, 0.05, 'triangle', 0.08);
}
