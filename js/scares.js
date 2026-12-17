// Tam üç yazılı korku olayı. Çağıran taraf seenScares bayrağını animasyondan ÖNCE kaydeder.
// Katman pointer-events:none ve aria-hidden'dır; hiçbir düğmeyi veya bulmacayı kilitlemez.
import * as audio from './audio.js';

let timers = [];
let active = false;

function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

export function cancelScares() {
  timers.forEach(clearTimeout);
  timers = [];
  active = false;
  const layer = document.getElementById('scare-layer');
  if (layer) { layer.replaceChildren(); layer.className = 'scare-layer'; }
}

function shadowImg(cls) {
  const img = document.createElement('img');
  img.src = 'images/faceless-shadow.svg';
  img.alt = '';
  img.className = 'scare-shadow ' + cls;
  return img;
}

// opts: { fear: 'standard'|'low', reducedMotion: bool }
// Döner: 'played' | 'skipped'
export function playScare(id, opts) {
  // Sekme odakta değilse oynatma; tamamlandı sayılır, dönüşte gecikmeli oynamaz.
  if (document.hidden || !document.hasFocus()) return 'skipped';
  if (active) cancelScares(); // Aynı anda iki overlay olmaz.
  const layer = document.getElementById('scare-layer');
  if (!layer) return 'skipped';
  active = true;
  const low = opts.fear === 'low';
  const rm = !!opts.reducedMotion;
  layer.className = 'scare-layer ' + (low ? 'is-low' : 'is-standard') + (rm ? ' is-rm' : '');

  let total = 0;
  if (id === 'kinali') {
    const img = shadowImg('at-kinali');
    layer.append(img);
    if (low) { total = 5200; }
    else { total = 700; audio.metal(); }
    requestAnimationFrame(() => img.classList.add('show'));
  } else if (id === 'heybeli') {
    const img = shadowImg('at-heybeli' + (low || rm ? '' : ' approach'));
    layer.append(img);
    if (low) { total = 5200; }
    else { total = 650; }
    requestAnimationFrame(() => img.classList.add('show'));
  } else if (id === 'buyuk') {
    const tags = document.createElement('div');
    tags.className = 'scare-tags';
    for (let i = 0; i < 28; i++) {
      const t = document.createElement('span');
      t.style.left = (8 + ((i * 37) % 86)) + '%';
      t.style.top = (2 + ((i * 53) % 30)) + '%';
      t.style.setProperty('--d', (0.4 + ((i * 7) % 5) / 10).toFixed(2));
      tags.append(t);
    }
    layer.append(tags);
    requestAnimationFrame(() => tags.classList.add('turn'));
    if (low) {
      total = 4200;
    } else {
      total = 1400;
      audio.horn(true);
      later(() => {
        const img = shadowImg('at-buyuk');
        layer.append(img);
        img.classList.add('show', 'cut');
        later(() => img.remove(), 700);
      }, 350);
    }
  } else {
    active = false;
    return 'skipped';
  }
  later(() => cancelScares(), total);
  return 'played';
}
