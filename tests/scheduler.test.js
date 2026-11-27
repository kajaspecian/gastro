import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proposeSchedule, missingSlots, mergedAvailability } from '../js/lib/scheduler.js';

const R = { id: 'r', start: '07:00', end: '13:00', needed: 1 };
const O = { id: 'o', start: '13:00', end: '19:00', needed: 1 };
const C = { id: 'c', start: '07:00', end: '19:00', needed: 0 };
const people = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `P${i + 1}` }));
const onlyMonday = { 1: { open: '07:00', close: '19:00' }, 2: null, 3: null, 4: null, 5: null, 6: null, 7: null };
const count = (res, pid) => res.assignments.filter((a) => a.personId === pid).length;

test('empty team: every slot is unfilled, nothing assigned', () => {
  const res = proposeSchedule({ people: [], shiftTypes: [R, O], openingHours: onlyMonday });
  assert.equal(res.assignments.length, 0);
  assert.deepEqual(res.unfilled.map((u) => [u.day, u.shiftTypeId, u.missing]), [[1, 'r', 1], [1, 'o', 1]]);
});

test('not enough people: needed 3 with 2 people leaves 1 missing', () => {
  const res = proposeSchedule({ people: people(2), shiftTypes: [{ ...R, needed: 3 }], openingHours: onlyMonday });
  assert.equal(res.assignments.length, 2);
  assert.deepEqual(res.unfilled, [{ day: 1, shiftTypeId: 'r', needed: 3, missing: 1 }]);
});

test('everyone "no": hard constraint is never broken', () => {
  const availability = { p1: { '1:r': 'no' }, p2: { '1:r': 'no' } };
  const res = proposeSchedule({ people: people(2), shiftTypes: [R], openingHours: onlyMonday, availability });
  assert.equal(res.assignments.length, 0);
  assert.equal(res.unfilled.length, 1);
});

test('even distribution: 14 one-person slots across 2 people → 7 + 7', () => {
  const res = proposeSchedule({ people: people(2), shiftTypes: [R, O] });
  assert.equal(res.assignments.length, 14);
  assert.equal(count(res, 'p1'), 7);
  assert.equal(count(res, 'p2'), 7);
  assert.equal(res.minutesByPerson.p1, res.minutesByPerson.p2);
});

test('soft constraint: "prefer_not" is avoided when someone else can', () => {
  const availability = { p1: { '1:r': 'prefer_not' } };
  const res = proposeSchedule({ people: people(2), shiftTypes: [R], openingHours: onlyMonday, availability });
  assert.equal(res.assignments[0].personId, 'p2');
  assert.equal(res.warnings.length, 0);
});

test('soft constraint: "prefer_not" is used (with a warning) when nobody else fits', () => {
  const availability = { p1: { '1:r': 'prefer_not' }, p2: { '1:r': 'no' } };
  const res = proposeSchedule({ people: people(2), shiftTypes: [R], openingHours: onlyMonday, availability });
  assert.equal(res.assignments[0].personId, 'p1');
  assert.deepEqual(res.warnings, [{ type: 'soft_violation', personId: 'p1', day: 1, shiftTypeId: 'r' }]);
});

test('one shift per day by default; maxShiftsPerDay 2 allows morning + afternoon', () => {
  const one = proposeSchedule({ people: people(1), shiftTypes: [R, O], openingHours: onlyMonday });
  assert.equal(one.assignments.length, 1);
  assert.equal(one.unfilled.length, 1);
  const two = proposeSchedule({ people: [{ id: 'p1', maxShiftsPerDay: 2 }], shiftTypes: [R, O], openingHours: onlyMonday });
  assert.equal(two.assignments.length, 2);
});

test('overlapping shifts are never given to the same person on one day', () => {
  const res = proposeSchedule({ people: [{ id: 'p1', maxShiftsPerDay: 3 }], shiftTypes: [R, { ...C, needed: 1 }], openingHours: onlyMonday });
  assert.equal(res.assignments.length, 1);
  assert.equal(res.unfilled.length, 1);
});

test('maxHoursPerWeek is a hard limit', () => {
  const res = proposeSchedule({ people: [{ id: 'p1', maxHoursPerWeek: 12 }], shiftTypes: [R] });
  assert.equal(res.assignments.length, 2); // 2 × 6 h
  assert.equal(res.unfilled.length, 5);
});

test('closed days are skipped and needed overrides apply', () => {
  const res = proposeSchedule({ people: people(3), shiftTypes: [R], openingHours: onlyMonday, neededOverrides: { '1:r': 3 } });
  assert.equal(res.assignments.length, 3);
  assert.ok(res.assignments.every((a) => a.day === 1));
});

test('approved (locked) assignments are kept and counted', () => {
  const res = proposeSchedule({
    people: people(2),
    shiftTypes: [{ ...R, needed: 2 }],
    openingHours: onlyMonday,
    locked: [{ day: 1, shiftTypeId: 'r', personId: 'p2' }],
  });
  assert.equal(res.assignments.length, 2);
  assert.deepEqual(res.assignments.map((a) => [a.personId, a.status]), [['p1', 'draft'], ['p2', 'approved']]);
});

test('scarce people go to the hardest slot first', () => {
  // p1 can do only Monday morning; p2 can do anything. Monday morning must get p1
  // only if p2 is needed elsewhere; with 1 per slot both slots get filled.
  const availability = { p1: { '1:o': 'no' } };
  const res = proposeSchedule({ people: people(2), shiftTypes: [R, O], openingHours: onlyMonday, availability });
  assert.equal(res.unfilled.length, 0);
  assert.equal(res.assignments.find((a) => a.shiftTypeId === 'o').personId, 'p2');
});

test('deterministic: same input → same output', () => {
  const input = { people: people(4), shiftTypes: [{ ...R, needed: 2 }, { ...O, needed: 2 }], availability: { p3: { '2:r': 'prefer_not' } } };
  assert.deepEqual(proposeSchedule(input), proposeSchedule(structuredClone(input)));
});

test('inactive people are ignored', () => {
  const res = proposeSchedule({ people: [{ id: 'p1', active: false }, { id: 'p2' }], shiftTypes: [R], openingHours: onlyMonday });
  assert.equal(res.assignments[0].personId, 'p2');
});

test('missingSlots and mergedAvailability helpers', () => {
  const ops = { shiftTypes: [{ ...R, needed: 2 }], openingHours: onlyMonday };
  assert.deepEqual(missingSlots([{ day: 1, shiftTypeId: 'r', personId: 'p1' }], ops), [{ day: 1, shiftTypeId: 'r', needed: 2, missing: 1 }]);
  assert.deepEqual(mergedAvailability({ p1: { '1:r': 'no', '2:r': 'no' } }, { p1: { '1:r': 'yes' } }), { p1: { '1:r': 'yes', '2:r': 'no' } });
});
