// Sonidos originales generados en el navegador (Web Audio), sin archivos externos.
let ctx = null;
let muted = false;
try { muted = localStorage.getItem("wa-muted") === "1"; } catch (e) { /* sin almacenamiento */ }

function ac() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  } catch (e) {
    return null;
  }
}

export function isMuted() { return muted; }
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem("wa-muted", m ? "1" : "0"); } catch (e) { /* nada */ }
}

function tone(c, { freq, end, type = "sine", start = 0, dur = 0.4, vol = 0.2, attack = 0.01 }) {
  const t0 = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (end) o.frequency.exponentialRampToValueAtTime(end, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function noise(c, { start = 0, dur = 0.3, vol = 0.2, from = 800, to = 3000, q = 1.2 }) {
  const t0 = c.currentTime + start;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t0);
  f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

// Amanecer: acorde que sube suave, como un gallo de campanas
export function playTurnStart() {
  const c = ac();
  if (!c) return;
  [[392, 0], [494, 0.12], [587, 0.24], [784, 0.38]].forEach(([f, s]) =>
    tone(c, { freq: f, start: s, dur: 1.4, vol: 0.12, attack: 0.08, type: "triangle" }));
  tone(c, { freq: 1568, start: 0.5, dur: 1.2, vol: 0.04, attack: 0.2 });
  noise(c, { start: 0, dur: 1.2, vol: 0.03, from: 300, to: 2500, q: 0.6 });
}

// Esbirro que cae en la mesa: golpe grave de madera
export function playMinionDrop() {
  const c = ac();
  if (!c) return;
  tone(c, { freq: 140, end: 55, dur: 0.35, vol: 0.35, type: "sine" });
  noise(c, { dur: 0.18, vol: 0.12, from: 400, to: 150, q: 0.8 });
}

// Carta jugada (hechizo/arma): destello
export function playCardCast() {
  const c = ac();
  if (!c) return;
  tone(c, { freq: 660, end: 1320, dur: 0.35, vol: 0.08, type: "triangle" });
  noise(c, { dur: 0.35, vol: 0.05, from: 2000, to: 6000, q: 2 });
}

// Ataque: silbido y golpe
export function playAttack() {
  const c = ac();
  if (!c) return;
  noise(c, { dur: 0.28, vol: 0.18, from: 500, to: 2600, q: 1.5 });
  tone(c, { freq: 180, end: 60, start: 0.25, dur: 0.3, vol: 0.35, type: "square" });
  noise(c, { start: 0.25, dur: 0.2, vol: 0.2, from: 1200, to: 200, q: 0.7 });
}
