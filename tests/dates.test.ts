import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  addMonths,
  monthDateRange,
  parseISODate,
  startOfWeek,
  toISODate,
  relativeDayLabel,
  monthKey,
} from '../src/utils/date';

test('ISO dates round trip without timezone drift', () => {
  assert.equal(toISODate(parseISODate('2026-03-01')), '2026-03-01');
  assert.equal(parseISODate('2026-03-01').getDate(), 1);
});

test('addMonths clamps to the last valid day', () => {
  assert.equal(toISODate(addMonths(new Date(2026, 0, 31), 1)), '2026-02-28');
  assert.equal(toISODate(addMonths(new Date(2024, 0, 31), 1)), '2024-02-29');
  assert.equal(toISODate(addMonths(new Date(2026, 0, 15), 1)), '2026-02-15');
});

test('weeks start on Monday', () => {
  const wednesday = new Date(2026, 2, 4);
  assert.equal(toISODate(startOfWeek(wednesday)), '2026-03-02');
  const sunday = new Date(2026, 2, 8);
  assert.equal(toISODate(startOfWeek(sunday)), '2026-03-02');
});

test('monthDateRange returns an exclusive end boundary', () => {
  const range = monthDateRange(0);
  const now = new Date();
  const expectedStart = `${now.getFullYear()}-${`${now.getMonth() + 1}`.padStart(2, '0')}-01`;
  assert.equal(range.start, expectedStart);
  assert.equal(parseISODate(range.end).getDate(), 1);
  assert.ok(range.end > range.start);
});

test('relative labels are human friendly', () => {
  const today = toISODate(new Date());
  const yesterday = toISODate(addDays(new Date(), -1));
  assert.equal(relativeDayLabel(today), 'Today');
  assert.equal(relativeDayLabel(yesterday), 'Yesterday');
});

test('monthKey is stable for grouping', () => {
  assert.equal(monthKey(new Date(2026, 10, 20)), '2026-11');
});
