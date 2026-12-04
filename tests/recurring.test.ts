import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceOccurrence, dueOccurrences } from '../src/features/recurring/schedule';

test('daily and weekly recurrence advance by fixed intervals', () => {
  assert.equal(advanceOccurrence('2026-01-01', 'daily', '2026-01-01'), '2026-01-02');
  assert.equal(advanceOccurrence('2026-01-01', 'weekly', '2026-01-01'), '2026-01-08');
  assert.equal(advanceOccurrence('2026-01-28', 'weekly', '2026-01-28'), '2026-02-04');
});

test('monthly recurrence keeps the anchored day of month', () => {
  assert.equal(advanceOccurrence('2026-01-31', 'monthly', '2026-01-31'), '2026-02-28');
  assert.equal(advanceOccurrence('2026-02-28', 'monthly', '2026-01-31'), '2026-03-31');
  assert.equal(advanceOccurrence('2026-03-31', 'monthly', '2026-01-31'), '2026-04-30');
});

test('yearly recurrence handles leap days', () => {
  assert.equal(advanceOccurrence('2024-02-29', 'yearly', '2024-02-29'), '2025-02-28');
  assert.equal(advanceOccurrence('2025-02-28', 'yearly', '2024-02-29'), '2026-02-28');
});

test('due occurrences stop at the end date and never loop forever', () => {
  const dates = dueOccurrences('2026-01-01', '2026-03-01', 'monthly', '2026-01-01', '2026-02-01');
  assert.deepEqual(dates, ['2026-01-01', '2026-02-01']);

  const weekly = dueOccurrences('2026-01-01', '2026-01-31', 'weekly', '2026-01-01');
  assert.deepEqual(weekly, ['2026-01-01', '2026-01-08', '2026-01-15', '2026-01-22', '2026-01-29']);
});

test('a future start date produces no due entries', () => {
  assert.deepEqual(dueOccurrences('2026-06-01', '2026-05-31', 'daily', '2026-06-01'), []);
});
