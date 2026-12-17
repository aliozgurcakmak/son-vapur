// Özgün, düşük seviyeli Web Audio sesleri. Kullanıcı açıkça "Sesi aç" demeden
// AudioContext oluşturulmaz. Bütün çıkış bir master gain ve kompresörden geçer.
const MASTER_MAX = 0.22;

let ctx = null;
let master = null;
let drone = null;      // { nodes: [], gain }
let enabled = false;
let paused = false;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -24;
  comp.ratio.value = 6;
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(comp).connect(ctx.destination);
  return ctx;
}

function startDrone() {
  if (!ctx || drone) return; // Tek drone: düğümler üst üste binmez.
  const gain = ctx.createGain();
  gain.gain.value = 0;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 180;
  const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 46;
  const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 46.6;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.12;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 40;
  lfo.connect(lfoGain).connect(lp.frequency);
  o1.connect(lp); o2.connect(lp); lp.connect(gain).connect(master);
  [o1, o2, lfo].forEach((o) => o.start());
  gain.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 3);
  drone = { nodes: [o1, o2, lfo], gain };
}

function fadeMaster(to, secs = 1.2) {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(master.gain.value, t);
  master.gain.linearRampToValueAtTime(Math.min(to, MASTER_MAX), t + secs);
}

export function isEnabled() { return enabled; }

export async function setEnabled(on) {
  enabled = !!on;
  if (enabled) {
    if (!ensureContext()) return false;
    if (ctx.state === 'suspended' && !paused && !document.hidden) await ctx.resume();
    startDrone();
    if (!paused && !document.hidden) fadeMaster(MASTER_MAX);
  } else if (ctx) {
    fadeMaster(0, 0.6);
    setTimeout(() => { if (!enabled && ctx && ctx.state === 'running') ctx.suspend(); }, 700);
  }
  return enabled;
}

export function setPaused(p) {
  paused = !!p;
  if (!ctx || !enabled) return;
  if (paused) {
    fadeMaster(0, 0.4);
    setTimeout(() => { if (paused && ctx.state === 'running') ctx.suspend(); }, 450);
  } else if (!document.hidden) {
    ctx.resume().then(() => fadeMaster(MASTER_MAX));
  }
}

document.addEventListener('visibilitychange', () => {
  if (!ctx || !enabled) return;
  if (document.hidden) ctx.suspend();
  else if (!paused) ctx.resume().then(() => fadeMaster(MASTER_MAX));
});

function canPlay() {
  return enabled && ctx && master && ctx.state === 'running' && !paused && !document.hidden;
}

function env(node, peak, attack, decay) {
  const t = ctx.currentTime;
  node.gain.setValueAtTime(0, t);
  node.gain.linearRampToValueAtTime(peak, t + attack);
  node.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

// Hafif zil (Kınalıada düğmeleri, doğru cevaplar).
export function bell(long = false) {
  if (!canPlay()) return;
  const g = ctx.createGain();
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = long ? 523 : 784;
  const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = (long ? 523 : 784) * 2.76;
  const g2 = ctx.createGain(); g2.gain.value = 0.25;
  o.connect(g); o2.connect(g2).connect(g); g.connect(master);
  env(g, 0.5, 0.01, long ? 1.4 : 0.5);
  o.start(); o2.start();
  const stop = ctx.currentTime + (long ? 1.6 : 0.7);
  o.stop(stop); o2.stop(stop);
}

// Yumuşatılmış vapur düdüğü.
export function horn(soft = true) {
  if (!canPlay()) return;
  const g = ctx.createGain();
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600;
  const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 138;
  const o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = 207;
  o.connect(lp); o2.connect(lp); lp.connect(g).connect(master);
  const t = ctx.currentTime;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(soft ? 0.25 : 0.35, t + 0.4);
  g.gain.linearRampToValueAtTime(0, t + 1.8);
  o.start(); o2.start(); o.stop(t + 2); o2.stop(t + 2);
}

// Kısa, sınırlandırılmış metal sesi (korku olayı 1).
export function metal() {
  if (!canPlay()) return;
  const len = Math.floor(ctx.sampleRate * 0.35);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 8;
  const g = ctx.createGain();
  src.connect(bp).connect(g).connect(master);
  env(g, 0.6, 0.005, 0.32);
  src.start();
}

// Saat tıkı (Burgazada).
export function tick() {
  if (!canPlay()) return;
  const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 1400;
  const g = ctx.createGain();
  o.connect(g).connect(master);
  env(g, 0.15, 0.002, 0.06);
  o.start(); o.stop(ctx.currentTime + 0.1);
}

// ---------- Adım, yağmur ve fısıltı ----------
let noiseBuf = null;
function noise() {
  if (noiseBuf) return noiseBuf;
  const len = ctx.sampleRate * 2;
  noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

// Ayak sesi: ahşapta tok, taşta kuru; ıslaksa hafif şıpırtı.
export function step(surface = 'stone', run = 0, wet = false) {
  if (!canPlay()) return;
  const src = ctx.createBufferSource(); src.buffer = noise();
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = surface === 'wood' ? 260 + Math.random() * 60 : 900 + Math.random() * 300;
  f.Q.value = surface === 'wood' ? 3 : 1.2;
  const g = ctx.createGain();
  src.connect(f).connect(g).connect(master);
  env(g, (surface === 'wood' ? 0.55 : 0.32) * (0.8 + run * 0.4), 0.004, surface === 'wood' ? 0.12 : 0.08);
  src.start(0, Math.random()); src.stop(ctx.currentTime + 0.2);
  if (surface === 'wood') { // tahta gıcırtı gövdesi
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 95 + Math.random() * 20;
    const og = ctx.createGain(); o.connect(og).connect(master); env(og, 0.18, 0.003, 0.09); o.start(); o.stop(ctx.currentTime + 0.12);
  }
  if (wet) {
    const s2 = ctx.createBufferSource(); s2.buffer = noise();
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3500;
    const g2 = ctx.createGain(); s2.connect(hp).connect(g2).connect(master);
    env(g2, 0.12, 0.01, 0.14); s2.start(0, Math.random()); s2.stop(ctx.currentTime + 0.2);
  }
}

let rain = null;
// Yağmur ambiyansı (tek döngü; açık alanda duyulur)
export function setRain(level = 0) {
  if (!ctx || !enabled) return;
  if (!rain) {
    const src = ctx.createBufferSource(); src.buffer = noise(); src.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(hp).connect(lp).connect(g).connect(master); src.start();
    rain = { g, lp };
  }
  const t = ctx.currentTime;
  rain.g.gain.cancelScheduledValues(t);
  rain.g.gain.setValueAtTime(rain.g.gain.value, t);
  rain.g.gain.linearRampToValueAtTime(level * 0.16, t + 1.2);
  rain.lp.frequency.setTargetAtTime(level > 0.6 ? 7000 : 1800, t, 0.4); // içeride boğuk
}

// Gişe görevlisinin anlaşılmaz, kısık mırıltısı (metin her zaman yazılı)
export function murmur(seconds = 1.6) {
  if (!canPlay()) return;
  const t0 = ctx.currentTime;
  const n = Math.max(3, Math.round(seconds * 4));
  for (let i = 0; i < n; i++) {
    const t = t0 + i * (seconds / n) + Math.random() * 0.05;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(92 + Math.random() * 28, t);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 380 + Math.random() * 420; bp.Q.value = 5;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(bp).connect(g).connect(master); o.start(t); o.stop(t + 0.25);
  }
}

// Jumpscare çığlığı: sınırlı süre, master kompresörden geçer
export function scream() {
  if (!canPlay()) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = noise();
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(2400, t); bp.frequency.exponentialRampToValueAtTime(600, t + 0.8); bp.Q.value = 1.5;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
  src.connect(bp).connect(g).connect(master); src.start(t); src.stop(t + 1);
  [220, 233, 311].forEach((f, i) => {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 2, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.9);
    const og = ctx.createGain(); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(0.18, t + 0.02 + i * 0.01); og.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    o.connect(og).connect(master); o.start(t); o.stop(t + 1);
  });
}
// Fark edilme: kısa, tiz fısıltı-çığlık
export function shriek() {
  if (!canPlay()) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(1500, t + 0.35);
  const src = ctx.createBufferSource(); src.buffer = noise();
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
  o.connect(g); src.connect(hp).connect(g); g.connect(master); o.start(t); o.stop(t + 0.7); src.start(t); src.stop(t + 0.7);
}
// Kalp atışı (tehlike yaklaştıkça)
export function heartbeat(level = 0.5) {
  if (!canPlay()) return;
  [0, 0.16].forEach((dt, i) => {
    const t = ctx.currentTime + dt;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(58, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.12);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((i ? 0.35 : 0.55) * (0.4 + level * 0.6), t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g).connect(master); o.start(t); o.stop(t + 0.2);
  });
}

// ---------- v5 korku sesleri ----------
// Ani gerilim vuruşu (beliren figür): uyumsuz yaylı küme + alçak darbe
export function sting(power = 1) {
  if (!canPlay()) return;
  const t = ctx.currentTime;
  [311, 329.6, 466, 493].forEach((f, i) => {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.03, t + 1.4);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07 * power, t + 0.03 + i * 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
    o.connect(lp).connect(g).connect(master); o.start(t); o.stop(t + 1.6);
  });
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(28, t + 0.6);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.7 * power, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
  o.connect(g).connect(master); o.start(t); o.stop(t + 0.8);
}
// Fısıltı: bant geçiren gürültü, sağ/sol kulakta gezinir
export function whisper(seconds = 2.2) {
  if (!canPlay()) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = noise();
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 6; bp.frequency.setValueAtTime(1800, t);
  const n = Math.round(seconds * 6);
  for (let i = 0; i < n; i++) bp.frequency.setValueAtTime(1200 + Math.random() * 2600, t + i / 6);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
  for (let i = 0; i < n; i++) g.gain.linearRampToValueAtTime(Math.random() < 0.3 ? 0.02 : 0.2, t + i / 6 + 0.08);
  g.gain.linearRampToValueAtTime(0, t + seconds);
  let out = g;
  if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.setValueAtTime(Math.random() < 0.5 ? -0.9 : 0.9, t); p.pan.linearRampToValueAtTime(Math.random() * 1.6 - 0.8, t + seconds); g.connect(p); out = p; }
  src.connect(bp).connect(g); out.connect(master); src.start(t, Math.random()); src.stop(t + seconds + 0.1);
}
// Gök gürültüsü (şimşekten sonra)
export function thunder() {
  if (!canPlay()) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = noise(); src.playbackRate.value = 0.35;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(120, t + 3);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9, t + 0.08); g.gain.linearRampToValueAtTime(0.5, t + 0.6); g.gain.exponentialRampToValueAtTime(0.001, t + 3.5);
  src.connect(lp).connect(g).connect(master); src.start(t); src.stop(t + 3.6);
}
// Lamba vızıltısı / cızırtısı
export function buzz(seconds = 1.5) {
  if (!canPlay()) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 100;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 2;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
  const n = Math.round(seconds * 14);
  for (let i = 0; i < n; i++) g.gain.setValueAtTime(Math.random() < 0.5 ? 0 : 0.08, t + i / 14);
  g.gain.setValueAtTime(0, t + seconds);
  o.connect(bp).connect(g).connect(master); o.start(t); o.stop(t + seconds + 0.05);
}
// Kovalama müziği: alçak darbeli nabız + tiz gerilim; seviye 0..1
let chaseBus = null;
export function setChase(level = 0) {
  if (!ctx || !enabled) return;
  if (!chaseBus) {
    const g = ctx.createGain(); g.gain.value = 0; g.connect(master);
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 55;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
    const pulse = ctx.createGain(); pulse.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 2.6;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.5; lfo.connect(lfoG).connect(pulse.gain);
    o1.connect(lp).connect(pulse).connect(g);
    const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 1244;
    const o3 = ctx.createOscillator(); o3.type = 'triangle'; o3.frequency.value = 1318;
    const hg = ctx.createGain(); hg.gain.value = 0.05; o2.connect(hg); o3.connect(hg); hg.connect(g);
    [o1, lfo, o2, o3].forEach((o) => o.start());
    chaseBus = { g, lfo };
  }
  const t = ctx.currentTime;
  chaseBus.g.gain.setTargetAtTime(Math.max(0, Math.min(1, level)) * 0.5, t, 0.35);
  chaseBus.lfo.frequency.setTargetAtTime(2 + level * 3, t, 0.5);
}
