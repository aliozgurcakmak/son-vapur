// SON VAPUR — oyun durumu, merkezi mutasyonlar ve render.
import {
  TITLE, ITEMS, ITEM_ORDER, ISLAND_ORDER, JOURNAL, JOURNAL_CATS, SALON_STAGES, SALON_HOTSPOTS,
  ISLANDS, FINAL, ENDINGS, UI, SCARE_TEXT, PUZZLES, ISKELE, NOTE_SCENES, NOTES_ENDING, PAPERS, BOOTH_TALK, HOWTO, DANGER, APOLOGY, CHAPTERS, WRONG, PROLOGUE
} from './story.js';
import { drawMinimap } from './minimap.js';
import { renderPuzzle, resetPuzzleLocal } from './puzzles.js';
import * as storage from './storage.js';
import * as audio from './audio.js';
import { playScare, cancelScares as cancelDomScares } from './scares.js';
import * as world from './world3d.js';

let mode3d = false;
function cancelScares() { cancelDomScares(); if (mode3d) world.cancelScare(); }

const $ = (id) => document.getElementById(id);
const systemReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// ---------- DURUM ----------
function defaultSettings() {
  return { fear: 'standard', sound: false, reducedMotion: systemReducedMotion.matches, quality: 'high' };
}

function freshState(settings) {
  return {
    schemaVersion: storage.SCHEMA_VERSION,
    sceneId: 'iskele',
    islandIndex: 0,          // tamamlanan ada sayısı (0–4)
    inventory: [],
    journalEntries: [],
    solvedPuzzles: [],
    inspectedClues: [],
    seenScares: [],
    placedEvidence: [],
    takenRewards: [],
    ending: null,
    settings: { ...settings }
  };
}

let settings = { ...defaultSettings(), ...(storage.loadSettings() || {}), sound: false };
let gameState = null;
// Kayda yazılmayan geçici arayüz durumu.
const ui = { message: [], screen: 'title', lastFocus: null, dialogOnClose: null, paused: false };

// ---------- MERKEZİ MUTASYONLAR ----------
function commit({ render: doRender = true } = {}) {
  if (gameState) {
    gameState.settings = { ...settings, sound: false }; // ses her açılışta kapalı başlar
    storage.saveGame(gameState);
  }
  storage.saveSettings({ ...settings, sound: false });
  if (doRender) render();
}

function addUnique(list, id) {
  if (list.includes(id)) return false;
  list.push(id);
  return true;
}

function addJournal(ids = []) {
  ids.forEach((id) => { if (JOURNAL[id]) addUnique(gameState.journalEntries, id); });
}

function addItem(id) {
  if (!ITEMS[id]) return false;
  return addUnique(gameState.inventory, id);
}

function nextIsland() {
  return ISLAND_ORDER[gameState.islandIndex] || null;
}

function isUnlocked(islandId) {
  const idx = ISLAND_ORDER.indexOf(islandId);
  if (idx < 0) return false;
  if (idx === 0) return gameState.inspectedClues.includes('salon:envelope');
  return gameState.takenRewards.includes(ISLAND_ORDER[idx - 1]);
}

function goTo(sceneId) {
  endTalk();
  cancelScares();
  closeDialog(false);
  if (ISLANDS[sceneId] && !isUnlocked(sceneId)) {
    ui.message = [gameState.islandIndex === 0 ? UI.needEnvelope : UI.travelLocked];
    render();
    return;
  }
  if (sceneId === 'final' && gameState.inventory.length < 4) return;
  const from = gameState.sceneId;
  if (mode3d && from !== sceneId) { showChapter(sceneId); startVoyage(from, sceneId); }
  ui.wrong = {};
  gameState.sceneId = sceneId;
  ui.message = [];
  const island = ISLANDS[sceneId];
  if (island && island.autoJournal) addJournal(island.autoJournal);
  commit();
  focusHeading();
  if (island || sceneId === 'final') audio.horn(true);
}

// Sahne değişiminde vapur ara sahnesi (yalnızca 3D; E / Esc / tıklama ile geçilir).
function voyageCaption(from, to) {
  if (to === 'salon' && from === 'iskele') return 'Rampa arkandan kalkıyor. Vapur iskeleden ayrılıyor; şehir ışıkları yağmurun arkasında küçülüyor.';
  if (ISLANDS[to] && from === 'salon') return `Vapur karanlık suyu yararak ilerliyor. Sıradaki iskele: ${ISLANDS[to].name}.`;
  if (to === 'final' && from === 'salon') return 'Vapur Büyükada\'ya geri dönüyor. Tepede, Aya Yorgi\'nin ışığı sisin içinde yanıp sönüyor.';
  return null;
}
function startVoyage(from, to) {
  const cap = voyageCaption(from, to);
  if (!cap) return;
  $('voyage-cap').hidden = false;
  $('voyage-text').textContent = cap;
  document.body.classList.add('in-voyage');
  world.playVoyage({ rm: isReducedMotion(), final: to === 'final', onDone: endVoyage });
}
function endVoyage() {
  $('voyage-cap').hidden = true;
  document.body.classList.remove('in-voyage');
  syncWorld();
  if (ui.pendingArrival && gameState) { ui.pendingArrival = false; const sc = currentSceneData(); if (sc) showArrival(sc); }
  if (ui.screen === 'game') $('world').focus({ preventScroll: true });
}

function inspect(sceneId, hs) {
  const key = `${sceneId}:${hs.id}`;
  addUnique(gameState.inspectedClues, key);
  if (hs.journal) addJournal(hs.journal);
  const stageIdx = Math.min(gameState.islandIndex, 3);
  const text = hs.textByStage ? hs.textByStage[stageIdx] : hs.text;
  ui.message = text ? [text] : [];
  ui.forceSubs = true;
  if (sceneId === 'final' && hs.id === 'table' && gameState.placedEvidence.length === 4 && !apologized()) { startApology(); return; }
  if (sceneId === 'final' && hs.id === 'table' && mode3d && gameState.placedEvidence.length < 4) {
    // 3D: masaya gelince taşınan kayıtlar teker teker yuvalara bırakılır
    const left = ITEM_ORDER.filter((id) => gameState.inventory.includes(id) && !gameState.placedEvidence.includes(id));
    left.forEach((id, i) => setTimeout(() => { if (gameState?.sceneId === 'final') { placeEvidence(id); audio.tick(); } }, 250 + i * 650));
    if (left.length) return;
  }
  if (hs.puzzle && !gameState.solvedPuzzles.includes(hs.puzzle)) {
    commit();
    openPuzzle(hs.puzzle);
    return;
  }
  if (!hs.puzzle) {
    commit();
    focusNarration();
    if (sceneId === 'kinali' && hs.id === 'glass') startTalk(BOOTH_TALK[settings.fear === 'low' ? 'low' : 'standard'], { booth: true });
    else if (PAPERS[key]) openPaper(key);
    return;
  }
  if (hs.puzzle && gameState.solvedPuzzles.includes(hs.puzzle)) {
    // Çözülmüş ama kayıt alınmamışsa: etkileşim kaydı alır (3D'de düğme aramaya gerek kalmaz).
    if (ISLANDS[sceneId] && !gameState.takenRewards.includes(sceneId)) { takeReward(sceneId); return; }
    ui.message.push('Burası artık açık. Kaydı aldın.');
  }
  commit();
  focusNarration();
}

function solvePuzzle(id) {
  if (!addUnique(gameState.solvedPuzzles, id)) return;
  if (id === 'burgaz') audio.tick();
  ui.message = [];
  commit();
}

// Ödülü alma: nesne + defter + (varsa) tek seferlik korku olayı.
function takeReward(islandId) {
  const island = ISLANDS[islandId];
  if (!island || !gameState.solvedPuzzles.includes(islandId)) return;
  if (gameState.takenRewards.includes(islandId)) return;
  const r = island.reward;
  gameState.takenRewards.push(islandId);
  addItem(r.item);
  addJournal(r.journal);
  gameState.islandIndex = Math.max(gameState.islandIndex, ISLAND_ORDER.indexOf(islandId) + 1);
  if (islandId === 'heybeli') addJournal(['noteChanged']);
  ui.message = [r.after];

  let scareId = null;
  if (r.scare && !gameState.seenScares.includes(r.scare)) {
    // Bayrak animasyondan ÖNCE kaydedilir: yenileme veya geri dönüş tekrar tetiklemez.
    gameState.seenScares.push(r.scare);
    scareId = r.scare;
  }
  commit();
  if (mode3d) showBanner('KAYIT ALINDI', ITEMS[r.item]?.name || '');
  if (islandId === 'burgaz') openPaper('reward:burgaz');
  if (mode3d) {
    ui.message.push(settings.fear === 'low' ? DANGER.wakeLow : DANGER.wake);
    renderNarration();
    const n = { kinali: 2, burgaz: 2, heybeli: 3, buyuk: 3 }[islandId] || 2;
    setTimeout(() => { if (gameState?.sceneId === islandId) { world.wakeStalkers(n); audio.shriek(); world.shakeCamera(0.2); showBanner('KAÇ!', 'Vapura koş. Lambaların ışığı seni korur.', true); } }, scareId ? 2600 : 600);
  }
  if (scareId) {
    let result = 'skipped';
    // Sekme odakta değilse oynatılmaz; bayrak zaten kaydedildi, dönüşte gecikmeli oynamaz.
    if (!document.hidden && document.hasFocus()) {
      if (mode3d) {
        if (world.runScare(scareId, { low: settings.fear === 'low', rm: isReducedMotion() })) {
          result = 'played';
          if (settings.fear !== 'low') { if (scareId === 'kinali') audio.metal(); if (scareId === 'buyuk') audio.horn(true); }
          if (scareId === 'kinali' || scareId === 'buyuk') setTimeout(flashJumpscare, scareId === 'kinali' ? 1700 : 1500);
        }
      } else result = playScare(scareId, { fear: settings.fear, reducedMotion: isReducedMotion() });
    }
    if (result === 'played') {
      ui.message.push(SCARE_TEXT[scareId][settings.fear === 'low' ? 'low' : 'standard']);
      renderNarration();
    }
  }
  focusNarration();
}

function placeEvidence(itemId) {
  if (!gameState.inventory.includes(itemId)) return;
  if (!addUnique(gameState.placedEvidence, itemId)) return;
  ui.message = [`${ITEMS[itemId].name} ${FINAL.slots[itemId].toLocaleLowerCase('tr')} içine yerleşti.`];
  if (gameState.placedEvidence.length === 4) ui.message.push(FINAL.bookOpen);
  commit();
  if (gameState.placedEvidence.length === 4 && !apologized()) { if (mode3d) { world.showCaptain(true); audio.sting(0.8); } setTimeout(() => { if (gameState?.sceneId === 'final' && !apologized()) startApology(); }, mode3d ? 1400 : 300); }
  const next = document.querySelector('[data-place]:not([disabled])') || document.querySelector('[data-choice]');
  if (next) next.focus(); else focusNarration();
}

function chooseEnding(id) {
  if (!ENDINGS[id] || gameState.placedEvidence.length < 4 || !apologized()) return;
  gameState.ending = id;
  gameState.sceneId = 'ending';
  if (id === 'kaptan') audio.horn(true);
  commit();
  $('ending-title').focus();
}

function retryFinal() {
  if (!gameState) return;
  gameState.ending = null;
  gameState.sceneId = 'final';
  ui.message = ['Dönüş defteri yeniden açık. Dört kayıt yerinde duruyor.'];
  commit();
  focusHeading();
}

function newGame() {
  cancelScares();
  storage.clearGame();
  resetPuzzleLocal();
  gameState = freshState(settings);
  ui.message = [];
  ui.lastScene = null;
  if (mode3d) world.forceRebuild();
  ui.screen = 'game';
  commit();
  showPrologue(() => { if (mode3d) showChapter('iskele'); focusHeading(); });
}

// v6: önsöz — Deniz'in kim olduğu, neden ve nasıl geldiği; Devam / Önsözü geç
function showPrologue(done) {
  const box = $('prologue');
  let i = 0;
  const finish = () => { box.hidden = true; document.body.classList.remove('in-prologue'); window.removeEventListener('keydown', onKey, true); done(); };
  const draw = () => {
    const t = PROLOGUE[i];
    const inner = t.startsWith('Deniz (içinden)');
    $('pro-kicker').textContent = `ÖNSÖZ · ${i + 1}/${PROLOGUE.length}`;
    $('pro-text').textContent = inner ? t.replace(/^Deniz \(içinden\):\s*/, '') : t;
    $('pro-text').classList.toggle('inner', inner);
    $('pro-who').hidden = !inner;
    $('pro-next').textContent = i === PROLOGUE.length - 1 ? 'İskeleye yürü' : 'Devam';
    box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
  };
  const next = () => { if (i < PROLOGUE.length - 1) { i++; draw(); } else finish(); };
  const onKey = (e) => {
    if (e.key === 'Tab') return;
    e.stopPropagation();
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'e' || e.key === 'E') { e.preventDefault(); if (!e.repeat) next(); }
    else if (e.key === 'Escape') { e.preventDefault(); finish(); }
  };
  $('pro-next').onclick = next;
  $('pro-skip').onclick = finish;
  window.addEventListener('keydown', onKey, true);
  document.body.classList.add('in-prologue');
  box.hidden = false; draw();
  $('pro-next').focus();
}

// ---------- AYARLAR ----------
function isReducedMotion() {
  return settings.reducedMotion || systemReducedMotion.matches;
}

function applySettings() {
  document.body.classList.toggle('rm', isReducedMotion());
  if (mode3d) { world.setReducedMotion(isReducedMotion()); world.setFearLow(settings.fear === 'low'); }
  document.body.classList.toggle('fear-low', settings.fear === 'low');
  const on = audio.isEnabled();
  for (const b of [$('btn-sound'), $('btn-title-sound')]) {
    b.setAttribute('aria-pressed', String(on));
  }
  $('btn-sound').textContent = on ? 'Ses: açık' : 'Ses: kapalı';
  $('btn-title-sound').textContent = on ? 'Sesi kapat' : 'Sesi aç (önerilir)';
  document.querySelectorAll('input[name="fear"]').forEach((r) => { r.checked = r.value === settings.fear; });
}

async function toggleSound(force) {
  const want = typeof force === 'boolean' ? force : !audio.isEnabled();
  await audio.setEnabled(want);
  settings.sound = audio.isEnabled();
  applySettings();
  if (gameState && ui.screen === 'game') audio.setRain(rainLevelFor(gameState.sceneId));
}

function setFear(value) {
  if (!['standard', 'low'].includes(value)) return;
  settings.fear = value;
  applySettings();
  commit({ render: false });
}

// ---------- RENDER ----------
function showScreen(name) {
  if (ui.shownScreen !== name) { window.scrollTo(0, 0); ui.shownScreen = name; }
  ui.screen = name;
  $('screen-title').hidden = name !== 'title';
  $('screen-game').hidden = name !== 'game';
  $('screen-ending').hidden = name !== 'ending';
  syncWorld();
}

function syncWorld() {
  if (!mode3d) return;
  world.setActive(ui.screen === 'game' && !$('screen-game').hidden && $('dialog-root').hidden && $('journal').hidden && $('bigmap').hidden && !ui.paused);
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

function render() {
  applySettings();
  if (ui.screen === 'title' || !gameState) { showScreen('title'); renderTitle(); return; }
  if (gameState.sceneId === 'ending' && gameState.ending) { showScreen('ending'); renderEnding(); return; }
  showScreen('game');
  renderGame();
}

function renderTitle() {
  const { state, status } = storage.loadGame();
  const hasSave = status === 'ok' && !!state;
  $('btn-continue').disabled = !(hasSave || gameState);
  const msg = status === 'blocked' ? UI.storageBlocked : status === 'corrupt' ? UI.saveCorrupt : '';
  $('title-status').textContent = msg;
}

function currentSceneData() {
  const id = gameState.sceneId;
  if (id === 'iskele') {
    return { name: ISKELE.name, sub: ISKELE.subtitle, image: ISKELE.image, alt: ISKELE.alt, announce: ISKELE.announce, intro: ISKELE.intro,
      hotspots: ISKELE.hotspots.map((h, i) => ({ x: [50, 22, 36, 74, 12][i], y: [24, 70, 82, 58, 88][i], ...h })) };
  }
  if (id === 'salon') {
    const stage = Math.min(gameState.islandIndex, 3);
    return {
      name: 'Vapur salonu', sub: gameState.islandIndex === 0 ? 'Son çağrı' : 'Dönüş',
      image: 'images/ferry-salon.svg',
      alt: 'Eski bir şehir hattı vapurunun alt salonu: sıra sıra kırk ıslak ahşap sandalye, büfe tezgâhında bir zarf, ıslak ayak izleri, ortada üst kata çıkan merdiven.',
      announce: SALON_STAGES[stage].announce, intro: SALON_STAGES[stage].text,
      hotspots: SALON_HOTSPOTS.filter((h) => h.stage.includes(stage))
    };
  }
  if (ISLANDS[id]) {
    const i = ISLANDS[id];
    return { name: i.name, sub: i.subtitle, image: i.image, alt: i.alt, announce: i.announce, intro: i.intro, hotspots: i.hotspots, island: i };
  }
  if (id === 'final') {
    return { name: FINAL.name, sub: 'Yokuş', image: FINAL.image, alt: FINAL.alt, announce: '', intro: FINAL.intro,
      hotspots: [
        { id: 'table', label: 'Taş masa', x: 50, y: 80, text: gameState.placedEvidence.length < 4 ? 'Kilise kapısının önündeki taş masada dört boş yuva var. Kayıtları yuvalara bırak.' : 'Dört kayıt yerinde. Sis kapının önünde bekliyor.' },
        { id: 'sign', label: 'Kilise kapısı', x: 74, y: 60, text: 'Kapı kapalı ama aralığından mum ışığı sızıyor. İçeriden kırk kişinin nefes alışı gibi bir ses geliyor. Deniz (içinden): Kapıyı çalmıyorum. Kapı beni çaldı zaten.' }
      ] };
  }
  return null;
}

function renderGame() {
  const scene = currentSceneData();
  if (!scene) { gameState.sceneId = 'iskele'; return renderGame(); }
  const sid = gameState.sceneId;
  $('loc-name').textContent = scene.name;
  $('loc-sub').textContent = scene.sub;
  $('record-count').textContent = `${gameState.inventory.length}/4`;
  renderObjective();
  audio.setRain(rainLevelFor(sid));
  const img = $('scene-img');
  if (img.getAttribute('src') !== scene.image) img.setAttribute('src', scene.image);
  img.alt = scene.alt;
  $('stage').dataset.scene = sid;
  document.body.classList.toggle('scene-final', sid === 'final');
  $('stage').dataset.stage = String(Math.min(gameState.islandIndex, 3));
  renderFx(sid);

  // 3D dünya ya da (WebGL yoksa) illüstrasyon üstünde hotspotlar
  if (mode3d) {
    world.setScene(sid, {
      objects: scene.hotspots.map((h) => ({ id: h.id, label: h.label, puzzle: !!h.puzzle, seen: gameState.inspectedClues.includes(`${sid}:${h.id}`) })),
      stage: Math.min(gameState.islandIndex, 3), placed: gameState.placedEvidence
    });
    if (ui.lastScene !== sid) { if (world.inVoyage()) ui.pendingArrival = true; else showArrival(scene); }
    ui.lastScene = sid;
    syncWorld();
  }
  const hs = $('hotspots');
  if (mode3d) hs.replaceChildren(); else
  hs.replaceChildren(...scene.hotspots.map((h) => {
    const seen = gameState.inspectedClues.includes(`${sid}:${h.id}`);
    const b = el('button', {
      type: 'button', class: 'hotspot' + (seen ? ' is-seen' : '') + (h.puzzle ? ' is-puzzle' : ''),
      style: `left:${h.x}%;top:${h.y}%`,
      'aria-label': `${h.label} — incele${seen ? ' (incelendi)' : ''}`,
      onclick: () => inspect(sid, h)
    }, el('span', { class: 'hotspot-ring', 'aria-hidden': 'true' }), el('span', { class: 'hotspot-label', 'aria-hidden': 'true', text: h.label }));
    return b;
  }));

  $('announce').textContent = scene.announce ? `Anons: “${scene.announce}”` : '';
  $('announce').hidden = !scene.announce;
  renderNarration();
  renderActions(scene);
  renderJournal();
}

let arrivalTimer = null;
function showArrival(scene) {
  if (mode3d) return; // v6: bölge adı bölüm kartında ve üst çubukta zaten yazıyor
  const fig = $('arrival');
  clearTimeout(arrivalTimer);
  $('arrival-img').src = scene.image;
  $('arrival-img').alt = scene.alt;
  $('arrival-cap').textContent = scene.name + (scene.sub ? ' — ' + scene.sub : '');
  fig.hidden = false;
  fig.classList.remove('out');
  arrivalTimer = setTimeout(() => { fig.classList.add('out'); arrivalTimer = setTimeout(() => { fig.hidden = true; }, 900); }, 4500);
}

function worldInteract(id) {
  const scene = currentSceneData();
  if (!scene) return;
  const h = scene.hotspots.find((x) => x.id === id);
  if (h) inspect(gameState.sceneId, h);
}

function worldExit(exitId) {
  const sid = gameState.sceneId;
  if (sid === 'buyuk' && exitId === 'hill') {
    if (gameState.inventory.length < 4) { ui.message = [gameState.takenRewards.includes('buyuk') ? 'Yokuşa çıkmak için dört kaydın hepsi gerekli. Eksik adaları tamamla.' : 'Önce bu adanın kaydını al.']; ui.forceSubs = true; renderNarration(); return; }
    goTo('final'); return;
  }
  if (sid === 'iskele') { goTo('salon'); return; }
  if (sid === 'salon') {
    const next = nextIsland();
    goTo(next || 'final');
  } else if (ISLANDS[sid]) {
    goTo(gameState.islandIndex >= 4 ? 'final' : 'salon');
  }
}

// ---------- EKRANDA KÂĞIT ----------
function openPaper(key) {
  const p = PAPERS[key];
  if (!p) return;
  const m = ui.message.join(' ').match(/Deniz \(içinden\):\s*(.*)$/);
  openDialog((body) => {
    $('dialog').classList.add('is-paper');
    body.append(
      el('article', { class: `paper-sheet style-${p.style}` },
        el('p', { class: 'paper-kind', id: 'dlg-title', text: p.kind }),
        el('p', { class: 'paper-text', text: p.text }),
        p.sign ? el('p', { class: 'paper-sign', text: p.sign }) : null),
      m ? el('p', { class: 'paper-inner', text: `Deniz (içinden): ${m[1]}` }) : null,
      el('div', { class: 'paper-actions' }, el('button', { type: 'button', class: 'btn', 'data-first': true, onclick: () => closeDialog() }, 'Kapat', el('kbd', { class: 'k', text: 'E' }))));
  }, { onClose: () => $('dialog').classList.remove('is-paper') });
}

// ---------- KONUŞMA (gişe görevlisi) ----------
let talkTimer = null;
function startTalk(lines, { booth = false } = {}) {
  ui.talk = { lines, i: 0, booth, typing: false };
  if (mode3d) { world.setLocked(true); if (booth) world.boothScene(true, { figure: settings.fear !== 'low' }); }
  $('talk').hidden = false;
  document.body.classList.add('in-talk');
  showTalkLine();
  $('talk-next').focus({ preventScroll: true });
}
function showTalkLine() {
  const t = ui.talk; const line = t.lines[t.i];
  const who = line.who || '';
  $('talk-who').textContent = who;
  $('talk-who').classList.toggle('is-inner', who.startsWith('Deniz'));
  const tx = $('talk-text');
  tx.classList.toggle('is-narr', !who);
  clearInterval(talkTimer);
  const speaking = who && !who.startsWith('Deniz');
  if (mode3d) world.boothTalking(speaking);
  if (speaking) audio.murmur(Math.min(3, line.text.length / 30));
  if (isReducedMotion()) { tx.textContent = line.text; t.typing = false; return; }
  let n = 0; t.typing = true; tx.textContent = '';
  talkTimer = setInterval(() => {
    n += 2; tx.textContent = line.text.slice(0, n);
    if (n >= line.text.length) { clearInterval(talkTimer); t.typing = false; if (mode3d) world.boothTalking(false); }
  }, 30);
}
function nextTalk() {
  const t = ui.talk; if (!t) return;
  if (t.typing) { clearInterval(talkTimer); t.typing = false; $('talk-text').textContent = t.lines[t.i].text; if (mode3d) world.boothTalking(false); return; }
  t.i++;
  if (t.i >= t.lines.length) endTalk(); else showTalkLine();
}
function endTalk() {
  if (!ui.talk) return;
  clearInterval(talkTimer);
  ui.talk = null;
  $('talk').hidden = true;
  document.body.classList.remove('in-talk');
  if (mode3d) { world.boothTalking(false); world.boothScene(false); world.setLocked(false); $('world').focus({ preventScroll: true }); }
}

// ---------- NASIL OYNANIR ----------
function openHowto() {
  openDialog((body) => {
    body.append(el('h2', { class: 'dlg-title', id: 'dlg-title', text: 'Nasıl oynanır' }),
      el('dl', { class: 'howto' }, ...HOWTO.flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })])),
      el('p', { class: 'small', text: 'Amaç: dört adadan kırk muhafızın kayıtlarını toplayıp Büyükada\'da yokuştan Aya Yorgi\'ye çıkmak ve kaptandan özür dilemek. Yanlış söz ve iki yanlış deneme ölümdür. Her iskelede isteğe bağlı birer eski yolcu notu saklı.' }),
      el('div', { class: 'btn-row' }, el('button', { type: 'button', class: 'btn btn-primary', 'data-first': true, onclick: () => closeDialog() }, 'Anladım')));
  });
}

function rainLevelFor(sid) { return ['iskele', 'kinali', 'burgaz', 'heybeli', 'buyuk'].includes(sid) ? 1 : sid === 'salon' ? 0.35 : 0; }

// ---------- GÖREV GÖSTERGESİ ----------
function notesFound() { return gameState ? NOTE_SCENES.filter((sc) => gameState.inspectedClues.includes(`${sc}:note`)).length : 0; }

// v6: sıralı adım listesi — oyuncu her zaman "şimdi ne, sonra ne" görür
const KEY_CLUES = { kinali: ['timetable', 'glass'], burgaz: ['cover'], heybeli: ['sketch', 'plate'], buyuk: ['route', 'plate'] };
function stepsFor() {
  const sid = gameState.sceneId;
  const seen = (k) => gameState.inspectedClues.includes(`${sid}:${k}`);
  if (sid === 'iskele') return { title: 'ŞEHİR · SON ÇAĞRI', steps: [
    { label: 'Caddeden in, ankesörlü telefondan babaanneni ara', short: 'Telefonla babaanneni ara', target: 'phone', done: seen('phone') },
    { label: 'İskelenin ucundaki rampadan vapura bin', short: 'Vapura bin', target: 'exit', done: false }] };
  if (sid === 'salon') {
    const next = nextIsland();
    const steps = [];
    if (gameState.islandIndex === 0) steps.push({ label: 'Büfe tezgâhındaki zarfı incele', short: 'Büfedeki zarfı incele', target: 'envelope', done: seen('envelope') });
    steps.push({ label: next ? `İskele kapısından in: ${ISLANDS[next].name}` : 'İskele kapısından in: Aya Yorgi', short: next ? `${ISLANDS[next].name} adasına in` : 'Büyükada’ya in', target: 'exit', done: false });
    return { title: 'VAPUR SALONU', steps };
  }
  if (ISLANDS[sid]) {
    const isl = ISLANDS[sid];
    const solved = gameState.solvedPuzzles.includes(sid), taken = gameState.takenRewards.includes(sid);
    const pz = isl.hotspots.find((h) => h.puzzle);
    const steps = (KEY_CLUES[sid] || []).map((id) => { const h = isl.hotspots.find((x) => x.id === id); return { label: `İpucunu incele: ${h.label}`, short: h.label, target: id, done: solved || seen(id) }; });
    steps.push({ label: `Bulmacayı çöz: ${pz.label}`, short: `Çöz: ${pz.label}`, target: pz.id, done: solved });
    steps.push({ label: `Kaydı al: ${pz.label}`, short: 'Kaydı al', target: pz.id, done: taken });
    const toHill = sid === 'buyuk' && gameState.inventory.length >= 4;
    if (mode3d) steps.push({ label: toHill ? 'KAÇ! Yokuşa koş: Aya Yorgi' : 'KAÇ! Vapura koş. Lambaların ışığı seni korur', short: toHill ? 'Yokuşa kaç' : 'Vapura kaç', target: toHill ? 'hill' : 'exit', done: false, danger: true });
    else steps.push({ label: gameState.islandIndex >= 4 ? 'Vapura dön: Aya Yorgi yokuşu seni bekliyor' : 'Vapura dön', short: 'Vapura dön', target: 'exit', done: false });
    return { title: isl.name.toLocaleUpperCase('tr-TR'), steps };
  }
  if (sid === 'final') {
    const ap = apologized();
    return { title: 'AYA YORGİ', steps: [
      { label: 'Yokuşu tırman: dört kaydı kilise kapısındaki taş masaya bırak', short: 'Kayıtları masaya bırak', target: 'table', done: gameState.placedEvidence.length >= 4 },
      { label: 'Kaptanla konuş: doğruyu söyle ve özür dile', short: 'Kaptandan özür dile', target: 'table', done: ap },
      { label: 'Kırk adın listesi elinde: seçimini yap', short: 'Seçimini yap', target: 'table', done: false }] };
  }
  return { title: '', steps: [] };
}

function computeObjective() {
  const { steps } = stepsFor();
  const i = steps.findIndex((s) => !s.done);
  if (i < 0) return { text: '', target: null };
  const s = steps[i];
  return { text: `${i + 1}/${steps.length} · ${s.label}`, target: s.target, danger: !!s.danger };
}

function renderSteps() {
  const box = $('steps'); if (!box) return;
  const { title, steps } = stepsFor();
  box.hidden = !steps.length;
  const cur = steps.findIndex((s) => !s.done);
  box.replaceChildren(el('p', { class: 'steps-title', text: `${title} · ${steps.filter((s) => s.done).length}/${steps.length}` }),
    el('ol', {}, ...steps.map((s, i) => el('li', { class: s.done ? 'is-done' : i === cur ? 'is-cur' + (s.danger ? ' is-danger' : '') : 'is-next' },
      el('span', { class: 'st-mark', 'aria-hidden': 'true', text: s.done ? '✓' : String(i + 1) }), el('span', { text: s.short }))))
  );
}

function renderObjective() {
  const o = computeObjective();
  $('objective-text').textContent = o.text;
  $('objective').hidden = !o.text;
  $('objective').classList.toggle('is-danger', !!o.danger);
  $('notes-count').textContent = `${notesFound()}/${NOTE_SCENES.length}`;
  $('notes-count2').textContent = `${notesFound()}/${NOTE_SCENES.length}`;
  renderSteps();
  if (mode3d) { world.setObjective(o.target); if (o.text !== ui.lastMission) { ui.lastMission = o.text; showMission(o); } }
}

// ---------- v5: özür, yanlış hamlede ölüm, bölüm kartları ----------
function apologized() { return !!gameState && gameState.inspectedClues.includes('final:apology'); }
function startApology() {
  if (apologized() || gameState.placedEvidence.length < 4) return;
  if (mode3d) world.showCaptain(true);
  let step = 0;
  openDialog((body) => {
    const draw = () => {
      const st = APOLOGY.steps[step];
      body.replaceChildren(
        el('p', { class: 'dlg-kicker', text: APOLOGY.who }),
        el('h2', { class: 'dlg-title', id: 'dlg-title', text: '“' + st.q + '”' }),
        el('p', { class: 'small', text: `Söz ${step + 1}/3 · Düşün. Yanlış bir söz seni öldürür.` }),
        el('div', { class: 'apology-opts' }, ...st.options.map((o, i) => el('button', { type: 'button', class: 'btn btn-choice', 'data-first': i === 0, 'data-apo': o.ok ? 'ok' : 'no', onclick: () => pick(o) }, o.t))));
      body.querySelector('[data-first]')?.focus();
    };
    const pick = (o) => {
      body.querySelectorAll('.apology-opts button').forEach((b) => { b.disabled = true; });
      const fb = el('p', { class: 'apology-reply' + (o.ok ? ' ok' : ' bad'), 'aria-live': 'assertive', text: '“' + o.reply + '”' });
      body.append(fb);
      if (o.ok) {
        audio.bell(true);
        setTimeout(() => {
          step++;
          if (step < APOLOGY.steps.length) { draw(); return; }
          addUnique(gameState.inspectedClues, 'final:apology');
          ui.message = [APOLOGY.success]; ui.forceSubs = true;
          closeDialog(false);
          if (mode3d) { world.showCaptain(true); showBanner('ÖZÜR KABUL EDİLDİ', 'Kırk muhafız sıraya giriyor', false); }
          commit();
          if (mode3d) toggleNarr(true);
          document.querySelector('[data-choice]')?.focus();
        }, 1300);
      } else {
        audio.shriek();
        if (mode3d) { world.showCaptain(true, true); world.shakeCamera(0.3); }
        setTimeout(() => { closeDialog(false); ui.deathReason = 'apology'; if (mode3d) world.killPlayer(); else { onCaught({ soft: settings.fear === 'low', killed: true }); } }, 1200);
      }
    };
    draw();
  });
}
function onPuzzleWrong(id, fb) {
  ui.wrong = ui.wrong || {};
  ui.wrong[id] = (ui.wrong[id] || 0) + 1;
  const low = settings.fear === 'low';
  if (low || !mode3d || /[?&]sakin=1/.test(location.search)) { if (fb) fb.textContent += ' ' + WRONG.warnLow; return; }
  if (ui.wrong[id] === 1) {
    if (fb) fb.textContent += ' ' + WRONG.warn;
    audio.shriek(); world.summonNear(11); world.shakeCamera(0.12);
  } else {
    ui.wrong[id] = 0;
    setTimeout(() => { closeDialog(false); ui.deathReason = 'puzzle'; world.killPlayer(); }, 500);
  }
}
let chapterTimer = null;
function showChapter(sceneId) {
  const c = CHAPTERS[sceneId]; if (!c) return;
  const box = $('chapter');
  box.querySelector('.ch-num').textContent = c[0];
  box.querySelector('.ch-name').textContent = c[1];
  box.querySelector('.ch-quote').textContent = c[2];
  clearTimeout(chapterTimer);
  box.hidden = false; box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
  chapterTimer = setTimeout(() => { box.hidden = true; }, isReducedMotion() ? 2200 : 3400);
}

// ---------- v5 HUD: altyazı, görev yazısı, bant, bölge adı ----------
const subsQ = []; let subsTimer = null; const subsSeen = new Set();
function splitSub(t) {
  // Uzun paragrafları cümle cümle, ~150 karakterlik parçalara böler
  const parts = t.match(/[^.!?…]+[.!?…]+[”"']?|[^.!?…]+$/g) || [t];
  const out = []; let cur = '';
  parts.forEach((p) => { p = p.trim(); if (!p) return; if ((cur + ' ' + p).trim().length > 150 && cur) { out.push(cur); cur = p; } else cur = (cur + ' ' + p).trim(); });
  if (cur) out.push(cur);
  return out;
}
function feedSubs(texts) {
  const force = ui.forceSubs; ui.forceSubs = false;
  const fresh = texts.filter((t) => t && (force || !subsSeen.has(t)));
  if (!fresh.length) return;
  fresh.forEach((t) => subsSeen.add(t));
  subsQ.length = 0;
  fresh.forEach((t) => {
    const inner = t.startsWith('Deniz (içinden)');
    const body = inner ? t.replace(/^Deniz \(içinden\):\s*/, '') : t.replace(/^Anons:\s*/, '');
    splitSub(body).forEach((c) => subsQ.push({ inner, text: c }));
  });
  clearTimeout(subsTimer); subsTimer = null;
  nextSub();
}
function nextSub() {
  clearTimeout(subsTimer);
  const box = $('subs');
  // bölüm kartı ya da önsöz ekrandayken altyazı beklesin (üst üste binmesin)
  if ((!$('chapter').hidden || document.body.classList.contains('in-prologue')) && subsQ.length) { subsTimer = setTimeout(nextSub, 400); return; }
  const it = subsQ.shift();
  if (!it) { box.classList.add('out'); subsTimer = setTimeout(() => { box.replaceChildren(); box.classList.remove('out'); }, 450); return; }
  box.classList.remove('out');
  box.replaceChildren(el('p', { class: 'sub' + (it.inner ? ' inner' : '') }, it.inner ? el('span', { class: 'sub-who', text: 'Deniz (içinden)' }) : null, el('span', { class: 'sub-text', text: it.text }), subsQ.length ? el('span', { class: 'sub-more', 'aria-hidden': 'true', text: 'Q ›' }) : null));
  const secs = Math.min(10, 2.2 + it.text.length * 0.05);
  subsTimer = setTimeout(nextSub, secs * 1000);
}
let missionTimer = null;
function showMission(o, manual = false) {
  const m = $('mission');
  if (!o || !o.text) { m.hidden = true; return; }
  // v6: 3D'de görev tek yerde, sağ üstteki adım listesinde; yeni adımda liste yanıp söner
  const sb = $('steps');
  if (mode3d && sb && !sb.hidden) { m.hidden = true; sb.classList.remove('flash'); void sb.offsetWidth; sb.classList.add('flash'); return; }
  clearTimeout(missionTimer);
  const txt = o.text;
  const i = txt.indexOf(':');
  m.replaceChildren(...(i > 0 ? [el('span', { text: txt.slice(0, i + 1) + ' ' }), el('b', { text: txt.slice(i + 1).trim() })] : o.danger ? [el('b', { text: txt })] : [el('span', { text: txt })]));
  m.classList.toggle('is-danger', !!o.danger);
  m.hidden = false; m.classList.remove('out'); void m.offsetWidth; m.classList.add('in');
  missionTimer = setTimeout(() => { m.classList.add('out'); missionTimer = setTimeout(() => { m.hidden = true; }, 600); }, manual ? 4000 : 6500);
}
let bannerTimer = null;
function showBanner(title, sub = '', danger = false) {
  const b = $('banner');
  b.querySelector('.banner-title').textContent = title;
  b.querySelector('.banner-sub').textContent = sub;
  b.classList.toggle('is-danger', danger);
  clearTimeout(bannerTimer);
  b.hidden = false; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
  bannerTimer = setTimeout(() => { b.hidden = true; }, 3200);
}
let areaTimer = null;
function showAreaTitle(scene) {
  const a = $('area-title');
  a.querySelector('.at-name').textContent = scene.name;
  a.querySelector('.at-sub').textContent = scene.sub || '';
  clearTimeout(areaTimer);
  a.hidden = false; a.classList.remove('in'); void a.offsetWidth; a.classList.add('in');
  areaTimer = setTimeout(() => { a.hidden = true; }, 5200);
}
function toggleNarr(open) {
  const want = typeof open === 'boolean' ? open : !document.body.classList.contains('show-narr');
  document.body.classList.toggle('show-narr', want);
  $('btn-narr-open').setAttribute('aria-expanded', String(want));
  if (want) $('narration').focus?.();
}
const EVENT_LINES = {
  apparition: ['Deniz (içinden): Orada biri vardı. Şimdi yok. Bu daha kötü.', 'Deniz (içinden): Gözüm bana oyun oynuyor. Umarım yalnızca gözüm.', 'Deniz (içinden): Bakma. Bakarsan o da bakar.'],
  flicker: ['Deniz (içinden): Lamba sönerse ışık kuralı ne oluyor? Sormamış olayım.'],
  lightning: ['Deniz (içinden): Şimşek çaktığında oradaydılar. Hepsi. Bana bakıyorlardı.']
};
let evLine = 0;
function onWorldEvent(kind) {
  if (kind === 'apparition') audio.sting(1);
  else if (kind === 'flicker') audio.buzz(1.3);
  else if (kind === 'lightning') setTimeout(() => audio.thunder(), 700);
  else if (kind === 'whisper') audio.whisper(2.4);
  const lines = EVENT_LINES[kind];
  if (lines && Math.random() < 0.55) { const t = lines[evLine++ % lines.length]; ui.forceSubs = true; feedSubs([t]); }
}

// ---------- SİLİNMİŞLER ----------
let caughtIdx = 0;
function onCaught({ soft, killed } = {}) {
  endTalk();
  closeDialog(false);
  const low = soft || settings.fear === 'low';
  const reason = ui.deathReason; ui.deathReason = null;
  const js = $('jumpscare');
  js.classList.remove('on', 'soft');
  js.hidden = false;
  void js.offsetWidth;
  if (low || document.hidden) js.classList.add('soft');
  else { js.classList.add('on'); audio.scream(); }
  world.setLocked(true);
  const msg = reason === 'apology' ? (low ? APOLOGY.deathLow : APOLOGY.death) : reason === 'puzzle' ? WRONG.death : (low ? DANGER.caughtLow : DANGER.caught[caughtIdx++ % DANGER.caught.length]);
  const showDeath = !low;
  setTimeout(() => { js.hidden = true; js.classList.remove('on', 'soft'); if (showDeath) { const d = $('death'); d.hidden = false; d.classList.remove('in'); void d.offsetWidth; d.classList.add('in'); document.body.classList.add('is-dead'); audio.sting(0.6); } }, low ? 1250 : 1000);
  setTimeout(() => {
    $('death').hidden = true; document.body.classList.remove('is-dead');
    world.respawn();
    if (gameState?.sceneId === 'final') world.showCaptain(gameState.placedEvidence.length === 4 && !apologized());
    world.setLocked(false);
    ui.wrong = {};
    ui.message = [msg]; ui.forceSubs = true;
    renderNarration();
  }, low ? 1300 : 3600);
}
function flashJumpscare() {
  if (settings.fear === 'low' || document.hidden || !document.hasFocus()) return;
  const js = $('jumpscare');
  js.classList.remove('on', 'soft'); js.hidden = false; void js.offsetWidth; js.classList.add('on');
  audio.scream();
  setTimeout(() => { js.hidden = true; js.classList.remove('on'); }, 1000);
}
let toastTimer = null;
function onAlert() {
  const t = $('alert-toast');
  t.textContent = DANGER.alert; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
  audio.shriek();
}
let nextBeat = 0, lastChase = 0;
function hudTick(ts) {
  const h = world.getHud();
  $('stage').style.setProperty('--danger', (h.danger * 0.95).toFixed(3));
  $('stamina').style.setProperty('--st', h.stamina.toFixed(3));
  $('stamina').classList.toggle('lock', h.staminaLock);
  $('stamina').classList.toggle('full', h.stamina > 0.99);
  const cl = h.danger > 0.3 ? Math.min(1, (h.danger - 0.3) / 0.6) : 0;
  if (Math.abs(cl - lastChase) > 0.05 || (cl === 0 && lastChase !== 0)) { lastChase = cl; audio.setChase(cl); }
  if (h.danger > 0.2 && ts > nextBeat) {
    audio.heartbeat(h.danger);
    nextBeat = ts + (1000 - h.danger * 580);
    const v = $('danger-vignette'); v.classList.remove('beat'); void v.offsetWidth; v.classList.add('beat');
  }
}

// ---------- MİNİ HARİTA ----------
function minimapLoop(ts) {
  requestAnimationFrame(minimapLoop);
  if (!mode3d || ui.screen !== 'game') return;
  hudTick(ts);
  const data = world.getMinimapData();
  const t = isReducedMotion() ? 0 : ts / 1000;
  drawMinimap($('minimap'), data, { time: t });
  if (!$('bigmap').hidden) drawMinimap($('bigmap-canvas'), data, { big: true, time: t });
}

function toggleBigMap(open) {
  const want = typeof open === 'boolean' ? open : $('bigmap').hidden;
  if (want && (!mode3d || ui.screen !== 'game')) return;
  $('bigmap').hidden = !want;
  $('minimap-btn').setAttribute('aria-expanded', String(want));
  syncWorld();
  if (want) $('bigmap-close').focus(); else if (document.activeElement === $('bigmap-close') || !document.activeElement || document.activeElement === document.body) $('world').focus({ preventScroll: true });
}

function renderFx(sid) {
  const fx = $('scene-fx');
  fx.replaceChildren();
  if (sid === 'salon' && gameState.islandIndex >= 2) fx.append(el('div', { class: 'fx-door-leak' }));
  if (sid === 'burgaz' && gameState.inspectedClues.some((c) => c === 'burgaz:cards' || c === 'burgaz:drawer')) fx.append(el('div', { class: 'fx-bench' }));
  if (sid === 'final') fx.append(el('div', { class: 'fx-sign', text: FINAL.sign }));
}

function renderNarration() {
  const scene = currentSceneData();
  const box = $('narration-text');
  const paras = [];
  const sid = gameState.sceneId;
  const island = ISLANDS[sid];

  if (ui.message.length) {
    document.body.classList.remove('narr-min');
    $('btn-narr').setAttribute('aria-expanded', 'true'); $('btn-narr').textContent = 'Küçült';
    ui.message.forEach((t) => paras.push(el('p', { class: 'msg', text: t })));
  } else if (island && gameState.solvedPuzzles.includes(sid) && !gameState.takenRewards.includes(sid)) {
    paras.push(el('p', { text: island.reward.text }));
  } else if (sid === 'final' && gameState.placedEvidence.length === 4) {
    paras.push(el('p', { text: FINAL.bookOpen }));
  } else {
    scene.intro.forEach((t) => paras.push(el('p', { class: t.startsWith('Deniz (içinden)') ? 'inner' : '', text: t })));
  }
  // Ödül bekliyorsa ödül metnini her zaman göster (mesajın altında).
  if (ui.message.length && island && gameState.solvedPuzzles.includes(sid) && !gameState.takenRewards.includes(sid)) {
    paras.push(el('p', { text: island.reward.text }));
  }
  // Deniz'in alaycı iç sesi ayrı, işaretli paragraf olarak gösterilir.
  const out = [];
  paras.forEach((p) => {
    const parts = p.textContent.split(/\s(?=Deniz \(içinden\):)/);
    parts.forEach((t) => out.push(el('p', { class: t.startsWith('Deniz (içinden)') ? 'inner' : '', text: t })));
  });
  box.replaceChildren(...out);
  if (mode3d) feedSubs(out.map((p) => p.textContent));
}

function renderActions(scene) {
  const box = $('actions');
  const sid = gameState.sceneId;
  const groups = [];

  // İncelenebilirler (hotspotlarla aynı liste: piksel aramaya gerek yok)
  const list = el('div', { class: 'inspect-list', role: 'group', 'aria-label': 'İncelenebilir nesneler' },
    el('span', { class: 'group-label', text: 'İncele:' }),
    ...scene.hotspots.map((h) => {
      const seen = gameState.inspectedClues.includes(`${sid}:${h.id}`);
      return el('button', { type: 'button', class: 'btn btn-chip' + (seen ? ' is-seen' : ''), onclick: () => inspect(sid, h) },
        h.label, seen ? el('span', { class: 'sr-only', text: ' (incelendi)' }) : null);
    }));
  groups.push(list);

  const main = el('div', { class: 'main-actions' });
  if (sid === 'iskele') {
    main.append(el('button', { type: 'button', class: 'btn btn-primary', onclick: () => goTo('salon') }, 'Vapura bin'));
  } else if (sid === 'salon') {
    const next = nextIsland();
    if (next) {
      const unlocked = isUnlocked(next);
      main.append(el('button', { type: 'button', class: 'btn btn-primary', 'aria-disabled': String(!unlocked), onclick: () => goTo(next) },
        `İskeleye in: ${ISLANDS[next].name}`));
      if (!unlocked) main.append(el('span', { class: 'small', text: UI.needEnvelope }));
    } else {
      main.append(el('button', { type: 'button', class: 'btn btn-primary', onclick: () => goTo('final') }, 'Büyükada: Aya Yorgi yokuşu'));
    }
    const done = ISLAND_ORDER.filter((id) => gameState.takenRewards.includes(id));
    if (done.length) {
      main.append(el('span', { class: 'route-label', text: 'Rota:' }),
        ...done.map((id) => el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => goTo(id) }, `${ISLANDS[id].name}'ya dön`)));
    }
  } else if (ISLANDS[sid]) {
    const island = ISLANDS[sid];
    const solved = gameState.solvedPuzzles.includes(sid);
    const taken = gameState.takenRewards.includes(sid);
    if (!solved) {
      main.append(el('button', { type: 'button', class: 'btn btn-primary', onclick: () => openPuzzle(sid) }, PUZZLES[sid].title));
    } else if (!taken) {
      main.append(el('button', { type: 'button', class: 'btn btn-primary', 'data-take': true, onclick: () => takeReward(sid) }, island.reward.take));
    }
    main.append(el('button', { type: 'button', class: 'btn' + (taken ? ' btn-primary' : ''), onclick: () => goTo(gameState.islandIndex >= 4 ? 'final' : 'salon') },
      gameState.islandIndex >= 4 && taken ? 'Vapura dön (son)' : 'Vapura dön'));
  } else if (sid === 'final') {
    const slots = el('ol', { class: 'slots', 'aria-label': 'Dönüş masasındaki dört yuva' });
    ITEM_ORDER.forEach((id) => {
      const placed = gameState.placedEvidence.includes(id);
      slots.append(el('li', { class: 'slot' + (placed ? ' is-placed' : '') },
        el('img', { src: ITEMS[id].icon, alt: '', width: '40', height: '40' }),
        el('span', { class: 'slot-name', text: FINAL.slots[id] }),
        el('button', { type: 'button', class: 'btn btn-small', 'data-place': id, disabled: placed, onclick: () => placeEvidence(id) },
          placed ? 'Yerleşti' : `Yerleştir: ${ITEMS[id].short}`)));
    });
    main.append(slots);
    if (gameState.placedEvidence.length === 4 && !apologized()) {
      main.append(el('button', { type: 'button', class: 'btn btn-primary', 'data-apology': true, onclick: () => startApology() }, 'Kaptanla konuş'));
    }
    if (gameState.placedEvidence.length === 4 && apologized()) {
      main.append(el('p', { class: 'choice-prompt', text: FINAL.choicePrompt }),
        el('div', { class: 'choices', role: 'group', 'aria-label': FINAL.choicePrompt },
          ...FINAL.choices.map((c) => el('button', { type: 'button', class: 'btn btn-choice', 'data-choice': c.id, onclick: () => chooseEnding(c.id) }, c.label))));
    }
  }
  groups.push(main);
  box.replaceChildren(...groups);
}

function renderJournal() {
  const inv = $('inventory');
  inv.replaceChildren(...ITEM_ORDER.map((id) => {
    const has = gameState.inventory.includes(id);
    const it = ITEMS[id];
    return el('li', { class: 'inv-item' + (has ? '' : ' is-missing') },
      el('img', { src: it.icon, alt: '', width: '48', height: '48' }),
      el('div', {},
        el('strong', { text: has ? it.name : 'Eksik kayıt' }),
        el('span', { class: 'small', text: has ? `${ISLANDS[it.island].name} · mühür ${it.digit}` : `${ISLANDS[it.island].name} · henüz alınmadı` }),
        has ? el('p', { class: 'small', text: it.text }) : null));
  }));
  const box = $('journal-entries');
  const sections = JOURNAL_CATS.map((cat) => {
    const entries = gameState.journalEntries.filter((id) => JOURNAL[id].cat === cat);
    if (!entries.length) return null;
    return el('section', { class: 'j-section' }, el('h4', { text: cat }),
      el('ul', {}, ...entries.map((id) => el('li', { text: JOURNAL[id].text }))));
  }).filter(Boolean);
  box.replaceChildren(...(sections.length ? sections : [el('p', { class: 'small', text: 'Henüz not yok.' })]));
}

function renderEnding() {
  const e = ENDINGS[gameState.ending];
  $('ending-img').src = e.image;
  $('ending-img').alt = e.title === 'SON SEFER' ? 'Başlangıçtaki yağmurlu iskele ve bekleyen vapur.' : e.title === 'YENİ KAPTAN' ? 'Boş vapur salonu; kaptan kapısının ışığı yanıyor.' : 'Sisten çıkan boş iskele ve şafak çizgisi.';
  $('screen-ending').dataset.ending = gameState.ending;
  $('ending-kind').textContent = `Son: ${e.kind}`;
  $('ending-title').textContent = e.title;
  $('ending-text').replaceChildren(...e.text.map((t) => el('p', { text: t })));
  $('ending-last').textContent = `“${e.last}”`;
  $('ending-extra').textContent = e.extra || '';
  $('ending-summary').textContent = e.summary + ' Kayıt silinmedi; diğer sonları “Finali yeniden dene” ile görebilirsin.';
  const n = notesFound();
  $('ending-notes').textContent = n === NOTE_SCENES.length ? NOTES_ENDING.all : NOTES_ENDING.some(n, NOTE_SCENES.length);
}

// ---------- DİYALOG (focus trap, Escape, odağı geri verme) ----------
function openDialog(builder, { onClose } = {}) {
  ui.lastFocus = document.activeElement;
  ui.dialogOnClose = onClose || null;
  const body = $('dialog-body');
  body.replaceChildren();
  builder(body);
  $('dialog-root').hidden = false;
  syncWorld();
  const first = body.querySelector('[data-first]') || body.querySelector('button, input, [tabindex]:not([tabindex="-1"])') || $('dialog-close');
  first.focus();
}

function closeDialog(restoreFocus = true) {
  if ($('dialog-root').hidden) return;
  $('dialog-root').hidden = true;
  $('dialog-body').replaceChildren();
  syncWorld();
  const cb = ui.dialogOnClose; ui.dialogOnClose = null;
  if (cb) cb();
  if (restoreFocus) {
    if (ui.lastFocus && document.contains(ui.lastFocus)) ui.lastFocus.focus();
    else if (ui.screen === 'game' && $('world') && !$('world').hidden) $('world').focus();
  }
}

function trapFocus(e) {
  if ($('dialog-root').hidden || e.key !== 'Tab') return;
  const f = [...$('dialog').querySelectorAll('button:not([disabled]), input, [href], [tabindex]:not([tabindex="-1"])')].filter((n) => n.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

function openPuzzle(id) {
  if (gameState.solvedPuzzles.includes(id)) return;
  openDialog((body) => {
    renderPuzzle(id, body, {
      solved: false,
      onWrong: (fb) => onPuzzleWrong(id, fb),
      onSolved: () => {
        solvePuzzle(id);
        setTimeout(() => {
          closeDialog(false);
          const take = document.querySelector('[data-take]');
          if (take) take.focus(); else focusNarration();
        }, 650);
      }
    });
  });
}

function confirmDialog(text, onYes, yesLabel = 'Evet, sıfırla') {
  openDialog((body) => {
    body.append(el('h2', { class: 'dlg-title', id: 'dlg-title', text: 'Emin misin?' }), el('p', { text }),
      el('div', { class: 'btn-row' },
        el('button', { type: 'button', class: 'btn', 'data-first': true, onclick: () => closeDialog() }, 'Vazgeç'),
        el('button', { type: 'button', class: 'btn btn-danger', onclick: () => { closeDialog(false); onYes(); } }, yesLabel)));
  });
}

function openSettings() {
  openDialog((body) => {
    const fear = el('fieldset', { class: 'fear-choice compact' }, el('legend', { text: 'Korku düzeyi' }),
      ...[['standard', 'Standart korku'], ['low', 'Düşük korku']].map(([v, l]) => el('label', { class: 'radio-ticket' },
        el('input', { type: 'radio', name: 'fear-dlg', value: v, checked: settings.fear === v, onchange: () => setFear(v), 'data-first': settings.fear === v }),
        el('span', {}, el('strong', { text: l })))));
    const rm = el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: settings.reducedMotion,
      onchange: (e) => { settings.reducedMotion = e.target.checked; applySettings(); commit({ render: false }); } }), ' Azaltılmış hareket (sis, parallax ve yaklaşma hareketleri kapalı)');
    const snd = el('button', { type: 'button', class: 'btn', 'aria-pressed': String(audio.isEnabled()),
      onclick: async (e) => { await toggleSound(); e.target.textContent = audio.isEnabled() ? 'Sesi kapat' : 'Sesi aç'; e.target.setAttribute('aria-pressed', String(audio.isEnabled())); } },
      audio.isEnabled() ? 'Sesi kapat' : 'Sesi aç');
    const q = mode3d ? el('fieldset', { class: 'fear-choice compact' }, el('legend', { text: 'Grafik kalitesi' }),
      ...[['high', 'Yüksek', 'Gölgeler, sis ve keskin görüntü'], ['low', 'Düşük', 'Zayıf bilgisayar ve telefonlar için']].map(([v, l, d]) => el('label', { class: 'radio-ticket' },
        el('input', { type: 'radio', name: 'quality-dlg', value: v, checked: (settings.quality || 'high') === v, onchange: () => { settings.quality = v; world.setQuality(v); commit({ render: false }); } }),
        el('span', {}, el('strong', { text: l }), el('small', { text: d }))))) : null;
    body.append(el('h2', { class: 'dlg-title', id: 'dlg-title', text: 'Ayarlar' }), fear, rm, ...(q ? [q] : []),
      el('div', { class: 'btn-row' }, snd),
      el('p', { class: 'small', text: 'Ses hiçbir bulmacanın tek ipucu değildir; bütün anonslar yazılıdır.' }),
      el('div', { class: 'btn-row' },
        el('button', { type: 'button', class: 'btn', onclick: () => { closeDialog(false); toTitle(); } }, 'Ana menü'),
        el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => { closeDialog(false); confirmDialog(UI.newGameConfirm, newGame); } }, 'Yeni oyun')));
  });
}

function openPause() {
  ui.paused = true;
  cancelScares();
  audio.setPaused(true);
  document.body.classList.add('paused');
  openDialog((body) => {
    body.append(el('h2', { class: 'dlg-title', id: 'dlg-title', text: 'Duraklatıldı' }), el('p', { text: UI.paused }),
      el('div', { class: 'btn-row' }, el('button', { type: 'button', class: 'btn btn-primary', 'data-first': true, onclick: () => closeDialog() }, 'Devam et')));
  }, { onClose: () => { ui.paused = false; audio.setPaused(false); document.body.classList.remove('paused'); syncWorld(); } });
}

// ---------- DEFTER PANELİ ----------
function toggleJournal(open) {
  const j = $('journal');
  const want = typeof open === 'boolean' ? open : j.hidden;
  j.hidden = !want;
  $('btn-journal').setAttribute('aria-expanded', String(want));
  document.body.classList.toggle('journal-open', want);
  syncWorld();
  if (want) { renderJournal(); $('btn-journal-close').focus(); }
  else $('btn-journal').focus();
}

// ---------- ODAK ----------
function focusHeading() { requestAnimationFrame(() => $('loc-name') && !$('screen-game').hidden && $('loc-name').focus()); }
function focusNarration() { /* aria-live metni okur; odağı yerinde bırakırız */ }

// ---------- EKRAN GEÇİŞLERİ ----------
function toTitle() {
  endTalk();
  cancelScares();
  toggleJournal(false);
  ui.screen = 'title';
  render();
  $('btn-continue').disabled ? $('btn-start').focus() : $('btn-continue').focus();
}

function continueGame() {
  if (!gameState) {
    const { state } = storage.loadGame();
    if (!state) return render();
    gameState = state;
  }
  ui.screen = 'game';
  ui.message = [];
  render();
  if (gameState.sceneId === 'ending') $('ending-title').focus(); else focusHeading();
}

// ---------- BAŞLATMA ----------
function init() {
  mode3d = world.init($('world'), $('world-labels'), $('world-prompt'), { onInteract: worldInteract, onExit: worldExit,
    onStep: (surf, run, wet) => audio.step(surf, run, wet), onMove: (m) => document.body.classList.toggle('is-moving', m),
    onCaught: onCaught, onAlert: onAlert, onEvent: onWorldEvent });
  document.body.classList.toggle('mode-3d', mode3d);
  if (mode3d) {
    document.querySelectorAll('[data-move]').forEach((b) => {
      const d = b.dataset.move;
      const on = (e) => { e.preventDefault(); world.setTouchMove(d, true); };
      const off = () => world.setTouchMove(d, false);
      b.addEventListener('pointerdown', on); ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, off));
    });
    document.querySelectorAll('[data-rot]').forEach((b) => {
      const v = Number(b.dataset.rot);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); world.setTouchRotate(v); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => world.setTouchRotate(0)));
    });
    $('tc-act').addEventListener('click', () => world.interact());
    world.setQuality(settings.quality === 'low' ? 'low' : 'high');
    $('minimap-btn').addEventListener('click', () => toggleBigMap());
    $('bigmap-close').addEventListener('click', () => toggleBigMap(false));
    $('voyage-skip').addEventListener('click', () => world.skipVoyage());
    requestAnimationFrame(minimapLoop);
  }
  $('title-blurb').textContent = TITLE.blurb;
  $('warning-text').textContent = TITLE.warning;
  $('credits-text').textContent = TITLE.credits;

  const loaded = storage.loadGame();
  if (loaded.status === 'ok') {
    gameState = loaded.state;
    settings = { ...settings, ...gameState.settings, sound: false };
  }

  $('btn-start').addEventListener('click', () => {
    const { status } = storage.loadGame();
    if (status === 'ok' || gameState) confirmDialog('Kayıtlı bir yolculuk var. Yeni oyun onu silecek. Korku ve ses ayarların korunur.', newGame, 'Yeni oyun başlat');
    else newGame();
  });
  $('btn-continue').addEventListener('click', continueGame);
  $('btn-title-sound').addEventListener('click', () => toggleSound());
  $('btn-sound').addEventListener('click', () => toggleSound());
  $('btn-pause').addEventListener('click', openPause);
  $('btn-settings').addEventListener('click', openSettings);
  $('btn-journal').addEventListener('click', () => toggleJournal());
  $('btn-howto').addEventListener('click', openHowto);
  $('talk-next').addEventListener('click', nextTalk);
  $('btn-narr-open').addEventListener('click', () => toggleNarr());
  $('btn-narr-close').addEventListener('click', () => toggleNarr(false));
  $('btn-narr').addEventListener('click', () => {
    const min = document.body.classList.toggle('narr-min');
    $('btn-narr').setAttribute('aria-expanded', String(!min)); $('btn-narr').textContent = min ? 'Anlatımı aç' : 'Küçült';
  });
  $('btn-objects').addEventListener('click', () => {
    const on = document.body.classList.toggle('show-objects');
    $('btn-objects').setAttribute('aria-expanded', String(on));
  });
  $('btn-journal-close').addEventListener('click', () => toggleJournal(false));
  $('btn-credits-close').addEventListener('click', () => { $('credits').hidden = true; $('btn-start').focus(); });
  $('dialog-close').addEventListener('click', () => closeDialog());
  $('dialog-root').addEventListener('click', (e) => { if (e.target === $('dialog-root')) closeDialog(); });
  $('btn-retry-final').addEventListener('click', retryFinal);
  $('btn-to-title').addEventListener('click', toTitle);
  $('btn-new-game').addEventListener('click', () => confirmDialog(UI.newGameConfirm, newGame));
  document.querySelectorAll('input[name="fear"]').forEach((r) => r.addEventListener('change', () => setFear(r.value)));

  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA/.test(e.target.tagName);
    if (ui.talk && !e.repeat) {
      if (e.key === 'e' || e.key === 'E') { e.preventDefault(); nextTalk(); return; }
      if (e.key === 'Escape') { e.preventDefault(); endTalk(); return; }
    }
    if ((e.key === 'e' || e.key === 'E') && !e.repeat && !$('dialog-root').hidden && $('dialog').classList.contains('is-paper')) { e.preventDefault(); closeDialog(); return; }
    if (!typing && !e.repeat && ui.screen === 'game' && $('dialog-root').hidden && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key === 'j' || e.key === 'J') { e.preventDefault(); toggleJournal(); return; }
      if (mode3d && (e.key === 'g' || e.key === 'G')) { e.preventDefault(); showMission(computeObjective(), true); return; }
      if (mode3d && (e.key === 'n' || e.key === 'N')) { e.preventDefault(); toggleNarr(); return; }
      if (mode3d && (e.key === 'q' || e.key === 'Q')) { e.preventDefault(); nextSub(); return; }
      if ((e.key === 'p' || e.key === 'P') && $('journal').hidden) { e.preventDefault(); openPause(); return; }
    }
    if ((e.key === 'm' || e.key === 'M') && !e.repeat && !/INPUT|TEXTAREA/.test(e.target.tagName) && $('dialog-root').hidden && ui.screen === 'game') { toggleBigMap(); }
    if (e.key === 'Escape') {
      if (!$('bigmap').hidden) { e.preventDefault(); toggleBigMap(false); return; }
      if (!$('dialog-root').hidden) { e.preventDefault(); closeDialog(); return; }
      if (!$('journal').hidden) { e.preventDefault(); toggleJournal(false); }
    }
    trapFocus(e);
  });

  // Hafif parallax (azaltılmış harekette kapalı)
  $('stage').addEventListener('pointermove', (e) => {
    if (isReducedMotion()) return;
    const r = $('stage').getBoundingClientRect();
    const dx = ((e.clientX - r.left) / r.width - 0.5) * -8;
    const dy = ((e.clientY - r.top) / r.height - 0.5) * -6;
    $('scene-img').style.setProperty('--px', `${dx}px`);
    $('scene-img').style.setProperty('--py', `${dy}px`);
  });
  systemReducedMotion.addEventListener?.('change', applySettings);
  window.addEventListener('blur', () => cancelScares());

  render();
}

init();

// Denetim ve test için salt-okunur erişim (oyun mantığını değiştirmez).
window.__sonVapur = { get state() { return gameState ? structuredClone(gameState) : null; }, get world() { return mode3d ? world.debugInfo() : null; }, get mode3d() { return mode3d; }, debug: { event: (k) => world.triggerEvent(k), tp: (x, z, ry, y) => world.debugTeleport(x, z, ry, y), wake: (n) => world.wakeStalkers(n), seats: () => world.seatCount() } };
