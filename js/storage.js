// Sürümlü localStorage kaydı. Depolama engelliyse veya kayıt bozuksa oyun bellekte devam eder.
export const SCHEMA_VERSION = 1;
const SAVE_KEY = 'son-vapur-save';
const SETTINGS_KEY = 'son-vapur-settings';

let available = null;
export function storageAvailable() {
  if (available !== null) return available;
  try {
    const k = '__son_vapur_test__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    available = true;
  } catch {
    available = false;
  }
  return available;
}

const arr = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string');

// Kayıt yapısını doğrular; şüpheli her şeyi geçersiz sayar.
export function isValidState(s) {
  if (!s || typeof s !== 'object') return false;
  if (s.schemaVersion !== SCHEMA_VERSION) return false;
  if (typeof s.sceneId !== 'string') return false;
  if (!Number.isInteger(s.islandIndex) || s.islandIndex < 0 || s.islandIndex > 4) return false;
  for (const key of ['inventory', 'journalEntries', 'solvedPuzzles', 'inspectedClues', 'seenScares', 'placedEvidence', 'takenRewards']) {
    if (!arr(s[key])) return false;
  }
  if (s.ending !== null && typeof s.ending !== 'string') return false;
  if (!s.settings || typeof s.settings !== 'object') return false;
  return true;
}

// Döner: { state, status } — status: 'ok' | 'none' | 'corrupt' | 'blocked'
export function loadGame() {
  if (!storageAvailable()) return { state: null, status: 'blocked' };
  let raw;
  try { raw = window.localStorage.getItem(SAVE_KEY); } catch { return { state: null, status: 'blocked' }; }
  if (!raw) return { state: null, status: 'none' };
  try {
    const parsed = JSON.parse(raw);
    if (isValidState(parsed)) return { state: parsed, status: 'ok' };
  } catch { /* bozuk JSON */ }
  return { state: null, status: 'corrupt' };
}

export function saveGame(state) {
  if (!storageAvailable()) return false;
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, savedAt: new Date().toISOString() }));
    return true;
  } catch {
    return false;
  }
}

export function clearGame() {
  if (!storageAvailable()) return;
  try { window.localStorage.removeItem(SAVE_KEY); } catch { /* yok say */ }
}

export function loadSettings() {
  if (!storageAvailable()) return null;
  try {
    const s = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) || 'null');
    if (s && typeof s === 'object' && ['standard', 'low'].includes(s.fear)) return s;
  } catch { /* yok say */ }
  return null;
}

export function saveSettings(settings) {
  if (!storageAvailable()) return;
  try { window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* yok say */ }
}
