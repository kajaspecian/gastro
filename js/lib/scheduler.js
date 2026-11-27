// Deterministic shift scheduler ("Navrhnout rozpis"). No randomness, no clock.
// Greedy: repeatedly take the open slot with the fewest eligible people and give it
// to the eligible person with (1) no "raději ne", (2) fewest planned minutes,
// (3) fewest shifts, (4) earliest position in the team list.
//
// Hard constraints: availability "no", overlapping shifts on the same day,
// maxShiftsPerDay (default 1), maxHoursPerWeek (optional), inactive people.
// Soft constraint: availability "prefer_not" (used only when nobody else fits).

import { durationMin, interval, overlaps } from './dates.js';

export const AVAIL = Object.freeze({ YES: 'yes', NO: 'no', PREFER_NOT: 'prefer_not' });

/**
 * @param {object} input
 * @param {Array<{id:string, active?:boolean, maxShiftsPerDay?:number|null, maxHoursPerWeek?:number|null}>} input.people
 * @param {Array<{id:string, start:string, end:string, needed:number}>} input.shiftTypes
 * @param {Object<string, {open:string, close:string}|null>} [input.openingHours] key "1".."7"; missing key = open
 * @param {Object<string, number>} [input.neededOverrides] key "day:shiftTypeId"
 * @param {Object<string, Object<string, string>>} [input.availability] personId -> "day:shiftTypeId" -> yes|no|prefer_not
 * @param {Array<{day:number, shiftTypeId:string, personId:string}>} [input.locked] approved assignments kept as they are
 */
export function proposeSchedule(input) {
  const people = (input.people || []).filter((p) => p.active !== false);
  const shiftTypes = input.shiftTypes || [];
  const opening = input.openingHours || {};
  const overrides = input.neededOverrides || {};
  const availability = input.availability || {};
  const stById = new Map(shiftTypes.map((s) => [s.id, s]));
  const order = new Map(people.map((p, i) => [p.id, i]));

  const state = new Map(people.map((p) => [p.id, { minutes: 0, shifts: 0, byDay: new Map() }]));
  const assignments = [];
  const warnings = [];

  const avail = (personId, day, stId) => (availability[personId] || {})[`${day}:${stId}`] || AVAIL.YES;

  const book = (personId, day, st) => {
    const s = state.get(personId);
    if (!s) return;
    s.minutes += durationMin(st.start, st.end);
    s.shifts += 1;
    if (!s.byDay.has(day)) s.byDay.set(day, []);
    s.byDay.get(day).push(interval(st.start, st.end));
  };

  // 1) Locked (approved) assignments stay.
  const lockedCount = new Map();
  for (const a of input.locked || []) {
    const st = stById.get(a.shiftTypeId);
    if (!st) continue;
    assignments.push({ day: a.day, shiftTypeId: a.shiftTypeId, personId: a.personId, status: 'approved' });
    const k = `${a.day}:${a.shiftTypeId}`;
    lockedCount.set(k, (lockedCount.get(k) || 0) + 1);
    if (state.has(a.personId)) {
      book(a.personId, a.day, st);
      if (avail(a.personId, a.day, a.shiftTypeId) === AVAIL.NO) {
        warnings.push({ type: 'locked_conflict', personId: a.personId, day: a.day, shiftTypeId: a.shiftTypeId });
      }
    }
  }

  // 2) Open slots.
  const slots = [];
  for (let day = 1; day <= 7; day++) {
    const oh = opening[String(day)];
    if (oh === null) continue; // closed
    for (const st of shiftTypes) {
      if (oh && !shiftFitsOpening(st, oh)) continue;
      const k = `${day}:${st.id}`;
      const needed = Number.isFinite(overrides[k]) ? overrides[k] : Number(st.needed) || 0;
      const missing = needed - (lockedCount.get(k) || 0);
      if (missing > 0) slots.push({ day, st, needed, missing, filled: 0 });
    }
  }

  const eligible = (p, slot) => {
    if (avail(p.id, slot.day, slot.st.id) === AVAIL.NO) return false;
    const s = state.get(p.id);
    const todays = s.byDay.get(slot.day) || [];
    const maxPerDay = p.maxShiftsPerDay > 0 ? p.maxShiftsPerDay : 1;
    if (todays.length >= maxPerDay) return false;
    const iv = interval(slot.st.start, slot.st.end);
    if (todays.some((t) => overlaps(t, iv))) return false;
    if (p.maxHoursPerWeek > 0 && s.minutes + durationMin(slot.st.start, slot.st.end) > p.maxHoursPerWeek * 60) return false;
    // the same person may not hold two places in one slot
    if (assignments.some((a) => a.day === slot.day && a.shiftTypeId === slot.st.id && a.personId === p.id)) return false;
    return true;
  };

  const unfilled = [];
  let open = slots.slice();
  while (open.length) {
    // most constrained slot first; ties: day, then shift type order
    let best = null;
    let bestCands = null;
    for (const slot of open) {
      const cands = people.filter((p) => eligible(p, slot));
      if (
        best === null ||
        cands.length < bestCands.length ||
        (cands.length === bestCands.length && (slot.day < best.day || (slot.day === best.day && shiftTypes.indexOf(slot.st) < shiftTypes.indexOf(best.st))))
      ) {
        best = slot;
        bestCands = cands;
      }
    }
    if (bestCands.length === 0) {
      unfilled.push({ day: best.day, shiftTypeId: best.st.id, needed: best.needed, missing: best.missing - best.filled });
      open = open.filter((s) => s !== best);
      continue;
    }
    bestCands.sort((a, b) => {
      const pa = avail(a.id, best.day, best.st.id) === AVAIL.PREFER_NOT ? 1 : 0;
      const pb = avail(b.id, best.day, best.st.id) === AVAIL.PREFER_NOT ? 1 : 0;
      if (pa !== pb) return pa - pb;
      const sa = state.get(a.id);
      const sb = state.get(b.id);
      if (sa.minutes !== sb.minutes) return sa.minutes - sb.minutes;
      if (sa.shifts !== sb.shifts) return sa.shifts - sb.shifts;
      return order.get(a.id) - order.get(b.id);
    });
    const chosen = bestCands[0];
    assignments.push({ day: best.day, shiftTypeId: best.st.id, personId: chosen.id, status: 'draft' });
    book(chosen.id, best.day, best.st);
    if (avail(chosen.id, best.day, best.st.id) === AVAIL.PREFER_NOT) {
      warnings.push({ type: 'soft_violation', personId: chosen.id, day: best.day, shiftTypeId: best.st.id });
    }
    best.filled += 1;
    if (best.filled >= best.missing) open = open.filter((s) => s !== best);
  }

  unfilled.sort((a, b) => a.day - b.day || shiftTypes.findIndex((s) => s.id === a.shiftTypeId) - shiftTypes.findIndex((s) => s.id === b.shiftTypeId));
  assignments.sort((a, b) => a.day - b.day || shiftTypes.findIndex((s) => s.id === a.shiftTypeId) - shiftTypes.findIndex((s) => s.id === b.shiftTypeId) || order.get(a.personId) - order.get(b.personId));

  const minutesByPerson = {};
  for (const [id, s] of state) minutesByPerson[id] = s.minutes;

  return { assignments, unfilled, warnings, minutesByPerson };
}

/** A shift counts for a day when it overlaps the opening hours. */
export function shiftFitsOpening(st, oh) {
  if (!oh || !oh.open || !oh.close) return true;
  return overlaps(interval(st.start, st.end), interval(oh.open, oh.close));
}

/** Count of people needed for a slot. */
export function neededFor(day, st, operations) {
  const oh = (operations.openingHours || {})[String(day)];
  if (oh === null) return 0;
  if (oh && !shiftFitsOpening(st, oh)) return 0;
  const o = (operations.neededOverrides || {})[`${day}:${st.id}`];
  return Number.isFinite(o) ? o : Number(st.needed) || 0;
}

/** Template availability merged with the per-week exceptions. */
export function mergedAvailability(template = {}, weekOverride = {}) {
  const out = {};
  for (const [pid, cells] of Object.entries(template)) out[pid] = { ...cells };
  for (const [pid, cells] of Object.entries(weekOverride)) out[pid] = { ...(out[pid] || {}), ...cells };
  return out;
}

/** Unfilled slots for an existing (possibly hand-edited) schedule. */
export function missingSlots(assignments, operations) {
  const out = [];
  for (let day = 1; day <= 7; day++) {
    for (const st of operations.shiftTypes || []) {
      const need = neededFor(day, st, operations);
      if (!need) continue;
      const have = assignments.filter((a) => a.day === day && a.shiftTypeId === st.id).length;
      if (have < need) out.push({ day, shiftTypeId: st.id, needed: need, missing: need - have });
    }
  }
  return out;
}
