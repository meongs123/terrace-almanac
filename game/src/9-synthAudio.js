// 9-synthAudio.js — tiny WebAudio synth, no audio files, no network.
// Every sound is a few oscillators: a pluck for planting, a patter for
// watering, a chime for harvest, coins for selling, a little fanfare for
// the festival. Audio starts only after the first user gesture (browser
// policy) and stays off until then.
export function createAudio() {
  let ctx = null;
  let enabled = true;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type = 'sine', when = 0, vol = 1) {
    if (!enabled) return;
    const ac = ensure();
    if (!ac) return;
    if (ac.state === 'suspended') void ac.resume();
    const t0 = ac.currentTime + when;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.9 * vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  // Short noise patter for watering: filtered noise bursts, no samples.
  function patter() {
    if (!enabled) return;
    const ac = ensure();
    if (!ac) return;
    if (ac.state === 'suspended') void ac.resume();
    for (let i = 0; i < 7; i++) {
      const t0 = ac.currentTime + i * 0.07;
      const len = 0.09;
      const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let j = 0; j < data.length; j++) data[j] = (Math.random() * 2 - 1) * (1 - j / data.length);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const f = ac.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 2400 + i * 160; f.Q.value = 1.2;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.5, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + len);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t0);
    }
  }

  const SCORES = {
    click: () => tone(660, 0.07, 'triangle'),
    plant: () => { tone(392, 0.12, 'triangle'); tone(523, 0.14, 'triangle', 0.06); },
    water: () => patter(),
    harvest: () => { tone(523, 0.1, 'sine'); tone(659, 0.1, 'sine', 0.07); tone(784, 0.16, 'sine', 0.14); },
    buy: () => { tone(880, 0.08, 'square', 0, 0.4); tone(1174, 0.12, 'square', 0.06, 0.4); },
    sell: () => { tone(1046, 0.08, 'triangle'); tone(1318, 0.08, 'triangle', 0.07); tone(1568, 0.14, 'triangle', 0.14); },
    day: () => { tone(330, 0.16, 'sine'); tone(415, 0.2, 'sine', 0.12); },
    deny: () => tone(180, 0.14, 'sawtooth', 0, 0.5),
    win: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.28, 'triangle', i * 0.11)); },
    lose: () => { [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'sine', i * 0.16)); },
  };

  return {
    play(name) {
      const fn = SCORES[name];
      if (fn) { try { fn(); } catch { /* audio is garnish, never fatal */ } }
    },
    setEnabled(v) { enabled = v; },
    isEnabled() { return enabled; },
    unlock() { ensure(); },
  };
}

const G = typeof globalThis !== 'undefined' ? globalThis : self;
G.TA = G.TA || {};
G.TA.synthAudio = { createAudio };
