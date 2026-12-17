// SON VAPUR — Üçüncü şahıs 3D dünya (Three.js, yerel kopya: js/vendor).
// Bütün geometri koddan üretilir; dış model, doku veya görsel indirilmez.
import * as THREE from './vendor/three.module.min.js';
import { MAPS } from './maps3d.js';
import * as TX from './textures.js';

const C = { night: 0x07131C, paper: 0xE7DCC4, amber: 0xC89B5E, moss: 0x59766F, rust: 0x8A443B, ink: 0x1b140e };
const PLAYER_R = 0.32;
const INTERACT_R = 2.0;

let renderer, scene, camera, clock, canvas, labelsEl, promptEl;
let cb = {};
let ok = false;
let active = false;
let reducedMotion = false;
let currentId = null;
let map = null;
let player, playerLight, rain = null, tagsMesh = null, tagData = [], doorLeak = null, slotMeshes = {};
let outerShells = [];
let quality = 'high';
let water = null, waterTex = null, moon = null, lantern = null, lanternLight = null, mistSprites = [], beam = null, objectiveId = null, haloSprites = [];
let voyage = null, pendingScene = null;
let locked = false, manualCamT = 0, booth = null, wasMoving = false;
const moveLatch = { key: '', yaw: 0 };
let interactables = []; // { id, kind:'object'|'exit', label, pos:Vector3, marker, labelEl, puzzle }
let nearest = null;
let yaw = 0, targetYaw = null;
const keys = new Set();
const touchMove = { f: 0, r: 0 };
let touchRot = 0;
let scareObjs = [];
let scareTimers = [];
let scareAnims = [];
// v5: el feneri, ortam ışığı, lambalar, korku olayları, yönlendirme
let flash = null, hemi = null, lamps = [], evT = 25, cullables = [], cullT = 0, shake = 0;
let wpEl = null, corona = null, navGrid = null, route = [], routeT = 0, flashOff = 0;

const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.05, ...opts });
const tmat = (tex, opts = {}) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0.04, ...opts });
const glow = (color, intensity = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.6 });

function box(w, h, d, material, x = 0, y = 0, z = 0, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.rotation.y = ry;
  return m;
}
function cyl(rt, rb, h, material, x = 0, y = 0, z = 0, seg = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.position.set(x, y, z);
  return m;
}
function plane(w, h, material, x, y, z, ry = 0, rx = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, 0);
  return m;
}
function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// ---------- KURULUM ----------
export function init(canvasEl, labels, prompt, callbacks) {
  canvas = canvasEl; labelsEl = labels; promptEl = prompt; cb = callbacks;
  // WebGL yoksa Three.js'e hiç başvurmadan 2D illüstrasyon moduna düşülür.
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) { ok = false; return false; }
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    ok = false;
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.45;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  applyQuality();
  camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 200);
  clock = new THREE.Timer();
  ok = true;

  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement);
  resize();
  bindInput();
  renderer.setAnimationLoop(loop);
  return true;
}

export const isOk = () => ok;

function applyQuality() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 1.5 : 1));
  renderer.shadowMap.enabled = quality === 'high';
}
export function setQuality(q) {
  const nq = q === 'low' ? 'low' : 'high';
  if (nq === quality) return;
  quality = nq;
  applyQuality();
  resize();
  if (currentId) { const id = currentId; const keep = player ? { x: player.position.x, z: player.position.z, ry: player.rotation.y } : null; currentId = null; build(id); if (keep) { player.position.set(keep.x, 0, keep.z); player.rotation.y = keep.ry; } update(lastCtx); }
}

function resize() {
  if (!ok) return;
  const r = canvas.parentElement.getBoundingClientRect();
  const w = Math.max(1, Math.floor(r.width)), h = Math.max(1, Math.floor(r.height));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

export function setActive(on) {
  active = !!on;
  if (!active) { keys.clear(); touchMove.f = touchMove.r = 0; touchRot = 0; }
  clock.update();
}
export function setReducedMotion(on) { reducedMotion = !!on; if (rain) rain.visible = !reducedMotion && !!map?.rain; }

// ---------- GİRDİ ----------
function typingTarget(t) { return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); }
const MOVE_KEYS = { w: 'f', arrowup: 'f', s: 'b', arrowdown: 'b', a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r', shift: 'run', z: 'rl', x: 'rr' };

function bindInput() {
  window.addEventListener('keydown', (e) => {
    if (voyage && !e.repeat && !typingTarget(e.target)) {
      const vk = e.key.toLowerCase();
      // E ve Esc her yerden geçer; Enter/boşluk yalnızca oyun alanında (düğmelerin işini bozmaz).
      if (vk === 'e' || vk === 'escape' || ((vk === 'enter' || vk === ' ') && (e.target === canvas || e.target === document.body))) { e.preventDefault(); skipVoyage(); return; }
    }
    if (!active || locked || e.defaultPrevented || typingTarget(e.target)) return;
    const k = e.key.toLowerCase();
    if (k === 'z' || k === 'x') manualCamT = 1.8;
    if (MOVE_KEYS[k]) {
      // Ok tuşları yalnızca odak oyun alanında veya sayfada boştayken yürütür (düğmelerde gezinmeyi bozmaz).
      if (k.startsWith('arrow') && e.target !== canvas && e.target !== document.body) return;
      keys.add(MOVE_KEYS[k]);
      if (k.startsWith('arrow')) e.preventDefault();
    }
    if ((k === 'e' || ((k === 'enter' || k === ' ') && (e.target === canvas || e.target === document.body))) && !e.repeat) {
      e.preventDefault();
      interact();
    }
  });
  window.addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); if (MOVE_KEYS[k]) keys.delete(MOVE_KEYS[k]); });
  window.addEventListener('blur', () => keys.clear());

  let dragging = false, lastX = 0;
  canvas.addEventListener('pointerdown', (e) => { if (voyage) { skipVoyage(); return; } dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); canvas.focus({ preventScroll: true }); });
  canvas.addEventListener('pointermove', (e) => { if (!dragging || !active) return; yaw -= (e.clientX - lastX) * 0.006; lastX = e.clientX; targetYaw = null; manualCamT = 1.8; });
  const end = () => { dragging = false; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
}

// Dokunmatik kontroller (app.js bağlar)
export function setTouchMove(dir, on) {
  if (dir === 'f') touchMove.f = on ? 1 : (touchMove.f === 1 ? 0 : touchMove.f);
  if (dir === 'b') touchMove.f = on ? -1 : (touchMove.f === -1 ? 0 : touchMove.f);
  if (dir === 'r') touchMove.r = on ? 1 : (touchMove.r === 1 ? 0 : touchMove.r);
  if (dir === 'l') touchMove.r = on ? -1 : (touchMove.r === -1 ? 0 : touchMove.r);
}
export function setTouchRotate(v) { touchRot = v; if (v) manualCamT = 1.8; }

export function interact() {
  if (!active || locked || !nearest) return;
  if (nearest.kind === 'exit') cb.onExit?.(nearest.id);
  else {
    // Deniz nesneye döner ve uzanır
    const want = Math.atan2(nearest.pos.x - player.position.x, nearest.pos.z - player.position.z);
    anim.face = want; anim.reach = 1;
    cb.onInteract?.(nearest.id);
  }
}

// ---------- SAHNE KURMA ----------
let lastCtx = {};
export function setScene(id, ctx) {
  if (!ok) return;
  if (voyage) { pendingScene = { id, ctx }; return; }
  lastCtx = ctx;
  if (id !== currentId) build(id, ctx);
  update(ctx);
}

function clearScene() {
  cancelScare();
  if (scene) {
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.map?.dispose(); m.dispose(); });
    });
  }
  labelsEl.replaceChildren();
  interactables = []; outerShells = []; slotMeshes = {}; rain = null; tagsMesh = null; tagData = []; doorLeak = null; nearest = null;
  water = null; waterTex = null; moon = null; mistSprites = []; beam = null; haloSprites = []; splashes = []; booth = null; locked = false; captain = null;
  stalkers = []; safeZones = []; village = null; catching = false; stalkersAwake = false; danger = 0;
  ferryScroll = []; ferryLamps = []; flash = null; hemi = null; lamps = []; evT = 22 + Math.random() * 10; cullables = []; wpEl = null; corona = null; navGrid = null; route = []; shake = 0; flashOff = 0;
}

function build(id) {
  clearScene();
  currentId = id;
  map = { ...MAPS[id], colliders: [...(MAPS[id].colliders || [])] };
  scene = new THREE.Scene();
  const fogColor = map.kind === 'final' ? 0x1a2a30 : 0x08141c;
  scene.background = new THREE.Color(fogColor);
  scene.fog = new THREE.FogExp2(fogColor, map.fog * (map.kind === 'interior' ? 1 : 0.75));
  const dark = !!map.village || map.kind === 'city';
  hemi = new THREE.HemisphereLight(0x6a8a9a, 0x1a120c, (map.ambient ?? 0.9) * (dark ? 0.42 : 0.9));
  hemi.userData.base = hemi.intensity;
  scene.add(hemi);
  if (dark) scene.fog.density *= 1.25;

  buildSky();
  if (map.kind === 'pier' || map.kind === 'city') buildPier();
  if (map.kind === 'final') buildFinalPier();
  if (map.kind !== 'interior') buildHorizon();
  if (map.kind === 'ferry') buildFerryDecks();
  (map.rooms || []).forEach(buildRoom);
  (map.props || []).forEach((p) => (p.t === 'hill' ? buildProp(p) : withY(groundY(p.x || 0, p.z || 0), () => buildProp(p))));
  if (map.village) buildVillage(map.village);
  if (map.lamps) map.lamps.forEach(([x, z]) => withY(groundY(x, z), () => buildStreetLamp(x, z)));
  if (map.patrol && !map.village) village = { patrol: map.patrol, spawn: map.spawnPts };
  if (map.rain) buildRain();
  if (quality === 'high' && map.kind !== 'interior') buildMist();

  // Oyuncu
  player = buildPlayer();
  player.position.set(map.spawn.x, groundY(map.spawn.x, map.spawn.z), map.spawn.z);
  yaw = map.spawn.yaw || 0; targetYaw = null;
  player.rotation.y = Math.PI + yaw; // sırtı kameraya dönük
  scene.add(player);
  playerLight = new THREE.PointLight(0x9fb8c4, dark ? 2.2 : 5, dark ? 5 : 7, 1.6);
  scene.add(playerLight);
  // Fenerin önüne düşen dar ışık hüzmesi: karanlıkta ileriyi yalnızca bu gösterir
  if (map.kind !== 'interior' && map.kind !== 'ferry') {
    flash = new THREE.SpotLight(0xffe2b0, dark ? 60 : 30, 26, 0.5, 0.6, 1.2);
    flash.userData.base = flash.intensity;
    scene.add(flash); scene.add(flash.target);
  }

  // Etkileşim noktaları
  for (const [oid, p] of Object.entries(map.objects || {})) addInteractable(oid, 'object', p);
  (map.exits || []).forEach((ex) => addInteractable(ex.id, 'exit', { x: ex.x, z: ex.z, y: ex.y ?? 0.6 }, ex.label));
  buildBeam();
  enableShadows();
  placeCamera(true);
  // Silinmişler
  grace = 4; stamina = 1; staminaLock = false;
  if (map.watcher) spawnWatcher(map.watcher.x, map.watcher.z);
  if (map.stalkers) spawnStalkers(map.stalkers);
}

function enableShadows() {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    const basic = m && (m.isMeshBasicMaterial || m.transparent || (m.emissiveIntensity && m.emissiveIntensity > 0.9));
    o.castShadow = !basic && o !== water && !o.userData.noShadowCast;
    o.receiveShadow = !basic;
  });
}

function buildSky() {
  const variant = map.kind === 'final' ? 'dawn' : 'night';
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(160, 32, 16), new THREE.MeshBasicMaterial({ map: TX.sky(variant), side: THREE.BackSide, fog: false, depthWrite: false }));
  skyMesh.name = 'sky';
  scene.add(skyMesh);
  // Ay ve ay ışığı
  const moonDir = new THREE.Vector3(-0.45, 0.55, -0.7).normalize();
  if (map.kind !== 'final') {
    const ms = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.halo(), color: 0xd8e4e8, fog: false, depthWrite: false, transparent: true }));
    ms.position.copy(moonDir.clone().multiplyScalar(140)); ms.scale.setScalar(26); ms.name = 'moonSprite';
    scene.add(ms);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), new THREE.MeshBasicMaterial({ color: 0xe9eef0, fog: false }));
    disc.position.copy(moonDir.clone().multiplyScalar(139)); disc.lookAt(0, 0, 0); disc.name = 'moonDisc';
    scene.add(disc);
  }
  moon = new THREE.DirectionalLight(map.kind === 'final' ? 0xe8c99a : 0x8fb0c8, map.kind === 'interior' ? 0.25 : (map.village || map.kind === 'city') ? 0.38 : 0.9);
  moon.userData.dir = moonDir;
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  const sc = moon.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 60;
  moon.shadow.bias = -0.0015; moon.shadow.normalBias = 0.03;
  scene.add(moon); scene.add(moon.target);
}

function buildHorizon() {
  const rnd = seeded(map.kind === 'final' ? 77 : 41);
  const hills = new THREE.MeshBasicMaterial({ color: 0x0b1820, fog: false });
  // Uzak adalar ve şehir silüeti
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rnd() * 0.5;
    const d = 110 + rnd() * 25;
    const w = 14 + rnd() * 26, h = 3 + rnd() * 7;
    const g = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), hills);
    g.scale.set(w, h, w * 0.4);
    g.position.set(Math.sin(a) * d, -0.5, Math.cos(a) * d);
    g.lookAt(0, -0.5, 0);
    scene.add(g);
  }
  // Kıyı ışıkları
  const pts = [], cols = [];
  for (let i = 0; i < 260; i++) {
    const a = rnd() * Math.PI * 2, d = 105 + rnd() * 30;
    pts.push(Math.sin(a) * d, 0.3 + rnd() * 3.5, Math.cos(a) * d);
    const warm = rnd() < 0.7; cols.push(warm ? 0.95 : 0.7, warm ? 0.75 : 0.85, warm ? 0.45 : 0.95);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.9, vertexColors: true, fog: false, transparent: true, opacity: map.kind === 'final' ? 0.25 : 0.8, sizeAttenuation: true })));
}

function buildMist() {
  const tex = TX.mist();
  const rnd = seeded(13);
  for (let i = 0; i < 22; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.2, depthWrite: false, color: 0x6f8a90 }));
    s.scale.set(9 + rnd() * 8, 3 + rnd() * 2, 1);
    s.position.set((rnd() - 0.5) * 44, 0.3 + rnd() * 0.8, -6 - rnd() * 30);
    s.userData.v = 0.15 + rnd() * 0.3;
    scene.add(s); mistSprites.push(s);
  }
}

function buildBeam() {
  const m = new THREE.MeshBasicMaterial({ color: 0xC89B5E, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 14, 20, 1, true), m);
  beam.visible = false;
  scene.add(beam);
  // GTA tarzı yerde parlayan görev halkası
  corona = new THREE.Group();
  const cm = new THREE.MeshBasicMaterial({ map: coronaTex(), color: 0xf2c46a, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const cyl1 = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.5, 28, 1, true), cm); cyl1.position.y = 0.75; corona.add(cyl1);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 32), new THREE.MeshBasicMaterial({ color: 0xf2c46a, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; corona.add(ring);
  corona.visible = false; corona.userData.ring = ring;
  scene.add(corona);
  setObjective(objectiveId);
}

export function setObjective(id) {
  objectiveId = id || null;
  if (!beam) return;
  const it = interactables.find((x) => x.id === objectiveId && x.enabled);
  beam.visible = !!it;
  if (it) beam.position.set(it.pos.x, 7, it.pos.z);
  if (corona) { corona.visible = !!it; if (it) corona.position.set(it.pos.x, map.decks ? (it.pos.y > 2.6 ? DECK : 0) + 0.02 : groundY(it.pos.x, it.pos.z), it.pos.z); }
  route = []; routeT = 0;
}

function addInteractable(id, kind, p, label = '') {
  const marker = new THREE.Mesh(
    kind === 'exit' ? new THREE.TorusGeometry(0.45, 0.04, 6, 28) : new THREE.OctahedronGeometry(0.09),
    glow(kind === 'exit' ? C.moss : C.amber, 1.6));
  if (kind === 'exit') { marker.rotation.x = Math.PI / 2; marker.position.set(p.x, 0.08, p.z); }
  else marker.position.set(p.x, p.y + 0.38, p.z);
  scene.add(marker);
  const el = document.createElement('div');
  el.className = 'wlabel' + (kind === 'exit' ? ' is-exit' : '');
  el.textContent = label;
  labelsEl.append(el);
  interactables.push({ id, kind, label, pos: new THREE.Vector3(p.x, p.y ?? 0.6, p.z), marker, labelEl: el, baseY: marker.position.y, enabled: true });
}

// ctx: { objects: [{id,label,seen,puzzle}], stage, placed:[], solvedHere }
function update(ctx) {
  const byId = new Map((ctx.objects || []).map((o) => [o.id, o]));
  for (const it of interactables) {
    if (it.kind === 'exit') { it.enabled = true; continue; }
    const o = byId.get(it.id);
    it.enabled = !!o;
    it.marker.visible = !!o;
    if (!o) { it.labelEl.hidden = true; continue; }
    it.label = o.label;
    it.labelEl.textContent = o.label;
    it.labelEl.classList.toggle('is-seen', !!o.seen);
    it.marker.material.color.setHex(o.seen ? C.moss : C.amber);
    it.marker.material.emissive.setHex(o.seen ? C.moss : C.amber);
    it.marker.scale.setScalar(o.puzzle && !o.seen ? 1.5 : 1);
  }
  if (doorLeak) doorLeak.visible = (ctx.stage ?? 0) >= 2;
  setObjective(objectiveId);
  for (const [id, m] of Object.entries(slotMeshes)) m.visible = (ctx.placed || []).includes(id);
}

// ---------- YAPI PARÇALARI ----------
function buildWater(size = 300) {
  waterTex = TX.waterNormal();
  waterTex.repeat.set(size / 14, size / 14);
  const m = new THREE.MeshStandardMaterial({ color: 0x0a1f2b, roughness: 0.4, metalness: 0.22, normalMap: waterTex, normalScale: new THREE.Vector2(0.35, 0.35) });
  water = plane(size, size, m, 0, -0.45, 0, 0, -Math.PI / 2);
  water.receiveShadow = false;
  scene.add(water);
  // Ay yansıması şeridi
  if (map.kind !== 'final') {
    const refl = new THREE.Mesh(new THREE.PlaneGeometry(3, 90), new THREE.MeshBasicMaterial({ color: 0x9fb8c8, transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    refl.rotation.x = -Math.PI / 2; refl.rotation.z = Math.atan2(-0.45, -0.7);
    refl.position.set(-0.45 * 45, -0.42, -0.7 * 45);
    refl.name = 'moonRefl';
    scene.add(refl);
  }
}

function buildPier() {
  buildWater();
  const wood = tmat(TX.planks(0x4a3624, [1.2, 4], 11));
  scene.add(box(3, 0.14, 11, wood, 0, 0, 7));
  const post = tmat(TX.planks(0x241810, [0.3, 1], 3));
  for (let z = 2; z <= 12.5; z += 1.75) {
    scene.add(cyl(0.13, 0.13, 1.9, post, -1.55, -0.1, z));
    scene.add(cyl(0.13, 0.13, 1.9, post, 1.55, -0.1, z));
  }
  // Halat korkuluk
  const rope = mat(0x5a4a36, { roughness: 1 });
  for (const x of [-1.55, 1.55]) {
    for (let z = 2; z < 12.5; z += 1.75) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.75, 6), rope);
      r.rotation.x = Math.PI / 2; r.position.set(x, 0.78, z + 0.875); scene.add(r);
    }
  }
  // Rıhtım duvarı (taş)
  scene.add(box(22, 0.9, 0.7, tmat(TX.cobbles(0x34302b, [8, 0.4], 6)), 0, -0.35, 2.15));
  buildFerry(0, 15.4);
}

function buildFerry(x, z) {
  const g = new THREE.Group();
  const hull = tmat(TX.rust(0x1a2a32, [6, 1], 8), { roughness: 0.6, metalness: 0.3 });
  const white = tmat(TX.boards(0xb8b2a2, [8, 1], 9), { roughness: 0.7 });
  // Gövde (pruva sivri)
  const shape = new THREE.Shape();
  shape.moveTo(-7.5, -2); shape.lineTo(6, -2); shape.quadraticCurveTo(8.5, 0, 6, 2); shape.lineTo(-7.5, 2); shape.lineTo(-7.5, -2);
  const hullGeo = new THREE.ExtrudeGeometry(shape, { depth: 2.4, bevelEnabled: false });
  hullGeo.rotateX(-Math.PI / 2);
  const hm = new THREE.Mesh(hullGeo, hull); hm.position.y = -0.9; g.add(hm);
  g.add(box(15.4, 0.12, 4.05, mat(0x8A443B), -0.6, 0.5, 0)); // su hattı bandı
  g.add(box(11, 1.7, 3.2, white, -1, 2.35, 0));
  g.add(box(7, 1.2, 2.6, white, -1.5, 3.8, 0));
  g.add(box(2.4, 0.9, 2.2, white, 2.2, 3.65, 0));
  const funnel = cyl(0.55, 0.6, 2.4, mat(0x1a1714), -2.2, 5.3, 0, 16); g.add(funnel);
  g.add(cyl(0.57, 0.62, 0.3, mat(0xC89B5E), -2.2, 5.9, 0, 16));
  // pencereler
  const rnd = seeded(23);
  for (let i = 0; i < 10; i++) {
    const lit = rnd() < 0.3 || i === 6;
    const wm = lit ? glow(0xf0c27e, 1.6 + rnd()) : glow(0x0e1d26, 0.35);
    g.add(plane(0.55, 0.6, wm, -6 + i * 1.05, 2.4, -1.62, Math.PI));
    g.add(plane(0.55, 0.6, wm, -6 + i * 1.05, 2.4, 1.62));
  }
  // korkuluklar
  const rail = mat(0xd8d2c2, { metalness: 0.4, roughness: 0.4 });
  for (const zz of [-1.95, 1.95]) {
    g.add(box(14, 0.05, 0.05, rail, -0.6, 1.5, zz));
    for (let i = 0; i < 15; i++) g.add(box(0.04, 0.95, 0.04, rail, -7.4 + i, 1.05, zz));
  }
  // can simidi
  const buoyM = mat(0xd8d2c2);
  [-4, 1].forEach((bx) => { const t = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 8, 18), buoyM); t.position.set(bx, 2.3, -1.66); g.add(t); });
  // seyir fenerleri
  const red = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glow(0xff3a2a, 3)); red.position.set(2.2, 4.2, -1.15); g.add(red);
  const grn = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glow(0x3aff8a, 3)); grn.position.set(2.2, 4.2, 1.15); g.add(grn);
  const mast = cyl(0.05, 0.05, 3, mat(0x222222), 3.5, 5.5, 0); g.add(mast);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glow(0xffffff, 3)); top.position.set(3.5, 7, 0); g.add(top);
  const l = new THREE.PointLight(0xf0c27e, 8, 10, 1.5); l.position.set(0, 2.4, -2.4); g.add(l);
  addHalo(g, 0, 2.4, -1.8, 3, 0.5);
  g.position.set(x, 0, z);
  g.name = 'ferry';
  scene.add(g);
  return g;
}

function addHalo(parent, x, y, z, size = 2, opacity = 0.8, color = 0xffd8a0) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.halo(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  sp.position.set(x, y, z); sp.scale.setScalar(size);
  parent.add(sp); haloSprites.push(sp);
  return sp;
}

function buildFinalPier() {
  buildWater(420);
  const wood = tmat(TX.planks(0x4a3624, [1.2, 14], 12));
  scene.add(box(3, 0.14, 41, wood, 0, 0, 0));
  const post = tmat(TX.planks(0x241810, [0.3, 1], 3));
  for (let z = -20; z <= 20; z += 2.5) { scene.add(cyl(0.13, 0.13, 2, post, -1.55, 0.2, z)); scene.add(cyl(0.13, 0.13, 2, post, 1.55, 0.2, z)); }
}

function buildRoom(r) {
  const h = r.h;
  const wallMatFor = (L) => tmat(TX.boards(r.wall, [L / 2.2, 1], 2));
  const outerMat = tmat(TX.boards(0x2a2620, [3, 1], 6));
  const wallMat = wallMatFor(2);
  const W = r.maxX - r.minX, D = r.maxZ - r.minZ;
  const floor = plane(W, D, tmat(TX.planks(r.floor, [W / 3, D / 3], 21), { roughness: 0.55 }), (r.minX + r.maxX) / 2, 0.07, (r.minZ + r.maxZ) / 2, 0, -Math.PI / 2);
  scene.add(floor);
  // Tavan ve kirişler (yalnızca içeriden görünür)
  const ceil = plane(W, D, tmat(TX.boards(0x1c150f, [W / 3, D / 3], 5)), (r.minX + r.maxX) / 2, h, (r.minZ + r.maxZ) / 2, 0, Math.PI / 2);
  scene.add(ceil);
  const beamM = tmat(TX.planks(0x241a12, [0.4, 3], 8));
  for (let x = r.minX + 1.5; x < r.maxX; x += 2) scene.add(box(0.18, 0.22, D, beamM, x, h - 0.12, (r.minZ + r.maxZ) / 2));

  const shell = new THREE.Group();
  const segs = [];
  const sideSeg = (side, a, b) => segs.push({ side, a, b });
  const split = (side, a, b) => {
    if (r.door && r.door.side === side) { sideSeg(side, a, r.door.from); sideSeg(side, r.door.to, b); }
    else sideSeg(side, a, b);
  };
  split('n', r.minX, r.maxX); split('s', r.minX, r.maxX); split('w', r.minZ, r.maxZ); split('e', r.minZ, r.maxZ);
  map.colliders = map.colliders || [];
  for (const s of segs) {
    const L = s.b - s.a; if (L <= 0.01) continue;
    const mid = (s.a + s.b) / 2;
    let x, z, ry;
    if (s.side === 'n') { x = mid; z = r.minZ; ry = 0; map.colliders.push({ x, z, w: L, d: 0.25 }); }
    if (s.side === 's') { x = mid; z = r.maxZ; ry = Math.PI; map.colliders.push({ x, z, w: L, d: 0.25 }); }
    if (s.side === 'w') { x = r.minX; z = mid; ry = Math.PI / 2; map.colliders.push({ x, z, w: 0.25, d: L }); }
    if (s.side === 'e') { x = r.maxX; z = mid; ry = -Math.PI / 2; map.colliders.push({ x, z, w: 0.25, d: L }); }
    scene.add(plane(L, h, wallMatFor(L), x, h / 2, z, ry)); // iç yüz (dışarıdan bakınca görünmez)
    if (r.outer) {
      const off = 0.06;
      const o = plane(L, h, outerMat, x + (s.side === 'w' ? -off : s.side === 'e' ? off : 0), h / 2, z + (s.side === 'n' ? -off : s.side === 's' ? off : 0), ry + Math.PI);
      shell.add(o);
    }
    // Süpürgelik
    scene.add(plane(L, 0.18, mat(0x150e09), x + (s.side === 'w' ? 0.01 : s.side === 'e' ? -0.01 : 0), 0.16, z + (s.side === 'n' ? 0.01 : s.side === 's' ? -0.01 : 0), ry));
  }
  if (r.door) {
    // Kapı lentosu ve eşik ışığı
    const dz = r.door.side === 's' ? r.maxZ : r.minZ;
    scene.add(plane(r.door.to - r.door.from, h - 2.2, wallMat, (r.door.from + r.door.to) / 2, 2.2 + (h - 2.2) / 2, dz, r.door.side === 's' ? Math.PI : 0));
  }
  if (r.outer) {
    // Beşik çatı ve saçak (yalnızca dışarıdayken görünür)
    const roofM = tmat(TX.rust(0x2e2a26, [4, 2], 12), { roughness: 0.7, side: THREE.DoubleSide });
    const half = W / 2 + 0.35, rise = 1.3, slope = Math.hypot(half, rise);
    const ang = Math.atan2(rise, half);
    const cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2;
    const left = box(slope, 0.08, D + 0.7, roofM, cx - half / 2, h + rise / 2, cz); left.rotation.z = ang; shell.add(left);
    const right = box(slope, 0.08, D + 0.7, roofM, cx + half / 2, h + rise / 2, cz); right.rotation.z = -ang; shell.add(right);
    // alın üçgenleri
    const tri = new THREE.Shape(); tri.moveTo(-W / 2, 0); tri.lineTo(W / 2, 0); tri.lineTo(0, rise); tri.lineTo(-W / 2, 0);
    const gM = tmat(TX.boards(0x2a2620, [3, 1], 6), { side: THREE.DoubleSide });
    for (const zz of [r.minZ - 0.06, r.maxZ + 0.06]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(tri), gM); gm.position.set(cx, h, zz); shell.add(gm); }
    // kapı lambası
    if (r.door) {
      const dz = (r.door.side === 's' ? r.maxZ + 0.25 : r.minZ - 0.25);
      const lx = r.door.to + 0.35;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), glow(0xf6d498, 2.5)); bulb.position.set(lx, 2.35, dz); scene.add(bulb);
      addHalo(scene, lx, 2.35, dz, 1.4, 0.7);
      const l = new THREE.PointLight(0xf0c27e, 6, 6, 1.5); l.position.set(lx, 2.3, dz + 0.3); scene.add(l);
    }
    scene.add(shell); outerShells.push({ shell, r });
  }
}

function buildProp(p) {
  const paperM = mat(C.paper, { roughness: 0.95 });
  switch (p.t) {
    case 'ground': { const W = p.maxX - p.minX, D = p.maxZ - p.minZ; scene.add(plane(W, D, tmat(TX.cobbles(p.color, [W / 3, D / 3], 4), { roughness: 0.45, metalness: 0.1 }), (p.minX + p.maxX) / 2, 0.05, (p.minZ + p.maxZ) / 2, 0, -Math.PI / 2)); break; }
    case 'table': {
      scene.add(cyl(1, 1, 0.08, tmat(TX.planks(0x5a3d26, [1, 1], 14), { roughness: 0.4 }), p.x, 0.82, p.z, 24));
      scene.add(cyl(0.12, 0.2, 0.8, mat(0x24180f), p.x, 0.4, p.z));
      break;
    }
    case 'chair': {
      const g = new THREE.Group(); const w = tmat(TX.planks(0x5b4028, [0.3, 0.3], 15));
      g.add(box(0.5, 0.06, 0.5, w, 0, 0.47, 0));
      g.add(box(0.5, 0.6, 0.06, w, 0, 0.8, -0.24));
      [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]].forEach(([a, b]) => g.add(box(0.05, 0.45, 0.05, w, a, 0.22, b)));
      g.position.set(p.x, 0, p.z); g.rotation.y = p.r || 0; scene.add(g);
      map.colliders.push({ x: p.x, z: p.z, w: 0.5, d: 0.5 });
      break;
    }
    case 'envelope': { const m = box(0.32, 0.012, 0.22, paperM, p.x, 0.87, p.z, 0.3); scene.add(m); break; }
    case 'machine': {
      scene.add(box(0.7, 1.45, 0.6, mat(0x1d2a30, { metalness: 0.4, roughness: 0.5 }), p.x, 0.72, p.z));
      scene.add(box(0.3, 0.05, 0.02, glow(0xf0c27e, 1.5), p.x + 0.36, 1.1, p.z, Math.PI / 2));
      scene.add(box(0.012, 0.18, 0.12, paperM, p.x + 0.37, 1.0, p.z));
      break;
    }
    case 'bench': {
      const g = new THREE.Group(); const w = mat(0x3a2a1c);
      g.add(box(2, 0.08, 0.5, w, 0, 0.45, 0)); g.add(box(2, 0.4, 0.06, w, 0, 0.75, 0.22));
      g.add(box(0.08, 0.45, 0.4, w, -0.9, 0.22, 0)); g.add(box(0.08, 0.45, 0.4, w, 0.9, 0.22, 0));
      if (p.dent) g.add(plane(0.5, 0.3, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55 }), 0, 0.495, 0, 0, -Math.PI / 2));
      g.position.set(p.x, 0, p.z); g.rotation.y = p.r || 0; scene.add(g);
      break;
    }
    case 'phone': scene.add(box(0.09, 0.012, 0.17, glow(0x2a4a5a, 0.8), p.x, 0.5, p.z, 0.4)); break;
    case 'windows': {
      const step = (p.maxX - p.minX) / p.count;
      for (let i = 0; i < p.count; i++) {
        const x = p.minX + step * (i + 0.5);
        scene.add(plane(1.3, 1.1, glow(0x0d2230, 0.55), x, 1.8, p.z + 0.02));
        scene.add(plane(1.5, 1.3, mat(0x3a2d20), x, 1.8, p.z + 0.01));
      }
      break;
    }
    case 'captainDoor': {
      scene.add(box(0.12, 2.2, 1.2, mat(0x2b1d12), p.x, 1.1, p.z));
      scene.add(cyl(0.05, 0.05, 0.06, mat(0x8c6a3c, { metalness: 0.6 }), p.x - 0.08, 1.1, p.z - 0.4));
      doorLeak = plane(1.2, 0.5, new THREE.MeshBasicMaterial({ color: 0xf0c27e, transparent: true, opacity: 0.45 }), p.x - 0.3, 0.08, p.z, 0, -Math.PI / 2);
      doorLeak.visible = false;
      scene.add(doorLeak);
      break;
    }
    case 'footprints': {
      const m = new THREE.MeshBasicMaterial({ color: 0x8fa7a8, transparent: true, opacity: 0.18 });
      const [x0, z0] = p.from, [x1, z1] = p.to;
      for (let i = 0; i < 12; i++) {
        const t = i / 11, side = i % 2 ? 0.12 : -0.12;
        const f = new THREE.Mesh(new THREE.CircleGeometry(0.09, 10), m);
        f.scale.set(1, 1.8, 1);
        f.rotation.x = -Math.PI / 2; f.rotation.z = Math.atan2(x1 - x0, z1 - z0);
        f.position.set(x0 + (x1 - x0) * t + side, 0.08, z0 + (z1 - z0) * t);
        scene.add(f);
      }
      break;
    }
    case 'lamp': {
      const l = new THREE.PointLight(p.color, p.power * 3, p.dist, 1.4); l.position.set(p.x, p.y, p.z); scene.add(l);
      scene.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), glow(p.color, 2.5)).translateX(p.x).translateY(p.y).translateZ(p.z));
      const shadeM = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 16, 1, true), mat(0x3a2d20, { side: THREE.DoubleSide }));
      shadeM.position.set(p.x, p.y + 0.12, p.z); scene.add(shadeM);
      scene.add(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.8, 4), mat(0x111111)).translateX(p.x).translateY(p.y + 0.6).translateZ(p.z));
      addHalo(scene, p.x, p.y, p.z, 1.6, 0.7);
      lightCone(p.x, p.y, p.z, 2.2, Math.max(1, p.y));
      break;
    }
    case 'lampPost': {
      scene.add(cyl(0.05, 0.07, 3, mat(0x111111), p.x, 1.5, p.z));
      scene.add(box(0.5, 0.05, 0.05, mat(0x111111), p.x + 0.2, 3.0, p.z));
      scene.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), glow(0xf6d498, 2.5)).translateX(p.x + 0.4).translateY(2.9).translateZ(p.z));
      const l = new THREE.PointLight(0xf0c27e, 12, 10, 1.4); l.position.set(p.x + 0.4, 2.8, p.z); scene.add(l);
      safeZones.push({ x: p.x + 0.4, z: p.z, r: 2.6 });
      addHalo(scene, p.x + 0.4, 2.9, p.z, 2.6, 0.75);
      lightCone(p.x + 0.4, 2.85, p.z, 2.4, 2.85);
      break;
    }
    case 'booth': {
      const rust = tmat(TX.rust(0x6b3328, [1.5, 1.2], 3));
      scene.add(box(3, 2.6, 2, rust, p.x, 1.3, p.z));
      scene.add(box(3.4, 0.15, 2.5, mat(0x2a1512), p.x, 2.68, p.z));
      const slat = mat(0x3d2420);
      // Kepengin arkasındaki loş iç mekân ve (gizli) görevli silüeti
      const recessM = new THREE.MeshBasicMaterial({ color: 0x1a0f08 });
      scene.add(plane(2.2, 1.08, recessM, p.x, 1.8, p.z + 1.008));
      const glowIn = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.95), new THREE.MeshBasicMaterial({ map: TX.halo(), color: 0x8a5a2a, transparent: true, opacity: 0, depthWrite: false }));
      glowIn.position.set(p.x + 0.3, 1.8, p.z + 1.009); scene.add(glowIn);
      const clerk = new THREE.Group(); clerk.visible = false;
      const dark = new THREE.MeshBasicMaterial({ color: 0x040302 });
      const torso = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24, 0, Math.PI), dark); torso.scale.set(1.15, 0.9, 1); torso.position.y = -0.52; clerk.add(torso);
      const headC = new THREE.Group(); headC.position.y = -0.06; clerk.add(headC);
      const headM = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), dark); headM.scale.set(0.9, 1.1, 1); headC.add(headM);
      const capTop = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.09), dark); capTop.position.y = 0.17; headC.add(capTop);
      const brim = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.03), dark); brim.position.y = 0.12; headC.add(brim);
      clerk.position.set(p.x - 0.1, 1.86, p.z + 1.0105); scene.add(clerk);
      const slats = [];
      for (let i = 0; i < 8; i++) { const sl = box(2.2, 0.09, 0.04, slat, p.x, 1.35 + i * 0.13, p.z + 1.02); slats.push(sl); scene.add(sl); }
      const inLight = new THREE.PointLight(0xffa860, 0, 4, 1.6); inLight.position.set(p.x, 1.9, p.z + 1.5); scene.add(inLight);
      booth = { slats, clerk, headC, glowIn, inLight, open: 0, want: 0, figure: false, talking: false, baseY: slats.map((o) => o.position.y) };
      scene.add(box(3, 0.08, 0.45, mat(0x24130f), p.x, 1.0, p.z + 1.2));
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xa8844f, { metalness: 0.7, roughness: 0.35 }));
      bell.position.set(p.x + 0.9, 1.04, p.z + 1.25); scene.add(bell);
      // pas izleri
      const drip = mat(C.rust);
      const rnd = seeded(7);
      for (let i = 0; i < 10; i++) scene.add(box(0.04, 0.3 + rnd() * 0.8, 0.01, drip, p.x - 1.4 + rnd() * 2.8, 1.2 + rnd() * 0.8, p.z + 1.006));
      break;
    }
    case 'board': {
      scene.add(cyl(0.05, 0.05, 2, mat(0x1a120c), p.x - 0.45, 1, p.z)); scene.add(cyl(0.05, 0.05, 2, mat(0x1a120c), p.x + 0.45, 1, p.z));
      scene.add(plane(0.9, 1.1, mat(0xcdbf9f), p.x, 1.5, p.z + 0.04));
      const ln = mat(0x4a3b2c);
      for (let i = 0; i < 6; i++) scene.add(plane(0.5 + (i % 3) * 0.1, 0.03, ln, p.x - 0.05, 1.85 - i * 0.12, p.z + 0.045));
      break;
    }
    case 'house': {
      scene.add(box(p.w, p.h, p.d, mat(p.color), p.x, p.h / 2, p.z));
      scene.add(box(p.w + 0.3, 0.15, p.d + 0.3, mat(0x1a1210), p.x, p.h + 0.07, p.z));
      if (p.window) {
        const fz = p.z + p.d / 2 + 0.01;
        scene.add(plane(1, 1.2, glow(0x0b0f12, 0.2), p.x, 1.7, fz));
        scene.add(plane(0.35, 1.15, mat(0x4a2a22), p.x - 0.28, 1.7, fz + 0.01));
        scene.add(plane(0.3, 1.15, mat(0x3b2219), p.x + 0.3, 1.7, fz + 0.01));
        scene.add(plane(1.2, 1.4, mat(0x2b1713), p.x, 1.7, fz - 0.005));
      }
      break;
    }
    case 'desk': {
      const w = mat(0x3a2919);
      scene.add(box(3, 0.08, 1, w, p.x, 0.9, p.z));
      scene.add(box(1.2, 0.5, 0.05, mat(0x2a1d13), p.x + 1.0, 0.6, p.z + 0.5));
      scene.add(box(0.2, 0.05, 0.03, mat(0x8c6a3c, { metalness: 0.6 }), p.x + 1.0, 0.65, p.z + 0.53));
      [[-1.4, -0.45], [1.4, -0.45], [-1.4, 0.45], [1.4, 0.45]].forEach(([a, b]) => scene.add(box(0.07, 0.9, 0.07, w, p.x + a, 0.45, p.z + b)));
      break;
    }
    case 'cards': [-0.5, 0, 0.5].forEach((dx, i) => scene.add(box(0.36, 0.006, 0.14, paperM, p.x + dx, 0.95, p.z + 0.1, (i - 1) * 0.12))); break;
    case 'clock': {
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), paperM);
      face.position.set(p.x + 0.04, 2.0, p.z); face.rotation.y = Math.PI / 2; scene.add(face);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 6, 24), mat(0x2b2016)); rim.position.copy(face.position); rim.rotation.y = Math.PI / 2; scene.add(rim);
      const hand = mat(C.ink);
      const h1 = box(0.02, 0.2, 0.03, hand, p.x + 0.06, 2.08, p.z - 0.03); h1.rotation.x = -0.4; scene.add(h1);
      const h2 = box(0.02, 0.28, 0.02, hand, p.x + 0.06, 2.0, p.z + 0.1); h2.rotation.x = 1.3; scene.add(h2);
      break;
    }
    case 'windowPane': {
      scene.add(plane(1.3, 1.1, glow(0x10283a, 0.6), p.x - 0.02, 1.6, p.z, -Math.PI / 2));
      scene.add(plane(1.3, 1.1, glow(0x10283a, 0.6), p.x + 0.08, 1.6, p.z, Math.PI / 2));
      break;
    }
    case 'pines': {
      const rnd = seeded(31); const green = mat(0x0b1a16);
      for (let i = 0; i < 26; i++) {
        const h = 3 + rnd() * 4;
        const m = new THREE.Mesh(new THREE.ConeGeometry(0.9 + rnd() * 0.6, h, 7), green);
        m.position.set(p.minX + rnd() * (p.maxX - p.minX), h / 2, p.minZ + rnd() * (p.maxZ - p.minZ));
        scene.add(m);
      }
      break;
    }
    case 'compass': {
      scene.add(cyl(0.32, 0.4, 0.95, mat(0x2c1f14), p.x, 0.47, p.z));
      scene.add(cyl(0.38, 0.38, 0.06, mat(0x6e5530, { metalness: 0.6 }), p.x, 0.98, p.z, 24));
      scene.add(cyl(0.3, 0.3, 0.02, mat(0xC89B5E, { metalness: 0.7, roughness: 0.3 }), p.x, 1.02, p.z, 24));
      const needle = box(0.04, 0.02, 0.48, glow(C.rust, 0.6), p.x, 1.05, p.z); needle.name = 'needle'; needle.rotation.y = 0.9; scene.add(needle);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0xbcd0d0, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.2 }));
      dome.position.set(p.x, 1.02, p.z); scene.add(dome);
      break;
    }
    case 'paper': scene.add(plane(0.85, 0.85, mat(0xcdbf9f), p.x + 0.03, 1.6, p.z, Math.PI / 2)); break;
    case 'plate': scene.add(plane(0.9, 0.4, mat(0x5b2e27, { metalness: 0.3 }), p.x - 0.03, 1.5, p.z, -Math.PI / 2)); break;
    case 'bigWindow': {
      const w = p.maxX - p.minX;
      scene.add(plane(w, 1.8, glow(0x0e2433, 0.45), (p.minX + p.maxX) / 2, 1.6, p.z + 0.02));
      const fr = mat(0x2b2016);
      scene.add(box(w + 0.2, 0.12, 0.12, fr, (p.minX + p.maxX) / 2, 0.7, p.z + 0.05));
      scene.add(box(w + 0.2, 0.12, 0.12, fr, (p.minX + p.maxX) / 2, 2.5, p.z + 0.05));
      scene.add(box(0.12, 1.9, 0.12, fr, (p.minX + p.maxX) / 2, 1.6, p.z + 0.05));
      break;
    }
    case 'longTable': {
      const w = mat(0x3a2919);
      scene.add(box(4, 0.1, 1.2, w, p.x, 0.9, p.z));
      [[-1.9, -0.5], [1.9, -0.5], [-1.9, 0.5], [1.9, 0.5]].forEach(([a, b]) => scene.add(box(0.08, 0.9, 0.08, w, p.x + a, 0.45, p.z + b)));
      break;
    }
    case 'ledger': { scene.add(box(0.45, 0.02, 0.6, paperM, p.x - 0.23, 0.96, p.z, 0.05)); scene.add(box(0.45, 0.02, 0.6, mat(0xd6caae), p.x + 0.23, 0.96, p.z, -0.05)); break; }
    case 'routeStrip': {
      scene.add(box(0.9, 0.006, 0.12, paperM, p.x, 0.96, p.z));
      for (let i = 0; i < 4; i++) scene.add(cyl(0.03, 0.03, 0.01, mat(C.moss), p.x - 0.33 + i * 0.22, 0.97, p.z, 10));
      break;
    }
    case 'deskPlate': scene.add(box(0.5, 0.18, 0.05, mat(0x6e5530, { metalness: 0.6, roughness: 0.4 }), p.x, 1.04, p.z)); break;
    case 'chest': {
      const w = mat(0x4a331e);
      scene.add(box(1.2, 0.6, 0.8, w, p.x, 0.3, p.z));
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.2, 14, 1, false, 0, Math.PI), w);
      lid.rotation.z = Math.PI / 2; lid.rotation.y = Math.PI / 2; lid.position.set(p.x, 0.6, p.z); scene.add(lid);
      scene.add(box(0.22, 0.28, 0.04, mat(0x8c6a3c, { metalness: 0.7, roughness: 0.3 }), p.x, 0.42, p.z + 0.42));
      break;
    }
    case 'tags': {
      const rnd = seeded(91);
      const geo = new THREE.PlaneGeometry(0.11, 0.17);
      tagsMesh = new THREE.InstancedMesh(geo, mat(0xd9cdb2, { side: THREE.DoubleSide }), p.count);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < p.count; i++) {
        const d = { x: p.minX + rnd() * (p.maxX - p.minX), y: 1.9 + rnd() * 1.3, z: p.minZ + rnd() * (p.maxZ - p.minZ), ry: rnd() * Math.PI * 2, rz: (rnd() - 0.5) * 0.3 };
        d.from = d.ry; d.to = d.ry;
        tagData.push(d);
        dummy.position.set(d.x, d.y, d.z); dummy.rotation.set(0, d.ry, d.rz); dummy.updateMatrix();
        tagsMesh.setMatrixAt(i, dummy.matrix);
      }
      scene.add(tagsMesh);
      // ipler
      const pts = [];
      tagData.forEach((d) => { pts.push(d.x, d.y + 0.08, d.z, d.x, 3.4, d.z); });
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x4d4234, transparent: true, opacity: 0.6 })));
      break;
    }
    case 'hill': buildHill(); break;
    case 'church': buildChurch(p.x, p.z); break;
    case 'slotTable': {
      const w = mat(0x3a2919);
      scene.add(box(1.8, 0.08, 0.7, w, p.x, 0.9, p.z));
      [[-0.8, -0.3], [0.8, -0.3], [-0.8, 0.3], [0.8, 0.3]].forEach(([a, b]) => scene.add(box(0.06, 0.9, 0.06, w, p.x + a, 0.45, p.z + b)));
      scene.add(box(0.7, 0.02, 0.5, paperM, p.x, 0.95, p.z)); // dönüş defteri
      const ids = ['ticket', 'ledger', 'needle', 'stamp'];
      const colors = [C.paper, 0xd6caae, C.amber, 0x5a3f26];
      ids.forEach((id, i) => {
        const x = p.x - 0.67 + i * 0.45;
        scene.add(box(0.3, 0.01, 0.22, mat(0x120c08), x, 0.945, p.z + 0.2));
        const m = box(0.24, 0.05, 0.16, glow(colors[i], 0.35), x, 0.97, p.z + 0.2);
        m.visible = false; slotMeshes[id] = m; scene.add(m);
      });
      break;
    }
    case 'sign': {
      const w = p.w || 2.2, txt = p.text || 'E V', long = txt.length > 4;
      const g = new THREE.Group();
      g.add(cyl(0.06, 0.06, 3, mat(0x111111), -w / 2, 1.5, 0)); g.add(cyl(0.06, 0.06, 3, mat(0x111111), w / 2, 1.5, 0));
      const c = document.createElement('canvas'); c.width = long ? 1024 : 256; c.height = long ? 160 : 96;
      const cg = c.getContext('2d');
      cg.fillStyle = '#1e1a15'; cg.fillRect(0, 0, c.width, c.height);
      cg.strokeStyle = 'rgba(246,212,152,.35)'; cg.lineWidth = 6; cg.strokeRect(10, 10, c.width - 20, c.height - 20);
      cg.fillStyle = '#f6d498'; cg.font = `bold ${long ? 84 : 64}px Georgia, serif`; cg.textAlign = 'center'; cg.textBaseline = 'middle';
      cg.shadowColor = 'rgba(246,190,110,.9)'; cg.shadowBlur = 18;
      cg.fillText(txt, c.width / 2, c.height / 2 + 4);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const h = w * c.height / c.width;
      g.add(box(w + 0.12, h + 0.12, 0.08, mat(0x14110e), 0, 2.5, -0.03));
      g.add(plane(w, h, new THREE.MeshBasicMaterial({ map: tex }), 0, 2.5, 0.02));
      g.add(plane(w, h, new THREE.MeshBasicMaterial({ color: 0x14110e }), 0, 2.5, -0.08, Math.PI));
      const l = new THREE.PointLight(0xf0c27e, 3, 6, 1.6); l.position.set(0, 2.4, 0.8); g.add(l);
      addHalo(g, 0, 2.5, 0.1, w * 1.1, 0.35);
      g.position.set(p.x, 0, p.z); g.rotation.y = p.ry || 0; scene.add(g);
      break;
    }
    case 'payphone': {
      const g = new THREE.Group();
      g.add(cyl(0.06, 0.06, 1.2, mat(0x1a1a1a), 0, 0.6, 0));
      g.add(box(0.5, 0.75, 0.3, mat(0x23414a, { metalness: 0.5, roughness: 0.5 }), 0, 1.4, 0));
      g.add(box(0.3, 0.12, 0.02, glow(0x7fd0b0, 1.2), 0, 1.6, 0.16));
      g.add(box(0.1, 0.32, 0.08, mat(0x111111), -0.18, 1.35, 0.18));
      g.add(box(0.6, 0.06, 0.4, mat(0x14110e), 0, 1.8, 0));
      g.position.set(p.x, 0, p.z); g.rotation.y = p.r || 0; scene.add(g);
      break;
    }
    case 'note': {
      const pm = new THREE.MeshStandardMaterial({ color: 0xe7dcc4, roughness: 0.9, emissive: 0x6b5a3a, emissiveIntensity: 0.35, side: THREE.DoubleSide });
      if (p.wall) {
        if (p.scratch) { for (let i = 0; i < 4; i++) scene.add(plane(0.5 - i * 0.07, 0.025, mat(0xcdbf9f), p.x, p.y + 0.12 - i * 0.08, p.z)); }
        else scene.add(plane(0.22, 0.28, pm, p.x, p.y, p.z));
      } else if (p.tag) {
        scene.add(plane(0.16, 0.24, pm, p.x, p.y, p.z, 0.6));
        const th = cyl(0.004, 0.004, 0.6, mat(0x777060), p.x, p.y + 0.42, p.z, 4); scene.add(th);
      } else {
        scene.add(plane(0.24, 0.17, pm, p.x, p.y, p.z, 0, -Math.PI / 2));
      }
      break;
    }
    case 'dawn': {
      const m = new THREE.MeshBasicMaterial({ color: 0xe6c48e, fog: false, transparent: true, opacity: 0.85 });
      scene.add(plane(400, 0.6, m, 0, 0.6, -120));
      const m2 = new THREE.MeshBasicMaterial({ color: 0x2a3f46, fog: false });
      scene.add(plane(400, 40, m2, 0, 20, -121));
      break;
    }
    default: break;
  }
}

function lightCone(x, y, z, radius, height) {
  const m = new THREE.MeshBasicMaterial({ color: 0xf0c27e, transparent: true, opacity: 0.028, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const c = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 24, 1, true), m);
  c.position.set(x, y - height / 2, z);
  scene.add(c);
}

function buildRain() {
  const N = 900;
  const pos = new Float32Array(N * 6);
  const rnd = seeded(5);
  for (let i = 0; i < N; i++) {
    const x = (rnd() - 0.5) * 26, y = rnd() * 12, z = (rnd() - 0.5) * 26;
    pos.set([x, y, z, x - 0.05, y - 0.45, z], i * 6);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: map.rainTint || 0x9fb4b8, transparent: true, opacity: 0.35 }));
  rain.visible = !reducedMotion;
  scene.add(rain);
}

// ---------- OYUNCU KARAKTERİ (Deniz): eklemli, prosedürel iskelet ----------
let rig = null;
const anim = { speed: 0, phase: 0, turn: 0, reach: 0, flinch: 0, blinkT: 2.5, lastCos: 0, fov: 58, face: null, lookY: 0, lookP: 0 };
let splashes = [];

function buildPlayer() {
  // v7: gerçekçi oranlar (1,72 m), konik uzuvlar, parmaklı eller, saçlı kafa, belde biten palto
  const g = new THREE.Group();
  const coat = new THREE.MeshStandardMaterial({ color: 0x34494a, roughness: 0.38, metalness: 0.06 }); // ıslak yün palto
  const coatDark = new THREE.MeshStandardMaterial({ color: 0x223031, roughness: 0.5, metalness: 0.05 });
  const lining = mat(0x6e3530, { roughness: 0.8 });
  const jeans = tmat(TX.boards(0x23303d, [0.5, 1.5], 41), { roughness: 0.85 });
  const boot = new THREE.MeshStandardMaterial({ color: 0x1c140e, roughness: 0.3, metalness: 0.12 });
  const sole = mat(0x0b0907, { roughness: 0.9 });
  const skin = mat(0xc89f84, { roughness: 0.7 });
  const skinShade = mat(0xb48a70, { roughness: 0.75 });
  const hair = mat(0x24170f, { roughness: 0.62 });
  const scarfM = tmat(TX.boards(0x8A443B, [1, 1], 42), { roughness: 0.95 });
  const strap = mat(0x3b2b1d, { roughness: 0.7 });
  const grp = (parent, x, y, z, name) => { const o = new THREE.Group(); o.position.set(x, y, z); if (name) o.name = name; parent.add(o); return o; };
  // konik uzuv: üstte rt, altta rb; uçlarda küre eklem
  const limb = (parent, rt, rb, len, m, y0 = 0) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, len, 14), m); c.position.y = y0 - len / 2; parent.add(c);
    const j = new THREE.Mesh(new THREE.SphereGeometry(rt, 14, 10), m); j.position.y = y0; parent.add(j);
    return c;
  };
  const lathe = (pts, m, seg = 24) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), m);

  const R = {};
  R.hips = grp(g, 0, 0.95, 0, 'hips');
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), jeans); pelvis.scale.set(1.12, 0.7, 0.85); pelvis.position.y = 0.0; R.hips.add(pelvis);
  // Bacaklar: kalça → diz → ayak bileği
  const mkLeg = (side) => {
    const thigh = grp(R.hips, side * 0.092, -0.04, 0);
    limb(thigh, 0.083, 0.06, 0.42, jeans);
    const knee = grp(thigh, 0, -0.42, 0);
    limb(knee, 0.058, 0.045, 0.38, jeans);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.16, 14), boot); shaft.position.y = -0.31; knee.add(shaft);
    const foot = grp(knee, 0, -0.39, 0);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.075, 0.2), boot); f.position.set(0, -0.025, 0.035); foot.add(f);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), boot); toe.scale.set(0.98, 0.72, 1.1); toe.position.set(0, -0.032, 0.13); foot.add(toe);
    const heel = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), boot); heel.scale.set(1, 0.8, 0.9); heel.position.set(0, -0.03, -0.055); foot.add(heel);
    foot.add(box(0.105, 0.022, 0.27, sole, 0, -0.066, 0.04));
    return { thigh, knee, foot };
  };
  R.L = mkLeg(1); R.R = mkLeg(-1); // model +z'ye bakar: +x karakterin solu

  // Paltonun eteği: kalçaya bağlı, uyluk ortasına iner, adımda savrulur
  R.skirt = lathe([[0.17, 0.08], [0.19, 0.0], [0.215, -0.15], [0.245, -0.3], [0.26, -0.36]], coat.clone(), 26);
  R.skirt.material.side = THREE.DoubleSide; R.skirt.scale.z = 0.8; R.hips.add(R.skirt);
  R.hips.add(box(0.02, 0.36, 0.01, lining, 0, -0.17, 0.205)); // önde yırtmaç
  R.hips.add(box(0.01, 0.36, 0.012, coatDark, 0, -0.17, -0.212)); // arkada dikiş

  // Gövde: belden omza daralan/genişleyen palto
  R.spine = grp(R.hips, 0, 0.08, 0, 'spine');
  R.chest = grp(R.spine, 0, 0.24, 0, 'chest');
  const torso = lathe([[0.03, -0.3], [0.16, -0.3], [0.165, -0.2], [0.18, -0.05], [0.195, 0.08], [0.19, 0.16], [0.14, 0.23], [0.07, 0.27], [0.02, 0.27]], coat, 28);
  torso.scale.set(1.17, 1, 0.74); R.chest.add(torso);
  R.chest.add(box(0.016, 0.48, 0.02, coatDark, 0.02, -0.04, 0.142)); // düğme şeridi
  for (let i = 0; i < 4; i++) R.chest.add(new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), mat(0x1a1410)).translateX(0.045).translateY(0.12 - i * 0.12).translateZ(0.14));
  [-1, 1].forEach((sd) => { const lap = box(0.07, 0.2, 0.015, coatDark, sd * 0.07, 0.12, 0.135); lap.rotation.z = sd * 0.35; R.chest.add(lap); });
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.045, 26), coatDark); belt.scale.set(1.17, 1, 0.76); belt.position.y = -0.22; R.chest.add(belt);
  // Yaka ve sırtta inik kapüşon
  const collar = lathe([[0.075, 0.24], [0.085, 0.3], [0.09, 0.33]], coatDark, 20); collar.material = coatDark.clone(); collar.material.side = THREE.DoubleSide; collar.scale.z = 0.9; R.chest.add(collar);
  const hood = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.045, 10, 20, Math.PI * 1.2), coat); hood.rotation.set(0.35, 0, Math.PI * -0.1 - Math.PI * 0.5 + Math.PI * 0.4); hood.position.set(0, 0.22, -0.11); hood.scale.set(1.1, 1, 0.7); R.chest.add(hood);
  // Küçük sırt çantası ve askılar
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.1), strap); pack.position.set(0, 0.02, -0.17); R.chest.add(pack);
  const flap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 12, 1, false, 0, Math.PI), mat(0x2b2016)); flap.rotation.z = Math.PI / 2; flap.position.set(0, 0.17, -0.17); R.chest.add(flap);
  [-0.085, 0.085].forEach((x) => { const st = box(0.03, 0.36, 0.015, strap, x, 0.06, 0.142); st.rotation.z = x > 0 ? -0.06 : 0.06; R.chest.add(st); });
  // Atkı
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.045, 10, 22), scarfM); scarf.rotation.x = Math.PI / 2; scarf.scale.set(1, 1, 0.8); scarf.position.y = 0.3; R.chest.add(scarf);
  R.scarfTail = grp(R.chest, 0.06, 0.28, 0.1);
  R.scarfTail.add(box(0.075, 0.32, 0.022, scarfM, 0, -0.16, 0));
  for (let i = 0; i < 5; i++) R.scarfTail.add(box(0.008, 0.04, 0.008, mat(0x5d2a25), -0.03 + i * 0.015, -0.34, 0));

  // Boyun ve kafa
  R.neck = grp(R.chest, 0, 0.3, 0, 'neck');
  limb(R.neck, 0.045, 0.05, 0.09, skin, 0.08);
  R.head = grp(R.neck, 0, 0.15, 0.005, 'head');
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 18), skin); skull.scale.set(0.9, 1.08, 1.02); R.head.add(skull);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 12), skin); jaw.scale.set(0.95, 0.85, 1); jaw.position.set(0, -0.05, 0.025); R.head.add(jaw);
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), skin); chin.position.set(0, -0.098, 0.06); R.head.add(chin);
  [-1, 1].forEach((sd) => { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), skinShade); ear.scale.set(0.45, 1, 0.75); ear.position.set(sd * 0.091, -0.005, -0.005); R.head.add(ear); });
  // Saç: tepe ve arka hacim, ense, yanlarda tutamlar, alında perçem
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.109, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), hair); hairTop.scale.set(0.95, 1.08, 1.06); hairTop.rotation.x = -0.32; hairTop.position.set(0, 0.012, -0.006); R.head.add(hairTop);
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 14), hair); hairBack.scale.set(0.93, 0.95, 0.72); hairBack.position.set(0, -0.025, -0.045); R.head.add(hairBack);
  const nape = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), hair); nape.scale.set(1.15, 0.85, 0.6); nape.position.set(0, -0.085, -0.055); R.head.add(nape);
  [-1, 1].forEach((sd) => { const side = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), hair); side.scale.set(0.45, 1.15, 0.9); side.position.set(sd * 0.087, -0.02, -0.02); R.head.add(side); });
  [[-0.045, 0.45], [-0.005, 0.25], [0.04, -0.1]].forEach(([x, rz]) => { const lock = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), hair); lock.scale.set(1.1, 0.45, 0.55); lock.position.set(x, 0.068, 0.072); lock.rotation.set(-0.5, 0, rz); R.head.add(lock); });
  // Yüz: göz akı, göz, kapak, kaş, burun, dudak
  const eyeM = new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 0.15 });
  R.eyes = []; R.lids = [];
  [0.034, -0.034].forEach((x) => {
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 10), mat(0xe9e3d8, { roughness: 0.3 })); white.scale.set(1.25, 0.8, 0.55); white.position.set(x, 0.012, 0.086); R.head.add(white);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 8), eyeM); e.position.set(x, 0.012, 0.094); R.head.add(e); R.eyes.push(e);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0165, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), skin); lid.scale.set(1.25, 0.25, 0.6); lid.position.set(x, 0.016, 0.085); R.head.add(lid); R.lids.push(lid);
    const brow = box(0.032, 0.007, 0.012, hair, x, 0.036, 0.092); brow.rotation.z = x > 0 ? -0.12 : 0.12; R.head.add(brow);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), skin); cheek.position.set(x * 1.35, -0.025, 0.06); R.head.add(cheek);
  });
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.045, 0.03), skin); nose.position.set(0, -0.006, 0.098); nose.rotation.x = 0.25; R.head.add(nose);
  const nTip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), skin); nTip.position.set(0, -0.026, 0.11); R.head.add(nTip);
  const lipM = mat(0x9a5d50, { roughness: 0.6 });
  const lipU = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.026, 3, 8), lipM); lipU.rotation.z = Math.PI / 2; lipU.position.set(0, -0.052, 0.092); R.head.add(lipU);
  const lipL = new THREE.Mesh(new THREE.CapsuleGeometry(0.0065, 0.022, 3, 8), lipM); lipL.rotation.z = Math.PI / 2; lipL.position.set(0, -0.063, 0.089); R.head.add(lipL);

  // Kollar: omuz → dirsek → bilek; parmaklı el
  const mkArm = (side) => {
    const sh = grp(R.chest, side * 0.215, 0.15, -0.005);
    limb(sh, 0.062, 0.05, 0.28, coat);
    const el = grp(sh, 0, -0.28, 0);
    limb(el, 0.05, 0.043, 0.25, coat);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.035, 14), coatDark); cuff.position.y = -0.235; el.add(cuff);
    const hand = grp(el, 0, -0.27, 0);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.07), skin); palm.position.set(0, -0.035, 0.005); hand.add(palm);
    for (let i = 0; i < 4; i++) {
      const fg = grp(hand, 0, -0.075, -0.024 + i * 0.016);
      const f1 = box(0.018, 0.04, 0.015, skin, 0, -0.02, 0); fg.add(f1);
      const f2 = grp(fg, 0, -0.04, 0); f2.add(box(0.016, 0.032, 0.014, skin, 0, -0.016, 0)); f2.rotation.z = side * -0.5;
      fg.rotation.z = side * -0.45; fg.userData.tip = f2;
    }
    const th = grp(hand, side * -0.006, -0.03, 0.04); th.add(box(0.018, 0.045, 0.016, skin, 0, -0.022, 0)); th.rotation.set(0.5, 0, side * 0.5);
    hand.rotation.y = side * -0.25;
    return { sh, el, hand };
  };
  R.armL = mkArm(1); R.armR = mkArm(-1);

  // Fener (sağ elde, her zaman dik asılı kalır)
  lantern = new THREE.Group();
  lantern.position.set(0, -0.04, 0.02);
  const frame = mat(0x2a2218, { metalness: 0.7, roughness: 0.35 });
  const lbody = new THREE.Group(); lbody.position.y = -0.14; lantern.add(lbody);
  lbody.add(box(0.13, 0.02, 0.13, frame, 0, 0.1, 0));
  lbody.add(box(0.14, 0.025, 0.14, frame, 0, -0.1, 0));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.06, 4), frame); roof.rotation.y = Math.PI / 4; roof.position.y = 0.14; lbody.add(roof);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => lbody.add(box(0.012, 0.19, 0.012, frame, a * 0.058, 0, b * 0.058)));
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.17, 12), new THREE.MeshStandardMaterial({ color: 0xffd28f, emissive: 0xffb860, emissiveIntensity: 2.4, transparent: true, opacity: 0.92 })); lbody.add(glass);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), glow(0xfff2c8, 4)); flame.scale.y = 1.8; flame.name = 'flame'; lbody.add(flame);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.007, 4, 14, Math.PI), frame); handle.position.y = 0.15; lbody.add(handle);
  R.armR.hand.add(lantern);
  lanternLight = new THREE.PointLight(0xffc27a, 7, 7, 1.6);
  lbody.add(lanternLight);
  addHalo(lbody, 0, 0, 0, 0.9, 0.9);
  rig = R;
  anim.speed = 0; anim.reach = 0; anim.flinch = 0; anim.face = null; anim.lx = null; anim.lz = null; anim.ly = 0; anim.vel = 0; anim.climb = 0; anim.lastSin = 0;
  return g;
}

// Deniz'in hareketleri: yürüme/koşma döngüsü, nefes, dönüşe yatma, inceleme ve irkilme.
function animatePlayer(dt, moving, running, t, turnRate) {
  const R = rig; if (!R) return;
  // Gerçek yer değiştirmeden hız: adım döngüsü ayak kaymasın diye kat edilen yola bağlı
  const px = player.position.x, pz = player.position.z, py = player.position.y;
  let dist = anim.lx === null ? 0 : Math.hypot(px - anim.lx, pz - anim.lz);
  if (dist > 0.6) dist = 0; // ışınlanma
  const dy = anim.lx === null ? 0 : py - anim.ly;
  anim.lx = px; anim.lz = pz; anim.ly = py;
  const v = dt > 0 ? dist / dt : 0;
  anim.vel += (v - anim.vel) * Math.min(1, dt * 10);
  const target = moving ? Math.min(1, anim.vel / 4.6) : 0;
  anim.speed += (target - anim.speed) * Math.min(1, dt * 8);
  const sp = anim.speed;
  const amp = Math.min(1, sp / 0.6), runK = Math.max(0, Math.min(1, (sp - 0.62) / 0.33));
  const climb = dist > 0.001 ? Math.max(-1, Math.min(1, dy / dist / 0.6)) : 0; // merdiven/yokuş eğimi
  anim.climb += (climb - anim.climb) * Math.min(1, dt * 6);
  const cycle = 1.9 + runK * 1.1; // bir tam adım döngüsü (iki adım), metre
  anim.phase += (dist / cycle) * Math.PI * 2;
  if (moving && dist < 0.0005 && amp > 0.2) anim.phase += dt * 3; // duvara yürürken yerinde
  const ph = anim.phase;
  anim.turn += (Math.max(-3, Math.min(3, turnRate)) - anim.turn) * Math.min(1, dt * 6);
  anim.reach = Math.max(0, anim.reach - dt * 1.4);
  anim.flinch = Math.max(0, anim.flinch - dt * 1.1);
  const rc = Math.sin(Math.min(1, anim.reach) * Math.PI);
  const fl = Math.sin(Math.min(1, anim.flinch) * Math.PI);
  const fear = Math.min(1, danger || 0);
  const bRate = 1.6 + fear * 2.2 + runK * 1.5;
  anim.bt = (anim.bt || 0) + dt * bRate;
  const breathe = Math.sin(anim.bt);
  const idle = 1 - amp;
  const TAU = Math.PI * 2;

  // Bacak: p=0 topuk yere değer (bacak önde), 0..π duruş (ayak geriye kayar), π..2π salınım
  const A = 0.42 * amp + 0.3 * runK + anim.climb * 0.25 * amp;
  const leg = (L, p, w) => {
    p = ((p % TAU) + TAU) % TAU;
    const fwd = Math.cos(p) * A;
    const stance = p < Math.PI;
    const sw = stance ? 0 : (p - Math.PI) / Math.PI;
    let knee = stance ? (0.16 * amp + 0.42 * runK) * Math.max(0, Math.sin(p * 2)) * (p < Math.PI / 2 ? 1 : 0.4)
                      : (1.0 * amp + 0.85 * runK + anim.climb * 0.6 * amp) * Math.sin(Math.min(1, sw * 1.3) * Math.PI);
    knee += 0.05 + (idle * w * 0.12);
    L.thigh.rotation.x = -fwd - runK * 0.18 - (stance ? 0 : anim.climb * 0.25 * amp * Math.sin(sw * Math.PI));
    L.knee.rotation.x = knee;
    // ayak: duruşta yere paralel, topukta uç yukarı, itişte uç aşağı
    let ank = 0;
    if (stance) ank = (p < 0.5 ? -0.28 * (1 - p / 0.5) : 0) + (p > Math.PI * 0.7 ? 0.55 * (p - Math.PI * 0.7) / (Math.PI * 0.3) : 0);
    else ank = sw < 0.25 ? 0.55 * (1 - sw / 0.25) : -0.12 * Math.sin((sw - 0.25) / 0.75 * Math.PI);
    L.foot.rotation.x = -(L.thigh.rotation.x + L.knee.rotation.x) * (stance ? 1 : 0.7) + ank * amp;
  };
  // Beklerken ağırlık bir bacaktan diğerine geçer
  const shift = idle * Math.sin(t * 0.45);
  leg(R.L, ph, Math.max(0, -shift)); leg(R.R, ph + Math.PI, Math.max(0, shift));
  // Yerinde dönerken küçük adımlar
  const shuffle = moving ? 0 : Math.min(1, Math.abs(turnRate) / 3);
  if (shuffle > 0.05) { const q = Math.sin(t * 12) * 0.25 * shuffle; R.L.thigh.rotation.x += q; R.R.thigh.rotation.x -= q; R.L.knee.rotation.x += Math.max(0, q) * 0.9; R.R.knee.rotation.x += Math.max(0, -q) * 0.9; }

  // Kalça: iki adımda iki kez iner kalkar; duruş bacağına kayar, salınan taraf hafif düşer
  const s1 = Math.sin(ph), c1 = Math.cos(ph);
  const bob = Math.abs(s1) - 0.55;
  R.hips.position.y = 0.95 - 0.025 * amp - 0.05 * runK + bob * (0.038 * amp + 0.05 * runK) + breathe * 0.003 * idle - fl * 0.06 - rc * 0.08 - fear * 0.02;
  R.hips.position.x = 0.022 * s1 * amp * (1 - runK * 0.6) + shift * 0.025;
  R.hips.rotation.y = -0.13 * c1 * amp;
  R.hips.rotation.z = -0.045 * s1 * amp + shift * 0.04;
  R.hips.rotation.x = 0;
  R.skirt.rotation.x = 0.08 * runK + 0.05 * amp * Math.sin(ph * 2 + 0.6) + (reducedMotion ? 0 : Math.sin(t * 2.1) * 0.01);
  R.skirt.rotation.z = 0.03 * s1 * amp;
  R.skirt.scale.set(1 + 0.05 * amp, 1, 0.8 + 0.12 * amp + 0.08 * runK);

  // Gövde: omuzlar kalçanın tersine döner, koşarken öne eğilir, korkunca kamburlaşır
  R.spine.rotation.x = 0.04 * amp + 0.26 * runK + anim.climb * 0.12 - fl * 0.25 + rc * 0.22 + fear * 0.12;
  R.spine.rotation.y = 0.22 * c1 * amp;
  R.spine.rotation.z = -anim.turn * 0.06 * (0.4 + amp) + 0.03 * s1 * amp - shift * 0.035;
  R.chest.rotation.x = breathe * 0.015 * (1 + fear);
  R.chest.scale.set(1 + breathe * 0.01, 1, 1 + breathe * 0.018 * (1 + fear));
  const shRise = breathe * 0.006 + fear * 0.02;
  R.armL.sh.position.y = 0.15 + shRise; R.armR.sh.position.y = 0.15 + shRise;

  // Kafa: yürürken sabit kalır (gövde dönüşünü telafi eder), nesneye ya da etrafa bakar
  let lookY = null, lookP = 0;
  const near = nearest && nearest.kind === 'object' ? nearest : null;
  if (near) {
    const ang = Math.atan2(near.pos.x - px, near.pos.z - pz);
    const rel = Math.atan2(Math.sin(ang - player.rotation.y), Math.cos(ang - player.rotation.y));
    if (Math.abs(rel) < 1.9) { lookY = Math.max(-1.0, Math.min(1.0, rel)); lookP = Math.max(-0.4, Math.min(0.5, (1.55 + py - near.pos.y) * 0.35)); }
  }
  const idleLook = idle * (Math.sin(t * 0.43) * 0.45 + Math.sin(t * 0.17) * 0.25) * (1 + fear * 0.6) + fear * Math.sin(t * 2.3) * 0.25 * idle;
  anim.lookY += ((lookY ?? idleLook) - anim.lookY) * Math.min(1, dt * (4 + fear * 4));
  anim.lookP += ((lookY !== null ? lookP : idle * Math.sin(t * 0.31) * 0.06 - anim.climb * 0.2) - anim.lookP) * Math.min(1, dt * 4);
  R.neck.rotation.x = -R.spine.rotation.x * 0.75 + rc * 0.4 + anim.lookP;
  R.neck.rotation.y = -(R.spine.rotation.y + R.hips.rotation.y) + anim.lookY - anim.turn * 0.08;
  R.neck.rotation.z = -R.spine.rotation.z * 0.6;
  R.head.rotation.z = idle * Math.sin(t * 0.37) * 0.04;
  R.head.rotation.x = -bob * 0.03 * amp;
  // Göz kırpma (kapaklar iner)
  anim.blinkT -= dt;
  const blink = anim.blinkT < 0.12 ? 1 : 0;
  if (anim.blinkT < 0) anim.blinkT = (fear > 0.3 ? 1.2 : 2.6) + Math.random() * 3;
  R.lids.forEach((l) => { l.scale.y = blink ? 0.95 : 0.25; l.position.y = blink ? 0.012 : 0.016; });
  R.eyes.forEach((e, i) => { e.position.x = (i ? -0.034 : 0.034) + Math.max(-0.004, Math.min(0.004, (anim.lookY - R.neck.rotation.y) * 0.01)); });

  // Kollar: sol kol karşı bacakla sallanır (öne giderken dirsek bükülür), sağ el feneri taşır
  const swingL = c1; // sol bacak önde (c1=1) iken sol kol geride
  const armA = 0.38 * amp + 0.5 * runK;
  R.armL.sh.rotation.x = swingL * armA - rc * 1.2 - fl * 1.1 - fear * 0.15 * idle;
  R.armL.sh.rotation.z = 0.07 + 0.08 * runK + fl * 0.3 + idle * breathe * 0.015;
  R.armL.el.rotation.x = -(0.15 + 0.2 * amp + 1.15 * runK) - Math.max(0, -swingL) * 0.35 * amp - rc * 0.3 - fl * 0.9 - fear * 0.3 * idle;
  R.armL.hand.rotation.x = -0.1 - 0.15 * runK;
  R.armR.sh.rotation.x = -swingL * (0.12 * amp + 0.3 * runK) - 0.1 - 0.15 * runK - fl * 0.5;
  R.armR.sh.rotation.z = -0.1 - 0.05 * runK;
  R.armR.el.rotation.x = -0.45 - 0.7 * runK - fl * 0.4;
  // Parmaklar: sol el gevşek, koşarken yumruk; sağ el sapı kavrar
  const curlL = 0.35 + 0.9 * runK + fear * 0.4;
  R.armL.hand.children.forEach((c) => { if (c.userData.tip) { c.rotation.z = -curlL; c.userData.tip.rotation.z = -curlL * 0.9; } });
  R.armR.hand.children.forEach((c) => { if (c.userData.tip) { c.rotation.z = 1.3; c.userData.tip.rotation.z = 1.2; } });
  // Fener: elin dönüşünü telafi ederek dik asılı kalır, üstüne salınım
  const sway = reducedMotion ? 0 : Math.sin(t * 2.3) * 0.06 + s1 * 0.2 * amp + runK * Math.sin(ph * 2) * 0.15;
  lantern.rotation.x = -(R.armR.sh.rotation.x + R.armR.el.rotation.x + R.spine.rotation.x + R.chest.rotation.x) + sway * 0.6;
  lantern.rotation.z = -R.armR.sh.rotation.z + (reducedMotion ? 0 : Math.cos(t * 1.9) * 0.06) + anim.turn * 0.05;
  R.scarfTail.rotation.x = 0.15 * amp + 0.5 * runK + (reducedMotion ? 0 : Math.sin(t * 3.1 + ph) * 0.08 * (0.4 + amp));
  R.scarfTail.rotation.z = (reducedMotion ? 0 : Math.sin(t * 1.7) * 0.05) - anim.turn * 0.05;
  const cw = s1; // adım teması: sin(ph) sıfırdan geçince topuk yere değer
  // Islak zeminde adım sıçrantıları (adım temasında)
  if (amp > 0.3 && Math.sign(cw) !== Math.sign(anim.lastCos)) {
    const footSide = cw > 0 ? R.L.foot : R.R.foot;
    footSide.getWorldPosition(tmpV);
    const inside = outerShells.some(({ r }) => tmpV.x > r.minX && tmpV.x < r.maxX && tmpV.z > r.minZ && tmpV.z < r.maxZ);
    const onPlanks = map.kind === 'interior' || map.decks || map.kind === 'final' || inside || (map.walk || []).some((w) => (w.maxX - w.minX) < 3.2 && tmpV.x >= w.minX && tmpV.x <= w.maxX && tmpV.z >= w.minZ && tmpV.z <= w.maxZ);
    cb.onStep?.(onPlanks ? 'wood' : 'stone', runK, !!map.rain && !inside);
    if (map?.rain && !inside && !reducedMotion) spawnSplash(tmpV.x, tmpV.z, runK, player.position.y);
  }
  anim.lastCos = cw;
  updateSplashes(dt);
  // Koşarken kamera görüş açısı genişler
  const wantFov = reducedMotion ? 58 : 58 + 6 * runK;
  anim.fov += (wantFov - anim.fov) * Math.min(1, dt * 3);
  if (Math.abs(camera.fov - anim.fov) > 0.01) { camera.fov = anim.fov; camera.updateProjectionMatrix(); }
}

const splashMat = () => new THREE.MeshBasicMaterial({ color: 0xbfd6dc, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
function spawnSplash(x, z, k, y = 0) {
  if (!scene) return;
  let s = splashes.find((o) => o.userData.life <= 0);
  if (!s) {
    if (splashes.length >= 10) return;
    s = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.075, 20), splashMat()); s.rotation.x = -Math.PI / 2; scene.add(s); splashes.push(s);
  }
  s.position.set(x, y + 0.09, z); s.userData.life = 1; s.userData.k = 0.6 + k * 0.6; s.scale.setScalar(1);
}
function updateSplashes(dt) {
  for (const s of splashes) {
    if (s.userData.life <= 0) { s.visible = false; continue; }
    s.visible = true;
    s.userData.life -= dt * 2.2;
    s.scale.setScalar(1 + (1 - s.userData.life) * 4 * s.userData.k);
    s.material.opacity = Math.max(0, s.userData.life) * 0.45;
  }
}
export function playerReach() { anim.reach = 1; }
export function setLocked(on) { locked = !!on; keys.clear(); touchMove.f = touchMove.r = 0; if (locked) { promptEl.hidden = true; promptEl.dataset.text = ''; } }
export function isLocked() { return locked; }
// Kınalıada gişesi: kepenk açılır, (standart korkuda) görevli silüeti görünür
export function boothScene(open, { figure = true } = {}) {
  if (!booth) return false;
  booth.want = open ? 1 : 0; booth.figure = !!figure;
  if (open) { const c = booth.clerk.position; lookAtPoint({ x: c.x, z: c.z }); anim.face = Math.atan2(c.x - player.position.x, c.z - player.position.z); }
  if (reducedMotion) booth.open = booth.want;
  return true;
}
export function boothTalking(on) { if (booth) booth.talking = !!on; }
function updateBooth(dt, t) {
  const b = booth; if (!b) return;
  b.open += (b.want - b.open) * Math.min(1, dt * 2.2);
  if (Math.abs(b.want - b.open) < 0.002) b.open = b.want;
  const k = b.open;
  b.slats.forEach((sl, i) => {
    const top = 2.32;
    const y = b.baseY[i] + (top - b.baseY[i]) * Math.min(1, k * 1.15);
    sl.position.y = y; sl.visible = !(k > 0.05 && y > top - 0.02 && i < 7);
  });
  b.glowIn.material.opacity = 0.55 * k;
  b.inLight.intensity = 2.2 * k;
  b.clerk.visible = b.figure && k > 0.35;
  if (b.clerk.visible) {
    b.headC.rotation.z = Math.sin(t * 0.9) * 0.06;
    b.headC.position.y = -0.06 + (b.talking && !reducedMotion ? Math.abs(Math.sin(t * 9)) * 0.012 : 0);
    b.clerk.position.x = b.clerk.position.x + (Math.sin(t * 0.5) * 0.0004);
  }
}
export function playerFlinch() { anim.flinch = 1; }

// ---------- HAREKET ----------
function walkable(x, z) {
  if (map.decks) {
    const cy = player ? player.position.y : 0, L = deckLevel(cy);
    if (floorAt(x, z, cy) === null) return false;
    for (const c of map.colliders || []) {
      const cl = c.lvl ?? 0; if (cl !== 'both' && cl !== L) continue;
      if (Math.abs(x - c.x) < c.w / 2 + PLAYER_R && Math.abs(z - c.z) < c.d / 2 + PLAYER_R) return false;
    }
    return true;
  }
  const inside = map.walk.some((w) => x >= w.minX && x <= w.maxX && z >= w.minZ && z <= w.maxZ);
  if (!inside) return false;
  for (const c of map.colliders || []) {
    if (Math.abs(x - c.x) < c.w / 2 + PLAYER_R && Math.abs(z - c.z) < c.d / 2 + PLAYER_R) return false;
  }
  return true;
}

function placeCamera(snap) {
  const inside = outerShells.some(({ r }) => player.position.x > r.minX && player.position.x < r.maxX && player.position.z > r.minZ && player.position.z < r.maxZ);
  outerShells.forEach(({ shell }) => { shell.visible = !inside; });
  if (rain && !map.decks) rain.visible = !reducedMotion && !inside;
  const indoor = map.kind === 'interior' || map.kind === 'ferry' || inside;
  const dist = indoor ? 3.3 : 4.6;
  const height = indoor ? 2.4 : 2.8;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  // GTA tarzı kamera çarpışması: arada duvar/ağaç varsa kamera karaktere yaklaşır
  let cd = dist;
  if (!indoor) {
    for (let d = 0.6; d <= dist; d += 0.2) {
      const x = player.position.x - fx * d, z = player.position.z - fz * d;
      if ((map.colliders || []).some((c) => (c.tall || Math.min(c.w, c.d) > 0.7) && Math.abs(x - c.x) < c.w / 2 + 0.25 && Math.abs(z - c.z) < c.d / 2 + 0.25)) { cd = Math.max(1.1, d - 0.35); break; }
    }
  }
  camDist += (cd - camDist) * (snap || cd < camDist ? 0.5 : 0.08);
  const py = player.position.y;
  const target = new THREE.Vector3(player.position.x - fx * camDist, py + height - (dist - camDist) * 0.25, player.position.z - fz * camDist);
  if (map.decks) { // kamera gövde ve salon duvarlarının içinde kalsın
    target.x = Math.max(-3.95, Math.min(3.95, target.x));
    const L = deckLevel(py), wallZ = L ? 2 : 6, pz = player.position.z;
    if (pz < wallZ) target.z = Math.min(target.z, wallZ - 0.25); else target.z = Math.max(target.z, wallZ + 0.25);
    target.z = Math.max(-11.75, Math.min(12.2, target.z));
    // kamera kat döşemesinin içinden bakmasın: boşluğun dışındaysa oyuncunun başıyla aynı katta kalsın
    const overHole = Math.abs(target.x) < 0.9 && target.z > -10 && target.z < -5;
    if (!overHole) { if (py + 1.3 < DECK) target.y = Math.min(target.y, DECK - 0.3); else target.y = Math.max(target.y, DECK + 0.4); }
  }
  if (snap || reducedMotion) camera.position.copy(target);
  else camera.position.lerp(target, 0.12);
  camera.lookAt(player.position.x + fx * 0.8, py + 1.25, player.position.z + fz * 0.8);
}

const tmpV = new THREE.Vector3();
let camDist = 4.6;
function loop() {
  if (!ok || !scene) return;
  clock.update();
  const dt = Math.min(clock.getDelta(), 0.05);
  if (voyage) { runVoyage(dt); if (scene && voyage) renderer.render(scene, camera); return; }
  if (!active) return;
  const t = clock.getElapsed();

  // Kamera dönüşü
  const rot = (keys.has('rl') ? 1 : 0) - (keys.has('rr') ? 1 : 0) + touchRot;
  if (rot) { yaw += rot * dt * 1.8; targetYaw = null; }
  if (targetYaw !== null) {
    let d = targetYaw - yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    if (reducedMotion || Math.abs(d) < 0.01) { yaw = targetYaw; targetYaw = null; } else yaw += d * Math.min(1, dt * 4);
  }

  // Yürüme (kameraya göre)
  let f = locked ? 0 : (keys.has('f') ? 1 : 0) - (keys.has('b') ? 1 : 0) + touchMove.f;
  let r = locked ? 0 : (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0) + touchMove.r;
  const len = Math.hypot(f, r);
  // Yön kilidi: tuş basılı kaldıkça yürüme yönü sabit kalır, kamera bu sırada karakterin arkasına döner
  const inKey = len > 0 ? `${Math.sign(f)},${Math.sign(r)}` : '';
  if (inKey !== moveLatch.key) { moveLatch.key = inKey; moveLatch.yaw = yaw; }
  manualCamT = Math.max(0, manualCamT - dt);
  if (len > 0) anim.face = null;
  // Koşu dayanıklılığı: ~5 sn koşu, bitince kısa süre koşamazsın
  const running = len > 0 && keys.has('run') && !staminaLock;
  if (running) { stamina = Math.max(0, stamina - dt / 5); if (stamina === 0) staminaLock = true; }
  else stamina = Math.min(1, stamina + dt / (len > 0 ? 4.5 : 3));
  if (staminaLock && stamina > 0.35) staminaLock = false;
  if (len > 0) {
    f /= len; r /= len;
    const speed = (running ? 4.6 : 2.8) * dt;
    const by = moveLatch.yaw;
    const fx = -Math.sin(by), fz = -Math.cos(by);
    const rx = Math.cos(by), rz = -Math.sin(by);
    const dx = (fx * f + rx * r) * speed, dz = (fz * f + rz * r) * speed;
    const p = player.position;
    if (walkable(p.x + dx, p.z)) p.x += dx;
    if (walkable(p.x, p.z + dz)) p.z += dz;
    const want = Math.atan2(dx, dz);
    let d = want - player.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
    const turnStep = d * Math.min(1, dt * 10);
    player.rotation.y += turnStep;
    animatePlayer(dt, true, running, t, dt > 0 ? turnStep / dt : 0);
    // GTA tarzı: kamera yavaşça karakterin arkasına geçer (elle çevrildiyse bir süre bekler)
    if (manualCamT <= 0 && targetYaw === null && !reducedMotion) {
      const wantYaw = player.rotation.y + Math.PI;
      const dY = Math.atan2(Math.sin(wantYaw - yaw), Math.cos(wantYaw - yaw));
      yaw += dY * Math.min(1, dt * (running ? 2.2 : 1.5));
    } else if (manualCamT <= 0 && reducedMotion && targetYaw === null) {
      const wantYaw = player.rotation.y + Math.PI;
      const dY = Math.atan2(Math.sin(wantYaw - yaw), Math.cos(wantYaw - yaw));
      if (Math.abs(dY) > 2.4) yaw = wantYaw;
    }
  } else {
    let turnRate = 0;
    if (anim.face !== null && anim.face !== undefined) {
      let d = anim.face - player.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      const st = reducedMotion ? d : d * Math.min(1, dt * 7);
      player.rotation.y += st; turnRate = dt > 0 ? st / dt : 0;
      if (Math.abs(d) < 0.02) anim.face = null;
    }
    animatePlayer(dt, false, false, t, turnRate);
  }
  player.position.y = map.decks ? (floorAt(player.position.x, player.position.z, player.position.y) ?? player.position.y) : groundY(player.position.x, player.position.z);
  updateFerry(dt, t);
  const movingNow = len > 0;
  if (movingNow !== wasMoving) { wasMoving = movingNow; cb.onMove?.(movingNow); }
  updateBooth(dt, t);
  if (!locked && !catching) updateStalkers(dt, t, len > 0, running);
  updateFlash(dt, t);
  updateEvents(dt, t);
  cullT -= dt; if (cullT <= 0) { cullT = 0.35; cullables.forEach((c) => { c.g.visible = Math.hypot(c.x - player.position.x, c.z - player.position.z) < 48; }); }
  if (corona && corona.visible) { const k = reducedMotion ? 0 : 1; corona.children[0].material.opacity = 0.55 + Math.sin(t * 3) * 0.2 * k; corona.userData.ring.scale.setScalar(1 + ((t * 0.8) % 1) * 0.5 * k); corona.userData.ring.material.opacity = 0.9 - ((t * 0.8) % 1) * 0.8 * k; }
  routeT -= dt; if (routeT <= 0) { routeT = 0.5; updateRoute(); }
  playerLight.position.set(player.position.x, player.position.y + 2.4, player.position.z);
  if (lantern && !reducedMotion) { lanternLight.intensity = 7 + Math.sin(t * 13) * 0.4 + Math.sin(t * 7.3) * 0.3; const fl = lantern.getObjectByName('flame'); if (fl) fl.scale.set(1 + Math.sin(t * 17) * 0.12, 1.8 + Math.sin(t * 11) * 0.3, 1); }
  if (moon) {
    const d = moon.userData.dir;
    moon.position.set(player.position.x + d.x * 30, d.y * 30, player.position.z + d.z * 30);
    moon.target.position.set(player.position.x, 0, player.position.z);
  }
  const sky = scene.getObjectByName('sky'); if (sky) sky.position.set(camera.position.x, 0, camera.position.z);
  if (waterTex && !reducedMotion) { waterTex.offset.x += dt * 0.012; waterTex.offset.y += dt * 0.02; }
  if (water) { water.position.x = Math.round(player.position.x / 14) * 14; water.position.z = Math.round(player.position.z / 14) * 14; }
  if (!reducedMotion) mistSprites.forEach((m) => { m.position.x += m.userData.v * dt; if (m.position.x - player.position.x > 22) m.position.x -= 44; m.material.opacity = 0.16 + Math.sin(t * 0.3 + m.position.z) * 0.06; });
  if (beam && beam.visible) beam.material.opacity = reducedMotion ? 0.14 : 0.1 + Math.sin(t * 2.4) * 0.05;

  placeCamera(false);
  // Tehlikede ve korku anlarında kamera titrer
  const shk = reducedMotion ? 0 : Math.max(shake, danger > 0.55 ? (danger - 0.55) * 0.12 : 0);
  if (shk > 0.001) { camera.position.x += (Math.random() - 0.5) * shk; camera.position.y += (Math.random() - 0.5) * shk; camera.rotation.z += (Math.random() - 0.5) * shk * 0.3; }
  shake = Math.max(0, shake - dt * 0.6);

  // Yağmur kamerayı takip eder
  if (rain && rain.visible) {
    rain.position.set(camera.position.x, player.position.y, camera.position.z);
    const a = rain.geometry.attributes.position;
    for (let i = 0; i < a.count; i += 2) {
      let y = a.getY(i) - dt * 9;
      if (y < 0) y += 12;
      a.setY(i, y); a.setY(i + 1, y - 0.45);
    }
    a.needsUpdate = true;
  }

  // İğne titrer
  const needle = scene.getObjectByName('needle');
  if (needle && !reducedMotion) needle.rotation.y = 0.9 + Math.sin(t * 0.7) * 0.4 + Math.sin(t * 3.1) * 0.05;

  // En yakın etkileşim + etiketler
  nearest = null; let best = INTERACT_R;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  for (const it of interactables) {
    if (!it.enabled) { it.labelEl.hidden = true; continue; }
    if (!reducedMotion && it.kind === 'object') it.marker.position.y = it.baseY + Math.sin(t * 2 + it.pos.x) * 0.05;
    if (it.kind === 'object') it.marker.rotation.y += dt;
    const dist = Math.hypot(it.pos.x - player.position.x, it.pos.z - player.position.z);
    const sameFloor = Math.abs((it.kind === 'exit' ? it.pos.y : it.pos.y) - (player.position.y + 1)) < 1.8;
    if (sameFloor && dist < best) { best = dist; nearest = it; }
    tmpV.set(it.pos.x, (it.kind === 'exit' ? 0.9 : it.pos.y + 0.7), it.pos.z).project(camera);
    const visible = tmpV.z < 1 && dist < 9 && Math.abs(tmpV.x) < 1.05 && Math.abs(tmpV.y) < 1.05;
    it.labelEl.hidden = true; it.labelVisible = visible;
    if (visible) it.labelEl.style.transform = `translate(${((tmpV.x + 1) / 2) * w}px, ${((1 - tmpV.y) / 2) * h}px) translate(-50%, -100%)`;
  }
  // v6: ekranda yalnızca yakındaki nesnenin etiketi görünür (yazı kalabalığı olmasın)
  interactables.forEach((it) => { const on = it === nearest && it.labelVisible; it.labelEl.hidden = !on; it.labelEl.classList.toggle('is-near', on); });
  const text = nearest ? (nearest.kind === 'exit' ? nearest.label : `İncele: ${nearest.label}`) : '';
  if (promptEl.dataset.text !== text) {
    promptEl.dataset.text = text;
    promptEl.hidden = !nearest;
    promptEl.querySelector('.wp-text').textContent = text;
  }

  updateWaypoint(w, h);

  // Korku animasyonları
  scareAnims = scareAnims.filter((fn) => fn(dt) !== false);

  renderer.render(scene, camera);
}


// ======================================================================
// KÖY: adaları gezilebilir hale getiren prosedürel sokaklar, evler, ağaçlar
// ======================================================================
let safeZones = [], village = null;
function buildVillage(v) {
  const rnd = seeded(v.seed || 11);
  const B = v.bounds;
  const W = B.maxX - B.minX, D = B.maxZ - B.minZ;
  const ground = plane(W + 30, D + 30, tmat(TX.cobbles(v.ground || 0x26241f, [(W + 30) / 3, (D + 30) / 3], 9), { roughness: 0.5, metalness: 0.08 }),
    (B.minX + B.maxX) / 2, 0.035, (B.minZ + B.maxZ) / 2 - 10, 0, -Math.PI / 2);
  ground.userData.noShadowCast = true; scene.add(ground);
  const streetM = tmat(TX.cobbles(0x1b1c1c, [2, 12], 12), { roughness: 0.35, metalness: 0.15 });
  const streets = [{ minX: -2.3, maxX: 2.3, minZ: B.minZ, maxZ: -9 }, ...(v.cross || [-16, -27]).map((z) => ({ minX: B.minX, maxX: B.maxX, minZ: z - 2.1, maxZ: z + 2.1 }))];
  streets.forEach((s) => { const p = plane(s.maxX - s.minX, s.maxZ - s.minZ, streetM, (s.minX + s.maxX) / 2, 0.04, (s.minZ + s.maxZ) / 2, 0, -Math.PI / 2); p.userData.noShadowCast = true; scene.add(p); });
  const reserve = [...(v.reserve || []), { minX: -11, maxX: 11, minZ: -12, maxZ: 3 }];
  const hits = (x, z, hw, hd, list) => list.some((r) => x + hw > r.minX && x - hw < r.maxX && z + hd > r.minZ && z - hd < r.maxZ);
  const occupied = [];
  const wallCols = [0x3a2e25, 0x2f3330, 0x41342a, 0x2c2a33, 0x3b3226, 0x463a2e];
  // Evler
  for (let gx = B.minX + 4; gx <= B.maxX - 4; gx += 7.5) {
    for (let gz = B.maxZ - 4; gz >= B.minZ + 3; gz -= 7) {
      const x = gx + (rnd() - 0.5) * 1.6, z = gz + (rnd() - 0.5) * 1.4;
      const w = 3.4 + rnd() * 2.2, d = 3.2 + rnd() * 1.8;
      if (hits(x, z, w / 2 + 0.8, d / 2 + 0.8, [...reserve, ...streets, ...occupied])) continue;
      if (!v.city && rnd() < 0.22) { addTree(x, z, rnd); continue; }
      const h = v.city ? 4.5 + rnd() * 4 : 2.6 + rnd() * 1.9;
      buildHouse(x, z, w, d, h, wallCols[Math.floor(rnd() * wallCols.length)], rnd, streets);
      occupied.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
      map.colliders.push({ x, z, w: w + 0.1, d: d + 0.1 });
      // bahçe ağacı
      if (!v.city && rnd() < 0.55) { const tx = x + (rnd() < 0.5 ? -1 : 1) * (w / 2 + 1.1), tz = z + (rnd() - 0.5) * d; if (!hits(tx, tz, 0.6, 0.6, [...reserve, ...streets, ...occupied])) addTree(tx, tz, rnd); }
    }
  }
  // Sınır: koyu çam duvarı
  const pineM = mat(0x0b1410, { roughness: 1 });
  const ring = [];
  for (let x = B.minX - 2; x <= B.maxX + 2; x += 3.2) ring.push([x, B.minZ - 2.5 - rnd() * 2]);
  for (let z = B.minZ; z <= -2; z += 3.4) { ring.push([B.minX - 2.5 - rnd() * 2, z]); ring.push([B.maxX + 2.5 + rnd() * 2, z]); }
  if (v.city) { // şehirde sınır: karanlık, yüksek apartman blokları
    const blockM = mat(0x121416, { roughness: 0.95 });
    const winM = new THREE.MeshBasicMaterial({ color: 0xffc77a });
    ring.forEach(([x, z]) => { const h = 9 + rnd() * 10; const b = box(3.4, h, 3.4, blockM, x, h / 2, z); b.userData.noShadowCast = true; scene.add(b); if (rnd() < 0.35) scene.add(box(0.7, 0.9, 3.42, winM, x, 3 + rnd() * (h - 4), z)); });
  } else ring.forEach(([x, z]) => { const h = 6 + rnd() * 5; const c = new THREE.Mesh(new THREE.ConeGeometry(1.6 + rnd(), h, 7), pineM); c.position.set(x, h / 2, z); c.userData.noShadowCast = true; scene.add(c); });
  // Sokak lambaları (sahte ışık: performans için gerçek ışık yok) — güvenli bölgeler
  const lamps = v.lamps || [];
  lamps.forEach(([x, z]) => buildStreetLamp(x, z));
  if (v.graveyard) buildGraveyard(v.graveyard.x, v.graveyard.z, rnd);
  // Devriye ve doğma noktaları
  village = { bounds: B, patrol: v.patrol, spawn: v.spawn };
}

function buildHouse(x, z, w, d, h, color, rnd, streets) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const wallM = tmat(TX.boards(color, [w / 1.5, h / 1.5], 20 + Math.floor(rnd() * 5)), { roughness: 0.9 });
  g.add(box(w, h, d, wallM, 0, h / 2, 0));
  g.add(box(w + 0.1, 0.35, d + 0.1, mat(0x1d1914), 0, 0.17, 0)); // taş taban
  // Beşik çatı
  const roofM = tmat(TX.rust(rnd() < 0.5 ? 0x4a2620 : 0x2b2a2a, [w / 2, 1], 30 + Math.floor(rnd() * 4)), { roughness: 0.7, metalness: 0.2 });
  const rise = 0.9 + rnd() * 0.5, half = d / 2 + 0.35, ang = Math.atan2(rise, half), len = Math.hypot(rise, half) + 0.05;
  [-1, 1].forEach((s) => { const r = box(w + 0.5, 0.08, len, roofM, 0, h + rise / 2, s * half / 2); r.rotation.x = s * ang; g.add(r); });
  const gable = new THREE.Shape(); gable.moveTo(-d / 2, 0); gable.lineTo(d / 2, 0); gable.lineTo(0, rise); gable.lineTo(-d / 2, 0);
  [-1, 1].forEach((s) => { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gable), wallM); gm.rotation.y = s * Math.PI / 2; gm.position.set(s * w / 2, h, 0); g.add(gm); });
  // Baca
  if (rnd() < 0.6) g.add(box(0.4, 1.2, 0.4, mat(0x2a211b), w * 0.25, h + rise * 0.6, -d * 0.15));
  // Kapı ve pencereler (sokağa bakan yüz)
  const toStreetZ = z < -16 ? 1 : 1, front = d / 2 + 0.01;
  g.add(plane(0.9, 1.8, mat(0x1a120c), 0, 0.95, front * toStreetZ));
  g.add(plane(1.0, 0.07, mat(0x0f0a07), 0, 1.88, front + 0.01));
  const lit = rnd() < 0.18;
  const winLit = new THREE.MeshStandardMaterial({ color: 0xffc77a, emissive: 0xffa04a, emissiveIntensity: 1.6 });
  const winDark = new THREE.MeshStandardMaterial({ color: 0x0b1216, roughness: 0.15, metalness: 0.6 });
  const nW = Math.max(1, Math.floor(w / 1.6));
  for (let i = 0; i < nW; i++) {
    const wx = -w / 2 + (i + 0.5) * (w / nW);
    if (Math.abs(wx) < 0.7) continue;
    const isLit = lit && i === 0;
    g.add(plane(0.6, 0.8, isLit ? winLit : winDark, wx, h * 0.6, front + 0.005));
    g.add(box(0.7, 0.06, 0.08, mat(0x1a140f), wx, h * 0.6 - 0.43, front + 0.02));
    if (isLit) addHalo(g, wx, h * 0.6, front + 0.3, 1.6, 0.35);
    if (!isLit && rnd() < 0.5) g.add(plane(0.28, 0.78, mat(0x3b241c), wx - 0.16, h * 0.6, front + 0.012)); // kepenk
  }
  // arka yüz pencereleri
  for (let i = 0; i < nW; i++) { const wx = -w / 2 + (i + 0.5) * (w / nW); g.add(plane(0.6, 0.8, winDark, wx, h * 0.6, -front - 0.005, Math.PI)); }
  scene.add(g); cullables.push({ g, x, z });
}

function addTree(x, z, rnd) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const trunk = cyl(0.1, 0.16, 1.6, mat(0x1e140c), 0, 0.8, 0, 7); g.add(trunk);
  if (rnd() < 0.6) { // çam
    const m = mat(0x10221a, { roughness: 1 });
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.3 - i * 0.3, 1.6, 8), m); c.position.y = 1.6 + i * 0.85; g.add(c); }
  } else { // çıplak ağaç: dallar
    const m = mat(0x1a120b);
    for (let i = 0; i < 5; i++) { const b = cyl(0.03, 0.06, 1.3, m, 0, 0, 0, 5); b.position.set(0, 1.9 + i * 0.15, 0); b.rotation.z = (rnd() - 0.5) * 1.6; b.rotation.y = rnd() * 6; b.translateY(0.5); g.add(b); }
  }
  g.traverse((o) => { o.userData.noShadowCast = false; });
  scene.add(g); cullables.push({ g, x, z });
  map.colliders.push({ x, z, w: 0.5, d: 0.5, tall: true });
}

function buildStreetLamp(x, z) {
  const post = mat(0x111111, { metalness: 0.5 });
  scene.add(cyl(0.06, 0.09, 3.2, post, x, 1.6, z));
  const arm = box(0.55, 0.05, 0.05, post, x, 3.15, z); scene.add(arm);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), glow(0xf6d498, 2.8)); bulb.position.set(x + 0.3, 3.05, z); scene.add(bulb);
  const nBefore = scene.children.length;
  addHalo(scene, x + 0.3, 3.05, z, 2.8, 0.7);
  const halo = scene.children[nBefore];
  lightCone(x + 0.3, 3.0, z, 2.6, 3.0);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: TX.halo(), color: 0xc89b5e, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(x + 0.3, 0.06, z); scene.add(pool);
  lamps.push({ x: x + 0.3, z, bulb, halo, pool });
  map.colliders.push({ x, z, w: 0.3, d: 0.3 });
  safeZones.push({ x: x + 0.3, z, r: 2.7 });
}

// ======================================================================
// SİLİNMİŞLER: ışıktan kaçan, sesi takip eden karanlık varlıklar
// ======================================================================
let stalkers = [], grace = 0, stamina = 1, staminaLock = false, danger = 0, catching = false, stalkersAwake = false;
function makeStalker() {
  // Uzun, sıska, ıslak görünen bir gövde; dizlerine kadar inen kollar, yüzsüz uzun kafa, iki soluk göz.
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const m = new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: 0.28, metalness: 0.15 });
  const skin = new THREE.MeshStandardMaterial({ color: 0x3a3a36, roughness: 0.45, metalness: 0.05 });
  // yırtık örtü (belden aşağı)
  const prof = [[0, 0.0], [0.42, 0.0], [0.33, 0.4], [0.24, 0.95], [0.18, 1.35], [0, 1.4]].map(([a, b]) => new THREE.Vector2(a, b));
  const robe = new THREE.Mesh(new THREE.LatheGeometry(prof, 9), m); body.add(robe);
  const torso = cap(0.15, 0.75, m, 1.75); torso.scale.set(1, 1, 0.7); body.add(torso);
  const ribs = cap(0.12, 0.35, skin, 1.85); ribs.scale.set(1.05, 1, 0.55); ribs.position.z = 0.04; body.add(ribs);
  const neck = new THREE.Group(); neck.position.set(0, 2.2, 0.06); body.add(neck);
  neck.add(cap(0.045, 0.28, skin, 0.14));
  const head = new THREE.Group(); head.position.y = 0.36; neck.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), skin); skull.scale.set(0.8, 1.6, 0.9); head.add(skull);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), m); hair.scale.set(0.85, 1.7, 0.95); hair.position.y = 0.02; head.add(hair);
  for (let i = 0; i < 7; i++) { const st = cap(0.012, 0.55 + Math.random() * 0.3, m, -0.2); st.position.set((i - 3) * 0.04, -0.05, 0.09 + Math.random() * 0.03); st.rotation.z = (i - 3) * 0.05; head.add(st); }
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xe8f0f0 });
  const eyes = [-0.05, 0.05].map((x) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), eyeM); e.position.set(x, 0.05, 0.13); head.add(e); return e; });
  const eyeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.halo(), color: 0xcfe0e4, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  eyeGlow.position.set(0, 0.05, 0.16); eyeGlow.scale.set(0.5, 0.22, 1); head.add(eyeGlow);
  const mouth = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.16, 3, 6), new THREE.MeshBasicMaterial({ color: 0x000000 })); mouth.position.set(0, -0.12, 0.125); head.add(mouth);
  const mkArm = (sd) => {
    const sh = new THREE.Group(); sh.position.set(sd * 0.24, 2.08, 0); body.add(sh);
    sh.add(cap(0.035, 0.72, skin, -0.4));
    const el = new THREE.Group(); el.position.y = -0.8; sh.add(el);
    el.add(cap(0.03, 0.72, skin, -0.4));
    const hand = new THREE.Group(); hand.position.y = -0.82; el.add(hand);
    const fingers = [];
    for (let i = 0; i < 4; i++) { const f = cap(0.009, 0.22, skin, -0.12); f.position.x = (i - 1.5) * 0.022; f.rotation.z = (i - 1.5) * 0.12; hand.add(f); fingers.push(f); }
    return { sh, el, fingers };
  };
  const armL = mkArm(1), armR = mkArm(-1);
  const smoke = [];
  for (let i = 0; i < 3; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.mist(), color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false })); sp.scale.set(1.5, 1.6, 1); sp.position.set((i - 1) * 0.25, 0.4 + i * 0.25, -0.1); body.add(sp); smoke.push(sp); }
  g.userData = { body, head, neck, eyes, eyeM, eyeGlow, armL, armR, smoke };
  return g;
}
function cap(r, l, m, y) { const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 3, 6), m); o.position.y = y; return o; }

function farPoint(minDist = 14) {
  const pts = (village?.spawn || []).filter(([x, z]) => Math.hypot(x - player.position.x, z - player.position.z) > minDist);
  const list = pts.length ? pts : (village?.spawn || [[0, -30]]);
  return list[Math.floor(Math.random() * list.length)];
}
// Test/sunum için: adres sonuna ?sakin=1 eklenirse varlıklar çıkmaz
const CALM = typeof location !== 'undefined' && /[?&]sakin=1/.test(location.search);
function spawnStalkers(n, { awake = false } = {}) {
  if (!village || CALM) return;
  for (let i = 0; i < n; i++) {
    const g = makeStalker();
    const [x, z] = farPoint(awake ? 16 : 14);
    g.position.set(x, groundY(x, z), z);
    scene.add(g);
    const pts = [...village.patrol].sort(() => Math.random() - 0.5).slice(0, 4);
    stalkers.push({ g, state: awake ? 'chase' : 'patrol', pts, pi: 0, wait: 0, last: { x, z }, seed: Math.random() * 10 });
  }
}
function spawnWatcher(x, z) {
  const g = makeStalker(); g.position.set(x, 0, z); scene.add(g);
  stalkers.push({ g, state: 'watch', pts: [], pi: 0, wait: 0, last: { x, z }, seed: 1 });
}
export function wakeStalkers(n) {
  if (!ok || !scene) return;
  stalkersAwake = true;
  stalkers.forEach((s) => { if (s.state !== 'watch') s.state = 'chase'; });
  spawnStalkers(n, { awake: true });
  grace = 2.5;
}
let reducedScares = false; // Düşük korku: varlıklar yavaş ve yakalamaz, yalnızca uzaklaştırır
export function setFearLow(on) { reducedScares = !!on; }

function inSafe(x, z, pad = 0) { return safeZones.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + pad); }
function updateStalkers(dt, t, moving, running) {
  if (!stalkers.length) { danger += (0 - danger) * Math.min(1, dt * 3); return; }
  grace = Math.max(0, grace - dt);
  const px = player.position.x, pz = player.position.z;
  const lit = inSafe(px, pz);
  const hear = running ? 14 : moving ? 8 : 4.5;
  let dmin = 99;
  for (const s of stalkers) {
    const g = s.g, u = g.userData;
    const dx = px - g.position.x, dz = pz - g.position.z, d = Math.hypot(dx, dz);
    let tx = g.position.x, tz = g.position.z, speed = 0;
    if (s.state === 'watch') {
      g.rotation.y = Math.atan2(dx, dz);
      if (d < 10 && !s.fading) s.fading = 1;
      if (s.fading) { s.fading -= dt * 1.5; u.smoke.forEach((sp) => { sp.material.opacity = 0.5 * Math.max(0, s.fading); }); g.scale.y = Math.max(0.01, s.fading); if (s.fading <= 0) { scene.remove(g); s.dead = true; } }
      continue;
    }
    if (s.state === 'patrol') {
      const [ax, az] = s.pts[s.pi % s.pts.length] || [g.position.x, g.position.z];
      tx = ax; tz = az; speed = 1.1;
      if (Math.hypot(ax - g.position.x, az - g.position.z) < 0.6) { s.wait += dt; speed = 0; if (s.wait > 1.5) { s.wait = 0; s.pi++; } }
      if (!grace && !lit && (d < hear || (stalkersAwake && d < hear * 1.6))) { s.state = 'chase'; cb.onAlert?.(); }
    } else if (s.state === 'chase') {
      tx = px; tz = pz; speed = reducedScares ? 2.2 : (d > 12 ? 3.9 : 3.35);
      s.last = { x: px, z: pz };
      if (lit) { s.state = 'wait'; s.wait = 0; }
      else if (d > 24 && !stalkersAwake) { s.state = 'search'; }
    } else if (s.state === 'wait') {
      speed = 0; s.wait += dt;
      // ışığın kenarında bekler, sana bakar
      if (!lit) { s.state = 'chase'; }
      else if (s.wait > 7) { s.state = stalkersAwake ? 'wait' : 'patrol'; s.wait = stalkersAwake ? 3 : 0; }
    } else if (s.state === 'search') {
      tx = s.last.x; tz = s.last.z; speed = 1.8;
      if (Math.hypot(tx - g.position.x, tz - g.position.z) < 0.8) { s.wait += dt; speed = 0; if (s.wait > 3) { s.state = 'patrol'; s.wait = 0; } }
      if (!lit && d < hear) s.state = 'chase';
    }
    // Hareket: duvarlardan geçebilirler (hayalet), ama lambanın ışığına giremezler
    if (speed > 0) {
      const vx = tx - g.position.x, vz = tz - g.position.z, vl = Math.hypot(vx, vz) || 1;
      const nx = g.position.x + vx / vl * speed * dt, nz = g.position.z + vz / vl * speed * dt;
      if (!inSafe(nx, nz, 0.5)) { g.position.x = nx; g.position.z = nz; }
      g.position.y = groundY(g.position.x, g.position.z);
      let da = Math.atan2(vx, vz) - g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); g.rotation.y += da * Math.min(1, dt * 6);
    } else if (s.state === 'wait') g.rotation.y = Math.atan2(dx, dz);
    // Animasyon: sarsak, kare atlayan hareket; uzanan uzun kollar; yana kırılan kafa
    const chasing = s.state === 'chase';
    const k = reducedMotion ? 0 : 1;
    g.rotation.x = chasing ? 0.22 : 0.05;
    // Kovalarken görüntü takılır: gövde geride kalır, sonra ileri sıçrar
    if (k && chasing) {
      s.lagT = (s.lagT ?? 0) - dt;
      if (s.lagT <= 0 || !s.snap) { s.lagT = 0.07 + Math.random() * 0.13; s.snap = { x: g.position.x, z: g.position.z }; }
      const ox = s.snap.x - g.position.x, oz = s.snap.z - g.position.z, c = Math.cos(-g.rotation.y), sn = Math.sin(-g.rotation.y);
      u.body.position.set(ox * c + oz * sn, 0, -ox * sn + oz * c);
    } else { u.body.position.set(0, Math.sin(t * 1.6 + s.seed) * 0.04 * k, 0); s.snap = null; }
    const reach = chasing ? 1 : s.state === 'wait' ? 0.6 : 0;
    u.armL.sh.rotation.x = -1.25 * reach + Math.sin(t * (chasing ? 11 : 1.2) + s.seed) * (chasing ? 0.2 : 0.08) * k;
    u.armR.sh.rotation.x = -1.15 * reach + Math.sin(t * (chasing ? 11 : 1.2) + 1 + s.seed) * (chasing ? 0.2 : 0.08) * k;
    u.armL.el.rotation.x = -0.25 * reach; u.armR.el.rotation.x = -0.35 * reach;
    u.armL.sh.rotation.z = 0.08; u.armR.sh.rotation.z = -0.08;
    [...u.armL.fingers, ...u.armR.fingers].forEach((f, i) => { f.rotation.x = (chasing ? -0.5 : 0.2) + Math.sin(t * 14 + i) * 0.25 * k * reach; });
    if (k && Math.random() < dt * (chasing ? 5 : 0.7)) { u.head.rotation.z = (Math.random() - 0.5) * (chasing ? 1.4 : 0.9); u.neck.rotation.x = (Math.random() - 0.3) * 0.5; }
    else { u.head.rotation.z *= 0.92; }
    u.head.rotation.y = chasing ? 0 : Math.sin(t * 0.7 + s.seed) * 0.6 * k;
    const hot = chasing || s.state === 'wait';
    u.eyeM.color.setHex(hot ? 0xff3a28 : 0xe8f0f0);
    u.eyeGlow.material.color.setHex(hot ? 0xff3a28 : 0xcfe0e4);
    u.eyeGlow.material.opacity = hot ? 0.8 : 0.45;
    u.smoke.forEach((sp, i) => { sp.position.y = 0.4 + i * 0.25 + Math.sin(t * 1.5 + i) * 0.1 * k; sp.material.rotation += dt * 0.3; });
    if (chasing || s.state === 'wait') dmin = Math.min(dmin, d);
    // Yakalama
    if (chasing && d < 0.95 && !lit && !grace && !catching) {
      catching = true;
      if (reducedScares) { cb.onCaught?.({ soft: true }); } else { g.position.set(px - Math.sin(player.rotation.y + Math.PI) * -0.4, 0, pz); cb.onCaught?.({ soft: false }); }
    }
  }
  stalkers = stalkers.filter((s) => !s.dead);
  const want = dmin < 99 ? Math.max(0, Math.min(1, 1 - (dmin - 1.5) / 14)) : 0;
  danger += (want - danger) * Math.min(1, dt * 3);
}
export function respawn() {
  if (!player || !map) return;
  player.position.set(map.spawn.x, groundY(map.spawn.x, map.spawn.z), map.spawn.z);
  yaw = map.spawn.yaw || 0; player.rotation.y = Math.PI + yaw; anim.face = null;
  stalkers.forEach((s) => { if (s.state === 'watch') return; const [x, z] = farPoint(18); s.g.position.set(x, groundY(x, z), z); s.state = stalkersAwake ? 'patrol' : 'patrol'; s.wait = 0; });
  grace = 5; catching = false; danger = 0;
  placeCamera(true);
}
export function getHud() { return { stamina, danger, staminaLock, stalkers: stalkers.length }; }

// ---------- VAPUR YOLCULUĞU ARA SAHNESİ ----------
// Sahne değişiminde kısa, atlanabilir bir sinematik: denizde ilerleyen vapur.
export function playVoyage({ rm = false, onDone, final = false } = {}) {
  if (!ok) { onDone?.(); return false; }
  clearScene();
  currentId = '__voyage';
  map = { kind: final ? 'final' : 'voyage', walk: [{ minX: -1, maxX: 1, minZ: -1, maxZ: 1 }], colliders: [], fog: 0.012, rain: !final };
  scene = new THREE.Scene();
  const fogColor = final ? 0x1a2a30 : 0x08141c;
  scene.background = new THREE.Color(fogColor);
  scene.fog = new THREE.FogExp2(fogColor, final ? 0.03 : 0.014);
  scene.add(new THREE.HemisphereLight(0x6a8a9a, 0x1a120c, 0.85));
  buildSky();
  buildHorizon();
  buildWater();
  const ferry = buildFerry(0, 0);
  const wakeM = new THREE.MeshBasicMaterial({ map: TX.halo(), color: 0xbfd6dc, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending });
  for (let i = 0; i < 4; i++) ferry.add(plane(7 + i * 3, 2.2 + i * 1.2, wakeM, -8 - i * 4.5, 0.07 + i * 0.01, 0, 0, -Math.PI / 2));
  if (map.rain) buildRain();
  if (quality === 'high') buildMist();
  enableShadows();
  promptEl.hidden = true; promptEl.dataset.text = '';
  voyage = { t: 0, start: performance.now(), dur: rm ? 1.4 : 4.6, ferry, onDone, rm };
  runVoyage(0);
  return true;
}
export function skipVoyage() { if (voyage) voyage.skip = true; }
export const inVoyage = () => !!voyage;

function runVoyage(dt) {
  const v = voyage;
  // Gerçek zamana göre ilerler: yavaş bilgisayarda da süre aynı kalır.
  v.t = v.skip ? v.dur : (performance.now() - v.start) / 1000;
  const k = Math.min(1, v.t / v.dur);
  const f = v.ferry, t = v.t;
  if (!v.rm) {
    f.position.x = -8 + k * 14;
    f.position.y = Math.sin(t * 1.1) * 0.06;
    f.rotation.z = Math.sin(t * 1.3) * 0.015; f.rotation.x = Math.sin(t * 0.9) * 0.02;
  }
  const a = v.rm ? 0.7 : -1.0 + k * 1.5;
  camera.position.set(f.position.x + Math.sin(a) * 17, 4.8 - k * 1.6, f.position.z + Math.cos(a) * 17);
  camera.lookAt(f.position.x + 1.5, 2.2, f.position.z);
  const sky = scene.getObjectByName('sky'); if (sky) sky.position.set(camera.position.x, 0, camera.position.z);
  if (water) { water.position.x = Math.round(f.position.x / 14) * 14; water.position.z = 0; }
  if (waterTex && !v.rm) { waterTex.offset.x += dt * 0.03; waterTex.offset.y += dt * 0.02; }
  if (moon) { const d = moon.userData.dir; moon.position.set(f.position.x + d.x * 30, d.y * 30, d.z * 30); moon.target.position.set(f.position.x, 0, 0); }
  if (!reducedMotion) mistSprites.forEach((m) => { m.position.x -= m.userData.v * dt * 3; });
  if (rain && rain.visible) {
    rain.position.set(camera.position.x, 0, camera.position.z);
    const ap = rain.geometry.attributes.position;
    for (let i = 0; i < ap.count; i += 2) { let y = ap.getY(i) - dt * 9; if (y < 0) y += 12; ap.setY(i, y); ap.setY(i + 1, y - 0.45); }
    ap.needsUpdate = true;
  }
  if (v.t >= v.dur) {
    voyage = null;
    currentId = null;
    const done = v.onDone;
    if (pendingScene) { const p = pendingScene; pendingScene = null; setScene(p.id, p.ctx); }
    done?.();
  }
}

// ---------- KORKU OLAYLARI (3D) ----------
function silhouette() {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: 0x020507, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.5, 1.5, 12), m); body.position.y = 0.85; g.add(body);
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), m); hood.position.y = 1.72; g.add(hood);
  g.userData.m = m;
  return g;
}

function lookAtPoint(p) {
  const dx = p.x - player.position.x, dz = p.z - player.position.z;
  targetYaw = Math.atan2(-dx, -dz);
}

export function cancelScare() {
  scareTimers.forEach(clearTimeout); scareTimers = [];
  scareAnims = [];
  scareObjs.forEach((o) => scene && scene.remove(o)); scareObjs = [];
}

// mode: 'standard' | 'low'. Çağıran taraf bayrağı önceden kaydeder.
export function runScare(id, { low, rm }) {
  if (!ok || !scene) return false;
  cancelScare();
  const sp = map.scarePoint;
  const later = (fn, ms) => scareTimers.push(setTimeout(fn, ms));
  if (!low) later(() => { anim.flinch = 1; }, id === 'buyuk' ? 300 : 650);
  if (id === 'kinali' || id === 'heybeli') {
    lookAtPoint(sp);
    const s = silhouette();
    s.position.set(sp.x, sp.y - 1.0, sp.z);
    s.scale.setScalar(id === 'kinali' ? 0.75 : 1);
    s.lookAt(camera.position.x, s.position.y, camera.position.z);
    scene.add(s); scareObjs.push(s);
    const m = s.userData.m;
    if (low) {
      let tt = 0;
      scareAnims.push((dt) => { tt += dt; m.opacity = Math.max(0, Math.sin(Math.min(tt / 5, 1) * Math.PI)) * 0.7; if (tt >= 5) { cancelScare(); return false; } });
    } else {
      later(() => {
        m.opacity = 0.97;
        if (id === 'heybeli' && !rm) {
          let tt = 0; const from = s.position.clone();
          scareAnims.push((dt) => {
            tt += dt; const k = Math.min(1, tt / 0.55);
            const to = new THREE.Vector3().lerpVectors(player.position, camera.position, 0.55); to.y = 0.1;
            s.position.lerpVectors(from, to, k * k);
            if (k >= 1) return false;
          });
        }
        later(() => cancelScare(), id === 'kinali' ? 700 : 650);
      }, rm ? 0 : 450);
    }
    return true;
  }
  if (id === 'buyuk') {
    const dur = low ? 3.5 : 0.25;
    tagData.forEach((d) => { d.from = d.ry; d.to = Math.atan2(player.position.x - d.x, player.position.z - d.z); });
    let tt = 0;
    const dummy = new THREE.Object3D();
    scareAnims.push((dt) => {
      tt += dt; const k = rm ? 1 : Math.min(1, tt / dur);
      tagData.forEach((d, i) => {
        let delta = d.to - d.from; delta = Math.atan2(Math.sin(delta), Math.cos(delta));
        d.ry = d.from + delta * k;
        dummy.position.set(d.x, d.y, d.z); dummy.rotation.set(0, d.ry, d.rz); dummy.updateMatrix();
        tagsMesh.setMatrixAt(i, dummy.matrix);
      });
      tagsMesh.instanceMatrix.needsUpdate = true;
      if (k >= 1) return false;
    });
    if (!low) {
      lookAtPoint(sp);
      later(() => {
        const s = silhouette(); s.position.set(sp.x, 0, sp.z); s.userData.m.opacity = 0.97;
        scene.add(s); scareObjs.push(s);
        later(() => { scene.remove(s); scareObjs = scareObjs.filter((o) => o !== s); }, 700);
      }, 350);
    }
    return true;
  }
  return false;
}

// Test/denetim: oyuncu konumu
export function debugInfo() { return player ? { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, x: player.position.x, y: player.position.y, z: player.position.z, yaw, nearest: nearest?.id || null, scene: currentId, objective: objectiveId, beam: !!beam?.visible, quality } : null; }
export function forceRebuild() { currentId = null; }

// Mini harita verisi (app/minimap okur)
export function getMinimapData() {
  if (!map || !player || voyage) return null;
  return {
    id: currentId, kind: map.kind,
    walk: map.decks ? map.walk.filter((w) => w.lvl === 'both' || (w.lvl ?? 0) === deckLevel(player.position.y)) : map.walk,
    rooms: map.rooms || [],
    colliders: map.decks ? (map.colliders || []).filter((c) => c.lvl === 'both' || (c.lvl ?? 0) === deckLevel(player.position.y)) : (map.colliders || []),
    objects: interactables.filter((i) => i.enabled && (!map.decks || Math.abs(i.pos.y - (player.position.y + 1)) < 1.8 || i.id === objectiveId)).map((i) => ({ id: i.id, kind: i.kind, x: i.pos.x, z: i.pos.z, label: i.label, seen: i.labelEl.classList.contains('is-seen') })),
    player: { x: player.position.x, z: player.position.z, ry: player.rotation.y }, yaw, objective: objectiveId,
    enemies: stalkers.filter((s) => s.state !== 'watch').map((s) => ({ x: s.g.position.x, z: s.g.position.z, chase: s.state === 'chase' || s.state === 'wait' })),
    safe: safeZones, route
  };
}

// ======================================================================
// v5: el feneri, korku olayları, GTA tarzı yönlendirme, mezarlık
// ======================================================================
let coronaTexCache = null;
function coronaTex() {
  if (coronaTexCache) return coronaTexCache;
  const c = document.createElement('canvas'); c.width = 4; c.height = 64;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,.9)');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
  coronaTexCache = new THREE.CanvasTexture(c);
  return coronaTexCache;
}

function updateFlash(dt, t) {
  if (!flash || !player) return;
  const ry = player.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry);
  flash.position.set(player.position.x + fx * 0.25, player.position.y + 1.35, player.position.z + fz * 0.25);
  flash.target.position.set(player.position.x + fx * 9, groundY(player.position.x + fx * 9, player.position.z + fz * 9) + 0.2, player.position.z + fz * 9);
  // Varlık yaklaştıkça fener titrer, yanındayken kısa kısa söner
  flashOff = Math.max(0, flashOff - dt);
  if (!reducedMotion && danger > 0.3 && flashOff <= 0 && Math.random() < dt * danger * 5) flashOff = 0.05 + Math.random() * 0.2 * danger;
  const base = flash.userData.base;
  flash.intensity = flashOff > 0 ? base * 0.05 : base * (reducedMotion ? 1 : 0.92 + Math.sin(t * 23) * 0.04);
  if (lanternLight) lanternLight.intensity = flashOff > 0 ? 1 : lanternLight.intensity;
}

// Rastgele korku olayları (yalnızca adalar ve şehir iskelesi; sakin modda ve düşük korkuda yok)
function updateEvents(dt) {
  if (CALM || reducedScares || locked || !player || (!village && map.kind !== 'city')) return;
  evT -= dt;
  if (evT > 0) return;
  evT = 16 + Math.random() * 18;
  const r = Math.random();
  if (r < 0.42) apparition();
  else if (r < 0.68 && lamps.length) lampFlicker();
  else if (r < 0.86 && !reducedMotion) lightning();
  else cb.onEvent?.('whisper');
}
export function triggerEvent(kind) { if (!player) return; ({ apparition, flicker: lampFlicker, lightning, whisper: () => cb.onEvent?.('whisper') })[kind]?.(); }

// Kameranın baktığı yönde, sisin kenarında beliren ve kaybolan figür
function apparition() {
  const ang = yaw + Math.PI + (Math.random() - 0.5) * 0.7; // kamera ileri yönü
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const d = 9 + Math.random() * 4;
  const off = (Math.random() - 0.5) * 3;
  const x = player.position.x + fx * d - fz * off, z = player.position.z + fz * d + fx * off;
  if (inSafe(x, z)) return;
  const g = makeStalker();
  g.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(0x15181a); } });
  g.userData.eyeGlow.scale.set(0.8, 0.35, 1); g.userData.eyeGlow.material.opacity = 0.9; g.position.set(x, groundY(x, z), z); g.rotation.y = Math.atan2(player.position.x - x, player.position.z - z);
  g.userData.armL.sh.rotation.x = -0.2; g.userData.armR.sh.rotation.x = -0.15; g.userData.head.rotation.z = 0.7;
  scene.add(g);
  cb.onEvent?.('apparition');
  shake = Math.max(shake, 0.05);
  let life = 1.6 + Math.random() * 0.8, gone = false;
  void ang;
  scareAnims.push((dt) => {
    if (gone) return false;
    life -= dt;
    const near = Math.hypot(player.position.x - g.position.x, player.position.z - g.position.z) < 5.5;
    if (life <= 0 || near) {
      // bir an titreyip yok olur
      g.visible = Math.random() < 0.5;
      if (life < -0.35 || near) { scene.remove(g); gone = true; return false; }
    }
    return true;
  });
}

// En yakın sokak lambası cızırdar ve birkaç saniye söner (güvenli ışık da kaybolur!)
function lampFlicker() {
  const px = player.position.x, pz = player.position.z;
  const cand = lamps.filter((l) => Math.hypot(l.x - px, l.z - pz) < 18).sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz));
  const L = cand[0]; if (!L) return;
  const zone = safeZones.find((s) => Math.abs(s.x - L.x) < 0.01 && Math.abs(s.z - L.z) < 0.01);
  cb.onEvent?.('flicker');
  let tt = 0; const total = 3.2;
  const set = (on) => { L.bulb.visible = on; L.halo.visible = on; L.pool.visible = on; };
  scareAnims.push((dt) => {
    tt += dt;
    if (tt < 1.2) set(Math.random() < 0.5);
    else if (tt < total) { set(false); if (zone) zone.r = 0; }
    else { set(true); if (zone) zone.r = 2.7; return false; }
    return true;
  });
}

// Şimşek: bir anlığına her yer aydınlanır ve uzakta duran figürler görünür
function lightning() {
  if (!hemi) return;
  const figs = [];
  for (let i = 0; i < 3; i++) {
    const a = Math.random() * Math.PI * 2, d = 12 + Math.random() * 12;
    const x = player.position.x + Math.sin(a) * d, z = player.position.z + Math.cos(a) * d;
    if (inSafe(x, z)) continue;
    const g = makeStalker(); g.position.set(x, groundY(x, z), z); g.rotation.y = Math.atan2(player.position.x - x, player.position.z - z); g.visible = false; scene.add(g); figs.push(g);
  }
  let tt = 0; const base = hemi.userData.base;
  cb.onEvent?.('lightning');
  scareAnims.push((dt) => {
    tt += dt;
    const on = (tt < 0.12) || (tt > 0.22 && tt < 0.3);
    hemi.intensity = on ? base * 9 : base;
    if (moon) moon.intensity = on ? 3 : 0.38;
    figs.forEach((g) => { g.visible = on; });
    if (tt > 0.4) { hemi.intensity = base; if (moon) moon.intensity = 0.38; figs.forEach((g) => scene.remove(g)); return false; }
    return true;
  });
}
export function shakeCamera(a = 0.15) { shake = Math.max(shake, a); }

// ---------- Yönlendirme: ekranda görev işareti + mesafe, kenarda ok ----------
function updateWaypoint(w, h) {
  if (!wpEl) {
    wpEl = document.createElement('div'); wpEl.className = 'wp-marker'; wpEl.setAttribute('aria-hidden', 'true');
    wpEl.innerHTML = '<span class="wp-icon"></span><span class="wp-dist"></span>';
    labelsEl.append(wpEl);
  }
  const it = interactables.find((x) => x.id === objectiveId && x.enabled);
  const dist = it ? Math.hypot(it.pos.x - player.position.x, it.pos.z - player.position.z) : 0;
  if (!it || locked || dist < 2.2) { wpEl.hidden = true; return; }
  wpEl.hidden = false;
  tmpV.set(it.pos.x, (it.kind === 'exit' ? 1.6 : it.pos.y + 1.2), it.pos.z).project(camera);
  let sx = tmpV.x, sy = tmpV.y;
  const behind = tmpV.z > 1;
  if (behind) { sx = -sx; sy = -sy; if (Math.abs(sx) < 0.2 && Math.abs(sy) < 0.2) sy = -1; }
  const LX = 0.9, LY = 0.78;
  const edge = behind || Math.abs(sx) > LX || Math.abs(sy) > LY;
  if (edge) { const m = Math.max(Math.abs(sx) / LX, Math.abs(sy) / LY, 1e-3); sx /= m; sy /= m; if (behind) { const mm = Math.max(Math.abs(sx) / LX, Math.abs(sy) / LY); sx /= mm; sy /= mm; } }
  wpEl.classList.toggle('is-edge', edge);
  wpEl.style.setProperty('--ang', `${Math.atan2(-sy, sx)}rad`);
  wpEl.style.transform = `translate(${((sx + 1) / 2) * w}px, ${((1 - sy) / 2) * h}px) translate(-50%, -50%)`;
  wpEl.querySelector('.wp-dist').textContent = `${Math.round(dist)} m`;
}

// ---------- Haritada GPS rotası (ızgara üzerinde en kısa yol) ----------
const NAV = 0.8;
function buildNav() {
  const xs = map.walk.flatMap((w) => [w.minX, w.maxX]), zs = map.walk.flatMap((w) => [w.minZ, w.maxZ]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const W = Math.ceil((maxX - minX) / NAV) + 1, H = Math.ceil((maxZ - minZ) / NAV) + 1;
  const cells = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) cells[j * W + i] = walkable(minX + i * NAV, minZ + j * NAV) ? 1 : 0;
  navGrid = { minX, minZ, W, H, cells };
}
function updateRoute() {
  const it = interactables.find((x) => x.id === objectiveId && x.enabled);
  if (!it || !player || map.decks) { route = []; return; }
  if (!navGrid) buildNav();
  const { minX, minZ, W, H, cells } = navGrid;
  const ci = (x) => Math.max(0, Math.min(W - 1, Math.round((x - minX) / NAV)));
  const cj = (z) => Math.max(0, Math.min(H - 1, Math.round((z - minZ) / NAV)));
  const s0 = cj(player.position.z) * W + ci(player.position.x);
  if (!Number.isFinite(s0)) { route = []; return; }
  const gi = ci(it.pos.x), gj = cj(it.pos.z);
  const prev = new Int32Array(W * H).fill(-1); const q = new Int32Array(W * H);
  let qh = 0, qt = 0, found = -1; q[qt++] = s0; prev[s0] = s0;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  while (qh < qt) {
    const c = q[qh++]; const i = c % W, j = (c - i) / W;
    if (Math.abs(i - gi) <= 2 && Math.abs(j - gj) <= 2) { found = c; break; }
    for (const [di, dj] of dirs) {
      const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
      const n = nj * W + ni; if (prev[n] !== -1 || !cells[n]) continue;
      if (di && dj && (!cells[j * W + ni] || !cells[nj * W + i])) continue;
      prev[n] = c; q[qt++] = n;
    }
  }
  if (found < 0) { route = [[player.position.x, player.position.z], [it.pos.x, it.pos.z]]; return; }
  const pts = []; let c = found;
  while (c !== s0) { const i = c % W; pts.push([minX + i * NAV, minZ + ((c - i) / W) * NAV]); c = prev[c]; }
  pts.push([player.position.x, player.position.z]); pts.reverse();
  route = pts.filter((_, k) => k % 2 === 0 || k === pts.length - 1); route.push([it.pos.x, it.pos.z]);
}

// ---------- Mezarlık: köyün uzak köşesinde, sisli ----------
function buildGraveyard(cx, cz, rnd) {
  const stoneM = mat(0x4a4a46, { roughness: 0.95 });
  const g = new THREE.Group(); g.position.set(cx, 0, cz);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const x = -4.5 + i * 3 + (rnd() - 0.5) * 0.6, z = -3 + j * 3 + (rnd() - 0.5) * 0.6;
    const st = new THREE.Group(); st.position.set(x, 0, z); st.rotation.z = (rnd() - 0.5) * 0.25; st.rotation.y = (rnd() - 0.5) * 0.3;
    const hgt = 0.7 + rnd() * 0.5;
    st.add(box(0.6, hgt, 0.14, stoneM, 0, hgt / 2, 0));
    const top = cyl(0.3, 0.3, 0.14, stoneM, 0, hgt, 0, 12); top.rotation.x = Math.PI / 2; st.add(top);
    st.add(box(0.7, 0.06, 1.4, mat(0x15130f), 0, 0.03, 0.75));
    g.add(st);
    map.colliders.push({ x: cx + x, z: cz + z, w: 0.7, d: 0.3 });
  }
  // alçak demir çit
  const ironM = mat(0x111111, { metalness: 0.6, roughness: 0.5 });
  for (let x = -6.5; x <= 6.5; x += 0.5) { g.add(cyl(0.02, 0.02, 1, ironM, x, 0.5, -5, 5)); }
  g.add(box(13, 0.05, 0.05, ironM, 0, 0.95, -5));
  // kuru ağaç
  const tm = mat(0x1a120b);
  const tr = cyl(0.12, 0.2, 3.2, tm, 5.5, 1.6, 3, 6); g.add(tr);
  for (let i = 0; i < 6; i++) { const b = cyl(0.03, 0.07, 1.6, tm, 0, 0, 0, 5); b.position.set(5.5, 2.4 + i * 0.2, 3); b.rotation.z = (rnd() - 0.5) * 2; b.rotation.y = rnd() * 6; b.translateY(0.6); g.add(b); }
  map.colliders.push({ x: cx + 5.5, z: cz + 3, w: 0.5, d: 0.5, tall: true });
  scene.add(g); cullables.push({ g, x: cx, z: cz });
  // yerde sürünen sis
  const tex = TX.mist();
  for (let i = 0; i < 6; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.25, depthWrite: false, color: 0x8aa0a4 })); sp.scale.set(7, 1.6, 1); sp.position.set(cx + (rnd() - 0.5) * 12, 0.5, cz + (rnd() - 0.5) * 8); sp.userData.v = 0.1; scene.add(sp); }
}
// Test ve sunum yardımcıları (oyun içinde kullanılmaz)
export function debugTeleport(x, z, ry, y) { if (!player) return; player.position.set(x, map.decks ? (y ?? floorAt(x, z, player.position.y) ?? 0) : groundY(x, z), z); if (ry !== undefined) { player.rotation.y = ry; yaw = ry - Math.PI; } placeCamera(true); }

// ======================================================================
// v5: Aya Yorgi yokuşu (eğimli zemin) ve tepedeki kilise
// ======================================================================
function groundY(x, z) {
  const s = map?.slope; if (!s) return 0;
  const t = Math.max(0, Math.min(1, (s.fromZ - z) / (s.fromZ - s.toZ)));
  return s.rise * t;
}
// fn içinde sahneye eklenen her şeyi gy kadar yukarı taşır
function withY(gy, fn) {
  if (!gy) { fn(); return; }
  const n = scene.children.length;
  fn();
  for (let i = n; i < scene.children.length; i++) scene.children[i].position.y += gy;
}
function buildHill() {
  const s = map.slope;
  // Eğimli toprak zemin
  const geo = new THREE.PlaneGeometry(60, 90, 30, 90); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -25);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, groundY(x, z) - Math.min(2, Math.max(0, Math.abs(x) - 3) * 0.04)); }
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, tmat(TX.cobbles(0x1c1f17, [14, 22], 21), { roughness: 0.95 })); ground.userData.noShadowCast = true; scene.add(ground);
  // Arnavut kaldırımı patika
  const pg = new THREE.PlaneGeometry(4.2, 50, 2, 50); pg.rotateX(-Math.PI / 2); pg.translate(0, 0, -14);
  const pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, groundY(pp.getX(i), pp.getZ(i)) + 0.04);
  pg.computeVertexNormals();
  const path = new THREE.Mesh(pg, tmat(TX.cobbles(0x2a2622, [2, 16], 22), { roughness: 0.45, metalness: 0.1 })); path.userData.noShadowCast = true; scene.add(path);
  // Avlu
  scene.add(plane(18, 20, tmat(TX.cobbles(0x2a2622, [6, 6], 23), { roughness: 0.5 }), 0, s.rise + 0.04, -47.5, 0, -Math.PI / 2));
  // Taş duvarlar ve servi/çamlar
  const stone = tmat(TX.cobbles(0x3a3732, [1, 0.4], 24), { roughness: 0.9 });
  for (let z = 8; z > -38; z -= 2) {
    const zc = z - 1, y = groundY(0, zc);
    [-1, 1].forEach((sd) => { const w = box(0.5, 0.9, 2.05, stone, sd * 2.45, y + 0.35, zc); w.rotation.x = Math.atan2(s.rise, s.fromZ - s.toZ) * (zc < s.toZ || zc > s.fromZ ? 0 : 1); scene.add(w); });
  }
  const dark = mat(0x0c1610, { roughness: 1 });
  const rnd = seeded(91);
  for (let z = 6; z > -60; z -= 3.2) {
    [-1, 1].forEach((sd) => {
      const x = sd * (4 + rnd() * 9), y = groundY(x, z), h = 5 + rnd() * 5;
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.9 + rnd() * 0.5, h, 7), dark); c.position.set(x, y + h / 2, z); c.userData.noShadowCast = true; scene.add(c);
    });
  }
  // Aşağıda adanın ışıkları ve deniz
  buildWater(400);
}
function buildChurch(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const stone = tmat(TX.cobbles(0x6b6458, [3, 2], 25), { roughness: 0.92 });
  const roofM = tmat(TX.rust(0x5a2a22, [3, 1], 26), { roughness: 0.7 });
  g.add(box(8, 5, 6, stone, 0, 2.5, -0.5));
  const rise = 2, half = 3.35, ang = Math.atan2(rise, half), len = Math.hypot(rise, half);
  [-1, 1].forEach((sd) => { const r = box(8.6, 0.12, len, roofM, 0, 5 + rise / 2, -0.5 + sd * half / 2); r.rotation.x = sd * ang; g.add(r); });
  const gable = new THREE.Shape(); gable.moveTo(-3.3, 0); gable.lineTo(3.3, 0); gable.lineTo(0, rise); gable.lineTo(-3.3, 0);
  const gm = new THREE.Mesh(new THREE.ShapeGeometry(gable), stone); gm.position.set(0, 5, 2.51); gm.rotation.y = 0; g.add(gm);
  // Çan kulesi
  g.add(box(2.2, 8.5, 2.2, stone, 3.2, 4.25, -2.2));
  g.add(box(2.4, 0.2, 2.4, mat(0x2a2622), 3.2, 8.6, -2.2));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.8, 4), roofM); cone.rotation.y = Math.PI / 4; cone.position.set(3.2, 9.6, -2.2); g.add(cone);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 0.6, 12, 1, true), mat(0x6a5530, { metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide })); bell.position.set(3.2, 7.6, -2.2); bell.name = 'churchBell'; g.add(bell);
  // Kemerli kapı: içeriden mum ışığı
  const doorGlow = new THREE.MeshStandardMaterial({ color: 0x2a1408, emissive: 0xff8a3a, emissiveIntensity: 0.9 });
  g.add(box(1.6, 2.4, 0.1, doorGlow, 0, 1.2, 2.52));
  const arch = new THREE.Mesh(new THREE.CircleGeometry(0.8, 16, 0, Math.PI), doorGlow); arch.position.set(0, 2.4, 2.53); g.add(arch);
  addHalo(g, 0, 1.6, 3.2, 4, 0.55, 0xffa860);
  [-2.6, 2.6].forEach((wx) => { g.add(plane(0.6, 1.4, new THREE.MeshStandardMaterial({ color: 0x3a1a0a, emissive: 0xff7a2a, emissiveIntensity: 0.7 }), wx, 2.8, 2.52)); });
  const candle = new THREE.PointLight(0xff9a4a, 9, 9, 1.6); candle.position.set(0, 1.8, 3.4); g.add(candle);
  scene.add(g);
}
// Kaptanın ruhu: kilise kapısında beliren soluk, yarı saydam asker silüeti
let captain = null;
export function showCaptain(on, angry = false) {
  if (!scene) return;
  if (!captain && on) {
    captain = makeStalker();
    captain.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshStandardMaterial({ color: 0x9fb8c4, emissive: 0x4a6a78, emissiveIntensity: 0.9, transparent: true, opacity: 0.55, roughness: 0.4 }); } });
    captain.userData.smoke.forEach((sp) => { sp.material.color.setHex(0x8aa6b0); sp.material.opacity = 0.3; });
    const cx = 0, cz = -47.5; captain.position.set(cx, groundY(cx, cz), cz);
    scene.add(captain);
    const glowL = new THREE.PointLight(0x9fc8e0, 4, 7, 1.5); glowL.position.y = 2; captain.add(glowL);
    scareAnims.push((dt) => { if (!captain) return false; captain.rotation.y = Math.atan2(player.position.x - captain.position.x, player.position.z - captain.position.z); captain.userData.body.position.y = Math.sin(clock.getElapsed() * 1.4) * 0.08; return true; });
  }
  if (captain) {
    captain.visible = !!on;
    captain.userData.eyeM.color.setHex(angry ? 0xff3a28 : 0xe8f0f0);
    captain.userData.eyeGlow.material.color.setHex(angry ? 0xff3a28 : 0xcfe0e4);
  }
}
// Yanlış cevap/bulmaca sonrası: yakında uyanmış bir varlık belirir
export function summonNear(dist = 10) {
  if (!player || CALM) return;
  const a = Math.random() * Math.PI * 2;
  const x = player.position.x + Math.sin(a) * dist, z = player.position.z + Math.cos(a) * dist;
  const g = makeStalker(); g.position.set(x, groundY(x, z), z); scene.add(g);
  stalkers.push({ g, state: 'chase', pts: village ? [...village.patrol] : [[x, z]], pi: 0, wait: 0, last: { x, z }, seed: Math.random() * 10 });
  grace = 0.5;
}
// Doğrudan ölüm (yanlış özür, ikinci yanlış deneme): yaratık arkadan gelir
export function killPlayer() {
  if (!player || catching) return;
  catching = true;
  cb.onCaught?.({ soft: reducedScares, killed: true });
}

// ---------- v6: İstanbul vapuru (iki kat, merdiven, kıç güverte) ----------
// Katlar: alt salon y=0, üst salon ve açık güverte y=DECK. Yürünebilir alanlar map.walk'ta y/ramp taşır.
const DECK = 2.9;
let ferryScroll = [], ferryLamps = [];
function deckLevel(y) { return y > 1.45 ? 1 : 0; }
function floorAt(x, z, curY) {
  let best = null;
  for (const w of map.walk) {
    if (x < w.minX || x > w.maxX || z < w.minZ || z > w.maxZ) continue;
    let y = w.y || 0;
    if (w.ramp) { const r = w.ramp; const t = Math.max(0, Math.min(1, (z - r.z0) / (r.z1 - r.z0))); y = r.y0 + (r.y1 - r.y0) * t; }
    if (y > curY + 0.5 || y < curY - 0.7) continue;
    if (best === null || y > best) best = y;
  }
  return best;
}
function inFerrySalon(x, z, y) { return deckLevel(y) === 0 ? z < 6 : z < 2; }

function buildFerryDecks() {
  ferryScroll = []; ferryLamps = [];
  const HX = 4.2, Z0 = -12, Z1 = 12.4;
  const cream = tmat(TX.boards(0x6e6450, [2, 1], 31), { roughness: 0.8 });
  const creamOut = tmat(TX.boards(0x8f8a7c, [3, 1], 32), { roughness: 0.75 });
  const hullM = mat(0x1b1f22, { roughness: 0.6, metalness: 0.3 });
  const deckWood = (w, d, s) => tmat(TX.planks(0x5a4430, [w / 2, d / 2], s), { roughness: 0.6 });
  const brass = mat(0x8a6a35, { metalness: 0.7, roughness: 0.35 });
  const seatM = tmat(TX.planks(0x6a4a2c, [0.4, 0.4], 33), { roughness: 0.55 });
  const C0 = map.colliders;
  const col = (x, z, w, d, lvl = 0) => C0.push({ x, z, w, d, lvl });
  // Su: gövde suyun 2.2 m üstünde
  buildWater(420); water.position.y = -2.2;
  // Gövde (dışarıdan güverteden bakınca görünür)
  [-1, 1].forEach((s) => { scene.add(box(0.25, 2.3, Z1 - Z0 + 2, hullM, s * (HX + 0.25), -1.05, (Z0 + Z1) / 2 - 1)); });
  scene.add(box(HX * 2 + 0.75, 2.3, 0.25, hullM, 0, -1.05, Z1 + 0.15));
  const bow = new THREE.Mesh(new THREE.ConeGeometry(HX + 0.4, 6, 4, 1), hullM); bow.rotation.set(-Math.PI / 2, Math.PI / 4, 0); bow.scale.set(1, 1, 0.35); bow.position.set(0, -0.6, Z0 - 4); scene.add(bow);
  scene.add(box(HX * 2 + 0.5, 0.18, 0.4, mat(0xc9c2b0), 0, 0.02, Z1 + 0.15)); // beyaz şerit
  // Alt kat döşemesi
  scene.add(box(HX * 2, 0.12, Z1 - Z0, deckWood(HX * 2, Z1 - Z0, 34), 0, -0.04, (Z0 + Z1) / 2));
  // Üst kat döşemesi = alt kat tavanı (merdiven boşluğu hariç)
  const slab = (minX, maxX, minZ, maxZ) => { const w = maxX - minX, d = maxZ - minZ; const b = box(w, 0.16, d, deckWood(w, d, 35), (minX + maxX) / 2, DECK - 0.08, (minZ + maxZ) / 2); scene.add(b); };
  slab(-HX, -0.9, Z0, Z1); slab(0.9, HX, Z0, Z1); slab(-0.9, 0.9, Z0, -10); slab(-0.9, 0.9, -5, Z1);
  // Duvar parçası: pencereli yan duvar (x sabit), z aralığında
  const sideWall = (x, y0, za, zb, h, inner, outer) => {
    const sill = 1.0, top = 2.15, L = zb - za;
    scene.add(box(0.14, sill, L, inner, x, y0 + sill / 2, (za + zb) / 2));
    scene.add(box(0.14, h - top, L, inner, x, y0 + top + (h - top) / 2, (za + zb) / 2));
    for (let z = za; z <= zb + 0.01; z += 1.7) scene.add(box(0.16, top - sill, 0.22, inner, x, y0 + (sill + top) / 2, z));
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(L, top - sill), new THREE.MeshStandardMaterial({ color: 0x9fb4c0, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false }));
    glass.rotation.y = Math.PI / 2; glass.position.set(x, y0 + (sill + top) / 2, (za + zb) / 2); scene.add(glass);
    scene.add(box(0.05, 0.05, L, brass, x - Math.sign(x) * 0.09, y0 + sill, (za + zb) / 2));
  };
  const crossWall = (z, y0, h, inner, door = true) => {
    const parts = door ? [[-HX, -1], [1, HX]] : [[-HX, HX]];
    parts.forEach(([a, b]) => scene.add(box(b - a, h, 0.14, inner, (a + b) / 2, y0 + h / 2, z)));
    if (door) scene.add(box(2, h - 2.15, 0.14, inner, 0, y0 + 2.15 + (h - 2.15) / 2, z));
  };
  const H = DECK - 0.16;
  // ALT SALON: z -12..6
  sideWall(-HX, 0, Z0, 6, H, cream); sideWall(HX, 0, Z0, 6, H, cream);
  crossWall(Z0, 0, H, cream, false); crossWall(6, 0, H, cream, true);
  col(-2.6, 6, 3.2, 0.2); col(2.6, 6, 3.2, 0.2);
  // ÜST SALON: z -12..2, çatı ve baca
  sideWall(-HX, DECK, Z0, 2, H, cream); sideWall(HX, DECK, Z0, 2, H, cream);
  crossWall(Z0, DECK, H, cream, false); crossWall(2, DECK, H, cream, true);
  col(-2.6, 2, 3.2, 0.2, 1); col(2.6, 2, 3.2, 0.2, 1);
  scene.add(box(HX * 2 + 0.6, 0.16, 14.6, creamOut, 0, DECK + H + 0.08, -5));
  scene.add(box(HX * 2, 0.08, 14, mat(0x2a2620), 0, DECK + H - 0.04, -5)); // iç tavan
  const funnel = cyl(0.85, 0.95, 3.2, mat(0x141414, { roughness: 0.5 }), 0, DECK + H + 1.7, -5, 20); scene.add(funnel);
  scene.add(cyl(0.88, 0.88, 0.45, mat(0xb9b2a0), 0, DECK + H + 2.6, -5, 20));
  scene.add(cyl(0.05, 0.05, 4.5, mat(0x222222), 0, DECK + H + 2.3, -10.5));
  const mastLamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), glow(0xfff0c0, 3)); mastLamp.position.set(0, DECK + H + 4.5, -10.5); scene.add(mastLamp); addHalo(scene, 0, DECK + H + 4.5, -10.5, 2.5, 0.8);
  // Korkuluklar: açık güverteler (alt kıç z 6..12, üst güverte z 2..12)
  const rail = (y0, za, zb) => {
    const railM = mat(0xd8d0bc, { roughness: 0.5 });
    [-1, 1].forEach((s) => { scene.add(box(0.06, 0.06, zb - za, railM, s * (HX - 0.05), y0 + 1.05, (za + zb) / 2)); scene.add(box(0.04, 0.04, zb - za, railM, s * (HX - 0.05), y0 + 0.55, (za + zb) / 2)); for (let z = za; z <= zb; z += 1.2) scene.add(box(0.05, 1.05, 0.05, railM, s * (HX - 0.05), y0 + 0.52, z)); });
    scene.add(box(HX * 2, 0.06, 0.06, railM, 0, y0 + 1.05, zb)); scene.add(box(HX * 2, 0.04, 0.04, railM, 0, y0 + 0.55, zb));
    for (let x = -HX; x <= HX; x += 1.2) scene.add(box(0.05, 1.05, 0.05, railM, x, y0 + 0.52, zb));
    // can simidi
    [-1, 1].forEach((s) => { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 20), mat(0xb8502e, { roughness: 0.6 })); ring.position.set(s * (HX - 0.12), y0 + 0.9, zb - 2.5); ring.rotation.y = Math.PI / 2; scene.add(ring); });
  };
  rail(0, 6, Z1 - 0.3); rail(DECK, 2, Z1 - 0.3);
  // alt kıçta iskele kapısı (sol bordada açıklık) göstergesi
  scene.add(box(0.1, 0.1, 1.5, glow(0x59766f, 1.2), -HX - 0.02, 0.05, 8.75));
  // Alt salonun pencere dışı tavan ışıkları
  const lampAt = (x, y, z, power = 5) => {
    const l = new THREE.PointLight(0xf1dca8, power, 7, 1.5); l.position.set(x, y, z); scene.add(l);
    const b = box(0.7, 0.06, 0.18, glow(0xfff1c8, 1.8), x, y + 0.12, z); scene.add(b);
    ferryLamps.push({ l, b, base: power, seed: Math.random() * 10 });
  };
  lampAt(0, H - 0.25, 3); lampAt(0, H - 0.25, -3.5); lampAt(0, H - 0.25, -9.5, 4);
  lampAt(0, DECK + H - 0.25, -2); lampAt(0, DECK + H - 0.25, -8, 4);
  lampAt(0, H - 0.25, 9.5, 3);
  // KIRK SANDALYE: alt salonda 6 sıra x 6 + 1 sıra x 4
  const seat = (x, z) => {
    const g = new THREE.Group();
    g.add(box(0.56, 0.06, 0.5, seatM, 0, 0.46, 0));
    for (let i = 0; i < 4; i++) g.add(box(0.56, 0.08, 0.03, seatM, 0, 0.6 + i * 0.12, -0.25, 0));
    g.add(box(0.04, 0.46, 0.04, brass, -0.25, 0.23, 0.2)); g.add(box(0.04, 0.46, 0.04, brass, 0.25, 0.23, 0.2)); g.add(box(0.04, 0.95, 0.04, brass, -0.25, 0.47, -0.24)); g.add(box(0.04, 0.95, 0.04, brass, 0.25, 0.47, -0.24));
    // ıslaklık: oturağın üstünde koyu leke
    g.add(plane(0.4, 0.34, new THREE.MeshBasicMaterial({ color: 0x0a1418, transparent: true, opacity: 0.45, depthWrite: false }), 0, 0.495, 0.02, 0, -Math.PI / 2));
    g.position.set(x, 0, z); g.rotation.y = Math.PI; // yüz pruvaya (−z) dönük
    scene.add(g);
  };
  let seats = 0;
  [4.2, 2.9, 1.6, 0.3, -1.0, -2.3].forEach((z) => [-3.5, -2.8, -2.1, 2.1, 2.8, 3.5].forEach((x) => { seat(x, z); seats++; }));
  [-3.5, -2.8, 2.8, 3.5].forEach((x) => { seat(x, -3.6); seats++; });
  map.seatCount = seats;
  col(-2.85, 0.3, 2.2, 8.7); col(2.85, 0.3, 2.2, 8.7);
  // Büfe (çay ocağı) — zarf tezgâhta
  scene.add(box(2.7, 1.05, 1.3, tmat(TX.planks(0x4a3020, [1, 1], 36), { roughness: 0.5 }), 2.75, 0.52, -11.1));
  scene.add(box(2.8, 0.05, 1.4, mat(0x8a7a5a, { roughness: 0.3, metalness: 0.2 }), 2.75, 1.07, -11.1));
  for (let i = 0; i < 6; i++) { const gl = cyl(0.035, 0.03, 0.1, new THREE.MeshStandardMaterial({ color: 0x8a2a14, transparent: true, opacity: 0.75, roughness: 0.1 }), 1.8 + i * 0.16, 1.14, -11.4, 10); scene.add(gl); }
  scene.add(cyl(0.16, 0.18, 0.4, mat(0x9a9a98, { metalness: 0.8, roughness: 0.3 }), 3.7, 1.3, -11.4, 14)); // semaver
  col(2.75, -11.1, 2.7, 1.4);
  // Bilet makinesi (dönüş bileti)
  buildProp({ t: 'machine', x: -3.6, z: -11.1 }); col(-3.6, -11.1, 0.8, 0.7);
  // Merdiven: alt salon ortası z −5 → −10, üst kata
  const steps = 14;
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps, z = -5 - (i + 0.5) * (5 / steps), y = (i + 1) * (DECK / steps);
    scene.add(box(1.6, 0.06, 5 / steps + 0.02, seatM, 0, y - 0.03, z));
    scene.add(box(1.6, DECK / steps, 0.03, mat(0x2a2018), 0, y - DECK / steps / 2, z + 5 / steps / 2));
    void t0;
  }
  [-1, 1].forEach((s) => {
    const len = Math.hypot(5, DECK), ang = Math.atan2(DECK, 5);
    const r = box(0.06, 0.06, len, brass, s * 0.92, DECK / 2 + 0.95, -7.5); r.rotation.x = ang; scene.add(r);
    const st = box(0.08, 0.5, len, mat(0x2a2018), s * 0.86, DECK / 2 - 0.1, -7.5); st.rotation.x = ang; scene.add(st);
    // üst katta boşluk korkuluğu
    scene.add(box(0.06, 0.06, 5, brass, s * 0.95, DECK + 1.0, -7.5));
    for (let z = -10; z <= -5; z += 1.25) scene.add(box(0.04, 1.0, 0.04, brass, s * 0.95, DECK + 0.5, z));
  });
  scene.add(box(1.9, 0.06, 0.06, brass, 0, DECK + 1.0, -4.95));
  col(-0.95, -7.5, 0.1, 5, 'both'); col(0.95, -7.5, 0.1, 5, 'both'); col(0, -4.95, 1.9, 0.1, 1); col(0, -10.9, 1.9, 1.9, 0);
  // ÜST SALON: banklar, vitrin, fotoğraflar
  const bench = (x, z, r) => { const g = new THREE.Group(); g.add(box(2.0, 0.07, 0.48, seatM, 0, 0.45, 0)); g.add(box(2.0, 0.42, 0.05, seatM, 0, 0.72, 0.22)); g.add(box(0.06, 0.45, 0.4, brass, -0.95, 0.22, 0)); g.add(box(0.06, 0.45, 0.4, brass, 0.95, 0.22, 0)); g.position.set(x, DECK, z); g.rotation.y = r; scene.add(g); };
  [-1.5, -3.2].forEach((z) => { bench(-2.85, z, Math.PI); bench(2.85, z, Math.PI); });
  col(-2.85, -2.35, 2.1, 2.3, 1); col(2.85, -2.35, 2.1, 2.3, 1);
  // Bizans eşyaları vitrini
  const vx = -2.8, vz = -9.4, vy = DECK;
  scene.add(box(1.6, 0.8, 0.8, mat(0x2a1d12), vx, vy + 0.4, vz));
  const vglass = box(1.6, 0.6, 0.8, new THREE.MeshStandardMaterial({ color: 0xbfd0d0, transparent: true, opacity: 0.14, roughness: 0.05, depthWrite: false }), vx, vy + 1.1, vz); scene.add(vglass);
  const iron = mat(0x4a3e34, { metalness: 0.6, roughness: 0.55 }), bronze = mat(0x6a5230, { metalness: 0.7, roughness: 0.4 });
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), iron); helm.position.set(vx - 0.5, vy + 0.82, vz); scene.add(helm);
  scene.add(box(0.03, 0.14, 0.03, iron, vx - 0.5, vy + 0.86, vz + 0.15));
  const spear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.36, 6), iron); spear.rotation.z = Math.PI / 2; spear.position.set(vx - 0.05, vy + 0.84, vz - 0.15); scene.add(spear);
  const kite = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 3), bronze); kite.rotation.x = -Math.PI / 2; kite.scale.set(1, 1, 0.12); kite.position.set(vx + 0.2, vy + 0.84, vz + 0.12); scene.add(kite);
  const lampC = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mat(0x7a4a2a, { roughness: 0.9 })); lampC.scale.set(1.5, 0.6, 1); lampC.position.set(vx + 0.55, vy + 0.84, vz); scene.add(lampC);
  for (let i = 0; i < 5; i++) scene.add(cyl(0.035, 0.035, 0.01, bronze, vx + 0.45 + (i % 3) * 0.08, vy + 0.81, vz - 0.22 + Math.floor(i / 3) * 0.08, 10));
  const vl = new THREE.PointLight(0xd8b878, 1.5, 2.5, 1.6); vl.position.set(vx, vy + 1.3, vz); scene.add(vl);
  col(vx, vz, 1.7, 0.9, 1);
  // Duvarda büyük yuvarlak kalkan ve çapraz mızraklar (üst salon ön duvarı)
  const shield = cyl(0.55, 0.55, 0.06, bronze, -2.4, DECK + 1.9, Z0 + 0.12, 24); shield.rotation.x = Math.PI / 2; scene.add(shield);
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), iron); boss.position.set(-2.4, DECK + 1.9, Z0 + 0.17); scene.add(boss);
  [-1, 1].forEach((s) => { const sp = cyl(0.025, 0.025, 2.4, mat(0x3a2a1a), -2.4, DECK + 1.9, Z0 + 0.2, 6); sp.rotation.z = s * 0.7; scene.add(sp); });
  // Kaptan köşkü kapısı (üst salon ön duvarı)
  scene.add(box(1.0, 2.05, 0.08, tmat(TX.boards(0x3a2a1c, [1, 2], 37)), 2.6, DECK + 1.03, Z0 + 0.1));
  const leak = plane(1.0, 0.4, new THREE.MeshBasicMaterial({ color: 0xf0c27e, transparent: true, opacity: 0.4 }), 2.6, DECK + 0.03, Z0 + 0.35, 0, -Math.PI / 2); scene.add(leak);
  scene.add(box(0.06, 0.06, 0.1, brass, 2.95, DECK + 1.0, Z0 + 0.18));
  // Fotoğraflar: üst salon yan duvarlarında ve ön duvarda
  const photo = (x, y, z, ry, seed, kind, count) => {
    scene.add(box(0.62, 0.72, 0.04, mat(0x1a120a), x, y, z, ry));
    const p = plane(0.54, 0.64, new THREE.MeshStandardMaterial({ map: TX.oldPhoto(seed, kind, count), roughness: 0.9 }), x, y, z, ry);
    p.translateZ(0.025); scene.add(p);
  };
  photo(-0.9, DECK + 1.75, Z0 + 0.1, 0, 1, 0, 9);
  photo(0.4, DECK + 1.75, Z0 + 0.1, 0, 2, 1, 6);
  photo(-HX + 0.1, DECK + 1.7, -10.9, Math.PI / 2, 3, 0, 5);
  photo(HX - 0.1, DECK + 1.7, -10.9, -Math.PI / 2, 4, 2, 1);
  photo(-HX + 0.1, 1.7, -11.3, Math.PI / 2, 5, 0, 3);
  photo(1.0, 1.75, Z0 + 0.1, 0, 6, 2, 1);
  // Açık üst güverte: banklar, kıç izi
  bench(0, 7.0, 0); bench(0, 7.6, Math.PI); col(0, 7.3, 2.1, 1.2, 1);
  bench(-3.4, 9.5, -Math.PI / 2); bench(3.4, 9.5, Math.PI / 2); col(-3.4, 9.5, 0.6, 2.1, 1); col(3.4, 9.5, 0.6, 2.1, 1);
  // Kıçta köpüklü iz ve geride kalan ışıklar (vapur ilerliyor)
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(6, 60), new THREE.MeshBasicMaterial({ color: 0xcfe0e4, transparent: true, opacity: 0.12, depthWrite: false }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(0, -2.15, Z1 + 30); scene.add(foam);
  const lightsM = new THREE.MeshBasicMaterial({ color: 0xffd28a, fog: false });
  const rnd = seeded(55);
  for (let i = 0; i < 70; i++) {
    const side = rnd() < 0.5 ? -1 : 1, d = 70 + rnd() * 60;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.25 + rnd() * 0.3, 6, 4), lightsM);
    m.position.set(side * d, -1.5 + rnd() * 3, -150 + rnd() * 300); scene.add(m); ferryScroll.push(m);
  }
  // yalnız bir şamandıra lambası yakından geçer
  const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), glow(0xff4a2a, 2.5)); buoy.position.set(-12, -1.6, -120); scene.add(buoy); ferryScroll.push(buoy);
}
function updateFerry(dt, t) {
  if (!ferryScroll.length) return;
  const sp = reducedMotion ? 0 : 3.2;
  ferryScroll.forEach((m) => { m.position.z += dt * sp; if (m.position.z > 150) m.position.z -= 300; });
  if (waterTex && !reducedMotion) waterTex.offset.y += dt * 0.18;
  ferryLamps.forEach((f, i) => {
    const bad = i === 1 && !reducedMotion && Math.sin(t * 7 + f.seed) > 0.85 && Math.sin(t * 1.3) > 0.2;
    f.l.intensity = bad ? 0.2 : f.base; f.b.material.emissiveIntensity = bad ? 0.2 : 1.8;
  });
  if (rain) rain.visible = !reducedMotion && deckLevel(player.position.y) === 1 && player.position.z > 2;
  // hedef başka kattaysa ışık sütunu bu katta görünmesin
  const it = interactables.find((x) => x.id === objectiveId && x.enabled);
  const same = !!it && Math.abs(it.pos.y - (player.position.y + 1)) < 1.8;
  if (beam) beam.visible = same; if (corona) corona.visible = same;
}
export function seatCount() { return map?.seatCount ?? 0; }
