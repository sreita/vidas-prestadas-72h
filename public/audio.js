// Efectos de sonido sintetizados con Web Audio (sin archivos externos).
let ctx = null;
let master = null;
export const sound = { on: true, voiceActive: false };

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
export function unlockAudio() { ac(); }

function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function tone(freq, dur, type = "sine", peak = 0.2, when = 0, attack = 0.005) {
  const c = ac(); if (!c || !sound.on) return;
  const t = c.currentTime + when;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  env(g, t, attack, peak, dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + attack + dur + 0.05);
  return o;
}
function noise(dur, peak = 0.15, when = 0, hp = 2000) {
  const c = ac(); if (!c || !sound.on) return;
  const t = c.currentTime + when;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = "highpass"; f.frequency.value = hp;
  const g = c.createGain(); g.gain.setValueAtTime(peak, t);
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}

export const sfx = {
  key() { if (sound.voiceActive) return; noise(0.025, 0.09 + Math.random() * 0.05, 0, 2500 + Math.random() * 1500); tone(180 + Math.random() * 60, 0.02, "square", 0.015); },
  click() { tone(880, 0.05, "triangle", 0.08); },
  hover() { tone(1320, 0.03, "sine", 0.025); },
  chime() { tone(784, 0.35, "sine", 0.12); tone(1175, 0.45, "sine", 0.08, 0.09); },
  coin() { tone(988, 0.08, "square", 0.06); tone(1319, 0.25, "square", 0.05, 0.07); },
  error() { tone(220, 0.18, "sawtooth", 0.06); tone(180, 0.25, "sawtooth", 0.05, 0.12); },
  clank() {
    [523, 787, 1243, 1889, 2611].forEach((f, i) => tone(f, 0.6 - i * 0.08, "sine", 0.07, 0, 0.002));
    noise(0.08, 0.25, 0, 900); tone(90, 0.25, "triangle", 0.18);
  },
  dice() { for (let i = 0; i < 9; i++) noise(0.03, 0.12, i * 0.07, 1200 + i * 120); tone(660, 0.2, "triangle", 0.08, 0.68); },
  whoosh() { noise(0.45, 0.08, 0, 600); },
  notify() { tone(1046, 0.12, "sine", 0.1); tone(1568, 0.22, "sine", 0.08, 0.1); },
  heartbeat() { tone(60, 0.15, "sine", 0.35); tone(55, 0.18, "sine", 0.28, 0.22); },
  shatter() { for (let i = 0; i < 14; i++) tone(1500 + Math.random() * 3000, 0.3, "sine", 0.03, i * 0.02); noise(0.5, 0.3, 0, 2500); },
  swell() {
    const c = ac(); if (!c || !sound.on) return;
    const t = c.currentTime;
    [261.6, 329.6, 392, 523.3].forEach((f, i) => {
      const o = c.createOscillator(); const g = c.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 1.2 + i * 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 4);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 4.1);
    });
  }
};
