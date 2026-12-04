import test from 'node:test';
import assert from 'node:assert/strict';
import { budgetPeriodBounds, budgetStatus } from '../src/utils/period';

test('monthly budgets use calendar months', () => {
  const bounds = budgetPeriodBounds('monthly', new Date(2026, 1, 15));
  assert.equal(bounds.start, '2026-02-01');
  assert.equal(bounds.end, '2026-03-01');
});

test('weekly budgets run Monday to Monday', () => {
  const bounds = budgetPeriodBounds('weekly', new Date(2026, 2, 4));
  assert.equal(bounds.start, '2026-03-02');
  assert.equal(bounds.end, '2026-03-09');
});

test('warning thresholds match the documented levels', () => {
  assert.equal(budgetStatus(0).level, 'healthy');
  assert.equal(budgetStatus(69).level, 'healthy');
  assert.equal(budgetStatus(70).level, 'approaching');
  assert.equal(budgetStatus(89).level, 'approaching');
  assert.equal(budgetStatus(90).level, 'almost');
  assert.equal(budgetStatus(99).level, 'almost');
  assert.equal(budgetStatus(100).level, 'exceeded');
  assert.equal(budgetStatus(140).level, 'exceeded');
});

test('status labels are human readable', () => {
  assert.equal(budgetStatus(95).label, 'Almost reached');
  assert.equal(budgetStatus(120).label, 'Budget exceeded');
  assert.equal(budgetStatus(10).label, 'On track');
});
