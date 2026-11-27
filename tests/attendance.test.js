import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entryMinutes, plannedMinutesByPerson, monthSummary, totals, fmtHM } from '../js/lib/attendance.js';
import { isoWeekKey, mondayOfWeek, weekDates, durationMin } from '../js/lib/dates.js';
import { toCSV, num } from '../js/lib/csv.js';
import { buildICS, fold } from '../js/lib/ics.js';

test('entry minutes subtract the break; open entries return null', () => {
  assert.equal(entryMinutes({ in: '07:00', out: '13:30', breakMin: 30 }), 360);
  assert.equal(entryMinutes({ in: '22:00', out: '02:00', breakMin: 0 }), 240); // over midnight
  assert.equal(entryMinutes({ in: '07:00', out: null }), null);
  assert.equal(entryMinutes({ in: '07:00', out: '07:10', breakMin: 30 }), 0);
});

test('planned minutes count only approved shifts in the month', () => {
  const shiftTypes = [{ id: 'r', start: '07:00', end: '13:00' }];
  // 2026-W49 = Mon 30 Nov – Sun 6 Dec 2026
  const schedules = {
    '2026-W49': {
      assignments: [
        { day: 1, shiftTypeId: 'r', personId: 'a', status: 'approved' }, // 30 Nov → November
        { day: 2, shiftTypeId: 'r', personId: 'a', status: 'approved' }, // 1 Dec
        { day: 3, shiftTypeId: 'r', personId: 'a', status: 'draft' }, // not counted
      ],
    },
  };
  assert.deepEqual(plannedMinutesByPerson(schedules, shiftTypes, '2026-12'), { a: 360 });
  assert.deepEqual(plannedMinutesByPerson(schedules, shiftTypes, '2026-11'), { a: 360 });
});

test('month summary: worked × planned and indicative amount', () => {
  const people = [{ id: 'a', name: 'Jana', hourlyRate: 200 }, { id: 'b', name: 'Tom', hourlyRate: null }];
  const entries = [
    { personId: 'a', date: '2026-12-01', in: '07:00', out: '13:30', breakMin: 30 },
    { personId: 'a', date: '2026-12-02', in: '07:00', out: '11:15', breakMin: 0 },
    { personId: 'a', date: '2026-11-30', in: '07:00', out: '13:00', breakMin: 0 }, // other month
    { personId: 'b', date: '2026-12-02', in: '13:00', out: null },
  ];
  const rows = monthSummary({ people, entries, plannedByPerson: { a: 720 }, month: '2026-12' });
  assert.deepEqual(rows[0], { personId: 'a', name: 'Jana', workedMin: 615, plannedMin: 720, diffMin: -105, openEntries: 0, amount: 2050 });
  assert.equal(rows[1].amount, null);
  assert.equal(rows[1].openEntries, 1);
  assert.deepEqual(totals(rows), { workedMin: 615, plannedMin: 720, diffMin: -105, amount: 2050 });
  assert.equal(fmtHM(615), '10:15');
  assert.equal(fmtHM(-105), '−1:45');
});

test('ISO weeks across a year boundary', () => {
  assert.equal(isoWeekKey('2026-12-31'), '2026-W53');
  assert.equal(isoWeekKey('2027-01-04'), '2027-W01');
  assert.equal(mondayOfWeek('2026-W49'), '2026-11-30');
  assert.equal(weekDates('2026-W53')[6], '2027-01-03');
  assert.equal(durationMin('07:00', '19:00'), 720);
});

test('CSV uses semicolons, BOM, quoting and blocks formulas', () => {
  const csv = toCSV(['a', 'b'], [['x;y', '=SUM(A1)'], [num(12.5), '-3']]);
  assert.ok(csv.startsWith('﻿a;b\r\n'));
  assert.ok(csv.includes('"x;y";\'=SUM(A1)'));
  assert.ok(csv.includes('12,50;-3'));
});

test('ICS has a VEVENT with Prague time and folded lines', () => {
  const ics = buildICS({
    calName: 'Směny – Jana',
    now: new Date('2026-11-27T10:00:00Z'),
    events: [{ uid: 'x@gastro.specai.cz', date: '2026-12-01', start: '07:00', end: '13:00', summary: 'Ranní, Kavárna', description: 'a'.repeat(200) }],
  });
  assert.ok(ics.includes('DTSTART;TZID=Europe/Prague:20261201T070000'));
  assert.ok(ics.includes('SUMMARY:Ranní\\, Kavárna'));
  assert.ok(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75));
  assert.equal(fold('short'), 'short');
});
