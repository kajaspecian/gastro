// Helpers shared by screens.
import { h } from '../ui.js';
import { getState, uiGet, uiSet } from '../store.js';
import { ROLES } from '../config.js';
import { todayLocal, isoWeekKey, weekDates, durationMin } from '../lib/dates.js';
import { mergedAvailability, missingSlots } from '../lib/scheduler.js';

export const roleLabel = (id) => (ROLES.find((r) => r.id === id) || { label: id || '—' }).label;

export function personById(id) {
  return getState().people.find((p) => p.id === id) || null;
}

export function personChip(p, opts = {}) {
  if (!p) return h('span', { class: 'person faint' }, opts.fallback || 'Smazaný člověk');
  return h('span', { class: 'person' }, h('span', { class: 'dot', style: { '--c': p.color || '#8A8F98' } }), h('span', { class: 'person-name' }, p.name));
}

export function selectedWeek() {
  return uiGet('week', null) || isoWeekKey(todayLocal());
}
export function setSelectedWeek(wk) {
  uiSet('week', wk);
}

export function scheduleFor(weekKey) {
  return getState().schedules[weekKey] || { assignments: [], warnings: [] };
}

export function availabilityFor(weekKey) {
  const s = getState();
  return mergedAvailability(s.availability, (s.availabilityOverrides || {})[weekKey] || {});
}

export function weekMissing(weekKey) {
  const s = getState();
  return missingSlots(scheduleFor(weekKey).assignments, s.operations);
}

export function shiftType(id) {
  return getState().operations.shiftTypes.find((s) => s.id === id) || null;
}

export function minutesInWeek(weekKey) {
  const out = {};
  for (const a of scheduleFor(weekKey).assignments) {
    const st = shiftType(a.shiftTypeId);
    if (!st) continue;
    out[a.personId] = (out[a.personId] || 0) + durationMin(st.start, st.end);
  }
  return out;
}

export function todayInfo() {
  const today = todayLocal();
  const wk = isoWeekKey(today);
  const day = weekDates(wk).indexOf(today) + 1;
  return { today, wk, day };
}

export function hours(min) {
  const v = Math.round((min / 60) * 10) / 10;
  return `${String(v).replace('.', ',')} h`;
}

export function slug(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'export';
}
