// Dört bulmacanın doğrulaması (saf fonksiyonlar) ve erişilebilir arayüzü.
// Yanlış deneme ceza, hak kaybı veya korku olayı başlatmaz.
import { PUZZLES } from './story.js';
import * as audio from './audio.js';

export const SOLUTIONS = {
  kinali: ['uzun', 'kisa', 'kisa'],
  burgaz: ['23.41', '23.44', '23.47'],
  heybeli: 'bati',
  buyuk: '2413'
};
export const BURGAZ_START = ['23.47', '23.41', '23.44'];
export const BURGAZ_CARDS = {
  '23.41': 'Gözcü kuleden denizde ışık gördü.',
  '23.44': 'Kırk kürek sesi iskeleye yaklaştı.',
  '23.47': 'Çan son kez çaldı, nöbet bitti.'
};
const DIRECTIONS = [
  { id: 'kuzey', label: 'KUZEY', place: 'Orman' },
  { id: 'dogu', label: 'DOĞU', place: 'Kule' },
  { id: 'guney', label: 'GÜNEY', place: 'Açık deniz' },
  { id: 'bati', label: 'BATI', place: 'Şehir (geldiğin yer)' }
];

export const checkKinali = (seq) => seq.length === 3 && seq.every((v, i) => v === SOLUTIONS.kinali[i]);
export const checkBurgaz = (order) => order.length === 3 && order.every((v, i) => v === SOLUTIONS.burgaz[i]);
export const checkHeybeli = (dir) => dir === SOLUTIONS.heybeli;
export const checkBuyuk = (code) => String(code) === SOLUTIONS.buyuk;

// Bulmaca içi geçici durum (diyalog kapanıp açılınca korunur, kayda yazılmaz).
const local = {
  kinali: { seq: [] },
  burgaz: { order: [...BURGAZ_START] },
  heybeli: { dir: 'kuzey' },
  buyuk: { code: '' },
  hints: { kinali: 0, burgaz: 0, heybeli: 0, buyuk: 0 }
};
export function resetPuzzleLocal() {
  local.kinali.seq = [];
  local.burgaz.order = [...BURGAZ_START];
  local.heybeli.dir = 'kuzey';
  local.buyuk.code = '';
  Object.keys(local.hints).forEach((k) => { local.hints[k] = 0; });
}

function el(tag, attrs = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== false && v !== null && v !== undefined) n.setAttribute(k, v === true ? '' : v);
  }
  children.flat().forEach((c) => c != null && n.append(c));
  return n;
}

function hintBlock(id) {
  const data = PUZZLES[id];
  const out = el('p', { class: 'hint-text', 'aria-live': 'polite' });
  const btn = el('button', { type: 'button', class: 'btn btn-ghost' });
  const sync = () => {
    const lvl = local.hints[id];
    out.textContent = lvl === 0 ? '' : lvl === 1 ? data.hint1 : data.hint2;
    btn.textContent = lvl === 0 ? 'İpucu' : lvl === 1 ? 'Çözümü göster' : 'İpucu açık';
    btn.disabled = lvl >= 2;
  };
  btn.addEventListener('click', () => { local.hints[id] = Math.min(2, local.hints[id] + 1); sync(); });
  sync();
  return el('div', { class: 'hint-row' }, btn, out);
}

// container içine bulmacayı çizer. ctx: { solved, onSolved(), focusFirst }
export function renderPuzzle(id, container, ctx) {
  const data = PUZZLES[id];
  container.replaceChildren();
  container.append(el('h2', { class: 'dlg-title', id: 'dlg-title', text: data.title }));
  if (ctx.solved) {
    container.append(el('p', { text: 'Bu kilit zaten açık. Kaydı aldın.' }));
    return;
  }
  container.append(el('p', { class: 'dlg-prompt', text: data.prompt }));
  const feedback = el('p', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
  const wrong = () => { feedback.textContent = data.wrong; feedback.classList.remove('ok'); ctx.onWrong?.(feedback); };
  const right = () => { feedback.textContent = 'Doğru.'; feedback.classList.add('ok'); audio.bell(true); ctx.onSolved(); };

  if (id === 'kinali') {
    const st = local.kinali;
    const slots = el('ol', { class: 'call-slots', 'aria-label': 'Çağrı yuvaları' });
    const drawSlots = () => {
      slots.replaceChildren(...[0, 1, 2].map((i) => {
        const v = st.seq[i];
        return el('li', { class: 'call-slot ' + (v ? 'is-' + v : 'is-empty') },
          el('span', { class: 'call-mark', 'aria-hidden': 'true' }),
          el('span', { class: 'call-label', text: `${i + 1}. ${v === 'uzun' ? 'UZUN' : v === 'kisa' ? 'KISA' : 'boş'}` }));
      }));
    };
    const press = (v) => {
      if (st.seq.length >= 3) st.seq = [];
      st.seq.push(v);
      audio.bell(v === 'uzun');
      drawSlots();
      if (st.seq.length === 3) {
        if (checkKinali(st.seq)) right(); else wrong();
      } else feedback.textContent = '';
    };
    drawSlots();
    container.append(slots,
      el('div', { class: 'btn-row' },
        el('button', { type: 'button', class: 'btn btn-key', 'data-first': true, onclick: () => press('uzun') }, 'UZUN'),
        el('button', { type: 'button', class: 'btn btn-key', onclick: () => press('kisa') }, 'KISA'),
        el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => { st.seq = []; drawSlots(); feedback.textContent = 'Sıfırlandı.'; } }, 'SIFIRLA')));
  }

  if (id === 'burgaz') {
    const st = local.burgaz;
    const list = el('ol', { class: 'card-list', 'aria-label': 'Kayıt kartları, yukarıdan aşağıya' });
    const draw = (focusKey) => {
      list.replaceChildren(...st.order.map((time, i) => {
        const up = el('button', { type: 'button', class: 'btn btn-small', 'aria-label': `${time} kartını yukarı taşı`, disabled: i === 0,
          onclick: () => move(i, -1, 'up') }, 'Yukarı');
        const down = el('button', { type: 'button', class: 'btn btn-small', 'aria-label': `${time} kartını aşağı taşı`, disabled: i === st.order.length - 1,
          onclick: () => move(i, 1, 'down') }, 'Aşağı');
        up.dataset.key = time + '-up'; down.dataset.key = time + '-down';
        return el('li', { class: 'record-card' },
          el('span', { class: 'record-pos', text: `${i + 1}.` }),
          el('span', { class: 'record-time', text: time }),
          el('span', { class: 'record-text', text: BURGAZ_CARDS[time] }),
          el('span', { class: 'record-moves' }, up, down));
      }));
      if (focusKey) {
        let b = list.querySelector(`[data-key="${focusKey}"]`);
        if (b && b.disabled) b = list.querySelector(`[data-key="${focusKey.replace(/-(up|down)$/, (m) => (m === '-up' ? '-down' : '-up'))}"]`);
        if (b) b.focus();
      }
    };
    const move = (i, d, dir) => {
      const j = i + d;
      if (j < 0 || j >= st.order.length) return;
      const time = st.order[i];
      [st.order[i], st.order[j]] = [st.order[j], st.order[i]];
      feedback.textContent = `${time} kartı ${j + 1}. sıraya taşındı.`;
      draw(time + '-' + dir);
    };
    draw();
    container.append(list,
      el('div', { class: 'btn-row' },
        el('button', { type: 'button', class: 'btn btn-primary', 'data-first': true, onclick: () => (checkBurgaz(st.order) ? right() : wrong()) }, 'Onayla')));
  }

  if (id === 'heybeli') {
    const st = local.heybeli;
    const sketch = el('div', { class: 'sketch', role: 'group', 'aria-label': 'Kroki' },
      ...DIRECTIONS.map((d) => el('div', { class: 'sketch-cell sketch-' + d.id }, el('strong', { text: d.label }), el('span', { text: d.place }))),
      el('div', { class: 'sketch-cell sketch-center', 'aria-hidden': 'true' }));
    const btns = el('div', { class: 'btn-row compass-row', role: 'group', 'aria-label': 'Pusula yönü' });
    const status = el('p', { class: 'compass-status' });
    const draw = () => {
      btns.replaceChildren(...DIRECTIONS.map((d) => el('button', {
        type: 'button', class: 'btn btn-key' + (st.dir === d.id ? ' is-selected' : ''), 'aria-pressed': String(st.dir === d.id),
        onclick: (e) => { st.dir = d.id; draw(); btns.querySelector(`[data-dir="${d.id}"]`).focus(); feedback.textContent = ''; }, 'data-dir': d.id
      }, d.label)));
      status.textContent = 'Seçili yön: ' + DIRECTIONS.find((d) => d.id === st.dir).label;
    };
    draw();
    container.append(sketch, btns, status,
      el('div', { class: 'btn-row' },
        el('button', { type: 'button', class: 'btn btn-primary', 'data-first': true, onclick: () => (checkHeybeli(st.dir) ? right() : wrong()) }, 'ONAYLA')));
  }

  if (id === 'buyuk') {
    const st = local.buyuk;
    const input = el('input', { id: 'code-input', class: 'code-input', type: 'text', inputmode: 'numeric', pattern: '[0-9]*',
      maxlength: '4', autocomplete: 'off', 'aria-describedby': 'code-help', 'data-first': true });
    input.value = st.code;
    input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 4); st.code = input.value; });
    const form = el('form', { class: 'code-form', novalidate: true },
      el('label', { for: 'code-input', text: 'Dört haneli kod' }), input,
      el('button', { type: 'submit', class: 'btn btn-primary' }, 'Kilidi aç'),
      el('p', { id: 'code-help', class: 'small', text: 'Sadece rakam. Yanlış denemede hak kaybı yok.' }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (st.code.length !== 4) { feedback.textContent = 'Dört rakam gir.'; return; }
      if (checkBuyuk(st.code)) right(); else wrong();
    });
    container.append(form);
  }

  container.append(feedback, hintBlock(id));
}
