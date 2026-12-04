import test from 'node:test';
import assert from 'node:assert/strict';
import { buildInsights } from '../src/features/analytics/insights';
import type { BudgetWithProgress, CategorySpend, MonthlySummary } from '../src/types';

const summary: MonthlySummary = {
  income: 100000,
  expense: 40000,
  savings: 60000,
  previousIncome: 100000,
  previousExpense: 50000,
  percentageChange: -20,
  monthLabel: 'Mar 2026',
};

const categories: CategorySpend[] = [
  {
    categoryId: 'cat_food',
    name: 'Food & Dining',
    color: '#FF8A65',
    icon: 'utensils',
    amount: 15000,
    percentage: 37.5,
    transactions: 6,
  },
];

const previousCategories: CategorySpend[] = [
  {
    categoryId: 'cat_food',
    name: 'Food & Dining',
    color: '#FF8A65',
    icon: 'utensils',
    amount: 10000,
    percentage: 40,
    transactions: 4,
  },
];

const budget = {
  id: 'b1',
  name: 'Groceries',
  categoryId: null,
  amount: 20000,
  period: 'monthly',
  currency: 'INR',
  startDate: '2026-03-01',
  createdAt: '2026-03-01T00:00:00.000Z',
  spent: 15000,
  remaining: 5000,
  percentage: 75,
  periodStart: '2026-03-01',
  periodEnd: '2026-04-01',
  categoryName: null,
  categoryColor: null,
  categoryIcon: null,
} as BudgetWithProgress;

test('insights are derived from the provided numbers', () => {
  const insights = buildInsights({
    currency: 'INR',
    summary,
    categories,
    previousCategories,
    budgets: [budget],
  });

  const ids = insights.map((insight) => insight.id);
  assert.ok(ids.includes('top-category'));
  assert.ok(ids.includes('category-swing'));
  assert.ok(ids.includes('budget-usage'));
  assert.ok(ids.includes('savings-rate'));
  assert.ok(ids.includes('month-over-month'));

  const swing = insights.find((insight) => insight.id === 'category-swing');
  assert.equal(swing?.tone, 'negative');
  assert.match(swing?.title ?? '', /increased by 50%/);

  const savings = insights.find((insight) => insight.id === 'savings-rate');
  assert.equal(savings?.tone, 'positive');
  assert.match(savings?.title ?? '', /60%/);

  const month = insights.find((insight) => insight.id === 'month-over-month');
  assert.equal(month?.tone, 'positive');
  assert.match(month?.detail ?? '', /40,000|40,00,000/);
});

test('budget insight appears only at or above 70% usage', () => {
  const lowBudget = { ...budget, percentage: 42, spent: 8400, remaining: 11600 } as BudgetWithProgress;
  const insights = buildInsights({
    currency: 'INR',
    summary,
    categories,
    previousCategories,
    budgets: [lowBudget],
  });
  assert.ok(!insights.some((insight) => insight.id === 'budget-usage'));
});

test('an empty month produces guidance, never fabricated numbers', () => {
  const insights = buildInsights({
    currency: 'INR',
    summary: {
      income: 0,
      expense: 0,
      savings: 0,
      previousIncome: 0,
      previousExpense: 0,
      percentageChange: 0,
      monthLabel: 'Mar 2026',
    },
    categories: [],
    previousCategories: [],
    budgets: [],
  });

  assert.equal(insights.length, 1);
  assert.equal(insights[0].id, 'no-data');
  assert.equal(insights[0].tone, 'neutral');
});
