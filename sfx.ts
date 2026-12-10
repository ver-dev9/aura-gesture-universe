// Tiny synthesized sound kit (no audio files needed).
let ctx: AudioContext | null = null;
let enabled = true;
export const setSfx = (on: boolean) => (enabled = on);
const ac = () => (ctx ??= new AudioContext());

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.08, slideTo?: number) {
  if (!enabled) return;
  const a = ac();
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, a.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
  g.gain.setValueAtTime(vol, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination);
  o.start();
  o.stop(a.currentTime + dur);
}

function noise(dur: number, vol = 0.15, lp = 1200) {
  if (!enabled) return;
  const a = ac();
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource();
  s.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(lp, a.currentTime);
  f.frequency.exponentialRampToValueAtTime(80, a.currentTime + dur);
  const g = a.createGain();
  g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination);
  s.start();
}

export const sfx = {
  blip: () => tone(1400, 0.08, 'sine', 0.05),
  lock: () => { tone(880, 0.07, 'square', 0.03); setTimeout(() => tone(1320, 0.09, 'square', 0.03), 70); },
  boot: () => { [440, 660, 880, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.05), i * 110)); },
  charge: () => tone(120, 0.6, 'sawtooth', 0.04, 900),
  bang: () => { noise(1.4, 0.35, 2500); tone(60, 1.0, 'sine', 0.25, 30); },
  repulsor: () => { tone(1800, 0.25, 'sawtooth', 0.05, 200); noise(0.3, 0.15, 4000); },
  heart: () => { tone(70, 0.18, 'sine', 0.25); setTimeout(() => tone(60, 0.2, 'sine', 0.2), 180); },
  whoosh: () => noise(0.7, 0.2, 1800),
};
