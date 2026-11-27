// Attendance totals: worked vs. planned minutes, indicative pay.
// Indicative only: no surcharges, no taxes, no insurance.

import { durationMin, weekDates, monthKey } from './dates.js';
import { round2 } from './pricing.js';

/** Worked minutes of one entry, null while the person is still clocked in. */
export function entryMinutes(e) {
  if (!e || !e.in || !e.out) return null;
  const gross = durationMin(e.in, e.out);
  const brk = Math.max(0, Number(e.breakMin) || 0);
  return Math.max(0, gross - brk);
}

/** Planned minutes per person in a month, from APPROVED assignments only. */
export function plannedMinutesByPerson(schedules, shiftTypes, month) {
  const stById = new Map((shiftTypes || []).map((s) => [s.id, s]));
  const out = {};
  for (const [weekKey, sched] of Object.entries(schedules || {})) {
    const dates = weekDates(weekKey);
    for (const a of sched.assignments || []) {
      if (a.status !== 'approved') continue;
      const date = dates[a.day - 1];
      if (!date || monthKey(date) !== month) continue;
      const st = stById.get(a.shiftTypeId);
      if (!st) continue;
      out[a.personId] = (out[a.personId] || 0) + durationMin(st.start, st.end);
    }
  }
  return out;
}

/**
 * Month summary.
 * @returns {Array<{personId, name, workedMin, plannedMin, diffMin, openEntries, amount}>} amount null without a rate
 */
export function monthSummary({ people, entries, plannedByPerson, month }) {
  return (people || []).map((p) => {
    let worked = 0;
    let open = 0;
    for (const e of entries || []) {
      if (e.personId !== p.id || monthKey(e.date) !== month) continue;
      const m = entryMinutes(e);
      if (m === null) open += 1;
      else worked += m;
    }
    const planned = (plannedByPerson || {})[p.id] || 0;
    const rate = Number(p.hourlyRate);
    return {
      personId: p.id,
      name: p.name,
      workedMin: worked,
      plannedMin: planned,
      diffMin: worked - planned,
      openEntries: open,
      amount: rate > 0 ? round2((worked / 60) * rate) : null,
    };
  });
}

export function totals(rows) {
  return rows.reduce(
    (t, r) => ({
      workedMin: t.workedMin + r.workedMin,
      plannedMin: t.plannedMin + r.plannedMin,
      diffMin: t.diffMin + r.diffMin,
      amount: r.amount === null ? t.amount : round2(t.amount + r.amount),
    }),
    { workedMin: 0, plannedMin: 0, diffMin: 0, amount: 0 },
  );
}

/** 450 -> "7:30" */
export function fmtHM(min) {
  const sign = min < 0 ? '−' : '';
  const a = Math.abs(Math.round(min));
  return `${sign}${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`;
}
