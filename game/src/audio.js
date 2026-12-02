// Procedural WebAudio sounds: splash, thud, chime, coins, rain and birdsong.
let audioCtx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}
export function isMuted() {
  return muted;
}

function ensureAudioContext() {
  if (audioCtx) return audioCtx;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  } catch {
    return null;
  }
  return audioCtx;
}

function playTone(freq, seconds, type, gainValue, slideTo) {
  if (muted) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Audio is decoration only; silence is fine.
  }
}

function playNoiseBurst(seconds, gainValue, filterFreq) {
  if (muted) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;
  try {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
  } catch {
    // ignore
  }
}

export function playSplashSound() {
  playNoiseBurst(0.35, 0.25, 900);
  playTone(320, 0.2, 'sine', 0.08, 140);
}
export function playThudSound() {
  playTone(110, 0.18, 'sine', 0.3, 55);
  playNoiseBurst(0.08, 0.12, 500);
}
export function playChimeSound() {
  playTone(880, 0.25, 'triangle', 0.18);
  setTimeout(() => playTone(1320, 0.3, 'triangle', 0.14), 70);
}
export function playCoinSound() {
  playTone(990, 0.12, 'square', 0.08);
  setTimeout(() => playTone(1480, 0.2, 'square', 0.07), 60);
}
export function playBirdsong(seasonId) {
  if (seasonId === 'winter') return;
  playTone(2400, 0.12, 'sine', 0.05, 3000);
  setTimeout(() => playTone(2800, 0.1, 'sine', 0.04, 2200), 140);
}
export function playRainSound() {
  playNoiseBurst(0.8, 0.1, 1600);
}
export function playBeeSound() {
  playTone(180, 0.4, 'sawtooth', 0.04, 220);
  setTimeout(() => playTone(220, 0.35, 'sawtooth', 0.035, 180), 160);
}
export function playStarHarvestSound() {
  playTone(880, 0.2, 'triangle', 0.16);
  setTimeout(() => playTone(1174, 0.2, 'triangle', 0.16), 90);
  setTimeout(() => playTone(1568, 0.35, 'triangle', 0.16), 180);
}
export function playFestivalSound() {
  [523, 659, 784, 1046].forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.3, 'triangle', 0.15), i * 130);
  });
}
// Market day: a hand bell and the bustle of the village stall.
export function playMarketBellSound() {
  playTone(1568, 0.35, 'triangle', 0.14);
  setTimeout(() => playTone(2093, 0.4, 'triangle', 0.1), 110);
  setTimeout(() => playTone(1568, 0.3, 'triangle', 0.09), 230);
}
// Glasshouse: a bright glass chime as the panes go up.
export function playGlassChimeSound() {
  playTone(2637, 0.3, 'sine', 0.1);
  setTimeout(() => playTone(3136, 0.35, 'sine', 0.08), 80);
  setTimeout(() => playTone(3520, 0.4, 'sine', 0.06), 170);
}
