// localStorage wrapper. Every read/write is in try/catch; when storage is not
// available (private mode, quota, blocked), the app keeps working in memory.

import { APP_VERSION, DEMO_HOST } from './config.js';

export const STORAGE_KEY = 'specai-kavarna:v1';
export const UI_KEY = 'specai-kavarna:ui';
const SCHEMA = 'specai-kavarna';
const VERSION = 1;

export function emptyState() {
  return {
    schema: SCHEMA,
    version: VERSION,
    updatedAt: null,
    cafe: { name: '' },
    people: [],
    operations: {
      openingHours: { 1: { open: '07:00', close: '19:00' }, 2: { open: '07:00', close: '19:00' }, 3: { open: '07:00', close: '19:00' }, 4: { open: '07:00', close: '19:00' }, 5: { open: '07:00', close: '19:00' }, 6: { open: '08:00', close: '18:00' }, 7: null },
      shiftTypes: [
        { id: 'st_r', name: 'Ranní', start: '07:00', end: '13:00', needed: 1 },
        { id: 'st_o', name: 'Odpolední', start: '13:00', end: '19:00', needed: 1 },
        { id: 'st_c', name: 'Celodenní', start: '07:00', end: '19:00', needed: 0 },
      ],
      neededOverrides: {},
    },
    availability: {},
    availabilityOverrides: {},
    schedules: {},
    attendance: [],
    ingredients: [],
    drinks: [],
    products: [],
    shopping: [],
    frequentItems: [],
  };
}

let state = emptyState();
let persistent = true;
let lastError = null;
const listeners = new Set();

export function storageOk() {
  return persistent;
}
export function storageError() {
  return lastError;
}

export function load() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const v = validate(parsed);
      state = v.ok ? v.state : emptyState();
      if (!v.ok) lastError = 'Uložená data byla poškozená, začínáme načisto.';
    }
    // probe write access
    window.localStorage.setItem(STORAGE_KEY + ':probe', '1');
    window.localStorage.removeItem(STORAGE_KEY + ':probe');
    persistent = true;
  } catch (e) {
    persistent = false;
    lastError = 'Prohlížeč nedovolil uložit data. Fungujeme jen do zavření stránky.';
  }
  return state;
}

export function getState() {
  return state;
}

function save() {
  state.updatedAt = new Date().toISOString();
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    persistent = true;
  } catch (e) {
    persistent = false;
    lastError = e && e.name === 'QuotaExceededError' ? 'Úložiště prohlížeče je plné. Stáhněte si zálohu.' : 'Data se nepodařilo uložit do prohlížeče.';
  }
}

/** Mutate state in fn, then persist and re-render. */
export function update(fn) {
  fn(state);
  save();
  listeners.forEach((l) => l(state));
}

export function replaceState(next) {
  state = next;
  save();
  listeners.forEach((l) => l(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function clearAll() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(UI_KEY);
  } catch {
    /* ignore */
  }
  state = emptyState();
  listeners.forEach((l) => l(state));
}

export function usedBytes() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) || '';
    return new Blob([raw]).size;
  } catch {
    return 0;
  }
}

// UI preferences (per viewer conveniences)
export function uiGet(key, fallback) {
  try {
    const o = JSON.parse(window.localStorage.getItem(UI_KEY) || '{}');
    return key in o ? o[key] : fallback;
  } catch {
    return fallback;
  }
}
export function uiSet(key, value) {
  try {
    const o = JSON.parse(window.localStorage.getItem(UI_KEY) || '{}');
    o[key] = value;
    window.localStorage.setItem(UI_KEY, JSON.stringify(o));
  } catch {
    /* ignore */
  }
}

// ── Export / import ─────────────────────────────────

export function exportJSON() {
  return JSON.stringify(
    {
      generator: { name: 'SpecAI – ukázka pro kavárny', url: `https://${DEMO_HOST}`, author: 'https://specai.cz', appVersion: APP_VERSION, exportedAt: new Date().toISOString() },
      ...state,
    },
    null,
    2,
  );
}

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const ARRAYS = ['people', 'attendance', 'ingredients', 'drinks', 'products', 'shopping', 'frequentItems'];
const OBJECTS = ['availability', 'availabilityOverrides', 'schedules'];

/** Validate (and migrate) an object from storage or import. */
export function validate(obj) {
  if (!isObj(obj)) return { ok: false, error: 'Soubor není záloha z této aplikace.' };
  if (obj.schema !== SCHEMA) return { ok: false, error: 'Soubor není záloha z ukázky SpecAI pro kavárny.' };
  if (typeof obj.version !== 'number') return { ok: false, error: 'Záloha nemá verzi.' };
  if (obj.version > VERSION) return { ok: false, error: `Záloha je z novější verze (v${obj.version}). Tahle stránka umí v${VERSION}.` };
  const base = emptyState();
  const next = { ...base };
  for (const k of ARRAYS) {
    if (k in obj && !Array.isArray(obj[k])) return { ok: false, error: `Pole „${k}“ má špatný formát.` };
    next[k] = Array.isArray(obj[k]) ? obj[k] : [];
  }
  for (const k of OBJECTS) {
    if (k in obj && !isObj(obj[k])) return { ok: false, error: `Část „${k}“ má špatný formát.` };
    next[k] = isObj(obj[k]) ? obj[k] : {};
  }
  next.cafe = isObj(obj.cafe) ? { name: String(obj.cafe.name || '') } : base.cafe;
  if (isObj(obj.operations)) {
    next.operations = {
      openingHours: isObj(obj.operations.openingHours) ? obj.operations.openingHours : base.operations.openingHours,
      shiftTypes: Array.isArray(obj.operations.shiftTypes) ? obj.operations.shiftTypes : base.operations.shiftTypes,
      neededOverrides: isObj(obj.operations.neededOverrides) ? obj.operations.neededOverrides : {},
    };
  }
  if (next.people.some((p) => !isObj(p) || typeof p.id !== 'string' || typeof p.name !== 'string')) {
    return { ok: false, error: 'Seznam lidí v záloze je poškozený.' };
  }
  next.updatedAt = obj.updatedAt || null;
  next.version = VERSION;
  return { ok: true, state: next };
}

let counter = 0;
export function uid(prefix) {
  counter = (counter + 1) % 1e6;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
