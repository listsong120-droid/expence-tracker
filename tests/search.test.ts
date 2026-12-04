import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSearch } from '../src/features/search/query';
import type { Category } from '../src/types';
import { monthDateRange } from '../src/utils/date';

const categories: Category[] = [
  {
    id: 'cat_food',
    name: 'Food & Dining',
    icon: 'utensils',
    color: '#FF8A65',
    type: 'expense',
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'cat_salary',
    name: 'Salary',
    icon: 'briefcase',
    color: '#55D6A7',
    type: 'income',
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

test('"how much did I spend this month" is a monthly expense sum', () => {
  const parsed = parseSearch('How much did I spend this month?', categories);
  assert.equal(parsed.intent, 'sum');
  assert.equal(parsed.direction, 'expense');
  assert.deepEqual(parsed.filters.types, ['expense']);
  assert.equal(parsed.filters.startDate, monthDateRange(0).start);
  assert.equal(parsed.periodLabel, 'this month');
});

test('"show my food expenses" filters to the food category', () => {
  const parsed = parseSearch('Show my food expenses', categories);
  assert.equal(parsed.intent, 'list');
  assert.deepEqual(parsed.filters.categoryIds, ['cat_food']);
  assert.deepEqual(parsed.filters.types, ['expense']);
  assert.equal(parsed.categoryName, 'Food & Dining');
});

test('"find my biggest transaction" sorts by amount and returns one row', () => {
  const parsed = parseSearch('Find my biggest transaction', categories);
  assert.equal(parsed.intent, 'biggest');
  assert.equal(parsed.filters.sort, 'amount_desc');
  assert.equal(parsed.filters.limit, 1);
});

test('"how much did I save last month" compares income and expense', () => {
  const parsed = parseSearch('How much did I save last month?', categories);
  assert.equal(parsed.intent, 'savings');
  assert.equal(parsed.filters.types, undefined);
  assert.equal(parsed.periodLabel, 'last month');
  assert.equal(parsed.filters.startDate, monthDateRange(-1).start);
  assert.equal(parsed.filters.endDate, monthDateRange(-1).end);
});

test('"transactions from yesterday" uses a single-day range', () => {
  const parsed = parseSearch('Show transactions from yesterday', categories);
  assert.equal(parsed.periodLabel, 'yesterday');
  assert.ok(parsed.filters.startDate);
  assert.ok(parsed.filters.endDate);
  const start = new Date(`${parsed.filters.startDate}T00:00:00`);
  const end = new Date(`${parsed.filters.endDate}T00:00:00`);
  assert.equal(end.getTime() - start.getTime(), 24 * 60 * 60 * 1000);
});

test('free text falls back to a merchant search', () => {
  const parsed = parseSearch('Starbucks', categories);
  assert.equal(parsed.intent, 'list');
  assert.equal(parsed.filters.search, 'Starbucks');
});

test('income queries set the income direction', () => {
  const parsed = parseSearch('Income this month', categories);
  assert.equal(parsed.direction, 'income');
  assert.deepEqual(parsed.filters.types, ['income']);
});

test('salary keyword maps to the salary category and income type', () => {
  const parsed = parseSearch('How much salary did I receive', categories);
  assert.equal(parsed.categoryName, 'Salary');
  assert.deepEqual(parsed.filters.types, ['income']);
});
