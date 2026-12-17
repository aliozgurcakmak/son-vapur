// Prosedürel dokular: hepsi tarayıcıda canvas ile çizilir, dosya indirilmez.
import * as THREE from './vendor/three.module.min.js';

const cache = new Map();

function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function make(key, size, draw, { repeat = [1, 1], color = true } = {}) {
  let base = cache.get(key);
  if (!base) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d'), size);
    base = new THREE.CanvasTexture(c);
    base.wrapS = base.wrapT = THREE.RepeatWrapping;
    base.anisotropy = 4;
    if (color) base.colorSpace = THREE.SRGBColorSpace;
    cache.set(key, base);
  }
  const t = base.clone();
  t.repeat.set(repeat[0], repeat[1]);
  t.needsUpdate = true;
  return t;
}

const hex = (n) => '#' + n.toString(16).padStart(6, '0');
function shade(n, f) {
  const r = Math.min(255, Math.max(0, ((n >> 16) & 255) * f)), g = Math.min(255, Math.max(0, ((n >> 8) & 255) * f)), b = Math.min(255, Math.max(0, (n & 255) * f));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

// Islak ahşap döşeme / iskele tahtası
export function planks(base = 0x3a2a1c, repeat = [1, 1], seed = 1) {
  return make('planks' + base + seed, 512, (g, S) => {
    const r = rng(seed);
    const rows = 8, h = S / rows;
    for (let i = 0; i < rows; i++) {
      let x = -r() * 200;
      while (x < S) {
        const w = 160 + r() * 220;
        g.fillStyle = shade(base, 0.75 + r() * 0.5);
        g.fillRect(x, i * h, w, h);
        // damar
        g.strokeStyle = shade(base, 0.55);
        g.globalAlpha = 0.35;
        for (let k = 0; k < 6; k++) {
          g.beginPath();
          const y = i * h + r() * h;
          g.moveTo(x, y);
          g.bezierCurveTo(x + w * 0.3, y + (r() - 0.5) * 8, x + w * 0.7, y + (r() - 0.5) * 8, x + w, y + (r() - 0.5) * 6);
          g.lineWidth = 0.6 + r();
          g.stroke();
        }
        // budak
        if (r() < 0.25) { g.fillStyle = shade(base, 0.4); g.beginPath(); g.ellipse(x + r() * w, i * h + h / 2, 6 + r() * 6, 3 + r() * 2, 0, 0, Math.PI * 2); g.fill(); }
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(0,0,0,.65)';
        g.fillRect(x, i * h, 2, h);
        x += w;
      }
      g.fillStyle = 'rgba(0,0,0,.7)';
      g.fillRect(0, i * h, S, 3);
    }
    // ıslaklık lekeleri
    for (let k = 0; k < 18; k++) {
      const gr = g.createRadialGradient(r() * S, r() * S, 0, r() * S, r() * S, 40 + r() * 80);
      gr.addColorStop(0, 'rgba(10,20,25,.25)'); gr.addColorStop(1, 'rgba(10,20,25,0)');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
    }
  }, { repeat });
}

// Dikey lambri duvar
export function boards(base = 0x2a2017, repeat = [1, 1], seed = 2) {
  return make('boards' + base + seed, 512, (g, S) => {
    const r = rng(seed);
    const n = 10, w = S / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = shade(base, 0.8 + r() * 0.4);
      g.fillRect(i * w, 0, w, S);
      g.globalAlpha = 0.25; g.strokeStyle = shade(base, 0.5);
      for (let k = 0; k < 5; k++) { g.beginPath(); const x = i * w + r() * w; g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 10, S); g.stroke(); }
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(i * w, 0, 3, S);
      g.fillStyle = 'rgba(255,240,210,.05)'; g.fillRect(i * w + 3, 0, 2, S);
    }
    // alt kısımda nem
    const gr = g.createLinearGradient(0, S * 0.7, 0, S);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.45)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  }, { repeat });
}

// Paslı metal / boyalı sac
export function rust(base = 0x5b2e27, repeat = [1, 1], seed = 3) {
  return make('rust' + base + seed, 512, (g, S) => {
    const r = rng(seed);
    g.fillStyle = shade(base, 1); g.fillRect(0, 0, S, S);
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(138,68,59,.35)' : 'rgba(30,14,10,.3)';
      const s = 1 + r() * 6; g.fillRect(r() * S, r() * S, s, s);
    }
    // akıntılar
    for (let i = 0; i < 40; i++) {
      const x = r() * S, y = r() * S * 0.6, len = 60 + r() * 220;
      const gr = g.createLinearGradient(0, y, 0, y + len);
      gr.addColorStop(0, 'rgba(120,52,38,.6)'); gr.addColorStop(1, 'rgba(120,52,38,0)');
      g.fillStyle = gr; g.fillRect(x, y, 2 + r() * 5, len);
    }
    // oluk çizgileri
    g.fillStyle = 'rgba(0,0,0,.25)';
    for (let x = 0; x < S; x += 32) g.fillRect(x, 0, 3, S);
  }, { repeat });
}

// Taş/kaldırım zemin
export function cobbles(base = 0x2a2622, repeat = [1, 1], seed = 4) {
  return make('cobbles' + base + seed, 512, (g, S) => {
    const r = rng(seed);
    g.fillStyle = '#0d0c0b'; g.fillRect(0, 0, S, S);
    const rows = 12, h = S / rows;
    for (let i = 0; i < rows; i++) {
      let x = (i % 2) * -20;
      while (x < S) {
        const w = 30 + r() * 26;
        g.fillStyle = shade(base, 0.7 + r() * 0.6);
        g.beginPath();
        g.roundRect ? g.roundRect(x + 2, i * h + 2, w - 4, h - 4, 7) : g.rect(x + 2, i * h + 2, w - 4, h - 4);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(x + 4, i * h + 4, w - 10, 3);
        x += w;
      }
    }
    for (let k = 0; k < 14; k++) {
      const cx = r() * S, cy = r() * S;
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 30 + r() * 60);
      gr.addColorStop(0, 'rgba(120,150,160,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
    }
  }, { repeat });
}

// Kâğıt (hafif lekeli)
export function paper(repeat = [1, 1], lines = 0, seed = 5) {
  return make('paper' + lines + seed, 256, (g, S) => {
    const r = rng(seed);
    g.fillStyle = '#e7dcc4'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(120,100,70,${r() * 0.08})`; g.fillRect(r() * S, r() * S, 2, 2); }
    if (lines) {
      g.strokeStyle = 'rgba(70,60,45,.55)'; g.lineWidth = 2;
      for (let i = 0; i < lines; i++) { const y = 30 + i * ((S - 50) / lines); g.beginPath(); g.moveTo(24, y); g.lineTo(24 + (S - 60) * (0.5 + r() * 0.5), y + (r() - 0.5) * 3); g.stroke(); }
    }
    const gr = g.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S * 0.75);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(90,70,40,.35)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  }, { repeat });
}

// Deniz için normal haritası (dalgacık)
export function waterNormal() {
  return make('waterN', 256, (g, S) => {
    const img = g.createImageData(S, S);
    const h = (x, y) => Math.sin(x * 0.11) * 0.6 + Math.sin(y * 0.07 + x * 0.03) * 0.8 + Math.sin((x + y) * 0.19) * 0.35 + Math.sin(x * 0.31 - y * 0.23) * 0.2;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1);
      const nx = -dx * 0.5, ny = -dy * 0.5, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      const i = (y * S + x) * 4;
      img.data[i] = (nx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i + 2] = (nz / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, { repeat: [40, 40], color: false });
}

// Işık halesi (sprite)
export function halo() {
  return make('halo', 128, (g, S) => {
    const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, 'rgba(255,230,180,1)'); gr.addColorStop(0.15, 'rgba(255,210,150,.55)');
    gr.addColorStop(0.45, 'rgba(200,155,94,.12)'); gr.addColorStop(1, 'rgba(200,155,94,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  });
}

// Sis bulutu (sprite)
export function mist() {
  return make('mist', 128, (g, S) => {
    const r = rng(9);
    for (let i = 0; i < 26; i++) {
      const x = S * 0.2 + r() * S * 0.6, y = S * 0.3 + r() * S * 0.4, rad = 12 + r() * 30;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(170,190,195,.16)'); gr.addColorStop(1, 'rgba(170,190,195,0)');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
    }
  });
}

// Gökyüzü: dikey degrade + yıldızlar + ay (iç yüzü görünen küre için)
export function sky(variant = 'night') {
  return make('sky' + variant, 1024, (g, S) => {
    const r = rng(17);
    const gr = g.createLinearGradient(0, 0, 0, S);
    if (variant === 'dawn') {
      gr.addColorStop(0, '#04090e'); gr.addColorStop(0.38, '#0d1d27'); gr.addColorStop(0.47, '#3a4a4c'); gr.addColorStop(0.495, '#c89b5e'); gr.addColorStop(0.505, '#2b3c42'); gr.addColorStop(1, '#05090c');
    } else {
      gr.addColorStop(0, '#02060a'); gr.addColorStop(0.35, '#071420'); gr.addColorStop(0.48, '#142c38'); gr.addColorStop(0.5, '#1b343c'); gr.addColorStop(1, '#03080c');
    }
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 380; i++) { const y = r() * S * 0.42; g.fillStyle = `rgba(230,225,210,${0.15 + r() * 0.6 * (1 - y / (S * 0.45))})`; g.fillRect(r() * S, y, r() < 0.1 ? 2 : 1, r() < 0.1 ? 2 : 1); }
    // bulut bantları
    for (let i = 0; i < 40; i++) {
      const x = r() * S, y = S * (0.2 + r() * 0.26), w = 80 + r() * 260, h = 6 + r() * 16;
      const cg = g.createRadialGradient(x, y, 0, x, y, w);
      cg.addColorStop(0, 'rgba(60,85,95,.18)'); cg.addColorStop(1, 'rgba(60,85,95,0)');
      g.save(); g.translate(x, y); g.scale(1, h / w); g.translate(-x, -y); g.fillStyle = cg; g.fillRect(x - w, y - w, w * 2, w * 2); g.restore();
    }
  });
}

// Solmuş, sararmış eski fotoğraf: yüzsüz siluetler (gerçek kişi değil). kind: 0 sıra, 1 iskele, 2 tek figür
export function oldPhoto(seed = 1, kind = 0, count = 7) {
  return make(`photo-${seed}-${kind}-${count}`, 256, (g, s) => {
    const r = rng(seed * 97 + kind);
    const h = s * 0.78;
    g.fillStyle = '#2a2116'; g.fillRect(0, 0, s, s);
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#b9a37a'); grd.addColorStop(1, '#6f5c3e');
    g.fillStyle = grd; g.fillRect(8, 8, s - 16, h - 16);
    // ufuk ve iskele
    g.fillStyle = 'rgba(60,46,30,.55)'; g.fillRect(8, h * 0.58, s - 16, h * 0.42 - 8);
    if (kind === 1) { g.fillStyle = 'rgba(40,30,20,.7)'; g.fillRect(8, h * 0.68, s - 16, 10); for (let x = 20; x < s - 16; x += 26) g.fillRect(x, h * 0.68, 4, h * 0.25); }
    // siluetler
    const n = kind === 2 ? 1 : count;
    const sp = (s - 40) / n;
    for (let i = 0; i < n; i++) {
      const x = kind === 2 ? s / 2 : 24 + sp * (i + 0.5), base = h * (kind === 2 ? 0.92 : 0.86), tall = kind === 2 ? h * 0.62 : h * (0.36 + r() * 0.05);
      g.fillStyle = `rgba(28,20,12,${0.75 + r() * 0.2})`;
      g.beginPath(); g.ellipse(x, base - tall + tall * 0.09, tall * 0.075, tall * 0.095, 0, 0, Math.PI * 2); g.fill(); // baş
      g.beginPath(); g.moveTo(x - tall * 0.11, base - tall * 0.8); g.lineTo(x + tall * 0.11, base - tall * 0.8); g.lineTo(x + tall * 0.15, base); g.lineTo(x - tall * 0.15, base); g.fill();
      g.beginPath(); g.moveTo(x - tall * 0.08, base - tall + tall * 0.05); g.lineTo(x, base - tall - tall * 0.04); g.lineTo(x + tall * 0.08, base - tall + tall * 0.05); g.fill(); // miğfer ucu
      if (kind !== 2 && i === n - 1) { g.fillStyle = 'rgba(240,235,220,.9)'; g.fillRect(x - tall * 0.04, base - tall + tall * 0.08, 2, 2); g.fillRect(x + tall * 0.02, base - tall + tall * 0.08, 2, 2); }
      if (kind === 2) { g.fillStyle = 'rgba(245,240,225,.95)'; g.beginPath(); g.arc(x - 6, base - tall + tall * 0.09, 2.2, 0, 7); g.arc(x + 6, base - tall + tall * 0.09, 2.2, 0, 7); g.fill(); }
    }
    // çizikler, lekeler, kazınmış yüzler
    g.strokeStyle = 'rgba(235,225,200,.5)'; g.lineWidth = 1;
    for (let i = 0; i < 14; i++) { g.beginPath(); const x = 8 + r() * (s - 16); g.moveTo(x, 8); g.lineTo(x + (r() - 0.5) * 20, h - 8); g.stroke(); }
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(70,45,20,${0.2 + r() * 0.3})`; g.beginPath(); g.arc(8 + r() * (s - 16), 8 + r() * (h - 16), 6 + r() * 22, 0, 7); g.fill(); }
    const vg = g.createRadialGradient(s / 2, h / 2, h * 0.2, s / 2, h / 2, h * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,10,0,.7)');
    g.fillStyle = vg; g.fillRect(8, 8, s - 16, h - 16);
    // alt yazı
    g.fillStyle = '#d9cdb1'; g.font = 'italic 15px serif'; g.textAlign = 'center';
    g.fillText(['Kırk nöbetçi — tarih yok', 'İskele, son sefer', 'Kaptan'][kind], s / 2, h + 26);
    g.font = '11px serif'; g.fillText(['silinmiş: ' + (40 - count), 'yolcu sayısı: ?', 'kimse hatırlamıyor'][kind], s / 2, h + 44);
  });
}
